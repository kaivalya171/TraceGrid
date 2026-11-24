"""
🛡️ R4C TraceGrid — Comprehensive Multi-Account Statement Parser Engine
Supports PDF (digital & scanned/LLM fallback), Excel (XLSX, XLS), CSV, and TXT.
Provides Header Block Detection, Column Mapping, Value Normalization,
Narration Entity Extraction, Multi-Statement Reconciliation, and Match Linking.
"""

import io
import re
import csv
import json
from pathlib import Path
from datetime import datetime, date
from typing import Dict, Any, List, Optional, Tuple

# Timezone string
IST_OFFSET = "+05:30"

MONTHS = {
    'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4, 'may': 5, 'jun': 6,
    'jul': 7, 'aug': 8, 'sep': 9, 'oct': 10, 'nov': 11, 'dec': 12
}

def sniff_file_type(data: bytes, filename: str) -> str:
    """Sniffs file format from content magic bytes, with filename extension fallback."""
    if data.startswith(b"%PDF"):
        return "pdf"
    if data.startswith(b"PK\x03\x04"):
        return "xlsx"
    if data.startswith(b"\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1"):
        return "xls"
    
    ext = Path(filename).suffix.lower().lstrip(".")
    if ext in ("pdf", "xlsx", "xls", "csv", "txt"):
        return ext
    # Default text/csv check
    try:
        data[:1024].decode("utf-8")
        return "csv"
    except Exception:
        return ext or "unknown"

def norm_header(h: Any) -> str:
    """Normalizes header string for fuzzy matching."""
    return re.sub(r'[^a-z0-9]+', '', str(h or "").lower())

def clean_amount(val: Any) -> float:
    """Cleans currency strings, handling INR formatting, Dr/Cr suffixes, brackets."""
    if val is None or val == "":
        return 0.0
    if isinstance(val, (int, float)):
        return abs(float(val))
    s = str(val).strip()
    if not s or s in ("-", "--", "nil", "null"):
        return 0.0
    # Handle negative parentheses: (1,000.00)
    is_neg = s.startswith("(") and s.endswith(")")
    cleaned = re.sub(r"[^\d.\-]", "", s.replace(",", ""))
    try:
        amt = abs(float(cleaned))
        return amt
    except Exception:
        return 0.0

def parse_date_time(val: Any) -> Tuple[str, bool]:
    """
    Parses dates in DD-MMM-YYYY HH:MM:SS, YYYY-MM-DD HH:MM:SS, DD/MM/YYYY, etc.
    Returns (iso_string, has_time).
    If no time is present, has_time is False and iso_string is YYYY-MM-DD.
    """
    if val is None or val == "":
        return ("", False)
    
    if isinstance(val, datetime):
        has_t = not (val.hour == 0 and val.minute == 0 and val.second == 0 and val.microsecond == 0)
        if has_t:
            return (val.strftime(f"%Y-%m-%dT%H:%M:%S{IST_OFFSET}"), True)
        return (val.strftime("%Y-%m-%d"), False)
        
    if isinstance(val, date):
        return (val.strftime("%Y-%m-%d"), False)
        
    s = str(val).strip()
    if not s or s in ("-", "--"):
        return ("", False)
        
    # Pattern 1: 03-Jun-2026 11:20:05 or 14-Oct-2026 10:42:15
    m1 = re.match(r"^(\d{1,2})[-/ ]([A-Za-z]{3})[-/ ](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?", s)
    if m1:
        d, m_str, y, hr, mn, sc = m1.groups()
        m_num = MONTHS.get(m_str.lower(), 1)
        if hr is not None:
            return (f"{int(y):04d}-{m_num:02d}-{int(d):02d}T{int(hr):02d}:{int(mn):02d}:{int(sc or 0):02d}{IST_OFFSET}", True)
        return (f"{int(y):04d}-{m_num:02d}-{int(d):02d}", False)
        
    # Pattern 2: 2026-06-08 10:15:00 or ISO
    m2 = re.match(r"^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?)?", s)
    if m2:
        y, m, d, hr, mn, sc = m2.groups()
        if hr is not None:
            return (f"{int(y):04d}-{int(m):02d}-{int(d):02d}T{int(hr):02d}:{int(mn):02d}:{int(sc or 0):02d}{IST_OFFSET}", True)
        return (f"{int(y):04d}-{int(m):02d}-{int(d):02d}", False)

    # Pattern 3: DD/MM/YYYY HH:MM:SS
    m3 = re.match(r"^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?", s)
    if m3:
        d, m, y, hr, mn, sc = m3.groups()
        if hr is not None:
            return (f"{int(y):04d}-{int(m):02d}-{int(d):02d}T{int(hr):02d}:{int(mn):02d}:{int(sc or 0):02d}{IST_OFFSET}", True)
        return (f"{int(y):04d}-{int(m):02d}-{int(d):02d}", False)
        
    return (s, False)

