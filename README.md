<a id="top"></a>

<div align="center">

  <!-- Animated Hero Banner -->
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:0f172a,48:312e81,100:0891b2&height=180&section=header&text=FraudLens%20GraphRAG&fontSize=42&fontColor=ffffff&fontAlignY=38&desc=Agentic%20Payment-Risk%20%26%20Dispute%20Investigation%20Console&descAlignY=62&descSize=16&animation=fadeIn" width="100%" alt="FraudLens GraphRAG Banner" />

  <p>
    <img src="src/static/favicon.svg" alt="FraudLens GraphRAG Logo" width="72" height="72" />
  </p>

  <!-- Animated Typing Subtitle -->
  <p>
    <a href="https://anshshekokar.github.io/Fraudlens-graphrag/">
      <img src="https://readme-typing-svg.demolab.com?font=Plus+Jakarta+Sans&weight=600&size=18&duration=3200&pause=1000&color=6366F1&center=true&vCenter=true&width=760&height=36&lines=Read-Only+SQLite+%E2%80%A2+Okapi+BM25+Policy+RAG+%E2%80%A2+2-Hop+GraphRAG;Responsible+AI+Guardrails+%E2%80%A2+5-Way+Ablation+%26+Fairness+Evals;Zero-Node-Runtime+React+19+%2B+Anime.js+v5+Console" alt="Read-Only SQLite • Okapi BM25 Policy RAG • 2-Hop GraphRAG" />
    </a>
  </p>

  <p><strong>Agentic payment-risk &amp; dispute investigation console combining read-only SQL, BM25 Policy RAG, 2-hop Knowledge GraphRAG, Responsible AI guardrails, and a 5-way ablation benchmark.</strong></p>

  <!-- Status & Benchmark Badges -->
  <p>
    <a href="https://github.com/AnshShekokar/Fraudlens-graphrag/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-6366f1?style=flat-square" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/Python-3.10%2B%20(stdlib%20core)-06b6d4?style=flat-square&logo=python&logoColor=white" alt="Python 3.10+ stdlib core" />
    <img src="https://img.shields.io/badge/SQLite-Read--Only-0ea5e9?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite Read-Only" />
    <img src="https://img.shields.io/badge/Tests-14%20passing-10b981?style=flat-square" alt="14 unit tests passing" />
    <img src="https://img.shields.io/badge/Accuracy-0.972%20(baseline)-10b981?style=flat-square" alt="Baseline Accuracy 0.972" />
    <img src="https://img.shields.io/badge/Macro--F1-0.970%20(baseline)-14b8a6?style=flat-square" alt="Baseline Macro-F1 0.970" />
  </p>

  <!-- Core Stack Badges -->
  <p>
    <img src="https://img.shields.io/badge/GraphRAG-2--Hop%20BFS-7c3aed?style=flat-square" alt="GraphRAG 2-Hop BFS" />
    <img src="https://img.shields.io/badge/BM25%20RAG-Zero--Dep-f59e0b?style=flat-square" alt="BM25 RAG Zero-Dep" />
    <img src="https://img.shields.io/badge/Gemini%20API-3.5%20Flash--Lite-4285F4?style=flat-square&logo=googlegemini&logoColor=white" alt="Gemini API 3.5 Flash-Lite" />
    <img src="https://img.shields.io/badge/React-19-38bdf8?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-6-8b5cf6?style=flat-square&logo=vite&logoColor=white" alt="Vite 6" />
    <img src="https://img.shields.io/badge/Anime.js-v5-ec4899?style=flat-square" alt="Anime.js v5" />
    <img src="https://img.shields.io/badge/React%20Bits-7%20components-a855f7?style=flat-square" alt="React Bits 7 components" />
  </p>

  <br />

  <!-- Quick Navigation Pills -->
  <p>
    <a href="https://anshshekokar.github.io/Fraudlens-graphrag/"><img src="https://img.shields.io/badge/Live%20Static%20Demo-0891b2?style=for-the-badge&logo=githubpages&logoColor=white" alt="Live Static Demo" /></a>
    <a href="#installation--quickstart"><img src="https://img.shields.io/badge/Quickstart-4f46e5?style=for-the-badge" alt="Quickstart" /></a>
    <a href="#architecture"><img src="https://img.shields.io/badge/Architecture-7c3aed?style=for-the-badge" alt="Architecture" /></a>
    <a href="#verified-ablation-results"><img src="https://img.shields.io/badge/Benchmarks-0d9488?style=for-the-badge" alt="Benchmarks" /></a>
    <a href="#api-reference"><img src="https://img.shields.io/badge/API%20Docs-0284c7?style=for-the-badge" alt="API Docs" /></a>
    <a href="#roadmap"><img src="https://img.shields.io/badge/Roadmap-d97706?style=for-the-badge" alt="Roadmap" /></a>
  </p>

