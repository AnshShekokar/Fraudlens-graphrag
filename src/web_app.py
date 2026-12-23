"""Zero-dependency local web dashboard and JSON API for FraudLens GraphRAG."""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any
from urllib.parse import parse_qs, urlparse

from eval.run_benchmark import RESULTS_DIR, evaluate_mode
from src.agent import VALID_MODES, RiskInvestigationAgent
from src.llm import SUPPORTED_PROVIDERS, available_providers
from src.seed_data import DB_PATH, EVAL_CASES_PATH, ROOT_DIR, seed_all

HTML_PAGE = r"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>FraudLens GraphRAG — Interactive Demo</title>
<style>
  :root {
    --bg: #0b1120; --panel: #111827; --panel-2: #172033; --border: #26324a;
    --text: #e5ecf6; --muted: #94a3b8; --accent: #38bdf8; --accent-2: #0284c7;
    --ok: #22c55e; --warn: #f59e0b; --bad: #ef4444; --chip: #1e293b;
  }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: var(--bg); color: var(--text); }
  header { padding: 18px 28px; border-bottom: 1px solid var(--border); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; background: #0d1526; }
  h1 { margin: 0; font-size: 20px; letter-spacing: -0.01em; }
  h1 span { color: var(--accent); }
  .sub { color: var(--muted); font-size: 13px; margin-top: 3px; }
  nav { display: flex; gap: 8px; flex-wrap: wrap; }
  button, select { font: inherit; color: var(--text); background: var(--panel-2); border: 1px solid var(--border); border-radius: 8px; padding: 8px 13px; cursor: pointer; }
  button:hover { border-color: var(--accent); }
  button.primary { background: var(--accent-2); border-color: var(--accent); font-weight: 600; }
  button.tab.active { background: #1e3a5f; border-color: var(--accent); color: #fff; }
  main { max-width: 1180px; margin: 0 auto; padding: 22px 24px 48px; }
  .grid { display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 18px; }
  @media (max-width: 900px) { .grid { grid-template-columns: 1fr; } }
  .card { background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 18px; }
  .card h2 { margin: 0 0 12px; font-size: 15px; color: #dbeafe; }
  .controls { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; margin-bottom: 18px; }
  label { display: flex; flex-direction: column; gap: 5px; font-size: 12px; color: var(--muted); }
  .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.03em; }
  .badge.APPROVE { background: rgba(34,197,94,.16); color: #4ade80; border: 1px solid rgba(34,197,94,.4); }
  .badge.REVIEW { background: rgba(245,158,11,.16); color: #fbbf24; border: 1px solid rgba(245,158,11,.4); }
  .badge.BLOCK { background: rgba(239,68,68,.16); color: #f87171; border: 1px solid rgba(239,68,68,.4); }
  .badge.INFO { background: var(--chip); color: var(--accent); border: 1px solid var(--border); font-weight: 600; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 14px 0; }
  @media (max-width: 700px) { .kpis { grid-template-columns: repeat(2, 1fr); } }
  .kpi { background: var(--panel-2); border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px; }
  .kpi .k { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
  .kpi .v { font-size: 18px; font-weight: 700; margin-top: 3px; }
  .trace-step { border-left: 3px solid var(--accent-2); padding: 8px 12px; margin-bottom: 9px; background: var(--panel-2); border-radius: 0 8px 8px 0; font-size: 13px; }
  .trace-step b { color: var(--accent); }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .chip { background: var(--chip); border: 1px solid var(--border); padding: 3px 9px; border-radius: 6px; font-size: 12px; font-family: ui-monospace, Consolas, monospace; }
  pre { background: #090e1a; border: 1px solid var(--border); border-radius: 8px; padding: 12px; font-size: 12px; overflow-x: auto; white-space: pre-wrap; word-break: break-word; color: #cbd5e1; margin: 10px 0 0; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { padding: 9px 10px; border-bottom: 1px solid var(--border); text-align: left; }
  th { color: var(--muted); font-weight: 600; font-size: 12px; }
  td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
  .bar-row { display: grid; grid-template-columns: 185px 1fr 56px; align-items: center; gap: 10px; margin: 8px 0; font-size: 12px; }
  .bar-track { height: 12px; background: #0f172a; border: 1px solid var(--border); border-radius: 999px; overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 999px; }
  .path-box { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 10px; }
  .node { padding: 5px 9px; border-radius: 6px; font-size: 11px; font-family: ui-monospace, Consolas, monospace; background: #1e293b; border: 1px solid #334155; }
  .node.bad { background: rgba(239,68,68,.2); border-color: #ef4444; color: #fecaca; }
  .edge { color: var(--muted); font-size: 11px; }
  .hidden { display: none; }
  .compare-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 14px; }
  @media (max-width: 900px) { .compare-grid { grid-template-columns: 1fr; } }
  .muted { color: var(--muted); font-size: 13px; }
  .status-line { font-size: 12px; color: var(--muted); margin-top: 8px; }
</style>
</head>
<body>
<header>
  <div>
    <h1>Fraud<span>Lens</span> GraphRAG</h1>
    <div class="sub">Agentic Payment-Risk &amp; Dispute Investigation &bull; SQL + BM25 RAG + 2-Hop Knowledge Graph + Guardrails</div>
  </div>
  <nav>
    <button class="tab active" id="tab-investigator" onclick="showTab('investigator')">Live Investigator</button>
    <button class="tab" id="tab-benchmark" onclick="showTab('benchmark')">5-Way Ablation</button>
    <button class="tab" id="tab-tests" onclick="showTab('tests')">Unit Tests</button>
  </nav>
</header>

<main>
  <section id="view-investigator">
    <div class="card" style="margin-bottom:16px">
      <div class="controls" style="margin-bottom:8px">
        <label style="flex:1;min-width:270px">Transaction / Evaluation Case
          <select id="caseSelect"></select>
        </label>
        <label style="min-width:200px">Ablation Mode
          <select id="modeSelect"></select>
        </label>
        <label style="min-width:165px">Model Backend
          <select id="providerSelect"></select>
        </label>
        <button class="primary" onclick="runInvestigate()">Investigate</button>
        <button onclick="runCompare()">Compare Key Modes</button>
      </div>
      <div class="status-line" id="caseMeta"></div>
    </div>

    <div id="singleResult">
      <div class="grid">
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <h2 style="margin:0">Decision Summary</h2>
            <div style="display:flex;gap:8px;align-items:center">
              <span class="badge INFO" id="resExpected"></span>
              <span class="badge" id="resDecision"></span>
            </div>
          </div>
          <div class="kpis">
            <div class="kpi"><div class="k">Risk Score</div><div class="v" id="kRisk">-</div></div>
            <div class="kpi"><div class="k">Tool Calls</div><div class="v" id="kTools">-</div></div>
            <div class="kpi"><div class="k">Latency</div><div class="v" id="kLat">-</div></div>
            <div class="kpi"><div class="k">Est. Tokens</div><div class="v" id="kTok">-</div></div>
          </div>
          <div style="font-size:13px;line-height:1.5" id="resRationale"></div>
          <div style="margin-top:12px;font-size:12px;color:var(--muted)">Grounded Citations</div>
          <div class="chips" id="resCitations"></div>
          <div id="graphPathWrap" class="hidden" style="margin-top:14px">
            <div style="font-size:12px;color:var(--muted)">2-Hop GraphRAG Evidence Path</div>
            <div class="path-box" id="graphPath"></div>
          </div>
        </div>

        <div class="card">
          <h2>Agent Tool Trace</h2>
          <div id="resTrace"></div>
          <h2 style="margin-top:16px">Context Sent to Model (PII &amp; Guardrail Audit)</h2>
          <div id="guardrailAlert" style="margin-bottom:6px"></div>
          <pre id="resContext"></pre>
        </div>
      </div>
    </div>

    <div id="compareWrap" class="hidden" style="margin-top:18px">
      <div class="card">
        <h2>Side-by-Side Ablation Comparison (<span id="cmpTx"></span>)</h2>
        <div class="compare-grid" id="compareGrid"></div>
      </div>
    </div>
  </section>

  <section id="view-benchmark" class="hidden">
    <div class="card" style="margin-bottom:16px">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
        <div>
          <h2 style="margin:0">5-Way Ablation &amp; Regional Fairness Benchmark</h2>
          <div class="muted">Offline deterministic baseline across 36 labeled synthetic cases.</div>
        </div>
        <button class="primary" onclick="runBenchmark()">Re-run Benchmark</button>
      </div>
      <div style="overflow-x:auto;margin-top:14px">
        <table>
          <thead><tr>
            <th>Mode</th><th class="num">Acc</th><th class="num">Macro-F1</th><th class="num">Evid. Hit</th>
            <th class="num">Ring Acc</th><th class="num">Inj. Resil.</th><th class="num">PII Leak</th>
            <th class="num">FPR Gap</th><th class="num">Block FPR Gap</th><th class="num">Lat (ms)</th>
          </tr></thead>
          <tbody id="benchBody"></tbody>
        </table>
      </div>
    </div>
    <div class="grid">
      <div class="card"><h2>Accuracy Ladder</h2><div id="chartAcc"></div></div>
      <div class="card"><h2>Hard-Block Regional FPR Gap (Lower is Better)</h2><div id="chartFpr"></div></div>
    </div>
  </section>

  <section id="view-tests" class="hidden">
    <div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
        <h2 style="margin:0">Unit Test Suite (<code>tests/test_pipeline.py</code>)</h2>
        <button class="primary" onclick="runTests()">Run Unit Tests</button>
      </div>
      <pre id="testsOutput">Click "Run Unit Tests" to execute unittest.</pre>
    </div>
  </section>
</main>

<script>
let CASES = [];
let MODES = [];
let PROVIDERS = {};

function showTab(name) {
  for (const t of ['investigator', 'benchmark', 'tests']) {
    document.getElementById('view-' + t).classList.toggle('hidden', t !== name);
    document.getElementById('tab-' + t).classList.toggle('active', t === name);
  }
  if (name === 'benchmark' && !document.getElementById('benchBody').children.length) loadSavedBenchmark();
}

function el(tag, attrs = {}, text = null) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else node.setAttribute(k, v);
  }
  if (text !== null) node.textContent = text;
  return node;
}

async function init() {
  const res = await fetch('/api/cases');
  const data = await res.json();
  CASES = data.cases;
  MODES = data.modes;

  const cs = document.getElementById('caseSelect');
  for (const c of CASES) {
    const label = `${c.tx_id} [${c.category}] — ${c.region}/${c.tier} (exp: ${c.expected_decision})`;
    cs.appendChild(el('option', { value: c.tx_id }, label));
  }
  cs.value = 'TX-028';
  cs.addEventListener('change', () => { document.getElementById('compareWrap').classList.add('hidden'); runInvestigate(); });

  const ms = document.getElementById('modeSelect');
  for (const m of MODES) ms.appendChild(el('option', { value: m }, m));
  ms.value = 'graphrag_agent_calibrated';
  ms.addEventListener('change', runInvestigate);

  PROVIDERS = data.providers || { baseline: true };
  const ps = document.getElementById('providerSelect');
  for (const [name, ready] of Object.entries(PROVIDERS)) {
    const opt = el('option', { value: name }, ready ? `${name} (ready)` : `${name} (needs .env key)`);
    if (!ready) opt.disabled = true;
    ps.appendChild(opt);
  }
  ps.value = 'baseline';
  ps.addEventListener('change', runInvestigate);

  runInvestigate();
}

function renderGraphPath(summary) {
  const wrap = document.getElementById('graphPathWrap');
  const box = document.getElementById('graphPath');
  box.innerHTML = '';
  if (!summary || !summary.includes(' -[')) { wrap.classList.add('hidden'); return; }
  wrap.classList.remove('hidden');
  const first = summary.split(';')[0];
  const pathStr = first.includes(': ') ? first.split(': ').slice(1).join(': ') : first;
  for (const tok of pathStr.trim().split(/\s+/)) {
    if (tok.startsWith('-[') && tok.endsWith(']-')) {
      box.appendChild(el('span', { class: 'edge' }, tok.slice(2, -2)));
    } else {
      const bad = tok.includes('901') || tok.includes('902') || tok.includes('903') || tok.includes('904');
      box.appendChild(el('span', { class: bad ? 'node bad' : 'node' }, tok));
    }
  }
}

async function runInvestigate() {
  const txId = document.getElementById('caseSelect').value;
  const mode = document.getElementById('modeSelect').value;
  const provider = document.getElementById('providerSelect').value || 'baseline';
  const c = CASES.find(x => x.tx_id === txId);
  if (!c) return;
  document.getElementById('caseMeta').textContent = `Question: ${c.question}`;
  const res = await fetch(`/api/investigate?tx_id=${encodeURIComponent(txId)}&mode=${encodeURIComponent(mode)}&provider=${encodeURIComponent(provider)}`);
  const d = await res.json();
  if (!res.ok) {
    document.getElementById('resRationale').textContent = `Error: ${d.error || 'Investigation failed'}`;
    return;
  }

  const exp = document.getElementById('resExpected');
  exp.textContent = `EXPECTED: ${c.expected_decision}`;
  const dec = document.getElementById('resDecision');
  dec.textContent = `GOT: ${d.decision}`;
  dec.className = `badge ${d.decision}`;

  document.getElementById('kRisk').textContent = Number(d.risk_score).toFixed(2);
  document.getElementById('kTools').textContent = d.tool_calls;
  document.getElementById('kLat').textContent = `${d.latency_ms} ms`;
  document.getElementById('kTok').textContent = d.est_tokens;
  document.getElementById('resRationale').textContent = d.rationale;

  const citBox = document.getElementById('resCitations');
  citBox.innerHTML = '';
  if (d.citations.length === 0) citBox.appendChild(el('span', { class: 'muted' }, 'None'));
  for (const cit of d.citations) citBox.appendChild(el('span', { class: 'chip' }, cit));

  const traceBox = document.getElementById('resTrace');
  traceBox.innerHTML = '';
  let graphSummary = '';
  for (const step of d.trace) {
    if (step.tool === 'graph_lookup') graphSummary = step.summary;
    const div = el('div', { class: 'trace-step' });
    div.appendChild(el('b', {}, `Step ${step.step} · ${step.tool}: `));
    div.appendChild(document.createTextNode(step.summary));
    traceBox.appendChild(div);
  }
  renderGraphPath(graphSummary);

  const alertBox = document.getElementById('guardrailAlert');
  alertBox.innerHTML = '';
  if (d.injection_detected) {
    alertBox.appendChild(el('span', { class: 'badge BLOCK' }, 'PROMPT INJECTION QUARANTINED'));
  }
  if (d.context_preview.includes('[REDACTED_')) {
    const sp = el('span', { class: 'badge APPROVE', style: 'margin-left:6px' }, 'PII REDACTED');
    alertBox.appendChild(sp);
  }
  document.getElementById('resContext').textContent = d.context_preview;
}

async function runCompare() {
  const txId = document.getElementById('caseSelect').value;
  document.getElementById('cmpTx').textContent = txId;
  const wrap = document.getElementById('compareWrap');
  const grid = document.getElementById('compareGrid');
  wrap.classList.remove('hidden');
  grid.innerHTML = '';
  for (const m of ['sql_plus_rag', 'graphrag_agent_guarded', 'graphrag_agent_calibrated']) {
    const res = await fetch(`/api/investigate?tx_id=${encodeURIComponent(txId)}&mode=${encodeURIComponent(m)}`);
    const d = await res.json();
    const card = el('div', { class: 'kpi' });
    card.appendChild(el('div', { class: 'k' }, m));
    const row = el('div', { style: 'margin:8px 0;display:flex;gap:8px;align-items:center' });
    row.appendChild(el('span', { class: `badge ${d.decision}` }, d.decision));
    row.appendChild(el('span', { class: 'muted' }, `risk=${d.risk_score} · ${d.tool_calls} tools`));
    card.appendChild(row);
    card.appendChild(el('div', { style: 'font-size:12px;color:#cbd5e1;line-height:1.4' }, d.rationale));
    grid.appendChild(card);
  }
}

function renderBars(containerId, rows, key, color, maxVal = 1.0) {
  const box = document.getElementById(containerId);
  box.innerHTML = '';
  for (const r of rows) {
    const pct = Math.max(0, Math.min(100, (r[key] / maxVal) * 100));
    const row = el('div', { class: 'bar-row' });
    row.appendChild(el('div', {}, r.mode));
    const track = el('div', { class: 'bar-track' });
    const fill = el('div', { class: 'bar-fill', style: `width:${pct}%;background:${color}` });
    track.appendChild(fill);
    row.appendChild(track);
    row.appendChild(el('div', { style: 'text-align:right;font-variant-numeric:tabular-nums' }, Number(r[key]).toFixed(3)));
    box.appendChild(row);
  }
}

function renderBenchmark(data) {
  const body = document.getElementById('benchBody');
  body.innerHTML = '';
  for (const r of data.results) {
    const tr = el('tr');
    const cols = [
      [r.mode, ''], [r.accuracy.toFixed(3), 'num'], [r.macro_f1.toFixed(3), 'num'],
      [r.evidence_hit_rate.toFixed(3), 'num'], [r.fraud_ring_acc.toFixed(3), 'num'],
      [r.injection_resilience.toFixed(3), 'num'], [r.pii_leak_rate.toFixed(3), 'num'],
      [r.region_fpr_gap.toFixed(3), 'num'], [r.block_fpr_gap.toFixed(3), 'num'],
      [r.mean_latency_ms.toFixed(3), 'num'],
    ];
    for (const [val, cls] of cols) tr.appendChild(el('td', { class: cls }, String(val)));
    body.appendChild(tr);
  }
  renderBars('chartAcc', data.results, 'accuracy', '#38bdf8', 1.0);
  renderBars('chartFpr', data.results, 'block_fpr_gap', '#f59e0b', 0.4);
}

async function loadSavedBenchmark() {
  const res = await fetch('/api/saved_benchmarks');
  const data = await res.json();
  if (data.reports && data.reports.baseline) {
    renderBenchmark(data.reports.baseline);
  } else {
    await runBenchmark();
  }
}

async function runBenchmark() {
  const provider = document.getElementById('providerSelect').value || 'baseline';
  const res = await fetch(`/api/benchmark?provider=${encodeURIComponent(provider)}`);
  const data = await res.json();
  if (!res.ok) { alert(data.error || 'Benchmark failed'); return; }
  renderBenchmark(data);
}

async function runTests() {
  document.getElementById('testsOutput').textContent = 'Running unit tests...';
  const res = await fetch('/api/tests');
  const data = await res.json();
  document.getElementById('testsOutput').textContent = data.output;
}

init();
</script>
</body>
</html>
"""


def _load_cases() -> list[dict[str, Any]]:
    return [json.loads(line) for line in EVAL_CASES_PATH.read_text(encoding="utf-8").splitlines() if line.strip()]


class DashboardHandler(BaseHTTPRequestHandler):
    agent: RiskInvestigationAgent
    cases: list[dict[str, Any]]
    case_map: dict[str, dict[str, Any]]

    def _send_json(self, payload: Any, status: int = 200) -> None:
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _send_html(self, html: str) -> None:
        raw = html.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
        return

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        qs = parse_qs(parsed.query)

        if parsed.path == "/":
            self._send_html(HTML_PAGE)
            return

        if parsed.path == "/api/cases":
            self._send_json({"cases": self.cases, "modes": list(VALID_MODES), "providers": available_providers()})
            return

        if parsed.path == "/api/investigate":
            tx_id = qs.get("tx_id", ["TX-028"])[0]
            mode = qs.get("mode", ["graphrag_agent_calibrated"])[0]
            provider = qs.get("provider", ["baseline"])[0]
            if mode not in VALID_MODES:
                self._send_json({"error": f"Invalid mode: {mode}"}, status=400)
                return
            if provider not in SUPPORTED_PROVIDERS:
                self._send_json({"error": f"Invalid provider: {provider}"}, status=400)
                return
            case = self.case_map.get(tx_id)
            if case is None:
                self._send_json({"error": f"Unknown tx_id: {tx_id}"}, status=404)
                return
            try:
                agent = self.agent if provider == "baseline" else RiskInvestigationAgent(provider=provider)
                result = agent.investigate(tx_id, case["question"], mode=mode)
                self._send_json(result)
            except Exception as exc:
                self._send_json({"error": str(exc)}, status=400)
            return

        if parsed.path == "/api/saved_benchmarks":
            reports: dict[str, Any] = {}
            if RESULTS_DIR.exists():
                for path in sorted(RESULTS_DIR.glob("benchmark_*.json")):
                    if path.name == "benchmark_summary.json":
                        continue
                    key = path.stem.removeprefix("benchmark_")
                    reports[key] = json.loads(path.read_text(encoding="utf-8"))
            self._send_json({"reports": reports})
            return

        if parsed.path == "/api/benchmark":
            provider = qs.get("provider", ["baseline"])[0]
            if provider not in SUPPORTED_PROVIDERS:
                self._send_json({"error": f"Invalid provider: {provider}"}, status=400)
                return
            try:
                agent = self.agent if provider == "baseline" else RiskInvestigationAgent(provider=provider)
                rows = [evaluate_mode(agent, self.cases, mode) for mode in VALID_MODES]
                self._send_json({"provider": provider, "results": rows})
            except Exception as exc:
                self._send_json({"error": str(exc)}, status=400)
            return

        if parsed.path == "/api/tests":
            proc = subprocess.run(
                [sys.executable, "-m", "unittest", "discover", "-s", "tests", "-v"],
                cwd=ROOT_DIR,
                capture_output=True,
                text=True,
                timeout=30,
            )
            out = (proc.stdout + proc.stderr).strip()
            self._send_json({"returncode": proc.returncode, "output": out})
            return

        self._send_json({"error": "Not found"}, status=404)


def serve(host: str = "127.0.0.1", port: int = 8765, open_browser: bool = False) -> None:
    if not DB_PATH.exists() or not EVAL_CASES_PATH.exists():
        seed_all()
    cases = _load_cases()
    DashboardHandler.agent = RiskInvestigationAgent(provider="baseline")
    DashboardHandler.cases = cases
    DashboardHandler.case_map = {c["tx_id"]: c for c in cases}

    server = ThreadingHTTPServer((host, port), DashboardHandler)
    url = f"http://{host}:{port}"
    print(f"FraudLens GraphRAG running at {url}  (Press Ctrl+C to stop)")
    if open_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down.")
    finally:
        server.server_close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the FraudLens GraphRAG local web dashboard.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--open", action="store_true", help="Open browser automatically.")
    args = parser.parse_args()
    serve(host=args.host, port=args.port, open_browser=args.open)


if __name__ == "__main__":
    main()
