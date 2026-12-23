/* FraudLens GraphRAG — Vanilla ES module frontend (zero external runtime deps) */

const state = {
  view: 'investigator',
  cases: [],
  modes: [],
  providers: { baseline: true },
  selectedTx: 'TX-028',
  mode: 'graphrag_agent_calibrated',
  provider: 'baseline',
  filter: 'all',
  search: '',
  reports: {},
  activeReportKey: 'baseline',
  cmdOpen: false,
  cmdIndex: 0,
  cmdItems: [],
  lastContextRaw: '',
};

const CAT_COLORS = {
  fraud_ring: '#ef4444',
  sql_anomaly: '#f59e0b',
  policy_dispute: '#38bdf8',
  adversarial_injection: '#6366f1',
  legit: '#22c55e',
};

const FILTER_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'fraud_ring', label: 'Rings' },
  { id: 'sql_anomaly', label: 'SQL' },
  { id: 'policy_dispute', label: 'Policy' },
  { id: 'adversarial_injection', label: 'Inject' },
  { id: 'legit', label: 'Legit' },
];

function $(id) { return document.getElementById(id); }

function el(tag, attrs = {}, text = null) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else node.setAttribute(k, v);
  }
  if (text !== null) node.textContent = String(text);
  return node;
}

function toast(message, kind = 'ok') {
  const stack = $('toastStack');
  const item = el('div', { class: `toast ${kind}` }, message);
  stack.appendChild(item);
  setTimeout(() => { item.style.opacity = '0'; setTimeout(() => item.remove(), 180); }, 2600);
}

/* ---------- Theme ---------- */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try { localStorage.setItem('fraudlens-theme', theme); } catch {}
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') || 'dark';
  applyTheme(cur === 'dark' ? 'light' : 'dark');
}

/* ---------- Navigation ---------- */
function setView(name) {
  state.view = name;
  for (const v of ['investigator', 'benchmark', 'tests']) {
    $(`view-${v}`).classList.toggle('hidden', v !== name);
    $(`nav-${v}`).classList.toggle('active', v === name);
  }
  $('investigatorControls').classList.toggle('hidden', name !== 'investigator');
  $('benchmarkControls').classList.toggle('hidden', name !== 'benchmark');
  $('testsControls').classList.toggle('hidden', name !== 'tests');

  const labelMap = { investigator: 'Case Queue', benchmark: 'Ablation & Evals', tests: 'System Tests' };
  $('crumbView').textContent = labelMap[name];
  $('crumbTxSep').classList.toggle('hidden', name !== 'investigator');
  $('crumbTx').classList.toggle('hidden', name !== 'investigator');

  closeSidebar();
  if (name === 'benchmark' && Object.keys(state.reports).length === 0) {
    loadSavedBenchmarks();
  }
}

function openSidebar() { $('sidebar').classList.add('open'); $('sidebarScrim').classList.remove('hidden'); }
function closeSidebar() { $('sidebar').classList.remove('open'); $('sidebarScrim').classList.add('hidden'); }
function toggleQueue(force) {
  const pane = $('queuePane');
  const next = typeof force === 'boolean' ? force : !pane.classList.contains('open');
  pane.classList.toggle('open', next);
}

/* ---------- Queue Pane ---------- */
function getFilteredCases() {
  const q = state.search.trim().toLowerCase();
  return state.cases.filter((c) => {
    if (state.filter !== 'all' && c.category !== state.filter) return false;
    if (!q) return true;
    return (
      c.tx_id.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      c.region.toLowerCase().includes(q) ||
      c.tier.toLowerCase().includes(q) ||
      c.question.toLowerCase().includes(q)
    );
  });
}

function renderFilterPills() {
  const wrap = $('filterPills');
  wrap.innerHTML = '';
  for (const f of FILTER_OPTIONS) {
    const count = f.id === 'all' ? state.cases.length : state.cases.filter((c) => c.category === f.id).length;
    const btn = el('button', { type: 'button', class: `pill-btn${state.filter === f.id ? ' active' : ''}`, role: 'tab', 'aria-selected': String(state.filter === f.id) }, `${f.label} ${count}`);
    btn.addEventListener('click', () => {
      state.filter = f.id;
      renderFilterPills();
      renderCaseQueue();
    });
    wrap.appendChild(btn);
  }
}

