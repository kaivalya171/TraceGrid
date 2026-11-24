"""FastAPI backend with SQLite, Rule-Based Forensics and AI Intelligence for TraceGrid."""
from contextlib import asynccontextmanager
from pathlib import Path
import json
import os
import sqlite3
import tempfile
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, Body, Query
from fastapi.middleware.cors import CORSMiddleware

from backend.mule_detector import MuleDetector
from backend.trail_tracer import MoneyTrailTracer
from backend.llm_parser import generate_ai_mule_audit, parse_statement_with_llm, generate_ai_trail_narrative
from backend.cross_case import (
    get_cases_payload,
    get_case_detail_payload,
    get_cross_case_links_payload,
    get_syndicates_payload
)
from backend.dns_ct_history import get_dns_history, get_ct_logs, generate_bsa_63_certificate
from backend.legal_requests import list_templates, generate_legal_draft

ROOT = Path(__file__).resolve().parent.parent
if os.environ.get("VERCEL"):
    DB = Path(tempfile.gettempdir()) / "tracegrid.sqlite3"
else:
    DB = Path(__file__).with_name("tracegrid.sqlite3")

@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        with sqlite3.connect(DB) as db:
            db.execute("CREATE TABLE IF NOT EXISTS transactions (id TEXT PRIMARY KEY, payload TEXT NOT NULL)")
    except Exception as e:
        print("Database init note:", e)
    yield

app = FastAPI(title="R4C TraceGrid AI Forensics API", version="1.2.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

@app.get("/")
@app.get("/api")
@app.get("/health")
@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "app": "R4C TraceGrid Forensics Serverless API",
        "version": "1.2.0",
        "ai_enabled": True,
        "mule_rules_version": "5-Rule Explainable Engine v1.0",
        "jurisdiction": "Bharatiya Nagarik Suraksha Sanhita (BNSS) 2023 / BSA 2023"
    }

@app.get("/transactions")
@app.get("/api/transactions")
def get_transactions():
    try:
        with sqlite3.connect(DB) as db:
            rows = db.execute("SELECT payload FROM transactions ORDER BY id").fetchall()
        return {"transactions": [r[0] for r in rows], "count": len(rows)}
    except Exception:
        return {"transactions": [], "count": 0}

@app.post("/mules/detect")
@app.post("/api/mules/detect")
def detect_mules(payload: Dict[str, Any] = Body(...)):
    """Runs the 5-rule explainable heuristic detector on transaction data."""
    txs = payload.get("transactions", [])
    detector = MuleDetector(txs)
    mules = detector.detect_all()
    return {"success": True, "count": len(mules), "mules": mules}

@app.post("/ai/audit")
@app.post("/api/ai/audit")
def ai_audit(payload: Dict[str, Any] = Body(...)):
    """Runs Rule-Based Mule Detection and LLM Forensic narrative generation."""
    txs = payload.get("transactions", [])
    case_data = payload.get("case", {})
    detector = MuleDetector(txs)
    mules = detector.detect_all()
    audit = generate_ai_mule_audit(case_data, mules)
    return {"success": True, "mules": mules, "audit": audit}

@app.post("/ai/parse-text")
@app.post("/api/ai/parse-text")
def ai_parse_text(payload: Dict[str, Any] = Body(...)):
    """Uses LLM to extract structured transactions from raw unstructured text."""
    text = payload.get("text", "")
    name = payload.get("name", "extracted_statement.txt")
    return parse_statement_with_llm(text, name)

@app.get("/cases")
@app.get("/api/cases")
def get_cases():
    """Returns registry of investigated fraud cases."""
    return get_cases_payload()

@app.get("/cases/{case_id}")
@app.get("/api/cases/{case_id}")
def get_case(case_id: str):
    """Returns forensic detail for a specific case."""
    return get_case_detail_payload(case_id)

@app.get("/cross-case/links")
@app.get("/api/cross-case/links")
def get_cross_case_links(case_id: Optional[str] = Query(None)):
    """Cross-case entity matching matrix linking syndicates."""
    return get_cross_case_links_payload(case_id=case_id)

@app.get("/cross-case/syndicates")
@app.get("/api/cross-case/syndicates")
def get_cross_case_syndicates():
    """Identifies multi-case syndicate fraud rings."""
    return get_syndicates_payload()

@app.get("/intel/dns-history")
@app.get("/api/intel/dns-history")
def dns_history(domain: str = Query("sunrise-invest.in")):
    """Historical DNS resolution tracking Fast-Flux migrations."""
    return get_dns_history(domain)

@app.get("/intel/ct-logs")
@app.get("/api/intel/ct-logs")
def ct_logs(domain: str = Query("sunrise-invest.in")):
    """Certificate Transparency logs with SAN subdomains and SHA3-256 integrity."""
    return get_ct_logs(domain)

@app.post("/legal/bsa-certificate")
@app.post("/api/legal/bsa-certificate")
def bsa_certificate(payload: Dict[str, Any] = Body(...)):
    """Section 63 BSA 2023 Certificate with NIST FIPS 202 SHA3-256 seal."""
    case_id = payload.get("case_id", "TG-CASE")
    officer = payload.get("officer_name", "IO Rajesh Sharma")
    evidence = payload.get("evidence_payload", "")
    return generate_bsa_63_certificate(case_id, officer, evidence)

@app.get("/legal/templates")
@app.get("/api/legal/templates")
def legal_templates():
    """Lists available BNSS 2023 / IT Act statutory notice templates."""
    return {"templates": list_templates()}

@app.post("/legal/generate")
@app.post("/api/legal/generate")
def legal_generate(payload: Dict[str, Any] = Body(...)):
    """Generates formal statutory requisition notices."""
    template_type = payload.get("template_type", "bank_freeze")
    entity_data = payload.get("entity_data", {})
    return generate_legal_draft(template_type, entity_data)

@app.get("/cases/{case_id}/trail")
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
    try:
        with sqlite3.connect(DB) as db:
            rows = db.execute("SELECT payload FROM transactions").fetchall()
        txs = [json.loads(r[0]) for r in rows] if rows else []
    except Exception:
        txs = []
    tracer = MoneyTrailTracer(txs)
    return tracer.trace(
        victim_utr=utr,
        max_hops=max_hops,
        time_window_hours=time_window,
        min_amount=min_amount,
        include_small=include_small,
        allocation_method=allocation
    )

@app.post("/trail/trace")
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

@app.post("/ai/trail-explain")
@app.post("/api/ai/trail-explain")
def explain_trail(payload: Dict[str, Any] = Body(...)):
    """Generates an AI plain-English narrative of the trail without altering numbers."""
    trail_data = payload.get("trail", {})
    return generate_ai_trail_narrative(trail_data)
