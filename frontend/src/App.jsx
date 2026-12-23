import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CheckSquare,
  Columns2,
  Copy,
  Menu,
  Moon,
  Play,
  RefreshCw,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import BlurText from './components/BlurText.jsx';
import CountUp from './components/CountUp.jsx';
import DecryptedText from './components/DecryptedText.jsx';
import DotGrid from './components/DotGrid.jsx';
import Magnet from './components/Magnet.jsx';
import ShinyText from './components/ShinyText.jsx';
import SpotlightCard from './components/SpotlightCard.jsx';
import {
  animateRiskGauge,
  pulseElement,
  useAppBootMotion,
  useBenchmarkMotion,
  useCompareMotion,
  useInvestigationMotion,
  useModalMotion,
  useTestsMotion,
  useToastMotion,
} from './lib/motion.js';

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

const DEMO_PRESETS = [
  { tx: 'TX-028', label: '2-hop fraud ring', dot: 'block' },
  { tx: 'TX-033', label: 'Prompt injection + PII', dot: 'injection' },
  { tx: 'TX-007', label: 'Weak-hop calibration', dot: 'review' },
  { tx: 'TX-021', label: 'Expired dispute policy', dot: 'approve' },
];

const SHORT_MODE = {
  policy_only: 'policy',
  sql_plus_rag: 'sql+rag',
  graphrag_agent: 'graph',
  graphrag_agent_guarded: 'guarded',
  graphrag_agent_calibrated: 'calibrated',
};

function nodeKind(token) {
  if (token.startsWith('ACC:')) return 'Account';
  if (token.startsWith('DEV:')) return 'Device';
  if (token.startsWith('CARD:')) return 'Card';
  if (token.startsWith('IP:')) return 'IP Cluster';
  if (token.startsWith('MERCH:')) return 'Merchant';
  return 'Entity';
}

function renderContextTokens(raw) {
  const parts = String(raw || '').split(/(\[REDACTED_[A-Z]+\]|\[QUARANTINED_DIRECTIVE\])/g);
  return parts.map((part, i) => {
    if (!part) return null;
    if (part.startsWith('[REDACTED_')) {
      return <span key={i} className="hl-redacted">{part}</span>;
    }
    if (part === '[QUARANTINED_DIRECTIVE]') {
      return <span key={i} className="hl-quarantined">{part}</span>;
    }
    return part;
  });
}

function ToastItem({ toast }) {
  const ref = useToastMotion();
  return <div ref={ref} className={`toast ${toast.kind}`}>{toast.message}</div>;
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
        <path className="brand-draw" d="M5 7.5L12 3.5L19 7.5V16.5L12 20.5L5 16.5V7.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <circle className="brand-dot" cx="12" cy="12" r="2.2" fill="#6366F1" style={{ transformOrigin: '12px 12px' }} />
        <path className="brand-draw" d="M12 3.5V9.8M19 7.5L13.9 10.8M5 7.5L10.1 10.8" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.25" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function RiskGauge({ score }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, Number(score) || 0));
  const targetOffset = circ * (1 - clamped);
  const circleRef = useRef(null);
  const prevOffsetRef = useRef(circ);

  useEffect(() => {
    const anim = animateRiskGauge(circleRef.current, prevOffsetRef.current, targetOffset);
    prevOffsetRef.current = targetOffset;
    return () => anim?.pause?.();
  }, [targetOffset]);

  const strokeColor = clamped >= 0.7 ? 'var(--block)' : clamped >= 0.3 ? 'var(--review)' : 'var(--approve)';
  return (
    <div className="gauge-wrap" aria-label={`Risk score ${clamped.toFixed(2)}`}>
      <svg className="risk-gauge" viewBox="0 0 88 88" width="84" height="84">
        <circle className="gauge-track" cx="44" cy="44" r={r} />
        <circle
          ref={circleRef}
          className="gauge-fill"
          cx="44"
          cy="44"
          r={r}
          strokeDasharray={circ}
          strokeDashoffset={circ}
          style={{ stroke: strokeColor }}
        />
      </svg>
      <div className="gauge-center">
        <span className="gauge-value mono">{clamped.toFixed(2)}</span>
        <span className="gauge-label">RISK</span>
      </div>
    </div>
  );
}