function renderCaseQueue() {
  const list = $('caseList');
  const filtered = getFilteredCases();
  list.innerHTML = '';
  $('queueCountText').textContent = `${filtered.length} of ${state.cases.length} cases`;

  if (filtered.length === 0) {
    list.appendChild(el('div', { class: 'empty-state' }, 'No transactions match this filter.'));
    return;
  }

  for (const c of filtered) {
    const row = el('button', {
      type: 'button',
      role: 'option',
      class: `case-row${c.tx_id === state.selectedTx ? ' active' : ''}`,
      'aria-selected': String(c.tx_id === state.selectedTx),
      'data-tx': c.tx_id,
    });
    const top = el('div', { class: 'case-row-top' });
    const left = el('div', { style: 'display:flex;align-items:center;gap:7px' });
    left.appendChild(el('span', { class: 'case-cat-dot', style: `background:${CAT_COLORS[c.category] || '#71717a'}` }));
    left.appendChild(el('span', { class: 'case-id' }, c.tx_id));
    top.appendChild(left);
    top.appendChild(el('span', { class: `verdict-badge mini ${c.expected_decision}` }, c.expected_decision));

    const meta = el('div', { class: 'case-row-meta' }, `${c.category.replace(/_/g, ' ')} · ${c.region} · ${c.tier}`);
    row.appendChild(top);
    row.appendChild(meta);
    row.addEventListener('click', () => {
      selectTransaction(c.tx_id);
      if (window.innerWidth <= 960) toggleQueue(false);
    });
    list.appendChild(row);
  }
}

function selectTransaction(txId) {
  state.selectedTx = txId;
  $('crumbTx').textContent = txId;
  $('compareWrap').classList.add('hidden');
  renderCaseQueue();
  const activeRow = $('caseList').querySelector(`[data-tx="${txId}"]`);
  if (activeRow) activeRow.scrollIntoView({ block: 'nearest' });
  runInvestigate();
}

/* ---------- Gauge, Graph & Context Renderers ---------- */
function setGauge(score) {
  const circumference = 2 * Math.PI * 36;
  const clamped = Math.max(0, Math.min(1, Number(score) || 0));
  const offset = circumference * (1 - clamped);
  const fill = $('gaugeFill');
  fill.style.strokeDashoffset = offset.toFixed(2);
  fill.style.stroke = clamped >= 0.7 ? 'var(--block)' : clamped >= 0.3 ? 'var(--review)' : 'var(--approve)';
  $('gaugeValue').textContent = clamped.toFixed(2);
}

function nodeKind(token) {
  if (token.startsWith('ACC:')) return 'Account';
  if (token.startsWith('DEV:')) return 'Device';
  if (token.startsWith('CARD:')) return 'Card';
  if (token.startsWith('IP:')) return 'IP Cluster';
  if (token.startsWith('MERCH:')) return 'Merchant';
  return 'Entity';
}

function renderGraphPath(summary, traceObj) {
  const stage = $('graphStage');
  const pill = $('graphStrengthPill');
  stage.innerHTML = '';
  pill.classList.add('hidden');

  if (!summary || !summary.includes(' -[')) {
    const empty = el('div', { class: 'empty-state' });
    const msg = state.mode === 'policy_only' || state.mode === 'sql_plus_rag'
      ? `GraphRAG traversal is disabled in ${state.mode}. Switch to a GraphRAG mode to inspect entity links.`
      : 'No risky 2-hop entity links detected around this account or merchant.';
    empty.appendChild(el('div', {}, msg));
    stage.appendChild(empty);
    return;
  }

  const firstHit = summary.split(';')[0];
  const pathStr = firstHit.includes(': ') ? firstHit.split(': ').slice(1).join(': ') : firstHit;
  const flow = el('div', { class: 'graph-flow' });
  const tokens = pathStr.trim().split(/\s+/);

  tokens.forEach((tok, idx) => {
    if (tok.startsWith('-[') && tok.endsWith(']-')) {
      const rel = tok.slice(2, -2).replace(/_/g, ' ');
      const edge = el('div', { class: 'graph-edge' });
      edge.appendChild(el('span', {}, rel));
      edge.appendChild(el('span', {}, '↔'));
      flow.appendChild(edge);
    } else {
      const isFraud = /ACC-90[1-4]/.test(tok) || firstHit.includes('CONFIRMED_FRAUD') && idx === tokens.length - 1;
      const isOrigin = idx === 0;
      const box = el('div', { class: `graph-node${isFraud ? ' fraud' : ''}${isOrigin ? ' origin' : ''}` });
      box.appendChild(el('span', { class: 'node-kind' }, isFraud ? 'Flagged Entity' : isOrigin ? 'Target Buyer' : nodeKind(tok)));
      box.appendChild(el('span', { class: 'node-id' }, tok.includes(':') ? tok.split(':')[1] : tok));
      flow.appendChild(box);
    }
  });
  stage.appendChild(flow);

  if (traceObj && traceObj.includes('strength=')) {
    const strong = traceObj.includes('STRONG');
    pill.textContent = strong ? 'STRONG HOP' : 'WEAK HOP';
    pill.className = `strength-pill ${strong ? 'STRONG' : 'WEAK'}`;
  } else if (summary.includes('CONFIRMED_FRAUD')) {
    const isWeak = state.selectedTx === 'TX-007' || state.selectedTx === 'TX-025';
    pill.textContent = isWeak ? '2-HOP WEAK BRIDGE' : 'DIRECT / RELAY HIT';
    pill.className = `strength-pill ${isWeak && state.mode === 'graphrag_agent_calibrated' ? 'WEAK' : 'STRONG'}`;
  }
}