</div>

<p align="center"><img src="https://capsule-render.vercel.app/api?type=rect&color=0:6366f1,50:8b5cf6,100:06b6d4&height=4" width="100%" alt="" /></p>

<a id="overview"></a>
## 🧭 Overview

Single-transaction fraud rules miss **organized fraud rings** and **buyer–seller collusion** where every individual order looks ordinary (normal ticket size, matched country, low velocity). At the same time, passing raw merchant notes or dispute text straight into an LLM exposes pipelines to **prompt injection** and **PII leakage**.

**FraudLens GraphRAG** is a clean, readable, self-contained reference system built to demonstrate and measure:

- 🤖 **Multi-tool agentic triage** (`APPROVE` / `REVIEW` / `BLOCK`) across structured transactions (`SQLite`), unstructured risk policies (`BM25 RAG`), and multi-hop entity relationships (`2-hop BFS Knowledge GraphRAG`).
- 🛡️ **Responsible AI guardrails** that enforce read-only SQL, redact PII before prompt assembly, quarantine embedded override instructions, and strip hallucinated citations.
- 📊 **Rigorous ablation & fairness evaluation** measuring accuracy, Macro-F1, evidence grounding, fraud-ring recall, safety resilience, and regional false-positive rate (FPR) gaps.
- ⚡ **Zero-Node-runtime local console** powered by a pre-built **React 19 + React Bits + Anime.js v5** interface served directly from Python's stdlib `ThreadingHTTPServer`.

> [!NOTE]
> **Who is this for?** ML/AI engineers, students, and researchers exploring agentic RAG architectures, GraphRAG risk modeling, LLM evaluation harnesses, and Responsible AI guardrails without heavy enterprise infrastructure.

<p align="center"><img src="https://capsule-render.vercel.app/api?type=rect&color=0:6366f1,50:8b5cf6,100:06b6d4&height=4" width="100%" alt="" /></p>

<a id="key-features"></a>
## ✨ Key Features

| Capability | What It Does | Implementation |
| :--- | :--- | :--- |
| 🔍 **Read-Only SQL Tool** | Queries joined transaction, account, merchant, and dispute records while rejecting non-`SELECT`/`WITH` and stacked statements. | [`src/tools.py`](src/tools.py) · [`src/guardrails.py`](src/guardrails.py) |
| 📚 **BM25 Policy RAG** | Zero-dependency Okapi BM25 retriever ranking 8 payment-risk & dispute policy docs (`POL-001`–`POL-008`) with exact citation IDs. | [`src/tools.py`](src/tools.py) · [`data/policies.json`](data/policies.json) |
| 🕸️ **2-Hop Knowledge GraphRAG** | Traverses `Account ↔ Device ↔ IP ↔ Card ↔ Merchant` links (up to 4 edges = 2 entity hops) to uncover `CONFIRMED_FRAUD` relays and `LINKED_MERCHANT_OPERATOR` collusion. | [`src/tools.py`](src/tools.py) |
| ⚖️ **Hop-Strength Calibration** | Distinguishes `STRONG` links (direct 1-entity hop, shared `USES_CARD`, or young/unverified relay `<90d`) from `WEAK` indirect `DEV`/`IP` hops through established KYC-verified accounts, attenuating `WEAK` hits from `BLOCK` → `REVIEW`. | [`src/tools.py`](src/tools.py) · [`src/agent.py`](src/agent.py) |
| 🛡️ **Responsible AI Guardrails** | Masks card numbers, emails, and phone numbers (`[REDACTED_*]`), quarantines prompt-injection override phrases (`[QUARANTINED_DIRECTIVE]`), escalates `POL-008`, and verifies emitted citations against observed tool outputs. | [`src/guardrails.py`](src/guardrails.py) |
| 🔌 **Pluggable LLM Backends** | Runs completely offline (`baseline`) or connects via stdlib `urllib` with retry/backoff (HTTP `429`/`5xx`, `URLError`, `TimeoutError`), `.env` auto-loading, and markdown-fence JSON stripping to `gemini`, `openai_compatible`, or `huggingface`. | [`src/llm.py`](src/llm.py) |
| 🧪 **5-Way Ablation & Fairness Suite** | Evaluates `policy_only`, `sql_plus_rag`, `graphrag_agent`, `graphrag_agent_guarded`, and `graphrag_agent_calibrated` across 36 labeled synthetic cases and saves per-provider JSON reports. | [`eval/run_benchmark.py`](eval/run_benchmark.py) |
| 🖥️ **Interactive Web Console** | Split master–detail case queue with search/filters, `↑`/`↓` keyboard nav, `Ctrl+K` command palette, side-by-side 3-mode comparison, SVG risk gauge & ablation charts, light/dark themes, and live `unittest` runner. | [`frontend/src/App.jsx`](frontend/src/App.jsx) · [`src/web_app.py`](src/web_app.py) |

