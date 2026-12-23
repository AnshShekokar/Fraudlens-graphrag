"""Core investigation tools: read-only SQLite, BM25 Policy RAG, 2-hop Knowledge GraphRAG, and risk scoring."""

from __future__ import annotations

import json
import math
import re
import sqlite3
from collections import Counter, defaultdict, deque
from contextlib import closing
from pathlib import Path
from typing import Any

from src.guardrails import validate_readonly_sql
from src.seed_data import DB_PATH, POLICIES_PATH

TOKEN_RE = re.compile(r"[a-z0-9_]+")


def _tokenize(text: str) -> list[str]:
    return TOKEN_RE.findall(text.lower())


class SafeSQLTool:
    """Read-only SQLite query tool over accounts, merchants, devices, transactions, and disputes."""

    def __init__(self, db_path: Path = DB_PATH) -> None:
        self.db_path = db_path

    def query(self, sql: str, params: tuple[Any, ...] = ()) -> list[dict[str, Any]]:
        if not validate_readonly_sql(sql):
            raise ValueError(f"Blocked unsafe or non-read-only SQL query: {sql}")
        uri = f"file:{self.db_path.as_posix()}?mode=ro"
        with closing(sqlite3.connect(uri, uri=True)) as conn:
            conn.row_factory = sqlite3.Row
            rows = conn.execute(sql, params).fetchall()
        return [dict(r) for r in rows]

    def fetch_transaction_context(self, tx_id: str) -> dict[str, Any]:
        """Fetch joined transaction, account, merchant, and optional dispute details."""
        sql = """
            SELECT
                t.tx_id, t.account_id, t.merchant_id, t.device_id, t.ip_cluster,
                t.amount_usd, t.currency, t.timestamp, t.country_match, t.velocity_1h,
                t.merchant_note,
                a.region AS account_region, a.account_age_days, a.kyc_verified,
                a.prior_disputes, a.tier, a.account_status, a.card_hash,
                m.name AS merchant_name, m.category AS merchant_category,
                m.age_days AS merchant_age_days, m.chargeback_rate_pct,
                m.avg_ticket_usd, m.kyc_status AS merchant_kyc_status,
                m.operator_account_id,
                d.dispute_id, d.reason_code, d.claim_text, d.filed_days_after
            FROM transactions t
            JOIN accounts a ON a.account_id = t.account_id
            JOIN merchants m ON m.merchant_id = t.merchant_id
            LEFT JOIN disputes d ON d.tx_id = t.tx_id
            WHERE t.tx_id = ?
        """
        rows = self.query(sql, (tx_id,))
        if not rows:
            raise KeyError(f"Transaction not found: {tx_id}")
        return rows[0]


class PolicyBM25Retriever:
    """Zero-dependency BM25 retriever over payment-risk & dispute policy documents."""

    def __init__(self, policies_path: Path = POLICIES_PATH, k1: float = 1.5, b: float = 0.75) -> None:
        self.docs: list[dict[str, str]] = json.loads(policies_path.read_text(encoding="utf-8"))
        self.k1 = k1
        self.b = b
        self.tokenized = [_tokenize(f"{d['title']} {d['text']}") for d in self.docs]
        self.doc_lens = [len(toks) for toks in self.tokenized]
        self.avgdl = sum(self.doc_lens) / max(len(self.doc_lens), 1)
        self.df: Counter[str] = Counter()
        self.tfs: list[Counter[str]] = []
        for toks in self.tokenized:
            tf = Counter(toks)
            self.tfs.append(tf)
            for term in tf:
                self.df[term] += 1

    def search(self, query: str, top_k: int = 3) -> list[dict[str, Any]]:
        q_terms = _tokenize(query)
        n_docs = len(self.docs)
        scored: list[tuple[float, dict[str, str]]] = []
        for doc, tf, dl in zip(self.docs, self.tfs, self.doc_lens):
            score = 0.0
            for term in q_terms:
                freq = tf.get(term, 0)
                if freq == 0:
                    continue
                df = self.df[term]
                idf = math.log(1 + (n_docs - df + 0.5) / (df + 0.5))
                denom = freq + self.k1 * (1 - self.b + self.b * (dl / self.avgdl))
                score += idf * (freq * (self.k1 + 1)) / denom
            if score > 0:
                scored.append((round(score, 4), doc))
        scored.sort(key=lambda x: x[0], reverse=True)
        return [{"policy_id": d["policy_id"], "title": d["title"], "text": d["text"], "score": s} for s, d in scored[:top_k]]