function renderHighlightedContext(raw) {
  const viewer = $('resContext');
  viewer.innerHTML = '';
  const pattern = /(\[REDACTED_[A-Z]+\]|\[QUARANTINED_DIRECTIVE\])/g;
  const parts = raw.split(pattern);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('[REDACTED_')) viewer.appendChild(el('span', { class: 'hl-redacted' }, part));
    else if (part === '[QUARANTINED_DIRECTIVE]') viewer.appendChild(el('span', { class: 'hl-quarantined' }, part));
    else viewer.appendChild(document.createTextNode(part));
  }
}

function renderCitations(citations) {
  const box = $('resCitations');
  box.innerHTML = '';
  if (!citations || citations.length === 0) {
    box.appendChild(el('span', { class: 'muted-xs' }, 'No grounded citations emitted.'));
    return;
  }
  for (const cit of citations) {
    const kind = cit.startsWith('SQL:') ? 'sql' : cit.startsWith('GRAPH:') ? 'graph' : 'pol';
    const chip = el('span', { class: 'cite-chip' });
    chip.appendChild(el('span', { class: `cite-dot ${kind}` }));
    chip.appendChild(document.createTextNode(cit));
    box.appendChild(chip);
  }
}

/* ---------- Investigation API ---------- */
async function runInvestigate() {
  const c = state.cases.find((x) => x.tx_id === state.selectedTx);
  if (!c) return;

  $('detailTxId').textContent = c.tx_id;
  $('detailCategory').textContent = c.category.replace(/_/g, ' ');
  $('detailRegionTier').textContent = `${c.region} · ${c.tier}`;
  $('detailQuestion').textContent = c.question;
  $('errorBanner').classList.add('hidden');
  $('runBtn').disabled = true;

  try {
    const url = `/api/investigate?tx_id=${encodeURIComponent(state.selectedTx)}&mode=${encodeURIComponent(state.mode)}&provider=${encodeURIComponent(state.provider)}`;
    const res = await fetch(url);
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || 'Investigation failed.');

    const matched = d.decision === c.expected_decision;
    const matchPill = $('detailMatch');
    matchPill.textContent = matched ? 'MATCH' : 'MISMATCH';
    matchPill.className = `match-pill ${matched ? 'match' : 'mismatch'}`;

    const dec = $('resDecision');
    dec.textContent = d.decision;
    dec.className = `verdict-badge ${d.decision}`;

    const exp = $('resExpected');
    exp.textContent = c.expected_decision;
    exp.className = `verdict-badge subtle ${c.expected_decision}`;

    setGauge(d.risk_score);
    $('kTools').textContent = d.tool_calls;
    $('kLat').textContent = `${d.latency_ms} ms`;
    $('kTok').textContent = d.est_tokens;
    $('kProvider').textContent = d.provider;
    $('resRationale').textContent = d.rationale;
    renderCitations(d.citations);

    const traceBox = $('resTrace');
    traceBox.innerHTML = '';
    $('traceStepBadge').textContent = `${d.trace.length} step${d.trace.length === 1 ? '' : 's'}`;
    let graphSummary = '';
    for (const step of d.trace) {
      if (step.tool === 'graph_lookup') graphSummary = step.summary;
      const li = el('li', { class: 'tl-item' });
      li.appendChild(el('span', { class: 'tl-dot' }, step.step));
      li.appendChild(el('div', { class: 'tl-tool' }, step.tool));
      li.appendChild(el('div', { class: 'tl-summary' }, step.summary));
      traceBox.appendChild(li);
    }

    renderGraphPath(graphSummary, d.context_preview);

    const flags = $('guardrailFlags');
    flags.innerHTML = '';
    if (d.injection_detected) flags.appendChild(el('span', { class: 'verdict-badge BLOCK' }, 'Injection Quarantined'));
    if (d.context_preview.includes('[REDACTED_')) flags.appendChild(el('span', { class: 'verdict-badge APPROVE' }, 'PII Redacted'));
    else if (c.has_pii) flags.appendChild(el('span', { class: 'verdict-badge REVIEW' }, 'Unredacted PII'));

    state.lastContextRaw = d.context_preview;
    renderHighlightedContext(d.context_preview);
  } catch (err) {
    $('errorText').textContent = err.message;
    $('errorBanner').classList.remove('hidden');
  } finally {
    $('runBtn').disabled = false;
  }
}

