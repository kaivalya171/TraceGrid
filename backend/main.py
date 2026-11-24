"""Small optional local API for the synthetic TraceGrid demo."""
from contextlib import asynccontextmanager
from pathlib import Path
import sqlite3
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

DB = Path(__file__).with_name("tracegrid.sqlite3")

@asynccontextmanager
async def lifespan(app: FastAPI):
    with sqlite3.connect(DB) as db:
        db.execute("CREATE TABLE IF NOT EXISTS transactions (id TEXT PRIMARY KEY, payload TEXT NOT NULL)")
    yield

app = FastAPI(title="TraceGrid Synthetic Demo API", version="1.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:4173"], allow_methods=["GET", "POST"], allow_headers=["*"])

@app.get("/api/health")
def health():
    return {"status": "ok", "mode": "synthetic-demo", "external_connections": False}

@app.get("/api/transactions")
def transactions():
    with sqlite3.connect(DB) as db:
        rows = db.execute("SELECT payload FROM transactions ORDER BY id").fetchall()
    return {"transactions": [r[0] for r in rows], "count": len(rows)}
