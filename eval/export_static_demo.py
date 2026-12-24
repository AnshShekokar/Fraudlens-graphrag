"""Export deterministic offline demo JSON snapshots for static hosting (GitHub Pages)."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path
from typing import Any

from eval.run_benchmark import evaluate_mode
from src.agent import VALID_MODES, RiskInvestigationAgent
from src.seed_data import DB_PATH, EVAL_CASES_PATH, ROOT_DIR, seed_all

OUT_DIR = ROOT_DIR / "frontend" / "public" / "demo-data"


def export_all(out_dir: Path = OUT_DIR) -> None:
    if not DB_PATH.exists() or not EVAL_CASES_PATH.exists():
        seed_all()

    cases: list[dict[str, Any]] = [
        json.loads(line) for line in EVAL_CASES_PATH.read_text(encoding="utf-8").splitlines() if line.strip()
    ]
    agent = RiskInvestigationAgent(provider="baseline")

    investigations: dict[str, dict[str, Any]] = {}
    for case in cases:
        tx_id = case["tx_id"]
        for mode in VALID_MODES:
            investigations[f"{tx_id}::{mode}"] = agent.investigate(tx_id, case["question"], mode=mode)

    bench_rows = [evaluate_mode(agent, cases, mode) for mode in VALID_MODES]
    benchmarks = {"reports": {"baseline": {"provider": "baseline", "cases": len(cases), "results": bench_rows}}}

    proc = subprocess.run(
        [sys.executable, "-m", "unittest", "discover", "-s", "tests", "-v"],
        cwd=ROOT_DIR,
        capture_output=True,
        text=True,
        timeout=30,
    )
    tests_payload = {"returncode": proc.returncode, "output": (proc.stdout + proc.stderr).strip()}

    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "cases.json").write_text(
        json.dumps({"cases": cases, "modes": list(VALID_MODES), "providers": {"baseline": True}}),
        encoding="utf-8",
    )
    (out_dir / "investigations.json").write_text(json.dumps(investigations), encoding="utf-8")
    (out_dir / "benchmarks.json").write_text(json.dumps(benchmarks), encoding="utf-8")
    (out_dir / "tests.json").write_text(json.dumps(tests_payload), encoding="utf-8")

    total_kb = sum(p.stat().st_size for p in out_dir.glob("*.json")) / 1024.0
    print(f"Exported {len(investigations)} investigations, 5-way benchmark, and test snapshot ({total_kb:.1f} KB) to {out_dir}")


if __name__ == "__main__":
    export_all()