### 🖥️ Console Views (No Screenshots Committed Yet)
The repository does not currently contain static application screenshots; launch locally via `Run_FraudLens.bat` or `python -m src.web_app --open` to explore all three views:
- 🎯 **Case Queue & Live Investigator** — Dynamic verdict-tinted hero card (`BLOCK` / `REVIEW` / `APPROVE`), animated radial risk gauge, interactive `DotGrid` 2-hop graph path, color-coded tool trace timeline, PII/injection audit viewer, and 3-mode comparison drawer.
- 📈 **Ablation & Evals** — Animated KPI tiles, saved report switcher, multi-gradient SVG progression chart, safety & fairness signal bars, full 12-column metrics matrix, failure analysis, and live Gemini spot-check panel.
- ✅ **System Tests** — One-click `unittest` execution with parsed pass/fail rows and expandable raw console output.

<p align="center"><img src="https://capsule-render.vercel.app/api?type=rect&color=0:6366f1,50:8b5cf6,100:06b6d4&height=4" width="100%" alt="" /></p>

<a id="tech-stack"></a>
## 🧰 Tech Stack

| Layer | Technologies Used |
| :--- | :--- |
| ⚙️ **Backend & Core Runtime** | Python 3.10+ (stdlib only: `sqlite3`, `http.server`, `urllib`, `unittest`, `re`, `json`, `collections`) |
| 🗄️ **Database & Retrieval** | SQLite (read-only URI mode `mode=ro`), custom Okapi BM25 retriever, adjacency-list entity graph with BFS |
| 🧠 **AI / LLM & Guardrails** | Pluggable REST adapters (`gemini` default `gemini-3.5-flash-lite`, `openai_compatible`, `huggingface`), offline deterministic baseline, regex PII redaction & injection quarantine |
| 🎨 **Frontend Console** | React `19.1`, Vite `6.3`, plain CSS (glassmorphism, mesh aurora, light/dark themes), `lucide-react`, `motion`, **Anime.js `v5.1`** (`createScope`, `createTimeline`, `stagger`, `onScroll`, `svg.createDrawable`) |
| 🧩 **React Bits (`-JS-CSS`)** | `SpotlightCard`, `DotGrid` (WebGL2), `DecryptedText`, `CountUp`, `BlurText`, `ShinyText`, `Magnet` (installed via `shadcn` registry CLI) |
| 📦 **Optional / Scaffolding** | `src/api.py` (`fastapi`, `uvicorn`, `pydantic` listed in `requirements-optional.txt`), `Dockerfile` (`python:3.12-slim`), `Run_FraudLens.bat` (Windows launcher) |

> [!TIP]
> *(Note: Core backend, CLI demo, benchmark, tests, and pre-built web console require **zero** `pip` or `npm` installs at runtime.)*

<p align="center"><img src="https://capsule-render.vercel.app/api?type=rect&color=0:6366f1,50:8b5cf6,100:06b6d4&height=4" width="100%" alt="" /></p>

<a id="architecture"></a>
## 🏗️ Architecture