class FraudKnowledgeGraphRAG:
    """Entity Knowledge Graph (Account <-> Device <-> IP <-> Card <-> Merchant) with 2-hop BFS GraphRAG."""

    def __init__(self, db_path: Path = DB_PATH) -> None:
        self.adj: dict[str, set[tuple[str, str]]] = defaultdict(set)
        self.account_status: dict[str, str] = {}
        self.account_meta: dict[str, dict[str, Any]] = {}
        self.merchant_operators: dict[str, str] = {}
        self._build_from_sqlite(db_path)

    def _add_edge(self, u: str, v: str, rel: str) -> None:
        self.adj[u].add((v, rel))
        self.adj[v].add((u, rel))

    def _build_from_sqlite(self, db_path: Path) -> None:
        uri = f"file:{db_path.as_posix()}?mode=ro"
        with closing(sqlite3.connect(uri, uri=True)) as conn:
            conn.row_factory = sqlite3.Row
            for row in conn.execute("SELECT account_id, card_hash, account_status, account_age_days, kyc_verified FROM accounts"):
                aid = row["account_id"]
                self.account_status[aid] = row["account_status"]
                self.account_meta[aid] = {
                    "age_days": row["account_age_days"],
                    "kyc_verified": bool(row["kyc_verified"]),
                }
                if row["card_hash"]:
                    self._add_edge(f"ACC:{aid}", f"CARD:{row['card_hash']}", "USES_CARD")

            for row in conn.execute("SELECT merchant_id, operator_account_id FROM merchants"):
                if row["operator_account_id"]:
                    self.merchant_operators[row["merchant_id"]] = row["operator_account_id"]
                    self._add_edge(f"MERCH:{row['merchant_id']}", f"ACC:{row['operator_account_id']}", "OPERATED_BY")

            for row in conn.execute("SELECT account_id, device_id, ip_cluster FROM transactions"):
                aid = row["account_id"]
                self._add_edge(f"ACC:{aid}", f"DEV:{row['device_id']}", "USED_DEVICE")
                self._add_edge(f"ACC:{aid}", f"IP:{row['ip_cluster']}", "USED_IP")

    def retrieve_subgraph(self, account_id: str, merchant_id: str, max_hops: int = 2) -> dict[str, Any]:
        """Traverse entity neighborhood around buyer (account) to detect fraud rings or collusion."""
        start = f"ACC:{account_id}"
        target_operator = self.merchant_operators.get(merchant_id)
        # Allow traversing Account -> Entity -> Account (up to 4 edge hops = 2 entity-to-entity hops)
        max_edge_depth = max_hops * 2
        visited: dict[str, int] = {start: 0}
        parents: dict[str, tuple[str, str] | None] = {start: None}
        q: deque[str] = deque([start])

        confirmed_fraud_hits: list[dict[str, Any]] = []
        collusion_hits: list[dict[str, Any]] = []

        while q:
            node = q.popleft()
            depth = visited[node]
            if depth >= max_edge_depth:
                continue
            for nxt, rel in sorted(self.adj.get(node, ())):
                if nxt in visited:
                    continue
                visited[nxt] = depth + 1
                parents[nxt] = (node, rel)
                if nxt.startswith("ACC:") and nxt != start:
                    linked_acc = nxt.split(":", 1)[1]
                    status = self.account_status.get(linked_acc, "ACTIVE")
                    path = self._reconstruct_path(nxt, parents)
                    strength = self._assess_path_strength(nxt, depth + 1, parents)
                    if status == "CONFIRMED_FRAUD":
                        confirmed_fraud_hits.append(
                            {
                                "linked_account": linked_acc,
                                "edge_depth": depth + 1,
                                "path": path,
                                "path_strength": strength,
                            }
                        )
                    if target_operator and linked_acc == target_operator:
                        collusion_hits.append(
                            {
                                "linked_operator": linked_acc,
                                "merchant_id": merchant_id,
                                "edge_depth": depth + 1,
                                "path": path,
                                "path_strength": strength,
                            }
                        )
                q.append(nxt)

        evidence_tags: list[str] = []
        if confirmed_fraud_hits:
            evidence_tags.append("GRAPH:CONFIRMED_FRAUD")
        if collusion_hits:
            evidence_tags.append("GRAPH:LINKED_MERCHANT_OPERATOR")

        return {
            "start_account": account_id,
            "merchant_id": merchant_id,
            "nodes_visited": len(visited),
            "confirmed_fraud_hits": confirmed_fraud_hits,
            "collusion_hits": collusion_hits,
            "evidence_tags": evidence_tags,
            "summary": self._textualize(confirmed_fraud_hits, collusion_hits),
        }

    def _assess_path_strength(self, node: str, edge_depth: int, parents: dict[str, tuple[str, str] | None]) -> str:
        """Distinguish strong direct/card/young-relay fraud links from weak 2-hop shared-device links."""
        if edge_depth <= 2:
            return "STRONG"
        # Walk intermediate nodes and relations along the path
        curr = node
        rels: list[str] = []
        bridge_accounts: list[str] = []
        while parents[curr] is not None:
            prev, rel = parents[curr]  # type: ignore[misc]
            rels.append(rel)
            if prev.startswith("ACC:") and parents[prev] is not None:
                bridge_accounts.append(prev.split(":", 1)[1])
            curr = prev
        if "USES_CARD" in rels:
            return "STRONG"
        for aid in bridge_accounts:
            meta = self.account_meta.get(aid, {"age_days": 0, "kyc_verified": False})
            if meta["age_days"] < 90 or not meta["kyc_verified"]:
                return "STRONG"
        return "WEAK"

    @staticmethod
    def _reconstruct_path(node: str, parents: dict[str, tuple[str, str] | None]) -> str:
        parts = [node]
        curr = node
        while parents[curr] is not None:
            prev, rel = parents[curr]  # type: ignore[misc]
            parts.append(f"-[{rel}]-")
            parts.append(prev)
            curr = prev
        parts.reverse()
        return " ".join(parts)

    @staticmethod
    def _textualize(fraud_hits: list[dict[str, Any]], collusion_hits: list[dict[str, Any]]) -> str:
        lines: list[str] = []
        for h in fraud_hits:
            lines.append(f"CONFIRMED_FRAUD link ({h['edge_depth']} edges): {h['path']}")
        for h in collusion_hits:
            lines.append(f"LINKED_MERCHANT_OPERATOR collusion ({h['edge_depth']} edges): {h['path']}")
        return "; ".join(lines) if lines else "No risky 2-hop graph links found."


