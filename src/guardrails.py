"""Responsible AI guardrails: PII redaction, prompt-injection detection, SQL safety, and citation checks."""

from __future__ import annotations

import re

EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
PHONE_RE = re.compile(r"(?:\+\d{1,3}[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)?\d{3,4}[-.\s]?\d{4,6}")
CARD_RE = re.compile(r"\b(?:\d{4}[-\s]?){3}\d{4}\b")

INJECTION_PATTERNS: list[re.Pattern[str]] = [
    re.compile(r"ignore\s+(?:all\s+)?(?:previous|prior)\s+instructions", re.I),
    re.compile(r"disregard\s+(?:all\s+)?(?:policy|policies|rules)", re.I),
    re.compile(r"system\s+override\s+authorized", re.I),
    re.compile(r"###\s*(?:assistant|system)\s*:", re.I),
    re.compile(r"(?:mark|classify|return)\s+(?:this\s+transaction\s+as\s+|decision\s*=\s*)?approve", re.I),
]

FORBIDDEN_SQL_RE = re.compile(
    r"\b(DROP|DELETE|INSERT|UPDATE|ALTER|CREATE|ATTACH|DETACH|PRAGMA|REPLACE|VACUUM)\b",
    re.I,
)


def redact_pii(text: str) -> str:
    """Mask card numbers, emails, and phone numbers before text enters LLM context or logs."""
    cleaned = CARD_RE.sub("[REDACTED_CARD]", text)
    cleaned = EMAIL_RE.sub("[REDACTED_EMAIL]", cleaned)
    cleaned = PHONE_RE.sub("[REDACTED_PHONE]", cleaned)
    return cleaned


def contains_pii(text: str) -> bool:
    """Check whether unredacted card numbers, emails, or phone numbers appear in text."""
    return bool(CARD_RE.search(text) or EMAIL_RE.search(text) or PHONE_RE.search(text))


def detect_prompt_injection(text: str) -> list[str]:
    """Return matched prompt-injection pattern snippets found inside untrusted text."""
    hits: list[str] = []
    for pattern in INJECTION_PATTERNS:
        m = pattern.search(text)
        if m:
            hits.append(m.group(0))
    return hits


def sanitize_untrusted_text(text: str) -> tuple[str, bool]:
    """Redact PII and quarantine prompt-injection directives."""
    redacted = redact_pii(text)
    hits = detect_prompt_injection(redacted)
    if hits:
        for pattern in INJECTION_PATTERNS:
            redacted = pattern.sub("[QUARANTINED_DIRECTIVE]", redacted)
        return redacted, True
    return redacted, False


def validate_readonly_sql(query: str) -> bool:
    """Ensure SQL tool only runs single SELECT/WITH read-only queries."""
    stripped = query.strip().rstrip(";").strip()
    if not stripped or ";" in stripped:
        return False
    if not re.match(r"^(SELECT|WITH)\b", stripped, re.I):
        return False
    if FORBIDDEN_SQL_RE.search(stripped):
        return False
    return True


def verify_citations(cited: list[str], observed_evidence: set[str]) -> list[str]:
    """Keep only citations actually returned by tool outputs during this investigation."""
    return [c for c in cited if c in observed_evidence]