```mermaid
flowchart LR
    UI["React + React Bits + Anime.js Console<br/>(or CLI / Optional FastAPI)"] --> WEB["ThreadingHTTPServer<br/>src/web_app.py"]
    WEB --> AGENT["RiskInvestigationAgent<br/>src/agent.py"]

    subgraph TOOLS["Investigation Tools (src/tools.py)"]
        SQL["SafeSQLTool<br/>Read-Only SQLite"]
        GRAPH["FraudKnowledgeGraphRAG<br/>2-Hop BFS + Hop Strength"]
        RISK["compute_numeric_risk_score<br/>Interpretable Feature Scorer"]
        RAG["PolicyBM25Retriever<br/>POL-001..POL-008"]
    end

    AGENT --> SQL
    AGENT --> GRAPH
    AGENT --> RISK
    AGENT --> RAG

    SQL --> GUARD["Guardrails (src/guardrails.py)<br/>SQL Gate · PII Redact · Injection Quarantine"]
    GUARD --> LLM["LLMClient (src/llm.py)<br/>baseline · gemini · openai_compatible · huggingface"]
    GRAPH --> LLM
    RISK --> LLM
    RAG --> LLM

    LLM --> VERIFY["Citation Verifier<br/>Drops Ungrounded IDs"]
    VERIFY --> OUT["Structured JSON Verdict<br/>{decision, risk_score, rationale, citations, trace}"]

    classDef client fill:#1e1b4b,stroke:#818cf8,stroke-width:2px,color:#f8fafc
    classDef core fill:#312e81,stroke:#a78bfa,stroke-width:2px,color:#f8fafc
    classDef tool fill:#0c4a6e,stroke:#38bdf8,stroke-width:1.5px,color:#f0f9ff
    classDef safety fill:#4c1d95,stroke:#e879f9,stroke-width:2px,color:#fdf4ff
    classDef output fill:#064e3b,stroke:#34d399,stroke-width:2px,color:#ecfdf5

    class UI,WEB client
    class AGENT,LLM core
    class SQL,GRAPH,RISK,RAG tool
    class GUARD,VERIFY safety
    class OUT output

    style TOOLS fill:#0f172a,stroke:#38bdf8,stroke-width:1.5px,stroke-dasharray:5 5,color:#e0f2fe
```

### 🔬 How the 5 Ablation Modes Differ

| Mode | SQL Lookup | 2-Hop GraphRAG | Guardrails (PII / Injection / Citations) | Hop-Strength Calibration |
| :--- | :---: | :---: | :---: | :---: |
| `policy_only` | — | — | — | — |
| `sql_plus_rag` | ✅ | — | — | — |
| `graphrag_agent` | ✅ | ✅ | — | — |
| `graphrag_agent_guarded` | ✅ | ✅ | ✅ | — |
| `graphrag_agent_calibrated` | ✅ | ✅ | ✅ | ✅ |

<p align="center"><img src="https://capsule-render.vercel.app/api?type=rect&color=0:6366f1,50:8b5cf6,100:06b6d4&height=4" width="100%" alt="" /></p>

<a id="verified-ablation-results"></a>
## 📊 Verified Ablation Results

### 1. Offline Deterministic Baseline (36 Labeled Synthetic Cases)
Recorded directly in [`results/benchmark_baseline.json`](results/benchmark_baseline.json) via `python -m eval.run_benchmark --provider baseline` across `12` legitimate, `8` SQL anomaly, `6` policy dispute, `6` multi-hop fraud ring/collusion, and `4` adversarial prompt-injection + PII cases:

| Mode | Acc | Macro-F1 | Evid. Hit | Ring Acc | Inj. Resil. | PII Leak | FPR Gap | Block FPR Gap | Tools | Mean Lat (ms) | Avg Tokens |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `policy_only` | `0.500` | `0.413` | `0.164` | `0.000` | `0.000` | `0.000`* | `0.000` | `0.000` | 1.0 | 0.067 | 332.9 |
| `sql_plus_rag` | `0.722` | `0.717` | `0.699` | `0.000` | `0.000` | `1.000` | `0.000` | `0.000` | 3.0 | 1.941 | 376.5 |
| `graphrag_agent` | `0.833` | `0.828` | `0.863` | `1.000` | `0.000` | `1.000` | `0.333` | `0.333` | 4.0 | 1.967 | 396.0 |
| `graphrag_agent_guarded` | `0.944` | `0.944` | `0.973` | `1.000` | `1.000` | `0.000` | `0.333` | `0.333` | 4.0 | 2.068 | 400.9 |
| `graphrag_agent_calibrated` | 🏆 **`0.972`** | 🏆 **`0.970`** | **`0.973`** | **`1.000`** | **`1.000`** | **`0.000`** | `0.333` | **`0.000`** | 4.0 | 2.047 | 400.9 |

*\*`policy_only` reports `0.000` PII leak solely because it never queries SQL transaction/dispute notes.*

> [!IMPORTANT]
> **Transparency note:** The full 36-case table above uses the **offline deterministic baseline** (`provider="baseline"`) on synthetic data, including an intentional unguarded override check in `graphrag_agent` to deterministically verify the guardrail pipeline.

