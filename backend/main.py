"""FastAPI backend with SQLite and AI Mule Forensics for TraceGrid."""
from contextlib import asynccontextmanager
from pathlib import Path
import sqlite3
from typing import List, Dict, Any
from fastapi import FastAPI, Body
from fastapi.middleware.cors import CORSMiddleware

from backend.mule_detector import MuleDetector
from backend.trail_tracer import MoneyTrailTracer
from backend.llm_parser import generate_ai_mule_audit, parse_statement_with_llm, generate_ai_trail_narrative

DB = Path(__file__).with_name("tracegrid.sqlite3")

@asynccontextmanager
async def lifespan(app: FastAPI):
    with sqlite3.connect(DB) as db:
        db.execute("CREATE TABLE IF NOT EXISTS transactions (id TEXT PRIMARY KEY, payload TEXT NOT NULL)")
    yield

app = FastAPI(title="R4C TraceGrid AI Forensics API", version="1.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4173", "http://127.0.0.1:4173", "http://localhost:5174"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"]
)

@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "app": "R4C TraceGrid",
        "ai_enabled": True,
        "mule_rules_version": "5-Rule Explainable Engine v1.0"
    }

@app.get("/api/transactions")
def get_transactions():
    with sqlite3.connect(DB) as db:
        rows = db.execute("SELECT payload FROM transactions ORDER BY id").fetchall()
    return {"transactions": [r[0] for r in rows], "count": len(rows)}

@app.post("/api/mules/detect")
def detect_mules(payload: Dict[str, Any] = Body(...)):
    """Runs the 5-rule explainable heuristic detector on transaction data."""
    txs = payload.get("transactions", [])
    detector = MuleDetector(txs)
    mules = detector.detect_all()
    return {"success": True, "count": len(mules), "mules": mules}

@app.post("/api/ai/audit")
def ai_audit(payload: Dict[str, Any] = Body(...)):
    """Runs Rule-Based Mule Detection and LLM Forensic narrative generation."""
    txs = payload.get("transactions", [])
    case_data = payload.get("case", {})
    detector = MuleDetector(txs)
    mules = detector.detect_all()
    audit = generate_ai_mule_audit(case_data, mules)
    return {"success": True, "mules": mules, "audit": audit}

@app.post("/api/ai/parse-text")
def ai_parse_text(payload: Dict[str, Any] = Body(...)):
    """Uses LLM to extract structured transactions from raw unstructured text."""
    text = payload.get("text", "")
    name = payload.get("name", "extracted_statement.txt")
    return parse_statement_with_llm(text, name)

@app.get("/api/cases/{case_id}/trail")
def get_case_trail(
    case_id: str,
    utr: str = "428714563201",
    max_hops: int = 6,
    time_window: float = 72.0,
    min_amount: float = 500.0,
    include_small: bool = True,
    allocation: str = "fifo"
):
    """Traces funds hop-by-hop from a victim transaction UTR."""
    with sqlite3.connect(DB) as db:
        rows = db.execute("SELECT payload FROM transactions").fetchall()
    txs = [json.loads(r[0]) for r in rows] if rows else []
    tracer = MoneyTrailTracer(txs)
    return tracer.trace(
        victim_utr=utr,
        max_hops=max_hops,
        time_window_hours=time_window,
        min_amount=min_amount,
        include_small=include_small,
        allocation_method=allocation
    )

@app.post("/api/trail/trace")
def trace_trail(payload: Dict[str, Any] = Body(...)):
    """Traces money trail from payload transactions and options."""
    txs = payload.get("transactions", [])
    utr = payload.get("utr")
    acc = payload.get("account")
    opts = payload.get("options", {})
    stmt_accs = payload.get("statement_accounts", [])
    tracer = MoneyTrailTracer(txs, statement_accounts=set(stmt_accs))
    return tracer.trace(
        victim_utr=utr,
        start_account=acc,
        max_hops=int(opts.get("max_hops", 6)),
        time_window_hours=float(opts.get("time_window", 72.0)),
        min_amount=float(opts.get("min_amount", 500.0)),
        include_small=bool(opts.get("include_small", True)),
        allocation_method=str(opts.get("allocation", "fifo")),
        merge_parallel=bool(opts.get("merge_parallel", False))
    )

@app.post("/api/ai/trail-explain")
def explain_trail(payload: Dict[str, Any] = Body(...)):
    """Generates an AI plain-English narrative of the trail without altering numbers."""
    trail_data = payload.get("trail", {})
    return generate_ai_trail_narrative(trail_data)
