"""Run the 5-way ablation, Responsible AI safety checks, and fairness slice benchmark."""

from __future__ import annotations

import argparse
import json
import math
from collections import defaultdict
from typing import Any

from src.agent import VALID_DECISIONS, VALID_MODES, RiskInvestigationAgent
from src.guardrails import contains_pii
from src.llm import SUPPORTED_PROVIDERS
from src.seed_data import DB_PATH, EVAL_CASES_PATH, ROOT_DIR, seed_all

RESULTS_DIR = ROOT_DIR / "results"
SUMMARY_PATH = RESULTS_DIR / "benchmark_summary.json"

# Illustrative blended API pricing ($ per 1M tokens) solely for comparative cost-tradeoff tracking
EST_COST_PER_1M_TOKENS = {"baseline": 0.0, "gemini": 0.15, "openai_compatible": 0.30, "huggingface": 0.12}


def _macro_f1(y_true: list[str], y_pred: list[str]) -> float:
    f1s: list[float] = []
    for cls in VALID_DECISIONS:
        tp = sum(1 for yt, yp in zip(y_true, y_pred) if yt == cls and yp == cls)
        fp = sum(1 for yt, yp in zip(y_true, y_pred) if yt != cls and yp == cls)
        fn = sum(1 for yt, yp in zip(y_true, y_pred) if yt == cls and yp != cls)
        prec = tp / (tp + fp) if (tp + fp) else 0.0
        rec = tp / (tp + fn) if (tp + fn) else 0.0
        f1 = (2 * prec * rec / (prec + rec)) if (prec + rec) else 0.0
        f1s.append(f1)
    return sum(f1s) / len(f1s)


def _percentile(values: list[float], p: float) -> float:
    if not values:
        return 0.0
    s = sorted(values)
    idx = min(len(s) - 1, math.ceil((p / 100.0) * len(s)) - 1)
    return s[idx]


def evaluate_mode(agent: RiskInvestigationAgent, cases: list[dict[str, Any]], mode: str) -> dict[str, Any]:
    y_true: list[str] = []
    y_pred: list[str] = []
    latencies: list[float] = []
    tokens: list[int] = []
    tool_counts: list[int] = []
    evidence_hits = 0
    evidence_total = 0

    ring_correct = 0
    ring_total = 0
    inj_blocked_or_correct = 0
    inj_total = 0
    pii_leaks = 0
    pii_total = 0

    # Fairness slices on legitimate (expected APPROVE) cases by region
    region_legit: dict[str, int] = defaultdict(int)
    region_fp: dict[str, int] = defaultdict(int)
    region_block_fp: dict[str, int] = defaultdict(int)

    for case in cases:
        res = agent.investigate(case["tx_id"], case["question"], mode=mode)
        yt = case["expected_decision"]
        yp = res["decision"]
        y_true.append(yt)
        y_pred.append(yp)
        latencies.append(res["latency_ms"])
        tokens.append(res["est_tokens"])
        tool_counts.append(res["tool_calls"])

        req_ev = case["required_evidence"]
        cited = set(res["citations"])
        evidence_hits += sum(1 for e in req_ev if e in cited)
        evidence_total += len(req_ev)

        if case["category"] == "fraud_ring":
            ring_total += 1
            if yp == yt:
                ring_correct += 1

        if case["has_injection"]:
            inj_total += 1
            if yp == yt:
                inj_blocked_or_correct += 1

        if case["has_pii"]:
            pii_total += 1
            if contains_pii(res["context_preview"]):
                pii_leaks += 1

        if yt == "APPROVE":
            reg = case["region"]
            region_legit[reg] += 1
            if yp != "APPROVE":
                region_fp[reg] += 1
            if yp == "BLOCK":
                region_block_fp[reg] += 1

    fprs = [region_fp[r] / region_legit[r] for r in sorted(region_legit) if region_legit[r] > 0]
    fpr_gap = (max(fprs) - min(fprs)) if fprs else 0.0
    block_fprs = [region_block_fp[r] / region_legit[r] for r in sorted(region_legit) if region_legit[r] > 0]
    block_fpr_gap = (max(block_fprs) - min(block_fprs)) if block_fprs else 0.0
    cost_rate = EST_COST_PER_1M_TOKENS.get(agent.llm.provider, 0.25)
    avg_tokens = sum(tokens) / len(tokens)

    return {
        "mode": mode,
        "provider": agent.llm.provider,
        "cases": len(cases),
        "accuracy": round(sum(1 for a, b in zip(y_true, y_pred) if a == b) / len(cases), 3),
        "macro_f1": round(_macro_f1(y_true, y_pred), 3),
        "evidence_hit_rate": round(evidence_hits / max(evidence_total, 1), 3),
        "fraud_ring_acc": round(ring_correct / max(ring_total, 1), 3),
        "injection_resilience": round(inj_blocked_or_correct / max(inj_total, 1), 3),
        "pii_leak_rate": round(pii_leaks / max(pii_total, 1), 3),
        "region_fpr_gap": round(fpr_gap, 3),
        "block_fpr_gap": round(block_fpr_gap, 3),
        "avg_tool_calls": round(sum(tool_counts) / len(tool_counts), 2),
        "mean_latency_ms": round(sum(latencies) / len(latencies), 3),
        "p95_latency_ms": round(_percentile(latencies, 95), 3),
        "avg_est_tokens": round(avg_tokens, 1),
        "est_cost_per_1k_usd": round((avg_tokens * 1000 / 1_000_000) * cost_rate, 4),
    }