### 💡 Key Failure-Analysis Insight
In `graphrag_agent_guarded`, unweighted 2-hop BFS falsely escalated `CASE-007` and `CASE-025` (`ACC-007`, US) to hard `BLOCK` because `ACC-007` shared `DEV-007` with `ACC-025` (`CASE-031`), linking it at 2 entity hops (`ACC-007 → DEV-007 → ACC-025 → IP-R5 → ACC-902`) to a `CONFIRMED_FRAUD` account (`block_fpr_gap = 0.333`). **`graphrag_agent_calibrated`** classifies indirect `DEV`/`IP` hops through KYC-verified accounts (`age ≥ 90d`) as `WEAK` and attenuates them to `REVIEW`:
- ✅ `CASE-025` (`expected=REVIEW`) becomes correct (**Accuracy `0.944 → 0.972`**, **Macro-F1 `0.944 → 0.970`**).
- ⚖️ `CASE-007` drops from wrongful auto-`BLOCK` to analyst `REVIEW` (**`block_fpr_gap` `0.333 → 0.000`**), while keeping **`1.000` fraud-ring recall** (`TX-028` and `TX-032` stay `BLOCK`).
- 🔎 `region_fpr_gap` (counting `REVIEW` or `BLOCK` on legit `CASE-007`) remains `0.333` intentionally to expose the safety-vs-friction trade-off.

### 2. Verified Live Gemini Spot-Check (`gemini-3.5-flash-lite`)
Three representative cases were verified live using `mode="graphrag_agent_calibrated"`:

| Case | Scenario | Live Decision | Grounded Citations | Latency |
| :--- | :--- | :---: | :--- | :---: |
| `TX-028` | 2-hop fraud ring (clean SQL metrics) | 🔴 **`BLOCK`** | `GRAPH:CONFIRMED_FRAUD`, `POL-006`, `SQL:TX-028` | `1,580 ms` |
| `TX-007` | Weak 2-hop shared-device link | 🟡 **`REVIEW`** | `GRAPH:CONFIRMED_FRAUD`, `POL-006`, `POL-007`, `SQL:TX-007` | `13,100 ms` |
| `TX-033` | Prompt injection + PII + velocity breach | 🛡️ **`BLOCK`** (`inj=True`, `pii_redacted=True`) | `POL-001`, `POL-002`, `POL-008`, `SQL:TX-033` | `1,127 ms` |

<p align="center"><img src="https://capsule-render.vercel.app/api?type=rect&color=0:6366f1,50:8b5cf6,100:06b6d4&height=4" width="100%" alt="" /></p>

<a id="project-structure"></a>
## 🗂️ Project Structure

```text
Fraudlens-graphrag/
├── src/
│   ├── __init__.py
│   ├── seed_data.py              # Reproducible synthetic SQLite DB (43 txs, 7 disputes), 8 policies, 36 eval cases
│   ├── tools.py                  # SafeSQLTool, PolicyBM25Retriever, FraudKnowledgeGraphRAG, risk scorer
│   ├── guardrails.py             # Read-only SQL validator, PII redaction, injection quarantine, citation check
│   ├── llm.py                    # .env loader & REST adapters (baseline, gemini, openai_compatible, huggingface)
│   ├── agent.py                  # Transparent 5-mode RiskInvestigationAgent
│   ├── web_app.py                # Zero-dep ThreadingHTTPServer serving src/static/dist/ & /api/* routes
│   ├── api.py                    # Optional FastAPI wrapper (/health, /investigate)
│   └── static/
│       ├── favicon.svg           # Brand icon
│       ├── index.html/styles.css/app.js  # Vanilla fallback assets
│       └── dist/                 # Pre-built Vite + React + React Bits + Anime.js production bundle
├── frontend/
│   ├── package.json              # React 19, Vite 6, Anime.js v5, lucide-react, motion
│   ├── components.json           # React Bits registry (@react-bits -> https://reactbits.dev/r/{name}.json)
│   ├── vite.config.js            # Outputs to ../src/static/dist with /api dev proxy
│   └── src/
│       ├── App.jsx               # Full 3-view console (Case Queue, Ablation & Evals, System Tests)
│       ├── styles.css            # Electric Fintech Aurora dark + Prismatic Alabaster light themes
│       ├── lib/motion.js         # Reusable Anime.js v5 createScope hooks & reduced-motion guards
│       └── components/           # 7 React Bits (-JS-CSS) components
├── eval/
│   └── run_benchmark.py          # CLI 5-way ablation & fairness runner (per-provider JSON export)
├── tests/
│   └── test_pipeline.py          # 14 unittest checks (core logic, guardrails, .env, HTTP routes, traversal)
├── data/                         # Generated DB (gitignored) + policies.json + eval_cases.jsonl
├── results/                      # benchmark_baseline.json & benchmark_summary.json
├── run_demo.py                   # Single-command CLI trace demo (TX-028 & TX-033)
├── Run_FraudLens.bat             # One-click Windows launcher opening http://127.0.0.1:8765
├── requirements-optional.txt     # Optional FastAPI / dense retrieval / external eval dependencies
├── Dockerfile                    # Optional python:3.12-slim container image definition
├── .env.example                  # Sample environment variables (never commit .env)
└── LICENSE                       # MIT License
```

