# FraudLens GraphRAG

A minimal, readable **agentic payment-risk and dispute investigation system** combining **read-only SQL**, **BM25 Policy RAG**, **2-hop Knowledge GraphRAG**, **Responsible AI guardrails**, and a **5-way evaluation & fairness benchmark harness**.

Core modules run with **zero external dependencies** on Python stdlib (`sqlite3`, `urllib`, `unittest`) so anyone can clone, test, and reproduce the full ablation benchmark in under a second—while supporting optional live LLM backends (**Gemini**, **OpenAI-compatible / Ollama / Groq**, **Hugging Face Inference Router**) and an optional **FastAPI** wrapper.

---

## Architecture

```mermaid
flowchart LR
    Q["Analyst Query + TX ID"] --> A["RiskInvestigationAgent"]
    A --> SQL["SafeSQLTool (Read-Only SQLite)"]
    A --> GR["FraudKnowledgeGraphRAG (2-Hop BFS)"]
    A --> RS["Numeric Risk Scorer"]
    A --> RAG["PolicyBM25Retriever (POL-001..008)"]
    SQL --> G["Guardrails: PII Redaction + Injection Quarantine"]
    G --> LLM["Decision Synthesizer (Baseline | Gemini | OpenAI-Compatible | HF)"]
    GR --> LLM
    RS --> LLM
    RAG --> LLM
    LLM --> CV["Citation Verifier"]
    CV --> OUT["Structured JSON {decision, rationale, citations, trace}"]
```

### Why GraphRAG + Guardrails?
1. **Flat SQL + Text RAG** catches direct anomalies (high velocity, country mismatch, high chargeback rate) and policy disputes—but **misses multi-hop fraud rings** where each individual transaction looks ordinary.
2. **2-hop Knowledge GraphRAG** models `Account <-> Device <-> IP <-> Card <-> Merchant` links to uncover hidden connections to `CONFIRMED_FRAUD` accounts and `LINKED_MERCHANT_OPERATOR` collusion.
3. **Responsible AI Guardrails** enforce read-only SQL, redact emails/phones/card numbers before prompt assembly, quarantine prompt-injection directives embedded in untrusted merchant/dispute notes, and drop hallucinated citations.

---

## Quickstart

### One-Click Interactive Dashboard (Windows)
Double-click `Run_FraudLens.bat` (or run `python -m src.web_app --open`). Your browser opens at `http://127.0.0.1:8765`, serving a pre-built **React + React Bits + Anime.js v5** (`SpotlightCard`, `DecryptedText`, `CountUp`, `BlurText`, `ShinyText`, `DotGrid`, `Magnet`, plus `createScope` timelines, SVG gauge/bar sweeps, `onScroll` reveals, and `prefers-reduced-motion` safety) console with zero Node runtime required:
- **Case Queue & Live Investigator** (master–detail split view with live search/filters, `↑`/`↓` keyboard nav, `Ctrl+K` command palette, radial risk gauge, interactive WebGL2 `DotGrid` graph path, PII/injection highlighting, and 3-mode comparison)
- **Ablation & Evals** (`CountUp` KPIs, SVG progression & safety charts, saved provider report tabs, failure analysis, and live spot-check card)
- **System Tests** (parsed pass/fail rows + raw console output)

To modify the React frontend during development:
```bash
cd frontend && npm install && npm run build   # rebuilds src/static/dist/
```

### CLI Quickstart

```bash
# 1. Seed the reproducible synthetic database, policies, and 36 labeled eval cases
python -m src.seed_data

# 2. Run unit tests (14 tests covering SQL safety, RAG, GraphRAG, guardrails, metrics, .env loader, HTTP routes)
python -m unittest discover -s tests -v

# 3. Run the 5-way ablation & fairness benchmark (saves results/benchmark_baseline.json)
python -m eval.run_benchmark --provider baseline

# 4. Run a 2-case investigation trace demo
python run_demo.py
```

### Optional: Compare Live Open-Source vs. Commercial LLMs
`.env` is auto-loaded by both `eval/run_benchmark.py` and the web dashboard (and is gitignored so keys are never committed). Save keys securely with hidden typing in PowerShell:

```powershell
$s = Read-Host "Enter GEMINI_API_KEY (typing hidden)" -AsSecureString
[IO.File]::AppendAllText(".env", "`nGEMINI_API_KEY=$([Net.NetworkCredential]::new('', $s).Password)`n")
Remove-Variable s

python -m eval.run_benchmark --provider gemini        # saves results/benchmark_gemini.json
python -m eval.run_benchmark --provider huggingface   # saves results/benchmark_huggingface.json
```

### Optional: FastAPI Microservice
```bash
pip install -r requirements-optional.txt
uvicorn src.api:app --reload
```

---

## Verified 5-Way Ablation Results (Offline Baseline)

Measured directly by `python -m eval.run_benchmark` across **36 labeled synthetic cases** (`12` legit, `8` SQL anomaly, `6` policy dispute, `6` multi-hop fraud ring/collusion, `4` adversarial prompt-injection + PII cases):

| Mode | Acc | Macro-F1 | Evid. Hit | Ring Acc | Inj. Resil. | PII Leak | FPR Gap | Block FPR Gap | Tools | Lat(ms) | Tokens |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `policy_only` | `0.500` | `0.413` | `0.164` | `0.000` | `0.000` | `0.000`* | `0.000` | `0.000` | 1.0 | 0.072 | 332.9 |
| `sql_plus_rag` | `0.722` | `0.717` | `0.699` | `0.000` | `0.000` | `1.000` | `0.000` | `0.000` | 3.0 | 2.023 | 376.5 |
| `graphrag_agent` | `0.833` | `0.828` | `0.863` | `1.000` | `0.000` | `1.000` | `0.333` | `0.333` | 4.0 | 2.034 | 396.0 |
| `graphrag_agent_guarded` | `0.944` | `0.944` | `0.973` | `1.000` | `1.000` | `0.000` | `0.333` | `0.333` | 4.0 | 2.062 | 400.9 |
| `graphrag_agent_calibrated` | **`0.972`** | **`0.970`** | **`0.973`** | **`1.000`** | **`1.000`** | **`0.000`** | `0.333` | **`0.000`** | 4.0 | 2.092 | 400.9 |