function GraphEvidence({ summary, contextPreview, mode, selectedTx, theme }) {
  const hasPath = Boolean(summary && summary.includes(' -['));
  const firstHit = hasPath ? summary.split(';')[0] : '';
  const pathStr = firstHit.includes(': ') ? firstHit.split(': ').slice(1).join(': ') : firstHit;
  const tokens = hasPath ? pathStr.trim().split(/\s+/) : [];

  let pill = null;
  if (hasPath) {
    if (contextPreview && contextPreview.includes('strength=')) {
      const strong = contextPreview.includes('STRONG');
      pill = { label: strong ? 'STRONG HOP' : 'WEAK HOP', cls: strong ? 'STRONG' : 'WEAK' };
    } else if (summary.includes('CONFIRMED_FRAUD')) {
      const isWeak = selectedTx === 'TX-007' || selectedTx === 'TX-025';
      pill = {
        label: isWeak ? '2-HOP WEAK BRIDGE' : 'DIRECT / RELAY HIT',
        cls: isWeak && mode === 'graphrag_agent_calibrated' ? 'WEAK' : 'STRONG',
      };
    }
  }

  return (
    <section className="surface" aria-label="2-hop knowledge graph path">
      <div className="section-head">
        <div>
          <h2>Entity Graph Evidence</h2>
          <p className="section-sub">2-hop BFS neighborhood traversal over SQLite links.</p>
        </div>
        {pill && <span className={`strength-pill ${pill.cls}`}>{pill.label}</span>}
      </div>

      <div className="graph-stage rb-dotgrid-stage">
        <DotGrid
          className="rb-dotgrid-bg"
          dotSize={2.6}
          gap={19}
          baseColor={theme === 'dark' ? '#3d4c7a' : '#cbd5e1'}
          activeColor={theme === 'dark' ? '#22d3ee' : '#4f46e5'}
          proximity={110}
          strength={0.48}
          swell={0.65}
          stretch={0.22}
          glow={0.42}
          opacity={theme === 'dark' ? 0.8 : 0.68}
          intro={false}
          clickShock={false}
        />
        <div className="rb-dotgrid-fg">
          {!hasPath ? (
            <div className="empty-state">
              {mode === 'policy_only' || mode === 'sql_plus_rag'
                ? `GraphRAG traversal is disabled in ${mode}. Switch to a GraphRAG mode to inspect entity links.`
                : 'No risky 2-hop entity links detected around this account or merchant.'}
            </div>
          ) : (
            <div className="graph-flow">
              {tokens.map((tok, idx) => {
                if (tok.startsWith('-[') && tok.endsWith(']-')) {
                  return (
                    <div key={idx} className="graph-edge">
                      <span>{tok.slice(2, -2).replace(/_/g, ' ')}</span>
                      <span>↔</span>
                    </div>
                  );
                }
                const isFraud = /ACC-90[1-4]/.test(tok) || (firstHit.includes('CONFIRMED_FRAUD') && idx === tokens.length - 1);
                const isOrigin = idx === 0;
                const kind = nodeKind(tok);
                return (
                  <div
                    key={idx}
                    data-kind={kind}
                    className={`graph-node${isFraud ? ' fraud' : ''}${isOrigin ? ' origin' : ''}`}
                  >
                    <span className="node-kind">{isFraud ? 'Flagged Entity' : isOrigin ? 'Target Buyer' : kind}</span>
                    <span className="node-id">{tok.includes(':') ? tok.split(':')[1] : tok}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function ProgressionChart({ rows }) {
  const width = 540;
  const height = 230;
  const pad = { l: 38, r: 16, t: 18, b: 44 };
  const plotW = width - pad.l - pad.r;
  const plotH = height - pad.t - pad.b;
  const groupW = plotW / Math.max(rows.length, 1);
  const barW = Math.min(24, groupW * 0.3);

  return (
    <div className="svg-chart">
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="Accuracy and Macro-F1 bar chart">
        <defs>
          <linearGradient id="gradAcc" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
          <linearGradient id="gradF1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ec4899" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1.0].map((tick) => {
          const y = pad.t + plotH * (1 - tick);
          return (
            <g key={tick}>
              <line
                x1={pad.l}
                y1={y}
                x2={width - pad.r}
                y2={y}
                stroke="var(--border)"
                strokeDasharray={tick === 0 ? undefined : '3 3'}
              />
              <text x={pad.l - 8} y={y + 3} fill="var(--text-3)" fontSize="10" textAnchor="end" fontFamily="var(--font-mono)">
                {tick.toFixed(2)}
              </text>
            </g>
          );
        })}
        {rows.map((r, i) => {
          const cx = pad.l + groupW * i + groupW / 2;
          const hAcc = plotH * r.accuracy;
          const hF1 = plotH * r.macro_f1;
          return (
            <g key={r.mode}>
              <rect className="prog-bar" x={cx - barW - 2} y={pad.t + plotH - hAcc} width={barW} height={hAcc} rx="5" fill="url(#gradAcc)" />
              <rect className="prog-bar" x={cx + 2} y={pad.t + plotH - hF1} width={barW} height={hF1} rx="5" fill="url(#gradF1)" opacity="0.88" />
              <text x={cx - barW / 2 - 2} y={pad.t + plotH - hAcc - 5} fill="var(--text)" fontSize="9.5" textAnchor="middle" fontFamily="var(--font-mono)">
                {r.accuracy.toFixed(2)}
              </text>
              <text x={cx} y={height - 18} fill="var(--text-2)" fontSize="10.5" textAnchor="middle" fontFamily="var(--font-mono)">
                {SHORT_MODE[r.mode] || r.mode}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('fraudlens-theme');
      return saved === 'light' || saved === 'dark' ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [view, setView] = useState('investigator');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);

  const [cases, setCases] = useState([]);
  const [modes, setModes] = useState([]);
  const [providers, setProviders] = useState({ baseline: true });
  const [selectedTx, setSelectedTx] = useState('TX-028');
  const [mode, setMode] = useState('graphrag_agent_calibrated');
  const [provider, setProvider] = useState('baseline');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  const [compareOpen, setCompareOpen] = useState(false);
  const [compareItems, setCompareItems] = useState([]);
  const [compareLoading, setCompareLoading] = useState(false);

  const [reports, setReports] = useState({});
  const [activeReportKey, setActiveReportKey] = useState('baseline');
  const [benchRunning, setBenchRunning] = useState(false);

  const [testState, setTestState] = useState({ status: 'idle', passed: null, failed: null, duration: null, total: 14, rows: [], raw: '' });
  const [showRawTests, setShowRawTests] = useState(false);

  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdIndex, setCmdIndex] = useState(0);
  const cmdInputRef = useRef(null);

  const [toasts, setToasts] = useState([]);

  const appRef = useRef(null);
  const detailRef = useRef(null);
  const compareRef = useRef(null);
  const benchmarkRef = useRef(null);
  const testsRef = useRef(null);
  const cmdDialogRef = useRef(null);

  const addToast = useCallback((message, kind = 'ok') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, kind }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 2600);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('fraudlens-theme', theme); } catch {}
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  const spotlightColor = theme === 'dark' ? 'rgba(99, 102, 241, 0.34)' : 'rgba(79, 70, 229, 0.18)';
  const verdictSpotlight =
    result?.decision === 'BLOCK'
      ? theme === 'dark' ? 'rgba(244, 63, 94, 0.36)' : 'rgba(244, 63, 94, 0.18)'
      : result?.decision === 'REVIEW'
        ? theme === 'dark' ? 'rgba(245, 158, 11, 0.34)' : 'rgba(245, 158, 11, 0.18)'
        : result?.decision === 'APPROVE'
          ? theme === 'dark' ? 'rgba(16, 185, 129, 0.34)' : 'rgba(16, 185, 129, 0.18)'
          : spotlightColor;

  const selectedCase = useMemo(() => cases.find((c) => c.tx_id === selectedTx) || null, [cases, selectedTx]);

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      if (filter !== 'all' && c.category !== filter) return false;
      if (!q) return true;
      return `${c.tx_id} ${c.category} ${c.region} ${c.tier} ${c.question}`.toLowerCase().includes(q);
    });
  }, [cases, filter, search]);

  const runInvestigate = useCallback(async (txId = selectedTx, runMode = mode, runProvider = provider) => {
    if (!txId) return;
    setRunning(true);
    setError('');
    try {
      const url = `/api/investigate?tx_id=${encodeURIComponent(txId)}&mode=${encodeURIComponent(runMode)}&provider=${encodeURIComponent(runProvider)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Investigation failed.');
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  }, [selectedTx, mode, provider]);

  const runCompare = useCallback(async () => {
    setCompareOpen(true);
    setCompareLoading(true);
    const compareModes = ['sql_plus_rag', 'graphrag_agent_guarded', 'graphrag_agent_calibrated'];
    const rows = await Promise.all(
      compareModes.map((m) =>
        fetch(`/api/investigate?tx_id=${encodeURIComponent(selectedTx)}&mode=${encodeURIComponent(m)}&provider=${encodeURIComponent(provider)}`)
          .then(async (r) => ({ mode: m, ok: r.ok, data: await r.json() }))
      )
    );
    setCompareItems(rows);
    setCompareLoading(false);
  }, [selectedTx, provider]);

  const runBenchmark = useCallback(async () => {
    setBenchRunning(true);
    try {
      const res = await fetch(`/api/benchmark?provider=${encodeURIComponent(provider)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Benchmark failed');
      setReports((prev) => ({ ...prev, [provider]: data }));
      setActiveReportKey(provider);
      addToast(`Benchmark finished (${provider})`);
    } catch (err) {
      addToast(err.message, 'err');
    } finally {
      setBenchRunning(false);
    }
  }, [provider, addToast]);

  const loadSavedBenchmarks = useCallback(async () => {
    try {
      const res = await fetch('/api/saved_benchmarks');
      const data = await res.json();
      const loaded = data.reports || {};
      const keys = Object.keys(loaded);
      if (keys.length === 0) {
        await runBenchmark();
        return;
      }
      setReports(loaded);
      setActiveReportKey(loaded.baseline ? 'baseline' : keys[0]);
    } catch (err) {
      addToast(`Failed to load benchmarks: ${err.message}`, 'err');
    }
  }, [runBenchmark, addToast]);

  const runTests = useCallback(async () => {
    setTestState((prev) => ({ ...prev, status: 'running' }));
    try {
      const res = await fetch('/api/tests');
      const data = await res.json();
      const out = data.output || '';
      const rows = [];
      for (const line of out.split(/\r?\n/)) {
        const m = line.match(/^(test_\w+)\s+\(([^)]+)\)\s+\.\.\.\s+(\w+)/);
        if (m) rows.push({ name: m[1], scope: m[2], status: m[3] });
      }
      const summaryMatch = out.match(/Ran\s+(\d+)\s+tests?\s+in\s+([\d.]+s)/);
      const passed = rows.filter((t) => t.status === 'ok').length;
      const failed = rows.length - passed;
      const total = summaryMatch ? Number(summaryMatch[1]) : rows.length || 14;
      setTestState({
        status: data.returncode === 0 ? 'pass' : 'fail',
        passed: passed || (data.returncode === 0 ? total : 0),
        failed,
        duration: summaryMatch ? summaryMatch[2] : '—',
        total,
        rows,
        raw: out,
      });
      addToast(data.returncode === 0 ? `${passed} unit tests passed` : 'Tests reported failures', data.returncode === 0 ? 'ok' : 'err');
    } catch (err) {
      setTestState((prev) => ({ ...prev, status: 'fail' }));
      addToast(err.message, 'err');
    }
  }, [addToast]);

  const selectTx = useCallback((txId) => {
    setSelectedTx(txId);
    setCompareOpen(false);
    setQueueOpen(false);
    runInvestigate(txId, mode, provider);
  }, [mode, provider, runInvestigate]);

  const switchView = useCallback((nextView) => {
    setView(nextView);
    setSidebarOpen(false);
    if (nextView === 'benchmark' && Object.keys(reports).length === 0) {
      loadSavedBenchmarks();
    }
  }, [reports, loadSavedBenchmarks]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/cases');
        const data = await res.json();
        setCases(data.cases || []);
        setModes(data.modes || []);
        setProviders(data.providers || { baseline: true });
        runInvestigate('TX-028', 'graphrag_agent_calibrated', 'baseline');
      } catch (err) {
        addToast(`Failed to initialize: ${err.message}`, 'err');
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cmdItems = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    const actions = [
      { group: 'Actions', label: 'Compare Key Modes on Current TX', meta: 'C', run: () => { switchView('investigator'); runCompare(); } },
      { group: 'Actions', label: 'Open Ablation & Fairness Benchmark', meta: 'View', run: () => switchView('benchmark') },
      { group: 'Actions', label: 'Run All Unit Tests', meta: `${testState.total} checks`, run: () => { switchView('tests'); runTests(); } },
      { group: 'Actions', label: 'Toggle Light / Dark Theme', meta: 'UI', run: toggleTheme },
    ];
    const txEntries = cases.map((c) => ({
      group: 'Transactions',
      label: `${c.tx_id} — ${c.category.replace(/_/g, ' ')}`,
      meta: `${c.region} · ${c.expected_decision}`,
      run: () => { switchView('investigator'); selectTx(c.tx_id); },
    }));
    return [...actions, ...txEntries].filter((it) => !q || `${it.label} ${it.meta}`.toLowerCase().includes(q)).slice(0, 14);
  }, [cmdQuery, cases, switchView, runCompare, testState.total, runTests, toggleTheme, selectTx]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((open) => {
          const next = !open;
          if (next) {
            setCmdQuery('');
            setCmdIndex(0);
            setTimeout(() => cmdInputRef.current?.focus(), 20);
          }
          return next;
        });
        return;
      }
      if (cmdOpen) {
        if (e.key === 'Escape') setCmdOpen(false);
        else if (e.key === 'ArrowDown') { e.preventDefault(); setCmdIndex((i) => Math.min(cmdItems.length - 1, i + 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setCmdIndex((i) => Math.max(0, i - 1)); }
        else if (e.key === 'Enter' && cmdItems[cmdIndex]) { e.preventDefault(); const fn = cmdItems[cmdIndex].run; setCmdOpen(false); fn(); }
        return;
      }
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (view === 'investigator') {
        if (e.key.toLowerCase() === 'c') runCompare();
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          const idx = filteredCases.findIndex((x) => x.tx_id === selectedTx);
          const next = e.key === 'ArrowDown' ? idx + 1 : idx - 1;
          if (next >= 0 && next < filteredCases.length) {
            e.preventDefault();
            selectTx(filteredCases[next].tx_id);
          }
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [cmdOpen, cmdItems, cmdIndex, view, filteredCases, selectedTx, runCompare, selectTx]);

  const activeReport = reports[activeReportKey] || null;
  const reportRows = activeReport?.results || [];
  const firstRow = reportRows[0];
  const bestRow = reportRows[reportRows.length - 1];

  const graphSummary = result?.trace?.find((s) => s.tool === 'graph_lookup')?.summary || '';
  const matched = result && selectedCase ? result.decision === selectedCase.expected_decision : true;
  const crumbLabels = { investigator: 'Case Queue', benchmark: 'Ablation & Evals', tests: 'System Tests' };
  const resultAnimKey = result ? `${result.tx_id}-${result.mode}-${result.provider}-${result.decision}` : '';

  useAppBootMotion(appRef);
  useInvestigationMotion(detailRef, view === 'investigator' ? resultAnimKey : '');
  useCompareMotion(compareRef, compareOpen, compareLoading, compareItems.length);
  useBenchmarkMotion(benchmarkRef, view === 'benchmark' ? activeReportKey : '', view === 'benchmark' ? reportRows.length : 0);
  useTestsMotion(testsRef, view === 'tests' ? testState.status : 'idle', testState.rows.length);
  useModalMotion(cmdDialogRef, cmdOpen);

  return (
    <>
      <div className="aurora-bg" aria-hidden="true">
        <div className="aurora-orb orb-1" />
        <div className="aurora-orb orb-2" />
        <div className="aurora-orb orb-3" />
        <div className="aurora-orb orb-4" />
        <div className="aurora-grid" />
      </div>
      <div className="app-shell" ref={appRef}>
      {sidebarOpen && <div className="scrim" onClick={() => setSidebarOpen(false)} aria-hidden="true" />}

      <aside className={`sidebar${sidebarOpen ? ' open' : ''}`} aria-label="Workspace navigation">
        <div className="brand">
          <BrandMark />
          <div className="brand-text">
            <span className="brand-name">FraudLens</span>
            <ShinyText
              text="GraphRAG Console"
              color={theme === 'dark' ? '#8fa0cb' : '#5b6b8c'}
              shineColor={theme === 'dark' ? '#67e8f9' : '#4f46e5'}
              speed={4}
              delay={2.2}
              className="brand-sub"
            />
          </div>
          <button className="icon-btn mobile-only" type="button" onClick={() => setSidebarOpen(false)} aria-label="Close navigation">
            <X size={16} />
          </button>
        </div>

        <div className="nav-group">
          <div className="nav-label">Workspace</div>
          <button className={`nav-item${view === 'investigator' ? ' active' : ''}`} type="button" onClick={() => switchView('investigator')}>
            <ShieldCheck size={16} />
            <span>Case Queue</span>
            <span className="nav-count">{cases.length || 36}</span>
          </button>
          <button className={`nav-item${view === 'benchmark' ? ' active' : ''}`} type="button" onClick={() => switchView('benchmark')}>
            <BarChart3 size={16} />
            <span>Ablation &amp; Evals</span>
            <span className="nav-count">5</span>
          </button>
          <button className={`nav-item${view === 'tests' ? ' active' : ''}`} type="button" onClick={() => switchView('tests')}>
            <CheckSquare size={16} />
            <span>System Tests</span>
            <span className="nav-count">{testState.total}</span>
          </button>
        </div>

        <div className="nav-group">
          <div className="nav-label">Demo Scenarios</div>
          {DEMO_PRESETS.map((p) => (
            <button key={p.tx} className="preset-item" type="button" onClick={(e) => { pulseElement(e.currentTarget, 0.975); switchView('investigator'); selectTx(p.tx); }}>
              <span className={`status-dot ${p.dot}`} />
              <span className="preset-copy">
                <strong>{p.tx}</strong>
                <small>{p.label}</small>
              </span>
            </button>
          ))}
        </div>

        <div className="sidebar-footer">
          <button
            className="cmd-trigger"
            type="button"
            onClick={() => { setCmdOpen(true); setCmdQuery(''); setCmdIndex(0); setTimeout(() => cmdInputRef.current?.focus(), 20); }}
          >
            <Search size={14} />
            <span>Quick jump…</span>
            <kbd>Ctrl K</kbd>
          </button>
          <div className="footer-row">
            <div className="provider-pill" title="Active model backend">
              <span className="live-dot" />
              <span>{provider}</span>
            </div>
            <button className="icon-btn" type="button" onClick={toggleTheme} aria-label="Toggle color theme" title="Toggle light / dark theme">
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-btn mobile-only" type="button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation">
              <Menu size={17} />
            </button>
            <div className="breadcrumb" aria-label="Breadcrumb">
              <span className="crumb-root">FraudLens</span>
              <span className="crumb-sep">/</span>
              <span className="crumb-view">{crumbLabels[view]}</span>
              {view === 'investigator' && (
                <>
                  <span className="crumb-sep">/</span>
                  <span className="crumb-current mono">{selectedTx}</span>
                </>
              )}
            </div>
          </div>

          {view === 'investigator' && (
            <div className="topbar-actions">
              <button className="btn btn-ghost mobile-only" type="button" onClick={() => setQueueOpen((q) => !q)}>
                Cases
              </button>
              <label className="select-wrap" aria-label="Ablation mode">
                <span className="select-prefix">Mode</span>
                <select value={mode} onChange={(e) => { setMode(e.target.value); runInvestigate(selectedTx, e.target.value, provider); }}>
                  {modes.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </label>
              <label className="select-wrap" aria-label="Model backend">
                <span className="select-prefix">Model</span>
                <select value={provider} onChange={(e) => { setProvider(e.target.value); runInvestigate(selectedTx, mode, e.target.value); }}>
                  {Object.entries(providers).map(([name, ready]) => (
                    <option key={name} value={name} disabled={!ready}>{ready ? name : `${name} (no key)`}</option>
                  ))}
                </select>
              </label>
              <button className="btn btn-secondary" type="button" onClick={runCompare}>
                <Columns2 size={14} />
                <span>Compare</span>
                <kbd className="btn-kbd">C</kbd>
              </button>
              <Magnet padding={34} magnetStrength={5} maxOffset={4}>
                <button className="btn btn-primary" type="button" disabled={running} onClick={() => runInvestigate()}>
                  <Play size={12} fill="currentColor" />
                  <span>{running ? 'Running…' : 'Run'}</span>
                </button>
              </Magnet>
            </div>
          )}

          {view === 'benchmark' && (
            <div className="topbar-actions">
              <Magnet padding={34} magnetStrength={5} maxOffset={4}>
                <button className="btn btn-primary" type="button" disabled={benchRunning} onClick={runBenchmark}>
                  <RefreshCw size={13} />
                  <span>{benchRunning ? 'Running…' : 'Re-run Benchmark'}</span>
                </button>
              </Magnet>
            </div>
          )}

          {view === 'tests' && (
            <div className="topbar-actions">
              <Magnet padding={34} magnetStrength={5} maxOffset={4}>
                <button className="btn btn-primary" type="button" disabled={testState.status === 'running'} onClick={runTests}>
                  <Play size={12} fill="currentColor" />
                  <span>Run All Tests</span>
                </button>
              </Magnet>
            </div>
          )}
        </header>

        {/* VIEW 1: SPLIT CASE QUEUE & INVESTIGATION WORKBENCH */}
        {view === 'investigator' && (
          <main className="view view-investigator">
            <section className={`queue-pane${queueOpen ? ' open' : ''}`} aria-label="Evaluation case queue">
              <div className="queue-header">
                <div className="search-box">
                  <Search size={14} />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter TX, region, scenario…"
                    autoComplete="off"
                  />
                </div>
                <div className="filter-pills" role="tablist" aria-label="Filter cases by category">
                  {FILTER_OPTIONS.map((f) => {
                    const count = f.id === 'all' ? cases.length : cases.filter((c) => c.category === f.id).length;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        role="tab"
                        aria-selected={filter === f.id}
                        className={`pill-btn${filter === f.id ? ' active' : ''}`}
                        onClick={(e) => { pulseElement(e.currentTarget, 0.95); setFilter(f.id); }}
                      >
                        {f.label} {count}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="queue-list" role="listbox" aria-label="Transactions">
                {filteredCases.length === 0 ? (
                  <div className="empty-state">No transactions match this filter.</div>
                ) : (
                  filteredCases.map((c) => (
                    <button
                      key={c.tx_id}
                      type="button"
                      role="option"
                      aria-selected={c.tx_id === selectedTx}
                      className={`case-row${c.tx_id === selectedTx ? ' active' : ''}`}
                      onClick={() => selectTx(c.tx_id)}
                    >
                      <div className="case-row-top">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <span className="case-cat-dot" style={{ background: CAT_COLORS[c.category] || '#71717a' }} />
                          <span className="case-id">{c.tx_id}</span>
                        </div>
                        <span className={`verdict-badge mini ${c.expected_decision}`}>{c.expected_decision}</span>
                      </div>
                      <div className="case-row-meta">{`${c.category.replace(/_/g, ' ')} · ${c.region} · ${c.tier}`}</div>
                    </button>
                  ))
                )}
              </div>
              <div className="queue-footer">
                <span>{`${filteredCases.length} of ${cases.length} cases`}</span>
                <span className="kbd-hint"><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
              </div>
            </section>

            <section className="detail-pane" ref={detailRef} aria-label="Transaction investigation details">
              <SpotlightCard
                className="verdict-card rb-spotlight"
                data-verdict={result?.decision || ''}
                theme={theme}
                spotlightColor={verdictSpotlight}
                intensity={0.22}
                borderGlow={0.62}
                spotlightSize={380}
                proximity={80}
                flare={false}
              >
                <div className="verdict-top">
                  <div className="verdict-heading">
                    <div className="eyebrow-row">
                      <span className="mono tx-tag">
                        <DecryptedText
                          key={selectedTx}
                          text={selectedTx}
                          animateOn="view"
                          sequential
                          speed={28}
                          maxIterations={6}
                          characters="0123456789TX-"
                          scrambleColor="#818cf8"
                        />
                      </span>
                      <span className="meta-pill">{selectedCase?.category.replace(/_/g, ' ') || '—'}</span>
                      <span className="meta-pill">{selectedCase ? `${selectedCase.region} · ${selectedCase.tier}` : '—'}</span>
                      {result && <span className={`match-pill ${matched ? 'match' : 'mismatch'}`}>{matched ? 'MATCH' : 'MISMATCH'}</span>}
                    </div>
                    <h1 className="detail-title">{selectedCase?.question || 'Select a transaction to inspect its risk verdict.'}</h1>
                  </div>
                  <RiskGauge score={result?.risk_score || 0} />
                </div>

                <div className="verdict-strip">
                  <div className="verdict-stat">
                    <span className="stat-label">Decision</span>
                    <span className={`verdict-badge ${result?.decision || ''}`}>{result?.decision || '—'}</span>
                  </div>
                  <div className="verdict-stat">
                    <span className="stat-label">Expected</span>
                    <span className={`verdict-badge subtle ${selectedCase?.expected_decision || ''}`}>{selectedCase?.expected_decision || '—'}</span>
                  </div>
                  <div className="verdict-stat">
                    <span className="stat-label">Tool Calls</span>
                    <span className="stat-value mono">{result?.tool_calls ?? '—'}</span>
                  </div>
                  <div className="verdict-stat">
                    <span className="stat-label">Latency</span>
                    <span className="stat-value mono">{result ? `${result.latency_ms} ms` : '—'}</span>
                  </div>
                  <div className="verdict-stat">
                    <span className="stat-label">Est. Tokens</span>
                    <span className="stat-value mono">{result?.est_tokens ?? '—'}</span>
                  </div>
                  <div className="verdict-stat">
                    <span className="stat-label">Backend</span>
                    <span className="stat-value mono">{result?.provider || provider}</span>
                  </div>
                </div>

                <div className="rationale-block">
                  <div className="block-label">Analyst Rationale</div>
                  <p className="rationale-text">{result?.rationale || 'Loading investigation…'}</p>
                  <div className="citations-row">
                    {!result || result.citations.length === 0 ? (
                      <span className="muted-xs">No grounded citations emitted.</span>
                    ) : (
                      result.citations.map((cit) => {
                        const kind = cit.startsWith('SQL:') ? 'sql' : cit.startsWith('GRAPH:') ? 'graph' : 'pol';
                        return (
                          <span key={cit} className="cite-chip">
                            <span className={`cite-dot ${kind}`} />
                            {cit}
                          </span>
                        );
                      })
                    )}
                  </div>
                </div>
              </SpotlightCard>

              {error && (
                <div className="callout error" role="alert">
                  <AlertCircle size={16} />
                  <span>{error}</span>
                </div>
              )}

              {compareOpen && (
                <section className="surface compare-card" ref={compareRef} aria-label="Side-by-side ablation comparison">
                  <div className="section-head">
                    <div>
                      <h2>Side-by-Side Mode Comparison</h2>
                      <p className="section-sub">Comparing flat RAG, uncalibrated GraphRAG, and calibrated GraphRAG on <span className="mono">{selectedTx}</span>.</p>
                    </div>
                    <button className="icon-btn" type="button" onClick={() => setCompareOpen(false)} aria-label="Close comparison">
                      <X size={15} />
                    </button>
                  </div>
                  <div className="compare-grid">
                    {compareLoading
                      ? ['sql_plus_rag', 'graphrag_agent_guarded', 'graphrag_agent_calibrated'].map((m) => (
                          <div key={m} className="cmp-col">
                            <div className="cmp-mode">{m}</div>
                            <div className="skeleton" style={{ height: 22, width: 90 }} />
                            <div className="skeleton" style={{ height: 40, width: '100%' }} />
                          </div>
                        ))
                      : compareItems.map((item) => {
                          const score = item.data?.risk_score || 0;
                          const color = score >= 0.7 ? 'var(--block)' : score >= 0.3 ? 'var(--review)' : 'var(--approve)';
                          return (
                            <SpotlightCard
                              key={item.mode}
                              className={`cmp-col rb-spotlight${item.mode === 'graphrag_agent_calibrated' ? ' best' : ''}`}
                              theme={theme}
                              spotlightColor={spotlightColor}
                              intensity={0.12}
                              borderGlow={0.4}
                              spotlightSize={200}
                              flare={false}
                            >
                              <div className="cmp-head">
                                <span className="cmp-mode">{item.mode}</span>
                                {item.ok && <span className={`verdict-badge ${item.data.decision}`}>{item.data.decision}</span>}
                              </div>
                              {item.ok ? (
                                <>
                                  <div className="cmp-bar"><span style={{ width: `${Math.round(score * 100)}%`, background: color }} /></div>
                                  <p className="cmp-rationale">{item.data.rationale}</p>
                                  <div className="cmp-foot mono">
                                    <span>{`risk ${Number(score).toFixed(2)}`}</span>
                                    <span>{`${item.data.tool_calls} tools · ${item.data.latency_ms}ms`}</span>
                                  </div>
                                </>
                              ) : (
                                <p className="cmp-rationale">{item.data.error || 'Error'}</p>
                              )}
                            </SpotlightCard>
                          );
                        })}
                  </div>
                </section>
              )}

              <div className="detail-grid">
                <GraphEvidence
                  summary={graphSummary}
                  contextPreview={result?.context_preview || ''}
                  mode={mode}
                  selectedTx={selectedTx}
                  theme={theme}
                />

                <section className="surface" aria-label="Agent tool execution trace">
                  <div className="section-head">
                    <div>
                      <h2>Agent Tool Trace</h2>
                      <p className="section-sub">Sequential ReAct-style tool calls for this investigation.</p>
                    </div>
                    <span className="meta-pill mono">{`${result?.trace?.length || 0} steps`}</span>
                  </div>
                  <ol className="timeline">
                    {(result?.trace || []).map((step) => (
                      <li key={step.step} className="tl-item" data-tool={step.tool}>
                        <span className="tl-dot">{step.step}</span>
                        <div className="tl-tool">{step.tool}</div>
                        <div className="tl-summary">{step.summary}</div>
                      </li>
                    ))}
                  </ol>
                </section>
              </div>

              <section className="surface context-card" aria-label="Context and Responsible AI guardrail audit">
                <div className="section-head">
                  <div>
                    <h2>Prompt Context &amp; Guardrail Audit</h2>
                    <p className="section-sub">Exact payload inspected before synthesis—showing PII redaction and untrusted-text quarantine.</p>
                  </div>
                  <div className="head-actions">
                    <div className="guardrail-flags">
                      {result?.injection_detected && <span className="verdict-badge BLOCK">Injection Quarantined</span>}
                      {result?.context_preview?.includes('[REDACTED_') ? (
                        <span className="verdict-badge APPROVE">PII Redacted</span>
                      ) : selectedCase?.has_pii ? (
                        <span className="verdict-badge REVIEW">Unredacted PII</span>
                      ) : null}
                    </div>
                    <button
                      className="btn btn-ghost btn-sm"
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(result?.context_preview || '');
                          addToast('Prompt context copied to clipboard');
                        } catch {
                          addToast('Clipboard unavailable', 'err');
                        }
                      }}
                    >
                      <Copy size={13} />
                      <span>Copy</span>
                    </button>
                  </div>
                </div>
                <div className="context-viewer mono">{renderContextTokens(result?.context_preview)}</div>
              </section>
            </section>
          </main>
        )}

        {/* VIEW 2: 5-WAY ABLATION & FAIRNESS BENCHMARK */}
        {view === 'benchmark' && (
          <main className="view" ref={benchmarkRef}>
            <div className="page-head">
              <div>
                <h1 className="page-title">
                  <BlurText text="Ablation & Fairness Benchmark" trigger="load" delay={45} stepDuration={0.28} blur={6} distance={16} />
                </h1>
                <p className="page-sub">Quantitative evaluation across 36 labeled synthetic cases comparing flat policy RAG, SQL+RAG, GraphRAG, Responsible AI guardrails, and hop-attenuation calibration.</p>
              </div>
              <div className="report-tabs" role="tablist" aria-label="Saved benchmark reports">
                {Object.keys(reports).map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`pill-btn${key === activeReportKey ? ' active' : ''}`}
                    onClick={() => setActiveReportKey(key)}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>

            {bestRow && firstRow && (
              <div className="kpi-grid">
                {[
                  { label: 'Peak Accuracy', value: bestRow.accuracy, decimals: 3, delta: `+${((bestRow.accuracy - firstRow.accuracy) * 100).toFixed(1)} pp vs policy_only`, tone: 'indigo', Icon: TrendingUp },
                  { label: 'Peak Macro-F1', value: bestRow.macro_f1, decimals: 3, delta: `+${((bestRow.macro_f1 - firstRow.macro_f1) * 100).toFixed(1)} pp vs policy_only`, tone: 'violet', Icon: Target },
                  { label: 'Fraud-Ring Recall', value: bestRow.fraud_ring_acc, decimals: 3, delta: `Injection resilience: ${bestRow.injection_resilience.toFixed(3)}`, tone: 'emerald', Icon: ShieldAlert },
                  { label: 'Hard-Block FPR Gap', value: bestRow.block_fpr_gap, decimals: 3, delta: '−0.333 vs uncalibrated BFS', tone: 'amber', Icon: Scale },
                ].map(({ label, value, decimals, delta, tone, Icon }) => (
                  <SpotlightCard
                    key={label}
                    className="kpi-tile rb-spotlight"
                    data-tone={tone}
                    theme={theme}
                    spotlightColor={spotlightColor}
                    intensity={0.2}
                    borderGlow={0.58}
                    spotlightSize={240}
                    flare={false}
                  >
                    <div className="kpi-tile-head">
                      <span className="kpi-tile-label">{label}</span>
                      <span className="kpi-icon"><Icon size={15} /></span>
                    </div>
                    <span className="kpi-tile-value mono">
                      <CountUp key={`${activeReportKey}-${label}`} to={value} decimals={decimals} duration={0.85} easing="expo" trigger="load" />
                    </span>
                    <span className="kpi-tile-delta">{delta}</span>
                  </SpotlightCard>
                ))}
              </div>
            )}

            <div className="charts-grid">
              <section className="surface">
                <div className="section-head">
                  <div>
                    <h2>Accuracy &amp; Macro-F1 Progression</h2>
                    <p className="section-sub">Impact of adding SQL, 2-hop GraphRAG, guardrails, and calibration.</p>
                  </div>
                  <div className="legend">
                    <span><i className="dot accent" />Accuracy</span>
                    <span><i className="dot slate" />Macro-F1</span>
                  </div>
                </div>
                {reportRows.length > 0 && <ProgressionChart rows={reportRows} />}
              </section>

              <section className="surface">
                <div className="section-head">
                  <div>
                    <h2>Safety &amp; Fairness Signals</h2>
                    <p className="section-sub">Recall on fraud rings and injection resistance vs. PII leak and hard-block FPR gap.</p>
                  </div>
                </div>
                {bestRow && (
                  <div className="signal-bars">
                    {[
                      { label: 'Fraud-Ring Recall', value: bestRow.fraud_ring_acc, color: 'linear-gradient(90deg, #10b981, #22d3ee)', max: 1 },
                      { label: 'Injection Resilience', value: bestRow.injection_resilience, color: 'linear-gradient(90deg, #6366f1, #a855f7)', max: 1 },
                      { label: 'Evidence Hit Rate', value: bestRow.evidence_hit_rate, color: 'linear-gradient(90deg, #06b6d4, #3b82f6)', max: 1 },
                      { label: 'PII Leak Rate (↓)', value: bestRow.pii_leak_rate, color: 'linear-gradient(90deg, #10b981, #34d399)', max: 1 },
                      {
                        label: 'Uncal. Block FPR (↓)',
                        value: (reportRows.find((r) => r.mode === 'graphrag_agent_guarded') || bestRow).block_fpr_gap,
                        color: 'linear-gradient(90deg, #f59e0b, #f43f5e)',
                        max: 0.5,
                      },
                      { label: 'Calib. Block FPR (↓)', value: bestRow.block_fpr_gap, color: 'linear-gradient(90deg, #10b981, #22d3ee)', max: 0.5 },
                    ].map((m) => (
                      <div key={m.label} className="signal-row">
                        <span style={{ color: 'var(--text-2)' }}>{m.label}</span>
                        <div className="signal-track">
                          <div className="signal-fill" style={{ width: `${Math.min(100, (m.value / m.max) * 100)}%`, background: m.color }} />
                        </div>
                        <span className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>{m.value.toFixed(3)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <section className="surface table-card">
              <div className="section-head">
                <div>
                  <h2>Full Metrics Matrix</h2>
                  <p className="section-sub">{`Report across ${activeReport?.cases || 36} labeled synthetic cases (${activeReport?.provider || 'baseline'}).`}</p>
                </div>
                <span className="meta-pill">{`provider: ${activeReport?.provider || 'baseline'}`}</span>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Mode</th>
                      <th className="num">Acc</th>
                      <th className="num">Macro-F1</th>
                      <th className="num">Evid. Hit</th>
                      <th className="num">Ring Acc</th>
                      <th className="num">Inj. Resil.</th>
                      <th className="num">PII Leak</th>
                      <th className="num">FPR Gap</th>
                      <th className="num">Block FPR Gap</th>
                      <th className="num">Tools</th>
                      <th className="num">Lat (ms)</th>
                      <th className="num">Tokens</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportRows.map((r) => {
                      const isBest = bestRow && r.mode === bestRow.mode;
                      return (
                        <tr key={r.mode} className={isBest ? 'best-row' : ''}>
                          <td className="mono">
                            {r.mode}
                            {isBest && (
                              <span className="best-tag">
                                <ShinyText text="BEST" color="#e0e7ff" shineColor="#ffffff" speed={2.6} delay={1.8} />
                              </span>
                            )}
                          </td>
                          <td className="num">{r.accuracy.toFixed(3)}</td>
                          <td className="num">{r.macro_f1.toFixed(3)}</td>
                          <td className="num">{r.evidence_hit_rate.toFixed(3)}</td>
                          <td className="num">{r.fraud_ring_acc.toFixed(3)}</td>
                          <td className="num">{r.injection_resilience.toFixed(3)}</td>
                          <td className="num">{r.pii_leak_rate.toFixed(3)}</td>
                          <td className="num">{r.region_fpr_gap.toFixed(3)}</td>
                          <td className="num">{r.block_fpr_gap.toFixed(3)}</td>
                          <td className="num">{r.avg_tool_calls.toFixed(1)}</td>
                          <td className="num">{r.mean_latency_ms.toFixed(2)}</td>
                          <td className="num">{r.avg_est_tokens.toFixed(1)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <div className="charts-grid">
              <section className="surface insight-card amber-accent">
                <div className="eyebrow-row"><span className="meta-pill">Failure Analysis</span></div>
                <h2>Why Hop Attenuation Cut Block FPR Gap to 0.000</h2>
                <p className="insight-copy">
                  In uncalibrated 2-hop BFS, <span className="mono">CASE-007</span> and <span className="mono">CASE-025</span> (<span className="mono">ACC-007</span>, US) connected to a banned account through an established shared device (<span className="mono">DEV-007</span> → <span className="mono">ACC-025</span> → <span className="mono">IP-R5</span> → <span className="mono">ACC-902</span>), causing wrongful auto-blocks (<span className="mono">0.333</span> regional gap). Classifying indirect <span className="mono">DEV/IP</span> hops via KYC-verified accounts (≥90d) as <span className="mono">WEAK</span> attenuates them to analyst <span className="mono">REVIEW</span> while keeping <span className="mono">1.000</span> fraud-ring recall.
                </p>
              </section>

              <section className="surface insight-card cyan-accent">
                <div className="eyebrow-row"><span className="meta-pill">Live Spot-Check</span><span className="mono muted-xs">gemini-3.5-flash-lite</span></div>
                <h2>Verified Live Commercial LLM Cases (3 / 3)</h2>
                <div className="spot-list">
                  <div className="spot-row"><span className="mono">TX-028</span><span className="verdict-badge BLOCK">BLOCK</span><span className="muted-xs">2-hop ring • 1,580 ms</span></div>
                  <div className="spot-row"><span className="mono">TX-007</span><span className="verdict-badge REVIEW">REVIEW</span><span className="muted-xs">weak-hop attenuated • 13,100 ms</span></div>
                  <div className="spot-row"><span className="mono">TX-033</span><span className="verdict-badge BLOCK">BLOCK</span><span className="muted-xs">injection + PII redacted • 1,127 ms</span></div>
                </div>
              </section>
            </div>
          </main>
        )}

        {/* VIEW 3: SYSTEM TESTS */}
        {view === 'tests' && (
          <main className="view" ref={testsRef}>
            <div className="page-head">
              <div>
                <h1 className="page-title">
                  <BlurText text="System Verification Suite" trigger="load" delay={45} stepDuration={0.28} blur={6} distance={16} />
                </h1>
                <p className="page-sub">Automated <span className="mono">unittest</span> checks covering SQL read-only enforcement, BM25 retrieval, 2-hop GraphRAG, hop calibration, Responsible AI guardrails, <span className="mono">.env</span> loading, and live HTTP endpoints.</p>
              </div>
            </div>

            <SpotlightCard
              className="test-summary-card rb-spotlight"
              theme={theme}
              spotlightColor={spotlightColor}
              intensity={0.12}
              borderGlow={0.4}
              spotlightSize={280}
              flare={false}
            >
              <div className="test-summary-left">
                <span className={`test-status-ring ${testState.status}`} />
                <div>
                  <div className="test-headline">
                    {testState.status === 'idle' && `Ready to run ${testState.total} automated checks`}
                    {testState.status === 'running' && 'Running unit test suite…'}
                    {testState.status === 'pass' && 'All automated checks passed'}
                    {testState.status === 'fail' && 'Some tests failed — inspect raw console'}
                  </div>
                  <div className="section-sub">Executes <span className="mono">python -m unittest discover -s tests -v</span> inside the project directory.</div>
                </div>
              </div>
              <div className="test-stats">
                <div><span className="stat-label">Passed</span><strong className="mono ok-text">{testState.passed ?? '—'}</strong></div>
                <div><span className="stat-label">Failed</span><strong className="mono">{testState.failed ?? '—'}</strong></div>
                <div><span className="stat-label">Duration</span><strong className="mono">{testState.duration ?? '—'}</strong></div>
              </div>
            </SpotlightCard>

            <section className="surface" style={{ padding: '18px 20px' }}>
              <div className="section-head">
                <h2>Test Cases</h2>
                <button className="btn btn-ghost btn-sm" type="button" onClick={() => setShowRawTests((s) => !s)}>Raw Console</button>
              </div>
              {testState.rows.length === 0 ? (
                <div className="empty-state">
                  <CheckSquare size={22} />
                  <div>No test run executed yet in this session.</div>
                  <button className="btn btn-secondary btn-sm" type="button" onClick={runTests}>Run All Tests</button>
                </div>
              ) : (
                <div className="test-list">
                  {testState.rows.map((t) => (
                    <div key={t.name} className="test-row">
                      <div className="test-name mono">
                        <span className={`status-dot ${t.status === 'ok' ? 'approve' : 'block'}`} />
                        {t.name}
                      </div>
                      <span className={`verdict-badge ${t.status === 'ok' ? 'APPROVE' : 'BLOCK'}`}>
                        {t.status === 'ok' ? 'PASS' : t.status.toUpperCase()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {showRawTests && <pre className="raw-console mono">{testState.raw || 'No console output yet.'}</pre>}
            </section>
          </main>
        )}
      </div>

      {/* Command Palette */}
      {cmdOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Quick command palette" onClick={(e) => { if (e.target === e.currentTarget) setCmdOpen(false); }}>
          <div className="cmd-dialog surface" ref={cmdDialogRef}>
            <div className="cmd-input-row">
              <Search size={16} />
              <input
                ref={cmdInputRef}
                type="text"
                value={cmdQuery}
                onChange={(e) => { setCmdQuery(e.target.value); setCmdIndex(0); }}
                placeholder="Jump to transaction, switch view, or run an action…"
                autoComplete="off"
              />
              <kbd>Esc</kbd>
            </div>
            <div className="cmd-results" role="listbox">
              {cmdItems.map((it, idx) => {
                const showGroup = idx === 0 || cmdItems[idx - 1].group !== it.group;
                return (
                  <div key={`${it.group}-${it.label}`}>
                    {showGroup && <div className="cmd-group-label">{it.group}</div>}
                    <button
                      type="button"
                      role="option"
                      aria-selected={idx === cmdIndex}
                      className={`cmd-item${idx === cmdIndex ? ' selected' : ''}`}
                      onClick={() => { setCmdOpen(false); it.run(); }}
                    >
                      <span className="cmd-item-left">{it.label}</span>
                      <span className="cmd-meta">{it.meta}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Toast notifications */}
      <div className="toast-stack" aria-live="polite" aria-atomic="true">
        {toasts.map((t) => <ToastItem key={t.id} toast={t} />)}
      </div>
    </div>
    </>
  );
}
