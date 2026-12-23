"""Optional minimal FastAPI microservice wrapper for serving FraudLens GraphRAG investigations."""

from __future__ import annotations

try:
    from fastapi import FastAPI, HTTPException
    from pydantic import BaseModel
except ImportError as exc:  # pragma: no cover
    raise SystemExit("Install optional API deps first: pip install -r requirements-optional.txt") from exc

from src.agent import VALID_MODES, RiskInvestigationAgent

app = FastAPI(title="FraudLens GraphRAG API", version="0.1.0")
agent = RiskInvestigationAgent()


class InvestigateRequest(BaseModel):
    tx_id: str
    question: str = "Assess transaction risk and cite applicable policies."
    mode: str = "graphrag_agent_guarded"


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/investigate")
def investigate(req: InvestigateRequest) -> dict:
    if req.mode not in VALID_MODES:
        raise HTTPException(status_code=400, detail=f"Invalid mode. Choose from {VALID_MODES}.")
    try:
        return agent.investigate(req.tx_id, req.question, mode=req.mode)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