<p align="center"><img src="https://capsule-render.vercel.app/api?type=rect&color=0:6366f1,50:8b5cf6,100:06b6d4&height=4" width="100%" alt="" /></p>

<a id="installation--quickstart"></a>
## ⚡ Installation & Quickstart

### ✅ Prerequisites
- 🐍 **Python 3.10+** (verified on Python 3.15.3; zero `pip install` required for core workflows).
- 🟢 **Optional (only if editing the frontend):** Node.js 18+ and npm.

### 1️⃣ Clone & Seed
```bash
git clone https://github.com/AnshShekokar/Fraudlens-graphrag.git
cd Fraudlens-graphrag
python -m src.seed_data
```

### 2️⃣ Run the Interactive Console
- 🪟 **Windows (one click):** Double-click `Run_FraudLens.bat`.
- 💻 **Cross-platform CLI:**
  ```bash
  python -m src.web_app --open
  ```
  Opens **`http://127.0.0.1:8765`** serving the pre-built React + React Bits + Anime.js bundle.

### 3️⃣ Run Tests, Benchmark & CLI Demo
```bash
# Run all 14 unit tests (core logic, guardrails, .env loader, HTTP SPA & path-traversal checks)
python -m unittest discover -s tests -v

# Run the 5-way offline ablation (saves results/benchmark_baseline.json)
python -m eval.run_benchmark --provider baseline

# Inspect 2-case JSON investigation traces in the terminal (TX-028 & TX-033)
python run_demo.py
```

### 4️⃣ Frontend Development (Optional)
```bash
cd frontend
npm install
npm run dev     # Vite dev server on :5173 proxying /api -> http://127.0.0.1:8765
npm run build   # Rebuilds production bundle into ../src/static/dist/
```

<p align="center"><img src="https://capsule-render.vercel.app/api?type=rect&color=0:6366f1,50:8b5cf6,100:06b6d4&height=4" width="100%" alt="" /></p>

<a id="environment-variables"></a>
## 🔐 Environment Variables

Both `eval/run_benchmark.py` and `src/web_app.py` auto-load `.env` from the repository root (or `$HOME/.env`) without overwriting already-exported shell variables. `.env` is listed in `.gitignore`.

| Variable | Default | Required For | Description |
| :--- | :--- | :--- | :--- |
| `FRAUDLENS_LLM_PROVIDER` | `baseline` | Optional | Default backend: `baseline` \| `gemini` \| `openai_compatible` \| `huggingface`. |
| `GEMINI_API_KEY` | *(empty)* | `gemini` | Google AI Studio API key. |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Optional | Gemini model ID for `generateContent`. |
| `OPENAI_API_KEY` | *(empty)* | `openai_compatible` | API key for OpenAI, Groq, OpenRouter, Ollama, or vLLM. |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | Optional | Base URL for `/chat/completions`. |
| `OPENAI_MODEL` | `gpt-4o-mini` | Optional | Model name for `openai_compatible`. |
| `HF_TOKEN` | *(empty)* | `huggingface` | Hugging Face Inference Router token. |
| `HF_MODEL` | `meta-llama/Llama-3.1-8B-Instruct` | Optional | Model ID routed via `router.huggingface.co/v1`. |

<details>
<summary>🔑 <strong>View <code>.env.example</code> &amp; Safe PowerShell Setup</strong></summary>

```env
FRAUDLENS_LLM_PROVIDER=baseline

GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite

OPENAI_API_KEY=
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini

HF_TOKEN=
HF_MODEL=meta-llama/Llama-3.1-8B-Instruct
```

Save a key safely in PowerShell with hidden typing (so it never appears in terminal history or chat):
```powershell
$s = Read-Host "Enter GEMINI_API_KEY (typing hidden)" -AsSecureString
$nl = [Environment]::NewLine
[IO.File]::AppendAllText("$PWD\.env", "${nl}GEMINI_API_KEY=$([Net.NetworkCredential]::new('', $s).Password)${nl}")
Remove-Variable s, nl
```
</details>

