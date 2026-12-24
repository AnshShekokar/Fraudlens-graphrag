/* Unified API client: calls live Python /api/* locally, or static JSON on GitHub Pages. */

export const IS_STATIC_DEMO = import.meta.env.VITE_STATIC_DEMO === 'true';

const BASE = import.meta.env.BASE_URL || '/';
let staticCache = null;

async function loadStaticJson(file) {
  if (!staticCache) staticCache = new Map();
  if (!staticCache.has(file)) {
    const res = await fetch(`${BASE}demo-data/${file}`);
    if (!res.ok) throw new Error(`Failed to load static demo asset: ${file}`);
    staticCache.set(file, res.json());
  }
  return staticCache.get(file);
}

export async function fetchCases() {
  if (IS_STATIC_DEMO) return loadStaticJson('cases.json');
  const res = await fetch('/api/cases');
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to load cases.');
  return data;
}

export async function fetchInvestigation(txId, mode, provider) {
  if (IS_STATIC_DEMO) {
    const all = await loadStaticJson('investigations.json');
    const hit = all[`${txId}::${mode}`];
    if (!hit) throw new Error(`Static demo snapshot missing for ${txId} (${mode}).`);
    return hit;
  }
  const url = `/api/investigate?tx_id=${encodeURIComponent(txId)}&mode=${encodeURIComponent(mode)}&provider=${encodeURIComponent(provider)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Investigation failed.');
  return data;
}

export async function fetchSavedBenchmarks() {
  if (IS_STATIC_DEMO) return loadStaticJson('benchmarks.json');
  const res = await fetch('/api/saved_benchmarks');
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to load saved benchmarks.');
  return data;
}

export async function runBenchmarkApi(provider) {
  if (IS_STATIC_DEMO) {
    const saved = await loadStaticJson('benchmarks.json');
    return saved.reports.baseline;
  }
  const res = await fetch(`/api/benchmark?provider=${encodeURIComponent(provider)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Benchmark failed');
  return data;
}

export async function runTestsApi() {
  if (IS_STATIC_DEMO) return loadStaticJson('tests.json');
  const res = await fetch('/api/tests');
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to execute tests.');
  return data;
}
