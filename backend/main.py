"""FastAPI backend with SQLite and AI Mule Forensics for TraceGrid."""
from contextlib import asynccontextmanager
from pathlib import Path
import sqlite3
from typing import List, Dict, Any
from fastapi import FastAPI, Body
from fastapi.middleware.cors import CORSMiddleware

from backend.mule_detector import MuleDetector
from backend.llm_parser import generate_ai_mule_audit, parse_statement_with_llm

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