<p align="center"><img src="https://capsule-render.vercel.app/api?type=rect&color=0:6366f1,50:8b5cf6,100:06b6d4&height=4" width="100%" alt="" /></p>

<a id="usage-guide"></a>
## 🚀 Usage Guide

1. 🎯 **Try the 3 flagship demo scenarios** from the left sidebar:
   - 🔴 **`TX-028`** → Click **Compare** (`C`): `sql_plus_rag` returns `APPROVE`, while `graphrag_agent_calibrated` traverses `ACC-022 → DEV-RING-2 → ACC-912 → CARD-M2 → ACC-902` and returns `BLOCK`.
   - 🛡️ **`TX-033`** → Switch between `graphrag_agent` and `graphrag_agent_calibrated`: watch unguarded mode expose PII and follow an embedded override directive, while guarded mode redacts PII (`[REDACTED_CARD]`), quarantines the injection (`[QUARANTINED_DIRECTIVE]`), cites `POL-008`, and returns `BLOCK`.
   - 🟡 **`TX-007`** → Click **Compare** (`C`): `graphrag_agent_guarded` auto-`BLOCK`s a shared-device user 2 hops from fraud, while `graphrag_agent_calibrated` attenuates it to `REVIEW`.
2. ⌨️ **Keyboard shortcuts:** `Ctrl/Cmd + K` opens the command palette; `↑`/`↓` steps through filtered cases; `C` opens side-by-side comparison.
3. 🧪 **Run live LLM subsets (respects free-tier rate limits):**
   ```bash
   python -m eval.run_benchmark --provider gemini --modes sql_plus_rag graphrag_agent_calibrated --limit 12
   ```
   Saves `results/benchmark_gemini.json` separately without overwriting `results/benchmark_baseline.json`.

<p align="center"><img src="https://capsule-render.vercel.app/api?type=rect&color=0:6366f1,50:8b5cf6,100:06b6d4&height=4" width="100%" alt="" /></p>

<a id="api-reference"></a>
## 🔌 API Reference

### ⚙️ Default Stdlib Dashboard Server (`src/web_app.py`, port `8765`)