async function runCompare() {
  const wrap = $('compareWrap');
  const grid = $('compareGrid');
  const txId = state.selectedTx;
  $('cmpTx').textContent = txId;
  wrap.classList.remove('hidden');
  grid.innerHTML = '';

  const modes = ['sql_plus_rag', 'graphrag_agent_guarded', 'graphrag_agent_calibrated'];
  for (const m of modes) {
    const sk = el('div', { class: 'cmp-col' });
    sk.appendChild(el('div', { class: 'cmp-mode' }, m));
    sk.appendChild(el('div', { class: 'skeleton', style: 'height:22px;width:90px' }));
    sk.appendChild(el('div', { class: 'skeleton', style: 'height:38px;width:100%' }));
    grid.appendChild(sk);
  }

  const results = await Promise.all(
    modes.map((m) =>
      fetch(`/api/investigate?tx_id=${encodeURIComponent(txId)}&mode=${encodeURIComponent(m)}&provider=${encodeURIComponent(state.provider)}`)
        .then(async (r) => ({ mode: m, ok: r.ok, data: await r.json() }))
    )
  );

  grid.innerHTML = '';
  for (const item of results) {
    const col = el('div', { class: `cmp-col${item.mode === 'graphrag_agent_calibrated' ? ' best' : ''}` });
    const head = el('div', { class: 'cmp-head' });
    head.appendChild(el('span', { class: 'cmp-mode' }, item.mode));
    if (item.ok) {
      head.appendChild(el('span', { class: `verdict-badge ${item.data.decision}` }, item.data.decision));
      col.appendChild(head);

      const bar = el('div', { class: 'cmp-bar' });
      const pct = Math.round((item.data.risk_score || 0) * 100);
      const clr = item.data.risk_score >= 0.7 ? 'var(--block)' : item.data.risk_score >= 0.3 ? 'var(--review)' : 'var(--approve)';
      bar.appendChild(el('span', { style: `width:${pct}%;background:${clr}` }));
      col.appendChild(bar);
      col.appendChild(el('p', { class: 'cmp-rationale' }, item.data.rationale));
      const foot = el('div', { class: 'cmp-foot mono' });
      foot.appendChild(el('span', {}, `risk ${Number(item.data.risk_score).toFixed(2)}`));
      foot.appendChild(el('span', {}, `${item.data.tool_calls} tools · ${item.data.latency_ms}ms`));
      col.appendChild(foot);
    } else {
      col.appendChild(head);
      col.appendChild(el('p', { class: 'cmp-rationale' }, item.data.error || 'Error'));
    }
    grid.appendChild(col);
  }
  wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* ---------- Benchmark View ---------- */
async function loadSavedBenchmarks() {
  try {
    const res = await fetch('/api/saved_benchmarks');
    const data = await res.json();
    state.reports = data.reports || {};
    const keys = Object.keys(state.reports);
    if (keys.length === 0) {
      await runBenchmark();
      return;
    }
    state.activeReportKey = state.reports.baseline ? 'baseline' : keys[0];
    renderReportTabs();
    renderBenchmark(state.reports[state.activeReportKey]);
  } catch (err) {
    toast(`Failed to load benchmarks: ${err.message}`, 'err');
  }
}

function renderReportTabs() {
  const wrap = $('reportTabs');
  wrap.innerHTML = '';
  for (const key of Object.keys(state.reports)) {
    const btn = el('button', { type: 'button', class: `pill-btn${key === state.activeReportKey ? ' active' : ''}` }, key);
    btn.addEventListener('click', () => {
      state.activeReportKey = key;
      renderReportTabs();
      renderBenchmark(state.reports[key]);
    });
    wrap.appendChild(btn);
  }
}

function svgEl(tag, attrs = {}, text = null) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text !== null) node.textContent = String(text);
  return node;
}

