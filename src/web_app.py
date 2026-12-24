"""Zero-dependency local web dashboard and JSON API for FraudLens GraphRAG."""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import mimetypes
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from eval.run_benchmark import RESULTS_DIR, evaluate_mode
from src.agent import VALID_MODES, RiskInvestigationAgent
from src.llm import SUPPORTED_PROVIDERS, available_providers
from src.seed_data import DB_PATH, EVAL_CASES_PATH, ROOT_DIR, seed_all

STATIC_DIR = Path(__file__).resolve().parent / "static"
DIST_DIR = STATIC_DIR / "dist"
STATIC_ASSETS: dict[str, tuple[str, str]] = {
    "/static/styles.css": ("styles.css", "text/css; charset=utf-8"),
    "/static/app.js": ("app.js", "application/javascript; charset=utf-8"),
    "/static/favicon.svg": ("favicon.svg", "image/svg+xml"),
    "/favicon.svg": ("dist/favicon.svg", "image/svg+xml"),
}


def _load_cases() -> list[dict[str, Any]]:
    return [json.loads(line) for line in EVAL_CASES_PATH.read_text(encoding="utf-8").splitlines() if line.strip()]


class DashboardHandler(BaseHTTPRequestHandler):
    agent: RiskInvestigationAgent
    cases: list[dict[str, Any]]
    case_map: dict[str, dict[str, Any]]

    def _send_bytes(self, raw: bytes, content_type: str, status: int = 200) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _send_json(self, payload: Any, status: int = 200) -> None:
        self._send_bytes(json.dumps(payload).encode("utf-8"), "application/json; charset=utf-8", status=status)

    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
        return

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        qs = parse_qs(parsed.query)

        if parsed.path in ("/", "/index.html"):
            dist_index = DIST_DIR / "index.html"
            target = dist_index if dist_index.is_file() else (STATIC_DIR / "index.html")
            self._send_bytes(target.read_bytes(), "text/html; charset=utf-8")
            return

        if parsed.path.startswith("/assets/"):
            rel = parsed.path.lstrip("/")
            candidate = (DIST_DIR / rel).resolve()
            try:
                candidate.relative_to(DIST_DIR.resolve())
            except ValueError:
                self._send_json({"error": "Forbidden"}, status=403)
                return
            if candidate.is_file():
                mime = mimetypes.guess_type(candidate.name)[0] or "application/octet-stream"
                if mime in ("application/javascript", "text/javascript", "text/css"):
                    mime = f"{mime}; charset=utf-8"
                self._send_bytes(candidate.read_bytes(), mime)
                return
            self._send_json({"error": "Asset not found"}, status=404)
            return

        if parsed.path in STATIC_ASSETS:
            filename, mime = STATIC_ASSETS[parsed.path]
            asset_path = STATIC_DIR / filename
            if asset_path.is_file():
                self._send_bytes(asset_path.read_bytes(), mime)
                return
            self._send_json({"error": "Asset not found"}, status=404)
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
                self._send_json({"provider": provider, "cases": len(self.cases), "results": rows})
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
