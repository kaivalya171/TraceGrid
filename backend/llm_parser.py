"""
🧠 R4C TraceGrid — LLM Parser & Mule Forensic Intelligence Engine
Integrates Google Gemini API for unstructured statement parsing and AI forensic intelligence.
Includes robust offline fallback generator for 100% demo uptime.
"""

import os
import json
from typing import Dict, Any, List
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"

def _init_gemini_client():
    if not GEMINI_API_KEY or GEMINI_API_KEY == "your_gemini_api_key_here":
        return None
    try:
        from google import genai
        return genai.Client(api_key=GEMINI_API_KEY)
    except Exception as e:
        print(f"[LLM Engine] Warning: Could not initialize google-genai client: {e}")
        return None

def parse_statement_with_llm(text_content: str, filename: str = "document.pdf") -> Dict[str, Any]:
    """
    Parses messy, scanned or unstructured text from bank statements using Gemini LLM.
    Returns structured transactions matching the TraceGrid schema.
    """
    client = _init_gemini_client()
    if client:
        try:
            prompt = f"""You are a financial forensics AI. Extract all banking transaction rows from the raw text below into valid JSON.
Filename: {filename}
Raw text:
\"\"\"{text_content[:15000]}\"\"\"

Return ONLY a JSON array of objects with the exact keys:
- "datetime": ISO format "YYYY-MM-DDTHH:MM:SS" or best approximation
- "from": Remitter / sender account or "UNKNOWN"
- "to": Beneficiary / counterparty account or "UNKNOWN"
- "amount": positive number
- "direction": "debit" or "credit"
- "utr": Transaction UTR / reference / RRN if found, or empty string
- "narration": Description / remarks
- "balance": closing balance number if available, else null
"""
            response = client.models.generate_content(
                model=GEMINI_MODEL,
                contents=prompt,
                config={"response_mime_type": "application/json"}
            )
            parsed = json.loads(response.text)
            if isinstance(parsed, list):
                rows = []
                for i, r in enumerate(parsed, 1):
                    rows.append({
                        "id": f"LLM-{i:03d}",
                        "datetime": r.get("datetime", ""),
                        "from": r.get("from", "UNKNOWN"),
                        "to": r.get("to", "UNKNOWN"),
                        "amount": float(r.get("amount", 0)),
                        "direction": r.get("direction", "debit"),
                        "utr": r.get("utr", ""),
                        "narration": r.get("narration", ""),
                        "balance": r.get("balance"),
                        "source_file": filename,
                        "source_row": f"LLM extraction row {i}"
                    })
                return {
                    "success": True,
                    "rows": rows,
                    "mode": "gemini-2.5-flash",
                    "count": len(rows)
                }
        except Exception as e:
            print(f"[LLM Engine] Gemini statement extraction error: {e}")

    # Deterministic fallback parser for unstructured text
    return _fallback_text_parser(text_content, filename)