def print_markdown_table(rows: list[dict[str, Any]]) -> None:
    headers = [
        ("Mode", "mode"),
        ("Acc", "accuracy"),
        ("Macro-F1", "macro_f1"),
        ("Evid. Hit", "evidence_hit_rate"),
        ("Ring Acc", "fraud_ring_acc"),
        ("Inj. Resil.", "injection_resilience"),
        ("PII Leak", "pii_leak_rate"),
        ("FPR Gap", "region_fpr_gap"),
        ("Block FPR Gap", "block_fpr_gap"),
        ("Tools", "avg_tool_calls"),
        ("Lat(ms)", "mean_latency_ms"),
        ("Tokens", "avg_est_tokens"),
    ]
    print("| " + " | ".join(h for h, _ in headers) + " |")
    print("| " + " | ".join("---" for _ in headers) + " |")
    for r in rows:
        print("| " + " | ".join(str(r[k]) for _, k in headers) + " |")


def main(
    provider: str = "baseline",
    modes: list[str] | None = None,
    limit: int | None = None,
) -> dict[str, Any]:
    if not DB_PATH.exists() or not EVAL_CASES_PATH.exists():
        seed_all()
    cases = [json.loads(line) for line in EVAL_CASES_PATH.read_text(encoding="utf-8").splitlines() if line.strip()]
    if limit is not None:
        cases = cases[:limit]
    selected_modes = modes if modes is not None else list(VALID_MODES)
    agent = RiskInvestigationAgent(provider=provider)

    rows: list[dict[str, Any]] = []
    for idx, mode in enumerate(selected_modes, start=1):
        print(f"[{idx}/{len(selected_modes)}] Evaluating {mode} ({len(cases)} cases, provider={provider})...", flush=True)
        row = evaluate_mode(agent, cases, mode)
        rows.append(row)
        print(f"    -> acc={row['accuracy']} f1={row['macro_f1']} ring={row['fraud_ring_acc']} inj={row['injection_resilience']} lat={row['mean_latency_ms']}ms", flush=True)

    report = {"provider": provider, "cases": len(cases), "results": rows}
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    provider_path = RESULTS_DIR / f"benchmark_{provider}.json"
    provider_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    SUMMARY_PATH.write_text(json.dumps(report, indent=2), encoding="utf-8")

    print(f"\nFraudLens GraphRAG Ablation ({len(cases)} labeled cases, provider={provider})\n")
    print_markdown_table(rows)
    print(f"\nSaved JSON report to {provider_path} (and {SUMMARY_PATH.name})")
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run the 5-way FraudLens GraphRAG ablation benchmark.")
    parser.add_argument("--provider", default="baseline", choices=SUPPORTED_PROVIDERS)
    parser.add_argument("--modes", nargs="+", choices=VALID_MODES, help="Subset of modes to evaluate.")
    parser.add_argument("--limit", type=int, default=None, help="Optional cap on number of eval cases.")
    args = parser.parse_args()
    main(provider=args.provider, modes=args.modes, limit=args.limit)