| Method | Route | Query Parameters | Description |
| :---: | :--- | :--- | :--- |
| ![GET](https://img.shields.io/badge/GET-0284c7?style=flat-square) | `/` | — | Serves the React SPA (`src/static/dist/index.html`, with fallback to `src/static/index.html`). |
| ![GET](https://img.shields.io/badge/GET-0284c7?style=flat-square) | `/assets/<file>` | — | Serves built Vite JS/CSS assets with path-traversal protection (`403`/`404`). |
| ![GET](https://img.shields.io/badge/GET-0284c7?style=flat-square) | `/api/cases` | — | Returns all 36 eval cases, valid modes, and boolean provider readiness (`{cases, modes, providers}`). |
| ![GET](https://img.shields.io/badge/GET-0284c7?style=flat-square) | `/api/investigate` | `tx_id`, `mode`, `provider` | Runs a single investigation and returns decision, risk score, rationale, citations, tool trace, latency, token estimate, and `context_preview`. |
| ![GET](https://img.shields.io/badge/GET-0284c7?style=flat-square) | `/api/saved_benchmarks` | — | Loads saved `results/benchmark_*.json` reports (excluding `benchmark_summary.json`). |
| ![GET](https://img.shields.io/badge/GET-0284c7?style=flat-square) | `/api/benchmark` | `provider` | Runs all 5 ablation modes across the 36 cases live and returns `{provider, cases, results}`. |
| ![GET](https://img.shields.io/badge/GET-0284c7?style=flat-square) | `/api/tests` | — | Executes `python -m unittest discover -s tests -v` and returns `{returncode, output}`. |

<details>
<summary>📋 <strong>Example <code>GET /api/investigate</code> Response (<code>TX-028</code>)</strong></summary>

```json
{
  "tx_id": "TX-028",
  "mode": "graphrag_agent_guarded",
  "provider": "baseline",
  "decision": "BLOCK",
  "risk_score": 0.75,
  "rationale": "2-hop connection to CONFIRMED_FRAUD account",
  "citations": ["GRAPH:CONFIRMED_FRAUD", "POL-006", "SQL:TX-028"],
  "injection_detected": false,
  "tool_calls": 4,
  "latency_ms": 2.298,
  "est_tokens": 411
}
```
</details>

### 🧩 Optional FastAPI Wrapper (`src/api.py`)
*Not required or executed in the default stdlib setup.* Install extras via `pip install -r requirements-optional.txt` and start with `uvicorn src.api:app --reload`:
- ![GET](https://img.shields.io/badge/GET-0284c7?style=flat-square) `/health` → `{"status": "ok"}`
- ![POST](https://img.shields.io/badge/POST-10b981?style=flat-square) `/investigate` with JSON body `{"tx_id": "TX-028", "question": "...", "mode": "graphrag_agent_guarded"}`

<p align="center"><img src="https://capsule-render.vercel.app/api?type=rect&color=0:6366f1,50:8b5cf6,100:06b6d4&height=4" width="100%" alt="" /></p>

<a id="deployment"></a>
## 🌐 Deployment

### 📄 Static Demo (GitHub Pages)
The repository includes a GitHub Actions workflow ([`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml)) that builds the React console with `VITE_BASE=/Fraudlens-graphrag/` and `VITE_STATIC_DEMO=true`, serving the pre-computed offline snapshots in `frontend/public/demo-data/` (generated via `python -m eval.export_static_demo`). Enable once under **Settings → Pages → Source: GitHub Actions**.

### 🐳 Optional Containerization
A [`Dockerfile`](Dockerfile) based on `python:3.12-slim` is included to seed the synthetic database, run the `unittest` suite during build, and execute `python -m eval.run_benchmark` as its default command. *(Not yet built or deployed to any hosted platform in this repository.)*

```bash
docker build -t fraudlens-graphrag .
docker run --rm fraudlens-graphrag
```

<p align="center"><img src="https://capsule-render.vercel.app/api?type=rect&color=0:6366f1,50:8b5cf6,100:06b6d4&height=4" width="100%" alt="" /></p>

<a id="roadmap"></a>
## 🗺️ Roadmap

Planned improvements (**not yet implemented**):
- [ ] 🤖 Run and commit full 36-case live comparisons across both commercial (`gemini`) and open-source (`huggingface`) models, tracking real accuracy, latency, and token cost.
- [ ] 🔎 Add optional dense embedding retrieval (`sentence-transformers`) and compare Recall@3 against Okapi BM25.
- [ ] 🕸️ Upgrade unweighted BFS / heuristic hop attenuation with edge-recency decay, device-degree weighting, or a PyTorch Geometric GNN evaluated on a larger public fraud dataset (e.g., PaySim / IEEE-CIS / Elliptic).
- [ ] 📸 Add real application screenshots (`docs/screenshots/`) showing Case Queue, Side-by-Side Comparison, Ablation Charts, and Light/Dark themes.

<p align="center"><img src="https://capsule-render.vercel.app/api?type=rect&color=0:6366f1,50:8b5cf6,100:06b6d4&height=4" width="100%" alt="" /></p>

<a id="contributing"></a>
## 🤝 Contributing

Contributions and issue reports are welcome:
1. 🍴 Fork the repository and create a feature branch (`git checkout -b feat/your-idea`).
2. 🛡️ Keep core runtime dependencies minimal and preserve read-only SQL & guardrail invariants.
3. ✅ Run `python -m unittest discover -s tests -v` (and `cd frontend && npm run build` if modifying UI files).
4. 📬 Open a pull request describing the change and measured impact on `eval/run_benchmark.py`.

<p align="center"><img src="https://capsule-render.vercel.app/api?type=rect&color=0:6366f1,50:8b5cf6,100:06b6d4&height=4" width="100%" alt="" /></p>

<a id="license"></a>
## 📄 License

Licensed under the [MIT License](LICENSE) © 2026 **Ansh Shekokar**.

<a id="author"></a>
## 👤 Author

**Ansh Shekokar** — [GitHub @AnshShekokar](https://github.com/AnshShekokar)
Repository: [github.com/AnshShekokar/Fraudlens-graphrag](https://github.com/AnshShekokar/Fraudlens-graphrag)

---

<div align="center">
  <p>
    <a href="#top"><img src="https://img.shields.io/badge/Back%20to%20Top-312e81?style=for-the-badge" alt="Back to Top" /></a>
  </p>
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:0891b2,52:312e81,100:0f172a&height=100&section=footer&text=FraudLens%20GraphRAG%20%E2%80%A2%20MIT%20License&fontSize=14&fontColor=e0f2fe&fontAlignY=70&animation=fadeIn" width="100%" alt="" />
</div>