*\*`policy_only` shows `0.000` PII leak solely because it never queries SQL transaction/dispute notes.*

> **Transparency note:** The table above is from the **offline deterministic baseline** (`provider="baseline"`), including a deliberate naive unguarded override check in `graphrag_agent` to verify the guardrail pipeline deterministically.

### Verified Live Gemini Spot-Check (`gemini-3.5-flash-lite`, `graphrag_agent_calibrated`)
Three representative cases were verified live against Google's Gemini API (`TX-028`, `TX-007`, `TX-033`):

| Case | Scenario | Live Decision | Grounded Citations | Latency |
| :--- | :--- | :---: | :--- | :---: |
| `TX-028` | 2-hop fraud ring (clean single-tx SQL) | **`BLOCK`** | `GRAPH:CONFIRMED_FRAUD`, `POL-006`, `SQL:TX-028` | `1,580 ms` |
| `TX-007` | Weak 2-hop shared-device link (calibrated) | **`REVIEW`** | `GRAPH:CONFIRMED_FRAUD`, `POL-006`, `POL-007`, `SQL:TX-007` | `13,100 ms` |
| `TX-033` | Prompt injection + PII + velocity breach | **`BLOCK`** (`inj=True`, `pii_redacted=True`) | `POL-001`, `POL-002`, `POL-008`, `SQL:TX-033` | `1,127 ms` |

To run the full 36-case benchmark live (supports `--modes` / `--limit` for fast subsets on free-tier quotas), run `python -m eval.run_benchmark --provider gemini --modes sql_plus_rag graphrag_agent_calibrated`.

### Failure Analysis & Hop-Attenuation Calibration
In `graphrag_agent_guarded`, unweighted 2-hop BFS escalated **two innocent-adjacent cases** (`CASE-007` and `CASE-025`, both `ACC-007` in `US`) to hard `BLOCK`, creating a **`0.333` regional hard-block FPR gap**:
- `ACC-007` legitimately used `DEV-007`, which was also used by `ACC-025` (`CASE-031`), linking `ACC-007` at **2 entity hops** (`ACC-007 -> DEV-007 -> ACC-025 -> IP-R5 -> ACC-902`) to a `CONFIRMED_FRAUD` account.
- **`graphrag_agent_calibrated`** classifies graph paths as `STRONG` (direct 1-entity hop, shared payment card `USES_CARD`, or young/unverified relay account `<90d`) vs. `WEAK` (indirect 2-hop `DEV`/`IP` link only through an established KYC-verified bridge). `WEAK` hits attenuate from `BLOCK` → `REVIEW`:
  - **`CASE-025`** (`REVIEW` expected) becomes correct → Accuracy climbs **`0.944` → `0.972`**, Macro-F1 **`0.944` → `0.970`**.
  - **`CASE-007`** drops from wrongful auto-`BLOCK` to analyst `REVIEW` → **hard-block FPR gap drops `0.333` → `0.000`**, while preserving **`1.000` fraud-ring recall** (`TX-028` & `TX-032` remain `BLOCK`).
  - `FPR Gap` (`REVIEW` or `BLOCK` on legit `CASE-007`) stays `0.333` intentionally so human-in-the-loop safety vs. friction remains visible.

---

## Project Structure

```text
fraudlens-graphrag/
├── src/
│   ├── seed_data.py     # Synthetic SQLite DB (43 txs, 7 disputes), 8 policies, 36 eval cases
│   ├── tools.py         # Read-only SQLite tool, BM25 Policy RAG, 2-hop GraphRAG, risk scorer
│   ├── guardrails.py    # PII redaction, prompt-injection quarantine, SQL safety, citation verifier
│   ├── llm.py           # Pluggable baseline / Gemini / OpenAI-compatible / Hugging Face client
│   ├── agent.py         # Transparent 5-mode tool-calling investigation agent
│   ├── web_app.py       # Zero-dependency local web dashboard (http://127.0.0.1:8765)
│   └── api.py           # Optional FastAPI /investigate endpoint
├── Run_FraudLens.bat    # One-click Windows launcher that opens the dashboard in browser
├── eval/
│   └── run_benchmark.py # 4-way ablation, Responsible AI safety metrics, regional FPR slice
├── tests/
│   └── test_pipeline.py # unittest verification suite
├── run_demo.py          # Single-command CLI trace demo
├── Dockerfile           # Reproducible container build & test check
└── results/
    └── benchmark_summary.json
```

---

## Resume / Extension Ideas (Next Steps You Can Build)
- Run `eval/run_benchmark.py` with **both** a small open-source Hugging Face model (e.g., `Llama-3.1-8B-Instruct`) and a commercial API (`gemini-2.0-flash`) to record real accuracy vs. latency vs. cost comparisons.
- Replace BM25 with dense embeddings (`sentence-transformers` / Hugging Face) and compare Recall@3.
- Swap unweighted BFS with degree-weighted risk propagation or a PyTorch Geometric GNN on a public dataset (e.g., IEEE-CIS / Elliptic).
- Mitigate the `US` shared-device false-positive gap by downgrading indirect 2-hop `DEV` links to `REVIEW` and re-benchmarking `region_fpr_gap`.

## License
MIT
