"""Zero-dependency LLM backend abstraction for comparing baseline, open-source HF, Gemini, and OpenAI-compatible models."""

from __future__ import annotations

import json
import os
import urllib.request
from typing import Any


class LLMClient:
    """Calls a configured LLM provider over stdlib urllib, or falls back to the offline baseline."""

    def __init__(self, provider: str | None = None) -> None:
        self.provider = (provider or os.getenv("FRAUDLENS_LLM_PROVIDER", "baseline")).lower()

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
        api_key = os.environ["GEMINI_API_KEY"]
        model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.0, "responseMimeType": "application/json"},
        }
        body = self._post_json(url, payload, headers={"Content-Type": "application/json"})
        text = body["candidates"][0]["content"]["parts"][0]["text"]
        return json.loads(text)

    def _call_openai_compatible(self, prompt: str) -> dict[str, Any]:
        api_key = os.environ["OPENAI_API_KEY"]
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
        body = self._post_json(url, payload, headers={"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"})
        return json.loads(body["choices"][0]["message"]["content"])

    def _call_huggingface(self, prompt: str) -> dict[str, Any]:
        token = os.environ["HF_TOKEN"]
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
        body = self._post_json(url, payload, headers={"Content-Type": "application/json", "Authorization": f"Bearer {token}"})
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
    def _post_json(url: str, payload: dict[str, Any], headers: dict[str, str]) -> dict[str, Any]:
        req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode("utf-8"))