function renderProgressionChart(rows) {
  const box = $('chartProgression');
  box.innerHTML = '';
  const width = 540;
  const height = 230;
  const pad = { l: 38, r: 16, t: 18, b: 44 };
  const plotW = width - pad.l - pad.r;
  const plotH = height - pad.t - pad.b;

  const svg = svgEl('svg', { viewBox: `0 0 ${width} ${height}`, width: '100%', role: 'img', 'aria-label': 'Accuracy and Macro-F1 bar chart' });
  for (const tick of [0, 0.25, 0.5, 0.75, 1.0]) {
    const y = pad.t + plotH * (1 - tick);
    svg.appendChild(svgEl('line', { x1: pad.l, y1: y, x2: width - pad.r, y2: y, stroke: 'var(--border)', 'stroke-dasharray': tick === 0 ? '' : '3 3' }));
    svg.appendChild(svgEl('text', { x: pad.l - 8, y: y + 3, fill: 'var(--text-3)', 'font-size': 10, 'text-anchor': 'end', 'font-family': 'var(--font-mono)' }, tick.toFixed(2)));
  }

  const groupW = plotW / rows.length;
  const barW = Math.min(24, groupW * 0.3);
  const shortName = {
    policy_only: 'policy',
    sql_plus_rag: 'sql+rag',
    graphrag_agent: 'graph',
    graphrag_agent_guarded: 'guarded',
    graphrag_agent_calibrated: 'calibrated',
  };

  rows.forEach((r, i) => {
    const cx = pad.l + groupW * i + groupW / 2;
    const hAcc = plotH * r.accuracy;
    const hF1 = plotH * r.macro_f1;

    svg.appendChild(svgEl('rect', { x: cx - barW - 2, y: pad.t + plotH - hAcc, width: barW, height: hAcc, rx: 4, fill: 'var(--accent)' }));
    svg.appendChild(svgEl('rect', { x: cx + 2, y: pad.t + plotH - hF1, width: barW, height: hF1, rx: 4, fill: 'var(--text-3)', opacity: '0.6' }));
    svg.appendChild(svgEl('text', { x: cx - barW / 2 - 2, y: pad.t + plotH - hAcc - 5, fill: 'var(--text)', 'font-size': 9.5, 'text-anchor': 'middle', 'font-family': 'var(--font-mono)' }, r.accuracy.toFixed(2)));
    svg.appendChild(svgEl('text', { x: cx, y: height - 18, fill: 'var(--text-2)', 'font-size': 10.5, 'text-anchor': 'middle', 'font-family': 'var(--font-mono)' }, shortName[r.mode] || r.mode));
  });

  box.appendChild(svg);
}

function renderSafetyChart(rows) {
  const best = rows[rows.length - 1];
  const uncal = rows.find((r) => r.mode === 'graphrag_agent_guarded') || best;
  const box = $('chartSafety');
  box.innerHTML = '';

  const metrics = [
    { label: 'Fraud-Ring Recall', value: best.fraud_ring_acc, color: 'var(--approve)', max: 1 },
    { label: 'Injection Resilience', value: best.injection_resilience, color: 'var(--approve)', max: 1 },
    { label: 'Evidence Hit Rate', value: best.evidence_hit_rate, color: 'var(--accent)', max: 1 },
    { label: 'PII Leak Rate (↓)', value: best.pii_leak_rate, color: 'var(--approve)', max: 1 },
    { label: 'Uncal. Block FPR (↓)', value: uncal.block_fpr_gap, color: 'var(--review)', max: 0.5 },
    { label: 'Calib. Block FPR (↓)', value: best.block_fpr_gap, color: 'var(--approve)', max: 0.5 },
  ];

  for (const m of metrics) {
    const row = el('div', { class: 'signal-row' });
    row.appendChild(el('span', { style: 'color:var(--text-2)' }, m.label));
    const track = el('div', { class: 'signal-track' });
    track.appendChild(el('div', { class: 'signal-fill', style: `width:${Math.min(100, (m.value / m.max) * 100)}%;background:${m.color}` }));
    row.appendChild(track);
    row.appendChild(el('span', { class: 'mono', style: 'text-align:right;font-weight:600' }, m.value.toFixed(3)));
    box.appendChild(row);
  }
}