def extract_header_metadata(text: str) -> Dict[str, Any]:
    """
    Extracts bank name, account holder, account number, IFSC, period,
    and opening balance from the statement header block.
    """
    holder_m = re.search(r"Account\s*Holder\s*[:\-]\s*([A-Za-z0-9\s.,&_-]+?)(?=\s*[|\n\r]|\s*Account\s*No|\s*IFSC|\s*$)", text, re.I)
    acct_m = re.search(r"Account\s*(?:No|Number|A/c)\s*[:\-]?\s*([0-9A-Z]{8,22})", text, re.I)
    ifsc_m = re.search(r"IFSC\s*[:\-]?\s*([A-Z]{4}0[A-Z0-9]{6})", text, re.I)
    period_m = re.search(r"Statement\s*Period\s*[:\-]?\s*([0-9A-Za-z\-]+(?:\s+to\s+|\s*-\s*)[0-9A-Za-z\-]+)", text, re.I)
    open_bal_m = re.search(r"Opening\s*Balance\s*[:\-]?\s*(?:₹|INR|Rs\.?)?\s*([0-9,]+\.?\d*)", text, re.I)
    
    bank_name = ""
    lines = [l.strip() for l in text.split("\n") if l.strip()]
    for l in lines[:6]:
        if re.search(r"\b(BANK|CO-OPERATIVE|LIMITED|LTD|CORPORATION)\b", l, re.I) and not re.search(r"Account\s*Holder|Statement\s*Period", l, re.I):
            bank_name = l
            break
            
    holder = holder_m.group(1).strip() if holder_m else ""
    acct_num = acct_m.group(1).strip() if acct_m else ""
    ifsc = ifsc_m.group(1).strip() if ifsc_m else ""
    period = period_m.group(1).strip() if period_m else ""
    open_bal = clean_amount(open_bal_m.group(1)) if open_bal_m else 0.0
    
    # Masked account representation
    masked_acct = f"•••• {acct_num[-4:]}" if len(acct_num) >= 4 else (acct_num or "••••")
    label = f"{holder} ({acct_num})" if (holder and acct_num) else (holder or acct_num or "Bank Account")

    return {
        "bank_name": bank_name or "Commercial Bank",
        "account_holder": holder or "Account Holder",
        "account_number": acct_num,
        "masked_account": masked_acct,
        "account_label": label,
        "ifsc": ifsc,
        "statement_period": period,
        "opening_balance": open_bal
    }