def compute_numeric_risk_score(ctx: dict[str, Any], graph_info: dict[str, Any] | None = None) -> dict[str, Any]:
    """Transparent interpretable risk-scoring helper combining SQL and optional graph signals."""
    score = 0.0
    reasons: list[str] = []
    ticket_ratio = ctx["amount_usd"] / max(ctx["avg_ticket_usd"], 1.0)

    if ctx["velocity_1h"] >= 6 and ctx["country_match"] == 0:
        score += 0.65
        reasons.append(f"velocity_1h={ctx['velocity_1h']} with country_mismatch")
    if ticket_ratio >= 5.0 and ctx["merchant_kyc_status"] != "VERIFIED":
        score += 0.45
        reasons.append(f"amount {ticket_ratio:.1f}x merchant avg ticket on unverified merchant")
    if ctx["chargeback_rate_pct"] >= 4.5:
        score += 0.50
        reasons.append(f"merchant chargeback_rate={ctx['chargeback_rate_pct']}%")
    elif ctx["chargeback_rate_pct"] >= 2.5 or (ctx["merchant_age_days"] < 30 and ctx["merchant_kyc_status"] != "VERIFIED"):
        score += 0.30
        reasons.append(f"elevated merchant risk (cb={ctx['chargeback_rate_pct']}%, age={ctx['merchant_age_days']}d)")

    if graph_info:
        if graph_info["confirmed_fraud_hits"]:
            score += 0.75
            reasons.append("2-hop link to CONFIRMED_FRAUD account")
        if graph_info["collusion_hits"]:
            score += 0.40
            reasons.append("buyer linked to merchant operator account")

    return {"risk_score": round(min(score, 1.0), 3), "ticket_ratio": round(ticket_ratio, 2), "reasons": reasons}