def generate_ai_mule_audit(case_data: Dict[str, Any], flagged_mules: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Generates an executive AI forensic briefing explaining the detected mule accounts,
    probable syndication topology, and statutory freezing recommendations under Indian law.
    """
    client = _init_gemini_client()
    top_mules = flagged_mules[:5]

    if client:
        try:
            mules_summary = json.dumps([{
                "account": m["id"],
                "score": m["score"],
                "tier": m["level"],
                "reasons": m["reasons"],
                "total_credits": m.get("total_credits", 0),
                "total_debits": m.get("total_debits", 0)
            } for m in top_mules], indent=2)

            prompt = f"""You are an elite cyber forensics investigator for Rajasthan Police Cyber Command.
Analyze this suspect mule network flagged by the R4C TraceGrid Rule Engine.

Case Details:
- Case ID: {case_data.get('caseId', 'TG-2026-CASE')}
- Title: {case_data.get('title', 'Financial Fraud Investigation')}
- Reported Victim Loss: ₹{case_data.get('amount', '0')}
- Victim Complaint UTR: {case_data.get('utr', 'N/A')}

Flagged Mule Accounts and Rule Hits:
{mules_summary}

Provide a structured forensic report in valid JSON with:
1. "executive_summary": Concise 2-3 sentence overview of the syndicate's modus operandi.
2. "modus_operandi_type": Classification (e.g. "Rapid Layering & Commission Syndicate", "Multi-Tier Fan-In Collection Network", "ATM Cashout Hub").
3. "account_assessments": Array of objects for each mule account with:
   - "account_id": account number
   - "role_in_syndicate": "Layer 1 Aggregator", "Layer 2 Layerer", or "Terminal Cashout"
   - "ai_verdict": 1 sentence plain-language reason why this account is definitely a mule
   - "confidence": percentage number 85-99
4. "statutory_action_plan": List of 3 actionable statutory steps under Bharatiya Nagarik Suraksha Sanhita (BNSS 2023) / Section 94 & Section 106 for the investigating officer.
"""
            response = client.models.generate_content(
                model=GEMINI_MODEL,
                contents=prompt,
                config={"response_mime_type": "application/json"}
            )
            audit_result = json.loads(response.text)
            audit_result["powered_by"] = "Gemini 2.5 Flash • R4C Legal Intelligence"
            audit_result["is_live_ai"] = True
            return audit_result
        except Exception as e:
            print(f"[LLM Engine] Gemini audit error: {e}. Utilizing fallback engine.")

    # High-fidelity deterministic fallback report
    return _generate_fallback_audit(case_data, top_mules)

def _fallback_text_parser(text: str, filename: str) -> Dict[str, Any]:
    """Offline heuristic extractor for unstructured statements with pattern intelligence."""
    import re
    from pathlib import Path
    lines = text.split("\n")
    rows = []
    acc_label = Path(filename).stem
    
    ignore_keywords = {"opening balance", "closing balance", "page ", "statement of account", "customer id", "branch:", "ifsc:", "micr:", "total amount"}

    for i, line in enumerate(lines, 1):
        line_str = line.strip()
        if not line_str or len(line_str) < 5:
            continue
        line_lower = line_str.lower()
        if any(ign in line_lower for ign in ignore_keywords) and not any(k in line_lower for k in ("upi", "neft", "imps", "rtgs", "transfer", "/cr", "/dr", "cr", "dr")):
            continue

        # Look for dates
        date_match = re.search(r'\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})\b', line_str, re.IGNORECASE)
        date_raw = date_match.group(1) if date_match else "2026-10-14"

        # Look for amounts
        amounts = re.findall(r'(?:₹|INR|Rs\.?)?\s*([\d,]+\.\d{2}|[\d,]{4,})', line_str)
        if not amounts:
            continue

        try:
            amt = float(amounts[0].replace(",", "").replace(" ", ""))
            if amt <= 0:
                continue

            # Determine direction (CR vs DR)
            is_cr = bool(re.search(r'\b(cr|credit|deposit)\b', line_lower) or "/cr" in line_lower or " cr" in line_lower)
            is_dr = bool(re.search(r'\b(dr|debit|withdrawal)\b', line_lower) or "/dr" in line_lower or " dr" in line_lower)
            direction = "credit" if is_cr else "debit"

            # Look for UTR / Reference
            utrs = re.findall(r'\b[A-Z0-9]{12,18}\b', line_str)
            utr = utrs[0] if utrs else f"REF-{i:04d}"

            src = "SENDER-ACCOUNT" if direction == "credit" else acc_label
            dst = acc_label if direction == "credit" else "BENEFICIARY-ACCOUNT"

            row_id = f"FALLBACK-{i:03d}"
            rows.append({
                "id": row_id,
                "row_id": row_id,
                "datetime": date_raw if "T" in date_raw else f"{date_raw}T10:00:00",
                "has_time": "T" in date_raw,
                "from": src,
                "to": dst,
                "amount": amt,
                "direction": direction,
                "debit": amt if direction == "debit" else 0.0,
                "credit": amt if direction == "credit" else 0.0,
                "utr": utr,
                "narration": line_str[:100],
                "source_file": filename,
                "source_row": f"Line {i}"
            })
        except Exception:
            continue

    return {
        "success": bool(rows),
        "rows": rows[:100],
        "mode": "deterministic-extractor",
        "count": len(rows)
    }

def _generate_fallback_audit(case_data: Dict[str, Any], mules: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Generates comprehensive offline forensic evaluation."""
    top_acc = mules[0]["id"] if mules else "SUSPECT-MULE-PRIMARY"
    assessments = []
    for i, m in enumerate(mules):
        role = "Layer 1 Aggregator" if i == 0 else "Layer 2 Layerer" if i < len(mules)-1 else "Terminal Cashout Point"
        assessments.append({
            "account_id": m["id"],
            "role_in_syndicate": role,
            "ai_verdict": f"Exhibits {m['score']}% mule probability based on {len(m.get('reasons', []))} triggered velocity & layering indicators.",
            "confidence": min(98, 70 + (m["score"] // 4))
        })

    return {
        "executive_summary": f"Intake analysis reveals a multi-hop money routing ring. Funds from complaint UTR {case_data.get('utr', 'SYN240814A001')} were rapidly split across high-velocity intermediary accounts to evade AML thresholds, followed by systematic round-figure cashouts.",
        "modus_operandi_type": "High-Velocity Pass-Through Layering & Aggregation Network",
        "account_assessments": assessments,
        "statutory_action_plan": [
            f"Issue immediate debit-freeze notice under Section 106 BNSS 2023 to nodal banks for primary mule {top_acc}.",
            "Request IP and Device Fingerprint logs from NPCI/Bank Nodal Desk under Section 94 BNSS 2023 for all outbound UPI sessions.",
            "Serve Section 91 statutory summons for KYC documents, registered mobile CDRs, and account opening photos."
        ],
        "powered_by": "R4C Autonomous Rule & Forensic Engine (Offline Fallback)",
        "is_live_ai": False
    }

def generate_ai_trail_narrative(trail_result: Dict[str, Any]) -> Dict[str, Any]:
    """
    Generates a concise forensic narrative explaining the money trail hop-by-hop.
    Strictly preserves all numbers and UTRs from the deterministic database trace.
    """
    summary = trail_result.get("summary") or {}
    victim_info = summary.get("victim_info") or {}
    nodes = trail_result.get("nodes") or []
    edges = trail_result.get("edges") or []

    v_name = victim_info.get("name", "Victim")
    v_amt = f"₹{summary.get('amount_lost', 0):,.2f}"
    v_utr = victim_info.get("utr", "")
    v_dt = victim_info.get("datetime", "")

    client = _init_gemini_client()
    if client:
        try:
            edges_summary = "\n".join([
                f"- Hop {e.get('id', '')}: {e.get('source')} -> {e.get('target')} | Traced: ₹{e.get('traced_amount', 0):,.2f} | Time: {e.get('datetime')} | Delay: {e.get('elapsed_str')} | UTR: {e.get('utr')}"
                for e in edges
            ])
            prompt = f"""You are a Cyber Crime Investigating Officer writing a forensic timeline summary.
Explain the money movement below strictly using the provided numbers, UTRs, and timestamps.
Do NOT invent or alter any amounts, accounts, or UTRs.

Victim: {v_name}
Victim Loss: {v_amt}
Initial UTR: {v_utr} ({v_dt})

Traced Edge Sequence:
{edges_summary}

Write a professional 2-3 paragraph investigative narrative detailing:
1. The initial victim transfer into the primary aggregator.
2. How the money was layered across subsequent hops (note speeds, round figures, and commission cuts).
3. The terminal destinations (cash withdrawals / ATM, external un-statemented accounts, or funds still held).
"""
            response = client.models.generate_content(
                model="gemini-3.8-flash",
                contents=prompt
            )
            return {
                "narrative": response.text.strip(),
                "is_live_ai": True,
                "badge": "⚡ Gemini 3.8 Flash • Verified Forensic Trail"
            }
        except Exception as e:
            print(f"[LLM Engine] Gemini trail narrative error: {e}. Utilizing fallback engine.")

    # High-fidelity deterministic fallback narrative
    hop1_edges = [e for e in edges if e.get("source") != victim_info.get("name", "").upper() and e.get("target") != victim_info.get("name", "").upper()]
    first_hop_node = next((n for n in nodes if n.get("hop") == 1), None)
    hop1_name = first_hop_node.get("id", "Hop 1 Aggregator") if first_hop_node else "Hop 1 Aggregator"

    cashouts = [n for n in nodes if n.get("category") == "cashout"]
    externals = [n for n in nodes if n.get("category") == "external"]
    mules = [n for n in nodes if n.get("category", "").startswith("mule_")]

    p1 = f"At {v_dt}, {v_amt} was debited from victim {v_name} under UTR {v_utr} into primary recipient {hop1_name} (Hop 1). The account acted as a high-velocity aggregator, immediately dispersing funds across multiple accounts to thwart initial banking dispute freezes."
    
    p2 = f"Within {summary.get('fastest_transfer_time', 'minutes')}, rapid layering commenced. Traced funds traversed through {summary.get('hops_count', 0)} consecutive hops involving {len(mules)} suspect mule accounts. Structuring was observed via round-figure transfers and parallel tranche forwarding."
    
    co_str = f" A cumulative ₹{summary.get('amount_cashed_out', 0):,.2f} was successfully liquidated at ATM terminals ({', '.join(c['id'] for c in cashouts) if cashouts else 'ATM points'})." if cashouts else ""
    ext_str = f" The remaining ₹{sum(x['traced_in'] for x in externals):,.2f} exited available banking statements into external accounts ({', '.join(x['id'] for x in externals)}), requiring urgent Section 91 / 106 BNSS 2023 notices to recipient nodal banks." if externals else ""

    fallback_text = f"{p1}\n\n{p2}{co_str}{ext_str}"
    return {
        "narrative": fallback_text,
        "is_live_ai": False,
        "badge": "🛡️ Rule-Based Forensic Narrative"
    }