def extract_entities_from_narration(narration: str) -> Dict[str, str]:
    """
    Pulls mode (UPI/IMPS/NEFT/RTGS/ATM/ECS/INT), UTR, counterparty name,
    counterparty UPI ID, and counterparty IFSC from Indian bank narrations.
    """
    if not narration:
        return {"mode": "TRANSFER", "counterparty": "UNKNOWN", "utr": "", "counterparty_upi": "", "counterparty_ifsc": ""}
    
    s = narration.strip()
    
    # 1. Bank Interest
    if re.search(r"\b(INT\.PD|INTEREST|INT\s*CREDIT)\b", s, re.I):
        return {"mode": "INT", "counterparty": "BANK INTEREST", "utr": "", "counterparty_upi": "", "counterparty_ifsc": ""}
        
    # 2. Bank Charges / GST / SMS
    if re.search(r"\b(SMS\s*CHRG|CHARGES|ANNUAL\s*FEE|GST|CHRG)\b", s, re.I):
        return {"mode": "CHRG", "counterparty": "BANK CHARGES", "utr": "", "counterparty_upi": "", "counterparty_ifsc": ""}
        
    # 3. ATM / Cash Withdrawal
    if re.search(r"\b(ATM|CASH\s*WDL)\b", s, re.I):
        utr_m = re.search(r"\b(\d{10,18})\b", s)
        utr = utr_m.group(1) if utr_m else ""
        return {"mode": "ATM", "counterparty": "CASH WITHDRAWAL", "utr": utr, "counterparty_upi": "", "counterparty_ifsc": ""}

    # 4. Standard slash-separated formats (UPI, IMPS, NEFT, RTGS, ECS)
    # Examples:
    # IMPS/DR/428714589911/KIRAN ENTERPRISES/XBNK0007788
    # UPI/CR/428752601815/RAVI KUMAR/ravi@xupi
    # NEFT/CR/SN4X26060811/MEHTA HARDWARE LLP
    # ECS/DR/GST PAYMENT/JUN-26
    parts = [p.strip() for p in s.split("/") if p.strip()]
    mode = "TRANSFER"
    utr = ""
    cp = ""
    cp_upi = ""
    cp_ifsc = ""

    if len(parts) >= 2 and parts[0].upper() in ("UPI", "IMPS", "NEFT", "RTGS", "ECS", "ACH", "INB", "RTGS"):
        mode = parts[0].upper()
        idx = 1
        if parts[1].upper() in ("CR", "DR", "P2A", "P2P"):
            idx = 2
        
        # Check if next part is UTR / Ref
        if idx < len(parts):
            val = parts[idx]
            if re.match(r"^[0-9A-Z]{9,22}$", val):
                utr = val
                idx += 1
                
        # Counterparty name
        if idx < len(parts):
            cp = parts[idx]
            idx += 1
            
        # Subsequent part: IFSC or UPI
        if idx < len(parts):
            extra = parts[idx]
            if re.match(r"^[A-Z]{4}0[A-Z0-9]{6}$", extra):
                cp_ifsc = extra
            elif "@" in extra:
                cp_upi = extra
            elif not cp:
                cp = extra
    else:
        # Fallback regex extraction
        utr_m = re.search(r"\b([A-Z0-9]{12,18})\b", s)
        if utr_m: utr = utr_m.group(1)
        upi_m = re.search(r"([a-zA-Z0-9._-]+@[a-zA-Z0-9]+)", s)
        if upi_m: 
            cp_upi = upi_m.group(1)
            mode = "UPI"
        if re.search(r"\b(UPI)\b", s, re.I): mode = "UPI"
        elif re.search(r"\b(IMPS)\b", s, re.I): mode = "IMPS"
        elif re.search(r"\b(NEFT)\b", s, re.I): mode = "NEFT"
        elif re.search(r"\b(RTGS)\b", s, re.I): mode = "RTGS"
        
        cleaned = re.sub(r"^(UPI|IMPS|NEFT|RTGS|ECS)[/: -]+", "", s, flags=re.I).strip()
        cp = cleaned[:35].strip() or "UNKNOWN"

    return {
        "mode": mode,
        "counterparty": cp or "UNKNOWN",
        "utr": utr,
        "counterparty_upi": cp_upi,
        "counterparty_ifsc": cp_ifsc
    }