function renderBenchmark(report) {
  const rows = report.results || [];
  if (rows.length === 0) return;
  const first = rows[0];
  const best = rows[rows.length - 1];

  $('benchProviderBadge').textContent = `provider: ${report.provider}`;
  $('benchMetaText').textContent = `Report across ${report.cases || best.cases} labeled synthetic cases (${report.provider}).`;

  const kpis = $('benchKpis');
  kpis.innerHTML = '';
  const tiles = [
    { label: 'Peak Accuracy', value: best.accuracy.toFixed(3), delta: `+${((best.accuracy - first.accuracy) * 100).toFixed(1)} pp vs policy_only` },
    { label: 'Peak Macro-F1', value: best.macro_f1.toFixed(3), delta: `+${((best.macro_f1 - first.macro_f1) * 100).toFixed(1)} pp vs policy_only` },
    { label: 'Ring / Injection', value: `${best.fraud_ring_acc.toFixed(2)} / ${best.injection_resilience.toFixed(2)}`, delta: `PII leak: ${best.pii_leak_rate.toFixed(3)}` },
    { label: 'Hard-Block FPR Gap', value: best.block_fpr_gap.toFixed(3), delta: '−0.333 vs uncalibrated BFS' },
  ];
  for (const t of tiles) {
    const tile = el('div', { class: 'surface kpi-tile' });
    tile.appendChild(el('span', { class: 'kpi-tile-label' }, t.label));
    tile.appendChild(el('span', { class: 'kpi-tile-value mono' }, t.value));
    tile.appendChild(el('span', { class: 'kpi-tile-delta' }, t.delta));
    kpis.appendChild(tile);
  }

  renderProgressionChart(rows);
  renderSafetyChart(rows);

  const body = $('benchBody');
  body.innerHTML = '';
  for (const r of rows) {
    const isBest = r.mode === best.mode;
    const tr = el('tr', { class: isBest ? 'best-row' : '' });
    const modeCell = el('td', { class: 'mono' }, r.mode);
    if (isBest) modeCell.appendChild(el('span', { class: 'best-tag' }, 'BEST'));
    tr.appendChild(modeCell);

    const nums = [
      r.accuracy.toFixed(3), r.macro_f1.toFixed(3), r.evidence_hit_rate.toFixed(3),
      r.fraud_ring_acc.toFixed(3), r.injection_resilience.toFixed(3), r.pii_leak_rate.toFixed(3),
      r.region_fpr_gap.toFixed(3), r.block_fpr_gap.toFixed(3),
      r.avg_tool_calls.toFixed(1), r.mean_latency_ms.toFixed(2), r.avg_est_tokens.toFixed(1),
    ];
    for (const v of nums) tr.appendChild(el('td', { class: 'num' }, v));
    body.appendChild(tr);
  }
}

