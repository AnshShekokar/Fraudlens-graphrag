"""Zero-dependency LLM backend abstraction with safe .env auto-loading."""

from __future__ import annotations

import json
import os
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
SUPPORTED_PROVIDERS = ("baseline", "gemini", "openai_compatible", "huggingface")


def load_dotenv(paths: list[Path] | None = None) -> None:
    """Populate os.environ from .env files without overwriting already-set variables."""
    candidates = paths if paths is not None else [ROOT_DIR / ".env", Path.home() / ".env"]
    for path in candidates:
        try:
            if not path.is_file():
                continue
            for raw_line in path.read_text(encoding="utf-8").splitlines():
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, value = line.split("=", 1)
                key = key.strip()
                value = value.strip().strip('"').strip("'")
                if key and value and key not in os.environ:
                    os.environ[key] = value
        except OSError:
            continue


def available_providers() -> dict[str, bool]:
    """Report which providers have credentials configured (booleans only, never values)."""
    load_dotenv()
    return {
        "baseline": True,
        "gemini": bool(os.environ.get("GEMINI_API_KEY")),
        "openai_compatible": bool(os.environ.get("OPENAI_API_KEY")),
        "huggingface": bool(os.environ.get("HF_TOKEN")),
    }


class LLMClient:
    """Calls a configured LLM provider over stdlib urllib, or falls back to the offline baseline."""

    def __init__(self, provider: str | None = None) -> None:
        load_dotenv()
        self.provider = (provider or os.getenv("FRAUDLENS_LLM_PROVIDER", "baseline")).lower()
        if self.provider not in SUPPORTED_PROVIDERS:
            raise ValueError(f"Unsupported LLM provider '{self.provider}'. Choose from {SUPPORTED_PROVIDERS}.")

    def synthesize_decision(self, prompt: str) -> dict[str, Any]:
        """Request a structured JSON risk decision from a live LLM endpoint."""
        if self.provider == "baseline":
            raise RuntimeError("Use deterministic local decision logic when provider='baseline'.")
        if self.provider == "gemini":
            return self._call_gemini(prompt)
        if self.provider == "openai_compatible":
            return self._call_openai_compatible(prompt)
        if self.provider == "huggingface":
            return self._call_huggingface(prompt)
        raise ValueError(f"Unsupported LLM provider: {self.provider}")

    def _call_gemini(self, prompt: str) -> dict[str, Any]:
        api_key = os.environ.get("GEMINI_API_KEY")
        if not api_key:
            raise RuntimeError("GEMINI_API_KEY is not set. Save it in .env or your environment first.")
        model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.0, "responseMimeType": "application/json"},
        }
        body = self._post_json(url, payload, headers={"Content-Type": "application/json"})
        text = body["candidates"][0]["content"]["parts"][0]["text"]
        return self._parse_json_lenient(text)

    def _call_openai_compatible(self, prompt: str) -> dict[str, Any]:
        api_key = os.environ.get("OPENAI_API_KEY")
        if not api_key:
            raise RuntimeError("OPENAI_API_KEY is not set. Save it in .env or your environment first.")
        base_url = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
        model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
        url = f"{base_url}/chat/completions"
        payload = {
            "model": model,
            "temperature": 0.0,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": "You are a payment-risk analyst. Respond ONLY with valid JSON."},
                {"role": "user", "content": prompt},
            ],
        }
        body = self._post_json(
            url,
            payload,
            headers={"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"},
        )
        return self._parse_json_lenient(body["choices"][0]["message"]["content"])

    def _call_huggingface(self, prompt: str) -> dict[str, Any]:
        token = os.environ.get("HF_TOKEN")
        if not token:
            raise RuntimeError("HF_TOKEN is not set. Save it in .env or your environment first.")
        model = os.getenv("HF_MODEL", "meta-llama/Llama-3.1-8B-Instruct")
        url = "https://router.huggingface.co/v1/chat/completions"
        payload = {
            "model": model,
            "temperature": 0.0,
            "messages": [
                {"role": "system", "content": "Return JSON with keys: decision, rationale, citations."},
                {"role": "user", "content": prompt},
            ],
        }
        body = self._post_json(
            url,
            payload,
            headers={"Content-Type": "application/json", "Authorization": f"Bearer {token}"},
        )
        return self._parse_json_lenient(body["choices"][0]["message"]["content"])

    @staticmethod
    def _parse_json_lenient(raw: str) -> dict[str, Any]:
        """Strip optional markdown code fences returned by some open-source models."""
        text = raw.strip()
        if text.startswith("```"):
            lines = text.splitlines()
            if lines and lines[0].startswith("```"):
                lines = lines[1:]
            if lines and lines[-1].strip() == "```":
                lines = lines[:-1]
            text = "\n".join(lines).strip()
        return json.loads(text)

    @staticmethod
    def _post_json(url: str, payload: dict[str, Any], headers: dict[str, str], max_retries: int = 4) -> dict[str, Any]:
        data = json.dumps(payload).encode("utf-8")
        for attempt in range(max_retries + 1):
            req = urllib.request.Request(url, data=data, headers=headers, method="POST")
            try:
                with urllib.request.urlopen(req, timeout=60) as resp:
                    return json.loads(resp.read().decode("utf-8"))
            except urllib.error.HTTPError as exc:
                err_snippet = exc.read().decode("utf-8", errors="replace")[:300]
                if exc.code in (429, 500, 502, 503, 504) and attempt < max_retries:
                    time.sleep(min(2.0 * (2**attempt), 20.0))
                    continue
                raise RuntimeError(f"LLM HTTP {exc.code}: {err_snippet}") from exc
            except (urllib.error.URLError, TimeoutError) as exc:
                if attempt < max_retries:
                    time.sleep(min(2.0 * (2**attempt), 15.0))
                    continue
                raise RuntimeError(f"LLM network error: {exc}") from exc
        raise RuntimeError("LLM request failed after retries.")