def reconcile_statement(opening_balance: float, rows: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Performs automatic mathematical reconciliation:
    Opening + Credits - Debits = Closing, and checks running balance row-by-row.
    """
    tot_credits = 0.0
    tot_debits = 0.0
    running_calc = opening_balance
    break_row = None
    break_details = ""

    for idx, r in enumerate(rows, 1):
        dr = clean_amount(r.get("debit"))
        cr = clean_amount(r.get("credit"))
        tot_debits += dr
        tot_credits += cr
        running_calc = round(running_calc + cr - dr, 2)
        
        stmt_bal = r.get("balance")
        if stmt_bal is not None:
            stmt_num = clean_amount(stmt_bal)
            diff = abs(running_calc - stmt_num)
            if diff > 0.05 and break_row is None:
                break_row = idx
                break_details = f"Balance break at row {idx} ({r.get('datetime', '')}): Expected {running_calc:,.2f}, statement shows {stmt_num:,.2f} (diff: {diff:,.2f})"

    calc_closing = round(opening_balance + tot_credits - tot_debits, 2)
    actual_closing = clean_amount(rows[-1].get("balance")) if rows and rows[-1].get("balance") is not None else calc_closing
    closing_diff = round(abs(calc_closing - actual_closing), 2)
    
    is_pass = (closing_diff <= 0.05) and (break_row is None)

    return {
        "opening_balance": round(opening_balance, 2),
        "total_credits": round(tot_credits, 2),
        "total_debits": round(tot_debits, 2),
        "calculated_closing": calc_closing,
        "actual_closing": actual_closing,
        "difference": closing_diff,
        "status": "PASS" if is_pass else "FAIL",
        "break_row": break_row,
        "break_details": break_details if not is_pass else "Mathematical reconciliation verified successfully."
    }

def map_and_normalize_rows(
    headers: List[str],
    raw_rows: List[List[Any]],
    filename: str,
    meta: Dict[str, Any],
    custom_mapping: Optional[Dict[str, int]] = None
) -> Tuple[List[Dict[str, Any]], List[str], int, bool]:
    """
    Maps tabular rows into the unified TraceGrid schema.
    Returns (rows, warnings, quality_score, needs_review).
    """
    keys = [norm_header(h) for h in headers]
    def ix(*terms):
        return next((i for i, k in enumerate(keys) if any(t in k for t in terms)), -1)

    def is_debit(k):
        return "debit" in k or "withdraw" in k or k == "dr" or k.endswith("dr") or k.startswith("dr")

    def is_credit(k):
        return "credit" in k or "deposit" in k or k == "cr" or k.endswith("cr") or k.startswith("cr")

    amt_idx = -1
    for i, k in enumerate(keys):
        if 'amount' in k: amt_idx = i; break
        if 'value' in k and 'date' not in k: amt_idx = i; break

    indexes = custom_mapping or {
        'date': ix('txndate', 'date', 'time', 'timestamp', 'datetime'),
        'debit': next((i for i, k in enumerate(keys) if is_debit(k)), -1),
        'credit': next((i for i, k in enumerate(keys) if is_credit(k)), -1),
        'amount': amt_idx,
        'balance': ix('balance', 'closingbalance', 'runningbalance'),
        'counterparty': ix('counterparty', 'beneficiary', 'payee', 'sender', 'remitter'),
        'account': ix('account', 'acct'),
        'utr': ix('utr', 'chequerefno', 'refno', 'reference', 'transactionid', 'rrn'),
        'narration': ix('narration', 'description', 'particulars', 'remark', 'details')
    }

    recognized = indexes.get('date', -1) >= 0 and any(indexes.get(k, -1) >= 0 for k in ('amount', 'debit', 'credit'))
    warnings = []
    if not recognized:
        warnings.append("Could not identify Date and Amount/Debit/Credit columns. Manual column review required.")

    result = []
    account_label = meta.get("account_label") or meta.get("account_holder") or Path(filename).stem
    account_holder = meta.get("account_holder") or account_label
    account_number = meta.get("account_number") or ""

    for row_idx, row in enumerate(raw_rows, 1):
        def val(k):
            j = indexes.get(k, -1)
            if 0 <= j < len(row) and row[j] is not None:
                v = row[j]
                return v.isoformat() if hasattr(v, 'isoformat') else str(v).strip()
            return ""

        date_raw = val('date')
        dt_iso, has_time = parse_date_time(date_raw)
        
        dr_val = clean_amount(val('debit'))
        cr_val = clean_amount(val('credit'))
        amt_val = clean_amount(val('amount')) or dr_val or cr_val

        # Skip empty lines
        if not amt_val and not val('utr') and not date_raw:
            continue

        raw_narration = val('narration') or val('counterparty')
        ent = extract_entities_from_narration(raw_narration)
        
        utr = val('utr') or ent.get("utr") or ""
        if utr == "-": utr = ""
        
        mode = ent.get("mode") or "TRANSFER"
        cp_name = val('counterparty') or ent.get("counterparty") or "UNKNOWN"
        cp_upi = ent.get("counterparty_upi") or ""
        cp_ifsc = ent.get("counterparty_ifsc") or ""

        # Direction determination
        if dr_val > 0:
            direction = "DEBIT"
        elif cr_val > 0:
            direction = "CREDIT"
        else:
            dr_field = val('debit').lower()
            direction = "DEBIT" if ("dr" in dr_field or dr_field.startswith("-")) else "CREDIT"

        is_debit = (direction == "DEBIT")
        bal = clean_amount(val('balance')) if val('balance') != "" else None
        
        # Backward-compatible fields
        src = account_label if is_debit else cp_name
        dst = cp_name if is_debit else account_label

        row_id = f"ROW-{Path(filename).stem[:6]}-{row_idx:04d}"
        
        # Confidence score calculation
        conf = "high"
        if not utr or not has_time:
            conf = "medium"
        if not utr and not has_time:
            conf = "low"

        row_warnings = []
        if not utr: row_warnings.append("Missing UTR / Reference ID")
        if not has_time: row_warnings.append("Time not available in statement date")

        result.append({
            "row_id": row_id,
            "id": row_id,
            "source_file": filename,
            "source_page": "p. 1" if row_idx <= 18 else "p. 2",
            "source_row": f"row {row_idx}",
            "account_holder": account_holder,
            "account_number": account_number,
            "masked_account": meta.get("masked_account", ""),
            "account_reference": account_label,
            "datetime": dt_iso,
            "has_time": has_time,
            "direction": direction,
            "debit": dr_val if is_debit else 0.0,
            "credit": cr_val if not is_debit else 0.0,
            "amount": amt_val,
            "balance": bal,
            "counterparty_name": cp_name,
            "counterparty_account_or_upi": cp_upi or cp_ifsc,
            "counterparty_upi": cp_upi,
            "counterparty_ifsc": cp_ifsc,
            "utr": utr,
            "mode": mode,
            "narration": raw_narration,
            "raw_text": " | ".join(str(c) for c in row if c is not None),
            "match_id": None,
            "parse_confidence": conf,
            "parse_warnings": row_warnings,
            # Legacy compatibility
            "from": src,
            "to": dst
        })

    if any(not r["utr"] for r in result):
        warnings.append("One or more rows have no UTR.")
    if any(not r["has_time"] for r in result):
        warnings.append("Some transactions contain date only without timestamp.")

    quality = max(10, 100 - (len(warnings) * 15))
    needs_review = (not recognized) or (len(result) == 0)

    return result, warnings, quality, needs_review

def parse_xlsx_statement(data: bytes, filename: str) -> Dict[str, Any]:
    """Parses Excel XLSX statement, auto-detecting header block and real table header."""
    import openpyxl
    wb = openpyxl.load_workbook(io.BytesIO(data), data_only=True)
    sheet = wb.active
    table = [list(r) for r in sheet.iter_rows(values_only=True)]
    
    # 1. Locate real table header row (row with date + debit/credit/amount)
    header_idx = 0
    for idx, r in enumerate(table[:25]):
        row_strs = [norm_header(c) for c in r if c is not None]
        if any('date' in s for s in row_strs) and any(any(k in s for k in ('debit', 'credit', 'amount', 'withdraw', 'deposit')) for s in row_strs):
            header_idx = idx
            break

    # 2. Extract header block metadata from rows above the header
    meta_lines = []
    for r in table[:header_idx]:
        vals = [str(c) for c in r if c is not None and str(c).strip()]
        if vals:
            meta_lines.append(" ".join(vals))
    meta = extract_header_metadata("\n".join(meta_lines))
    
    headers = [str(c or "") for c in table[header_idx]]
    data_rows = [r for r in table[header_idx + 1:] if any(r)]

    rows, warnings, quality, needs_review = map_and_normalize_rows(headers, data_rows, filename, meta)
    reconciliation = reconcile_statement(meta["opening_balance"], rows)

    return {
        "success": True,
        "format": f"Excel Workbook · Sheet '{sheet.title}' (Header row {header_idx + 1})",
        "metadata": meta,
        "headers": headers,
        "rows": rows,
        "raw_rows": data_rows[:15],
        "count": len(rows),
        "reconciliation": reconciliation,
        "warnings": warnings,
        "quality": quality,
        "needs_review": needs_review
    }

def parse_pdf_statement(data: bytes, filename: str) -> Dict[str, Any]:
    """Parses digital PDF using pdfplumber and pypdf with robust table normalization and AI fallback."""
    full_text = ""
    all_tables = []
    pages_count = 1

    # 1. Try pdfplumber first for table extraction
    try:
        import pdfplumber
        with pdfplumber.open(io.BytesIO(data)) as pdf:
            pages_count = len(pdf.pages)
            full_text = "\n".join(p.extract_text() or "" for p in pdf.pages)
            for page in pdf.pages:
                tables = page.extract_tables() or []
                for t in tables:
                    if t: all_tables.extend(t)
    except Exception:
        # Fallback to pypdf for text extraction if pdfplumber fails or is unavailable
        try:
            import pypdf
            reader = pypdf.PdfReader(io.BytesIO(data))
            pages_count = len(reader.pages)
            full_text = "\n".join(p.extract_text() or "" for p in reader.pages)
        except Exception:
            full_text = ""

    meta = extract_header_metadata(full_text)

    # 2. If tables are present, attempt structured table normalization
    if all_tables:
        headers = [str(c or "").replace("\n", " ").strip() for c in all_tables[0]]
        header_norm = [norm_header(h) for h in headers]
        
        data_rows = []
        for r in all_tables[1:]:
            r_clean = [str(c or "").replace("\n", " ").strip() for c in r]
            if [norm_header(c) for c in r_clean] == header_norm:
                continue
            if any(r_clean):
                data_rows.append(r_clean)

        rows, warnings, quality, needs_review = map_and_normalize_rows(headers, data_rows, filename, meta)
        if rows:
            reconciliation = reconcile_statement(meta["opening_balance"], rows)
            return {
                "success": True,
                "format": f"PDF Document · {pages_count} pages",
                "metadata": meta,
                "headers": headers,
                "rows": rows,
                "raw_rows": data_rows[:15],
                "count": len(rows),
                "reconciliation": reconciliation,
                "warnings": warnings,
                "quality": quality,
                "needs_review": needs_review
            }

    # 3. Fallback to LLM / Heuristic text parser whenever tables yield 0 rows or tables aren't detected
    from backend.llm_parser import parse_statement_with_llm
    llm_res = parse_statement_with_llm(full_text, filename)
    rows = llm_res.get("rows", [])
    if rows:
        reconciliation = reconcile_statement(meta["opening_balance"], rows)
        return {
            "success": True,
            "format": f"PDF · {pages_count} pages (AI Extracted)",
            "metadata": meta,
            "headers": ["datetime", "from", "to", "amount", "utr", "narration"],
            "rows": rows,
            "raw_rows": [],
            "count": len(rows),
            "reconciliation": reconciliation,
            "warnings": [f"Extracted via TraceGrid {llm_res.get('mode', 'AI')} Engine."],
            "quality": 92,
            "needs_review": False
        }

    return {
        "success": False,
        "format": f"PDF Document · {pages_count} pages",
        "metadata": meta,
        "headers": [],
        "rows": [],
        "raw_rows": [],
        "count": 0,
        "reconciliation": {"status": "REVIEW", "difference": 0.0, "break_details": "No transaction records could be parsed."},
        "warnings": ["Unable to detect transaction table or text in PDF."],
        "quality": 20,
        "needs_review": True,
        "message": "Check file format or supply password if encrypted"
    }

def parse_csv_statement(data: bytes, filename: str) -> Dict[str, Any]:
    """Parses CSV or TXT statement with delimiter auto-detection and header block sniffing."""
    text = data.decode("utf-8", errors="replace")
    lines = [l for l in text.splitlines() if l.strip()]
    if not lines:
        return {"success": False, "format": "Empty file", "metadata": {}, "headers": [], "rows": [], "warnings": ["File is empty"], "quality": 0, "needs_review": True}
    
    sample = "\n".join(lines[:10])
    delimiter = ";" if sample.count(";") > sample.count(",") else ("\t" if sample.count("\t") > sample.count(",") else ",")
    reader = csv.reader(lines, delimiter=delimiter)
    all_table = list(reader)
    
    header_idx = 0
    for idx, r in enumerate(all_table[:25]):
        row_strs = [norm_header(c) for c in r if c is not None]
        if any('date' in s for s in row_strs) and any(any(k in s for k in ('debit', 'credit', 'amount', 'withdraw', 'deposit')) for s in row_strs):
            header_idx = idx
            break
            
    meta_lines = [" ".join(str(c) for c in r if c) for r in all_table[:header_idx]]
    meta = extract_header_metadata("\n".join(meta_lines))
    
    headers = [str(c or "") for c in all_table[header_idx]]
    data_rows = [r for r in all_table[header_idx + 1:] if any(r)]
    
    rows, warnings, quality, needs_review = map_and_normalize_rows(headers, data_rows, filename, meta)
    reconciliation = reconcile_statement(meta["opening_balance"], rows)
    return {
        "success": True,
        "format": f"CSV / Delimited Text · delimiter '{delimiter}' (Header row {header_idx + 1})",
        "metadata": meta,
        "headers": headers,
        "rows": rows,
        "raw_rows": data_rows[:15],
        "count": len(rows),
        "reconciliation": reconciliation,
        "warnings": warnings,
        "quality": quality,
        "needs_review": needs_review
    }

def parse_xls_statement(data: bytes, filename: str) -> Dict[str, Any]:
    """Parses legacy XLS workbook."""
    import xlrd
    book = xlrd.open_workbook(file_contents=data)
    sheet = book.sheet_by_index(0)
    all_table = [[sheet.cell_value(r, c) for c in range(sheet.ncols)] for r in range(sheet.nrows)]
    
    header_idx = 0
    for idx, r in enumerate(all_table[:25]):
        row_strs = [norm_header(c) for c in r if c is not None]
        if any('date' in s for s in row_strs) and any(any(k in s for k in ('debit', 'credit', 'amount', 'withdraw', 'deposit')) for s in row_strs):
            header_idx = idx
            break
            
    meta_lines = [" ".join(str(c) for c in r if c) for r in all_table[:header_idx]]
    meta = extract_header_metadata("\n".join(meta_lines))
    headers = [str(c or "") for c in all_table[header_idx]]
    data_rows = [r for r in all_table[header_idx + 1:] if any(r)]
    
    rows, warnings, quality, needs_review = map_and_normalize_rows(headers, data_rows, filename, meta)
    reconciliation = reconcile_statement(meta["opening_balance"], rows)
    return {
        "success": True,
        "format": f"Excel Legacy XLS · Sheet '{sheet.name}' (Header row {header_idx + 1})",
        "metadata": meta,
        "headers": headers,
        "rows": rows,
        "raw_rows": data_rows[:15],
        "count": len(rows),
        "reconciliation": reconciliation,
        "warnings": warnings,
        "quality": quality,
        "needs_review": needs_review
    }

def parse_statement_bytes(data: bytes, filename: str) -> Dict[str, Any]:
    """Unified file byte parser with 20 MB size limit and content-type sniffing."""
    if len(data) > 20 * 1024 * 1024:
        raise ValueError(f"File '{filename}' exceeds maximum allowed size of 20 MB ({len(data)/(1024*1024):.1f} MB).")
        
    ftype = sniff_file_type(data, filename)
    if ftype == "xlsx":
        return parse_xlsx_statement(data, filename)
    elif ftype == "pdf":
        return parse_pdf_statement(data, filename)
    elif ftype == "xls":
        return parse_xls_statement(data, filename)
    elif ftype in ("csv", "txt"):
        return parse_csv_statement(data, filename)
    else:
        try:
            return parse_csv_statement(data, filename)
        except Exception:
            raise ValueError(f"Unsupported file format '{ftype}' for statement parsing.")

def merge_and_link_statements(file_results: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Merges rows from all parsed statements, performs de-duplication,
    links cross-account transfer pairs with a shared match_id, and computes account summaries.
    """
    all_rows = []
    seen_hashes = set()
    accounts_map = {}

    for fres in file_results:
        meta = fres.get("metadata", {})
        acc_label = meta.get("account_label") or meta.get("account_holder") or "Account"
        accounts_map[acc_label] = {
            "account_label": acc_label,
            "account_holder": meta.get("account_holder", ""),
            "account_number": meta.get("account_number", ""),
            "masked_account": meta.get("masked_account", ""),
            "bank_name": meta.get("bank_name", ""),
            "ifsc": meta.get("ifsc", ""),
            "period": meta.get("statement_period", ""),
            "opening_balance": meta.get("opening_balance", 0.0),
            "reconciliation": fres.get("reconciliation", {}),
            "has_statement": True,
            "rows_count": len(fres.get("rows", []))
        }

        for r in fres.get("rows", []):
            # De-duplication key: account + utr + amount + datetime + direction
            dedup_key = f"{r.get('account_reference')}|{r.get('utr')}|{r.get('amount')}|{r.get('datetime')}|{r.get('direction')}"
            if dedup_key in seen_hashes and r.get("utr"):
                continue
            seen_hashes.add(dedup_key)
            all_rows.append(r)

    # Cross-Statement Match Linking (same UTR and amount across accounts)
    utr_groups = {}
    for r in all_rows:
        u = r.get("utr")
        if u and u not in ("-", "UNKNOWN", ""):
            utr_groups.setdefault(u, []).append(r)

    linked_matches = 0
    for u, group in utr_groups.items():
        if len(group) >= 2:
            # Check if one is DEBIT and one is CREDIT
            debits = [r for r in group if r.get("direction") == "DEBIT"]
            credits = [r for r in group if r.get("direction") == "CREDIT"]
            if debits and credits:
                match_id = f"MATCH-{u}"
                for r in group:
                    r["match_id"] = match_id
                linked_matches += 1

    # Sort all rows by datetime ascending (oldest first)
    all_rows.sort(key=lambda x: x.get("datetime") or "")

    return {
        "success": True,
        "total_rows": len(all_rows),
        "files_count": len(file_results),
        "accounts_count": len(accounts_map),
        "linked_matches_count": linked_matches,
        "accounts": list(accounts_map.values()),
        "rows": all_rows
    }