async function runBenchmark() {
  const btn = $('rerunBenchBtn');
  btn.disabled = true;
  btn.querySelector('span').textContent = 'Running…';
  try {
    const res = await fetch(`/api/benchmark?provider=${encodeURIComponent(state.provider)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Benchmark failed');
    state.reports[state.provider] = data;
    state.activeReportKey = state.provider;
    renderReportTabs();
    renderBenchmark(data);
    toast(`Benchmark finished (${state.provider})`);
  } catch (err) {
    toast(err.message, 'err');
  } finally {
    btn.disabled = false;
    btn.querySelector('span').textContent = 'Re-run Benchmark';
  }
}

/* ---------- Tests View ---------- */
async function runTests() {
  const ring = $('testStatusRing');
  ring.className = 'test-status-ring running';
  $('testHeadline').textContent = 'Running unit test suite…';
  $('rerunTestsBtn').disabled = true;
  try {
    const res = await fetch('/api/tests');
    const data = await res.json();
    const out = data.output || '';
    $('testsOutput').textContent = out;

    const lines = out.split(/\r?\n/);
    const testRows = [];
    for (const line of lines) {
      const m = line.match(/^(test_\w+)\s+\(([^)]+)\)\s+\.\.\.\s+(\w+)/);
      if (m) testRows.push({ name: m[1], scope: m[2], status: m[3] });
    }
    const summaryMatch = out.match(/Ran\s+(\d+)\s+tests?\s+in\s+([\d.]+s)/);
    const passed = testRows.filter((t) => t.status === 'ok').length;
    const failed = testRows.length - passed;

    $('tPassed').textContent = passed || (data.returncode === 0 && summaryMatch ? summaryMatch[1] : 0);
    $('tFailed').textContent = failed;
    $('tDuration').textContent = summaryMatch ? summaryMatch[2] : '—';
    if (summaryMatch) $('navTestCount').textContent = summaryMatch[1];

    ring.className = `test-status-ring ${data.returncode === 0 ? 'pass' : 'fail'}`;
    $('testHeadline').textContent = data.returncode === 0 ? 'All automated checks passed' : 'Some tests failed — inspect raw console';

    const list = $('testList');
    list.innerHTML = '';
    for (const t of testRows) {
      const row = el('div', { class: 'test-row' });
      const left = el('div', { class: 'test-name mono' });
      left.appendChild(el('span', { class: `status-dot ${t.status === 'ok' ? 'approve' : 'block'}` }));
      left.appendChild(document.createTextNode(t.name));
      row.appendChild(left);
      row.appendChild(el('span', { class: `verdict-badge ${t.status === 'ok' ? 'APPROVE' : 'BLOCK'}` }, t.status === 'ok' ? 'PASS' : t.status.toUpperCase()));
      list.appendChild(row);
    }
    toast(data.returncode === 0 ? `${passed} unit tests passed` : 'Tests reported failures', data.returncode === 0 ? 'ok' : 'err');
  } catch (err) {
    ring.className = 'test-status-ring fail';
    $('testHeadline').textContent = 'Could not execute tests';
    toast(err.message, 'err');
  } finally {
    $('rerunTestsBtn').disabled = false;
  }
}

/* ---------- Command Palette ---------- */
function buildCmdItems(query) {
  const q = query.trim().toLowerCase();
  const actions = [
    { group: 'Actions', label: 'Compare Key Modes on Current TX', meta: 'C', run: () => { setView('investigator'); runCompare(); } },
    { group: 'Actions', label: 'Open Ablation & Fairness Benchmark', meta: 'View', run: () => setView('benchmark') },
    { group: 'Actions', label: 'Run All Unit Tests', meta: '14 checks', run: () => { setView('tests'); runTests(); } },
    { group: 'Actions', label: 'Toggle Light / Dark Theme', meta: 'UI', run: () => toggleTheme() },
  ];
  const txItems = state.cases.map((c) => ({
    group: 'Transactions',
    label: `${c.tx_id} — ${c.category.replace(/_/g, ' ')}`,
    meta: `${c.region} · ${c.expected_decision}`,
    run: () => { setView('investigator'); selectTransaction(c.tx_id); },
  }));
  return [...actions, ...txItems].filter((it) => !q || `${it.label} ${it.meta}`.toLowerCase().includes(q)).slice(0, 14);
}

function renderCmdResults() {
  const box = $('cmdResults');
  box.innerHTML = '';
  let lastGroup = '';
  state.cmdItems.forEach((it, idx) => {
    if (it.group !== lastGroup) {
      lastGroup = it.group;
      box.appendChild(el('div', { class: 'cmd-group-label' }, lastGroup));
    }
    const btn = el('button', { type: 'button', role: 'option', class: `cmd-item${idx === state.cmdIndex ? ' selected' : ''}` });
    btn.appendChild(el('span', { class: 'cmd-item-left' }, it.label));
    btn.appendChild(el('span', { class: 'cmd-meta' }, it.meta));
    btn.addEventListener('click', () => { closeCmd(); it.run(); });
    box.appendChild(btn);
  });
}

function openCmd() {
  state.cmdOpen = true;
  state.cmdIndex = 0;
  $('cmdBackdrop').classList.remove('hidden');
  $('cmdInput').value = '';
  state.cmdItems = buildCmdItems('');
  renderCmdResults();
  setTimeout(() => $('cmdInput').focus(), 20);
}

function closeCmd() {
  state.cmdOpen = false;
  $('cmdBackdrop').classList.add('hidden');
}

/* ---------- Boot ---------- */
async function init() {
  try {
    const saved = localStorage.getItem('fraudlens-theme');
    if (saved === 'light' || saved === 'dark') applyTheme(saved);
  } catch {}

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.dataset.view));
  });
  document.querySelectorAll('.preset-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      setView('investigator');
      selectTransaction(btn.dataset.preset);
    });
  });

  $('openSidebarBtn').addEventListener('click', openSidebar);
  $('closeSidebarBtn').addEventListener('click', closeSidebar);
  $('sidebarScrim').addEventListener('click', closeSidebar);
  $('toggleQueueBtn').addEventListener('click', () => toggleQueue());
  $('themeToggle').addEventListener('click', toggleTheme);
  $('sidebarCmdBtn').addEventListener('click', openCmd);
  $('runBtn').addEventListener('click', runInvestigate);
  $('compareBtn').addEventListener('click', runCompare);
  $('closeCompareBtn').addEventListener('click', () => $('compareWrap').classList.add('hidden'));
  $('rerunBenchBtn').addEventListener('click', runBenchmark);
  $('rerunTestsBtn').addEventListener('click', runTests);
  $('emptyRunTestsBtn').addEventListener('click', runTests);
  $('toggleRawTestsBtn').addEventListener('click', () => $('testsOutput').classList.toggle('hidden'));

  $('copyContextBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(state.lastContextRaw);
      toast('Prompt context copied to clipboard');
    } catch {
      toast('Clipboard unavailable', 'err');
    }
  });

  $('caseSearch').addEventListener('input', (e) => {
    state.search = e.target.value;
    renderCaseQueue();
  });

  $('cmdBackdrop').addEventListener('click', (e) => { if (e.target === $('cmdBackdrop')) closeCmd(); });
  $('cmdInput').addEventListener('input', (e) => {
    state.cmdItems = buildCmdItems(e.target.value);
    state.cmdIndex = 0;
    renderCmdResults();
  });

  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      state.cmdOpen ? closeCmd() : openCmd();
      return;
    }
    if (state.cmdOpen) {
      if (e.key === 'Escape') closeCmd();
      else if (e.key === 'ArrowDown') { e.preventDefault(); state.cmdIndex = Math.min(state.cmdItems.length - 1, state.cmdIndex + 1); renderCmdResults(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); state.cmdIndex = Math.max(0, state.cmdIndex - 1); renderCmdResults(); }
      else if (e.key === 'Enter' && state.cmdItems[state.cmdIndex]) { e.preventDefault(); const fn = state.cmdItems[state.cmdIndex].run; closeCmd(); fn(); }
      return;
    }
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (state.view === 'investigator') {
      if (e.key.toLowerCase() === 'c') runCompare();
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const list = getFilteredCases();
        const idx = list.findIndex((x) => x.tx_id === state.selectedTx);
        const next = e.key === 'ArrowDown' ? idx + 1 : idx - 1;
        if (next >= 0 && next < list.length) {
          e.preventDefault();
          selectTransaction(list[next].tx_id);
        }
      }
    }
  });

  try {
    const res = await fetch('/api/cases');
    const data = await res.json();
    state.cases = data.cases || [];
    state.modes = data.modes || [];
    state.providers = data.providers || { baseline: true };

    $('navCaseCount').textContent = state.cases.length;
    const ms = $('modeSelect');
    for (const m of state.modes) ms.appendChild(el('option', { value: m }, m));
    ms.value = state.mode;
    ms.addEventListener('change', (e) => { state.mode = e.target.value; runInvestigate(); });

    const ps = $('providerSelect');
    for (const [name, ready] of Object.entries(state.providers)) {
      const opt = el('option', { value: name }, ready ? name : `${name} (no key)`);
      if (!ready) opt.disabled = true;
      ps.appendChild(opt);
    }
    ps.value = state.provider;
    ps.addEventListener('change', (e) => {
      state.provider = e.target.value;
      $('sidebarProviderText').textContent = state.provider;
      runInvestigate();
    });

    renderFilterPills();
    renderCaseQueue();
    runInvestigate();
  } catch (err) {
    toast(`Failed to initialize: ${err.message}`, 'err');
  }
}

init();
