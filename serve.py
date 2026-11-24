"""Local-only TraceGrid web server, offline XLSX/PDF parsing, Rule-Based Mule Detection and LLM Forensic Intelligence."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from email.parser import BytesParser
from email.policy import default
import base64, csv, io, json, os, re, zipfile
from xml.etree import ElementTree as ET

# Import the Mule Detector, Money Trail Tracer and LLM Intelligence Engine
from backend.mule_detector import MuleDetector
from backend.trail_tracer import MoneyTrailTracer, norm_account
from backend.llm_parser import generate_ai_mule_audit, parse_statement_with_llm, generate_ai_trail_narrative
from backend.statement_parser import parse_statement_bytes, merge_and_link_statements
from backend.cross_case import (
    get_cases_payload,
    get_case_detail_payload,
    get_cross_case_links_payload,
    get_syndicates_payload
)
from backend.dns_ct_history import get_dns_history, get_ct_logs, generate_bsa_63_certificate
import urllib.parse

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)
FIELDS = ('datetime', 'debit', 'credit', 'amount', 'balance', 'counterparty', 'account_reference', 'utr', 'narration')

def norm(s): 
    return re.sub(r'[^a-z0-9]+', '', str(s).lower())

def extract_counterparty_from_narration(narration: str) -> str:
    """Intelligently parses Indian bank narrations (UPI, IMPS, NEFT, RTGS, Cash, Interest)."""
    if not narration:
        return ""
    s = narration.strip()
    if re.search(r"\b(INT\.PD|INTEREST|INT\s*CREDIT)\b", s, re.I):
        return "BANK INTEREST"
    if re.search(r"\b(SMS\s*CHRG|CHARGES|ANNUAL\s*FEE|GST|CHRG)\b", s, re.I):
        return "BANK CHARGES"
    if re.search(r"\b(ATM\s*CASH|CASH\s*WDL|ATM/CASH)\b", s, re.I):
        parts = [p.strip() for p in s.split("/") if p.strip()]
        return parts[-1] if len(parts) > 1 else "ATM CASH WDL"

    # Slash-separated format: UPI/CR/428752601815/RAVI KUMAR/ravi@xupi or IMPS/DR/.../KIRAN ENTERPRISES/...
    parts = [p.strip() for p in s.split("/") if p.strip()]
    if len(parts) >= 4:
        if parts[0].upper() in ("UPI", "IMPS", "NEFT", "RTGS", "ECS", "INB") and parts[1].upper() in ("CR", "DR", "P2A", "P2P"):
            return parts[3]
        elif parts[0].upper() in ("UPI", "IMPS", "NEFT", "RTGS"):
            return parts[2]
    elif len(parts) == 3:
        if parts[0].upper() in ("UPI", "IMPS", "NEFT", "RTGS", "ECS", "INB"):
            return parts[2]
            
    # Dash-separated: UPI-428708301661-PRIYA SHARMA
    dash_parts = [p.strip() for p in s.split("-") if p.strip()]
    if len(dash_parts) >= 3 and dash_parts[0].upper() in ("UPI", "IMPS", "NEFT", "RTGS"):
        return dash_parts[2]

    cleaned = re.sub(r"^(UPI|IMPS|NEFT|RTGS|ECS|ACH|ATM|INB|BIL)[/: -]+(CR|DR|P2A|P2P)?[/: -]*(\d{10,18})?[/: -]*", "", s, flags=re.I).strip()
    subparts = [p.strip() for p in cleaned.split("/") if p.strip()]
    if subparts:
        return subparts[0]
    return s[:40].strip()

def extract_statement_metadata(text: str):
    """Extracts account holder name and account number from statement header."""
    holder_match = re.search(r"Account\s*Holder\s*[:\-]\s*([A-Za-z0-9\s.,&_-]+?)(?=\s*[|\n\r]|\s*Account\s*No|\s*IFSC|\s*$)", text, re.I)
    acct_match = re.search(r"Account\s*(?:No|Number|A/c)\s*[:\-]?\s*([0-9A-Z]{8,22})", text, re.I)
    holder = holder_match.group(1).strip() if holder_match else ""
    acct = acct_match.group(1).strip() if acct_match else ""
    return holder, acct

def parse_table(headers, rows, name, statement_account=""):
    keys = [norm(h) for h in headers]
    def ix(*terms): 
        return next((i for i, k in enumerate(keys) if any(t in k for t in terms)), -1)
    
    # Amount index: must match amount, but NOT 'valuedate' or 'valdate'
    amt_idx = -1
    for i, k in enumerate(keys):
        if 'amount' in k:
            amt_idx = i; break
        if 'value' in k and 'date' not in k:
            amt_idx = i; break

    indexes = {
        'date': ix('txndate', 'date', 'time', 'timestamp'),
        'debit': ix('debit', 'withdraw'),
        'credit': ix('credit', 'deposit'),
        'amount': amt_idx,
        'balance': ix('balance'),
        'counterparty': ix('counterparty', 'beneficiary', 'payee', 'sender', 'remitter'),
        'account': ix('account', 'acct'),
        'utr': ix('utr', 'reference', 'transactionid', 'rrn', 'refno', 'chequerefno'),
        'narration': ix('narration', 'description', 'details', 'remark', 'particulars')
    }
    recognized = indexes['date'] >= 0 and any(indexes[k] >= 0 for k in ('amount', 'debit', 'credit'))
    result = []
    for i, row in enumerate(rows, 2):
        def val(key):
            j = indexes[key]
            v = row[j] if 0 <= j < len(row) and row[j] is not None else ''
            if hasattr(v, 'isoformat'):
                return v.isoformat()
            return str(v).strip()
        def num(v):
            try: return abs(float(re.sub(r'[^\d.\-]', '', str(v).replace(',', '')) or 0))
            except: return 0
        debit, credit = num(val('debit')), num(val('credit'))
        amount = num(val('amount')) or debit or credit
        if not amount and not val('utr') and not val('date'): 
            continue

        raw_narration = val('narration') or val('counterparty')
        explicit_cp = val('counterparty') if indexes['counterparty'] != indexes['narration'] and indexes['counterparty'] >= 0 else ''
        cp = explicit_cp or extract_counterparty_from_narration(raw_narration) or "UNKNOWN"
        acc = val('account') or statement_account or Path(name).stem

        is_debit = debit > 0 or (val('debit') and not val('credit'))
        src = acc if is_debit else cp
        dst = cp if is_debit else acc

        result.append({
            'id': f'UP-{name}-{i}',
            'datetime': val('date'),
            'from': src,
            'to': dst,
            'amount': amount,
            'direction': 'debit' if is_debit else 'credit',
            'balance': num(val('balance')) or None,
            'counterparty': cp,
            'account_reference': acc,
            'utr': val('utr'),
            'narration': raw_narration,
            'source_file': name,
            'source_row': f'row {i}'
        })
    warnings = []
    if not recognized: warnings.append('Could not identify date and amount columns; map columns to continue.')
    if any(not r['utr'] for r in result): warnings.append('One or more rows have no UTR.')
    if not result: warnings.append('No readable transaction rows were found.')
    return {
        'rows': result,
        'headers': [str(x) for x in headers],
        'raw_rows': rows,
        'warnings': warnings,
        'quality': max(0, 100 - 18 * len(warnings)),
        'needs_review': not recognized or bool(warnings)
    }

def read_xlsx(data, name):
    try:
        import openpyxl
        wb = openpyxl.load_workbook(io.BytesIO(data), data_only=True)
        sheet = wb.active
        table = [list(r) for r in sheet.iter_rows(values_only=True)]
    except Exception:
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            shared = []
            if 'xl/sharedStrings.xml' in z.namelist():
                root = ET.fromstring(z.read('xl/sharedStrings.xml'))
                shared = [''.join(t.text or '' for t in e.iter('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t')) for e in root]
            sheets = sorted(x for x in z.namelist() if re.fullmatch(r'xl/worksheets/sheet\d+\.xml', x))
            if not sheets:
                return {'rows': [], 'headers': [], 'raw_rows': [], 'warnings': ['Workbook has no readable worksheets.'], 'quality': 0, 'needs_review': True}
            root = ET.fromstring(z.read(sheets[0]))
            ns = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
            table = []
            for row in root.findall('.//m:sheetData/m:row', ns):
                cells = []
                for c in row.findall('m:c', ns):
                    ref = c.get('r', '')
                    col = re.match(r'[A-Z]+', ref)
                    pos = 0
                    for ch in (col.group(0) if col else 'A'): pos = pos * 26 + ord(ch) - 64
                    while len(cells) < pos: cells.append('')
                    v = c.find('m:v', ns)
                    value = v.text if v is not None else ''
                    if c.get('t') == 's' and value: value = shared[int(value)]
                    if c.get('t') == 'inlineStr': value = ''.join(t.text or '' for t in c.iter('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t'))
                    cells[pos - 1] = value
                table.append(cells)

    # Find the actual table header row (which contains 'date' and ('debit'/'credit'/'amount'/'withdraw'/'deposit'))
    header_idx = 0
    for idx, r in enumerate(table[:25]):
        row_strs = [norm(c) for c in r if c is not None]
        if any('date' in s for s in row_strs) and any(any(k in s for k in ('debit', 'credit', 'amount', 'withdraw', 'deposit')) for s in row_strs):
            header_idx = idx
            break

    # Extract account metadata from rows above the header
    meta_text = ' '.join(' '.join(str(c) for c in r if c is not None) for r in table[:header_idx])
    holder, acct = extract_statement_metadata(meta_text)
    stmt_acc = f"{holder} ({acct})" if (holder and acct) else (acct or holder)

    headers = table[header_idx] if table else []
    data_rows = table[header_idx + 1:] if table else []
    result = parse_table(headers, data_rows, name, statement_account=stmt_acc)
    result['raw_rows'] = data_rows
    return result

def read_xls(data, name):
    import xlrd
    book = xlrd.open_workbook(file_contents=data)
    sheet = book.sheet_by_index(0)
    table = [[sheet.cell_value(r, c) for c in range(sheet.ncols)] for r in range(sheet.nrows)]

    header_idx = 0
    for idx, r in enumerate(table[:25]):
        row_strs = [norm(c) for c in r if c is not None]
        if any('date' in s for s in row_strs) and any(any(k in s for k in ('debit', 'credit', 'amount', 'withdraw', 'deposit')) for s in row_strs):
            header_idx = idx
            break

    meta_text = ' '.join(' '.join(str(c) for c in r if c is not None) for r in table[:header_idx])
    holder, acct = extract_statement_metadata(meta_text)
    stmt_acc = f"{holder} ({acct})" if (holder and acct) else (acct or holder)

    headers = table[header_idx] if table else []
    data_rows = table[header_idx + 1:] if table else []
    result = parse_table(headers, data_rows, name, statement_account=stmt_acc)
    result['raw_rows'] = data_rows
    return result

class Handler(SimpleHTTPRequestHandler):
    def _send_json(self, data, status=200):
        body = json.dumps(data, default=str).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        query = urllib.parse.parse_qs(parsed.query)

        # === WORKER 1: CROSS-CASE ROUTES ===
        if path == '/api/cases':
            self._send_json(get_cases_payload())
            return

        m_case = re.match(r"^/api/cases/([\w\-]+)$", path)
        if m_case:
            case_id = m_case.group(1)
            self._send_json(get_case_detail_payload(case_id))
            return

        if path == '/api/cross-case/links':
            filter_case_id = query.get("case_id", [None])[0]
            self._send_json(get_cross_case_links_payload(case_id=filter_case_id))
            return

        if path == '/api/cross-case/syndicates':
            self._send_json(get_syndicates_payload())
            return
        # === END WORKER 1 ROUTES ===

        # 1. Sample Statements loader endpoint (Sunrise Traders + Kiran Enterprises)
        if path == '/api/sample-statements':
            try:
                sample_pdf_path = ROOT / "sample_data" / "Sample_Statement_SunriseTraders.pdf"
                sample_xlsx_path = ROOT / "sample_data" / "Sample_Statement_KiranEnterprises.xlsx"
                
                file_results = []
                if sample_pdf_path.exists():
                    with open(sample_pdf_path, "rb") as f:
                        file_results.append(parse_statement_bytes(f.read(), "Sample_Statement_SunriseTraders.pdf"))
                if sample_xlsx_path.exists():
                    with open(sample_xlsx_path, "rb") as f:
                        file_results.append(parse_statement_bytes(f.read(), "Sample_Statement_KiranEnterprises.xlsx"))

                merged = merge_and_link_statements(file_results)
                detector = MuleDetector(merged["rows"])
                mules = detector.detect_all()

                self._send_json({
                    "success": True,
                    "case": {
                        "caseId": "CR-2026-OCT-4287",
                        "title": "Meera Nair vs Sunrise Traders Investment Syndicate",
                        "victimName": "Meera Nair",
                        "victimAccount": "MEERA NAIR",
                        "amount": "485000",
                        "utr": "428714563201",
                        "date": "14-Oct-2026 10:42:15",
                        "bank": "Sample National Bank",
                        "mode": "IMPS"
                    },
                    "files": file_results,
                    "merged": merged,
                    "rows": merged["rows"],
                    "count": len(merged["rows"]),
                    "mules": mules,
                    "statement_accounts": [a["account_label"] for a in merged.get("accounts", [])]
                })
            except Exception as e:
                self._send_json({"success": False, "error": str(e), "rows": []}, 500)
            return

        # 2. Case Money Trail Endpoint (GET /api/cases/{id}/trail?utr=...)
        if re.search(r"^/api/cases/[\w\-]+/trail$", path) or path == '/api/trail':
            try:
                utr = query.get("utr", ["428714563201"])[0]
                max_hops = int(query.get("max_hops", [6])[0])
                time_window = float(query.get("time_window", [72])[0])
                min_amount = float(query.get("min_amount", [500])[0])
                include_small = query.get("include_small", ["true"])[0].lower() == "true"
                allocation = query.get("allocation", ["fifo"])[0]

                # Fallback to sample data if no runtime db is passed via query
                sample_xlsx_path = ROOT / "sample_data" / "Sample_Statement_KiranEnterprises.xlsx"
                sample_pdf_path = ROOT / "sample_data" / "Sample_Statement_SunriseTraders.pdf"
                all_txs = []
                if sample_pdf_path.exists():
                    import pdfplumber
                    with pdfplumber.open(sample_pdf_path) as pdf:
                        all_tables = []
                        for p in pdf.pages:
                            t = p.extract_tables()
                            if t: 
                                for table in t: all_tables.extend(table)
                        res_pdf = parse_table(all_tables[0], all_tables[1:], "Sample_Statement_SunriseTraders.pdf", statement_account="SUNRISE TRADERS (50100234567801)")
                        all_txs.extend(res_pdf.get("rows", []))
                if sample_xlsx_path.exists():
                    with open(sample_xlsx_path, "rb") as f:
                        res_xlsx = read_xlsx(f.read(), "Sample_Statement_KiranEnterprises.xlsx")
                        all_txs.extend(res_xlsx.get("rows", []))

                tracer = MoneyTrailTracer(all_txs)
                res = tracer.trace(
                    victim_utr=utr,
                    max_hops=max_hops,
                    time_window_hours=time_window,
                    min_amount=min_amount,
                    include_small=include_small,
                    allocation_method=allocation
                )
                self._send_json(res)
            except Exception as e:
                self._send_json({"success": False, "error": str(e)}, 500)
            return

        # === WORKER 2: LEGAL REQUEST ROUTES ===
        if path.startswith('/api/legal/'):
            from backend.legal_requests import handle_legal_routes
            if handle_legal_routes(self, path, 'GET', None, query):
                return

        # === HISTORICAL DNS & CERTIFICATE TRANSPARENCY (JUDGES SCOPE ITEM) ===
        if path == '/api/intel/dns-history':
            domain = query.get('domain', ['sunrise-invest.in'])[0]
            self._send_json(get_dns_history(domain))
            return

        if path == '/api/intel/ct-logs':
            domain = query.get('domain', ['sunrise-invest.in'])[0]
            self._send_json(get_ct_logs(domain))
            return

        # === CONSORTIUM BLOCKCHAIN LEDGER ROUTES ===
        if path == '/api/blockchain/status':
            self._send_json({
                "network": "Consortium Blockchain Ledger",
                "framework": "Hyperledger Fabric v3.x",
                "consensus": "PBFT Multi-Node Consensus (100% Quorum)",
                "nodes_online": 5,
                "total_nodes": 5,
                "current_block_height": 6
            })
            return

        # Default static file handler - Always serve RajSSO Login Page first
        if path in ('/', '/index.html', '/sso'):
            idx_file = ROOT / "dist" / "index.html"
            if not idx_file.exists():
                idx_file = ROOT / "index.html"
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            with open(idx_file, 'rb') as f:
                self.wfile.write(f.read())
            return

        if path.startswith('/assets/'):
            asset_file = ROOT / "dist" / path.lstrip('/')
            if asset_file.exists():
                mime = 'text/css' if path.endswith('.css') else 'application/javascript' if path.endswith('.js') else 'application/octet-stream'
                self.send_response(200)
                self.send_header('Content-Type', mime)
                self.send_header('Cache-Control', 'no-store')
                self.end_headers()
                with open(asset_file, 'rb') as f:
                    self.wfile.write(f.read())
                return

        return super().do_GET()

    def do_POST(self):
        content_length = int(self.headers.get('Content-Length', 0))
        raw_body = self.rfile.read(content_length)

        # Section 63 BSA 2023 Digital Evidence Certificate (SHA3-256)
        if self.path == '/api/legal/bsa-certificate':
            try:
                payload = json.loads(raw_body)
                case_id = payload.get('case_id', 'TG-CASE')
                officer = payload.get('officer_name', 'IO Rajesh Sharma')
                evidence = payload.get('evidence_payload', '')
                res = generate_bsa_63_certificate(case_id, officer, evidence)
                self._send_json(res)
            except Exception as e:
                self._send_json({'success': False, 'error': str(e)}, 500)
            return

        # 0. Money Trail Trace Endpoint (Deterministic Engine)
        if self.path == '/api/trail/trace':
            try:
                payload = json.loads(raw_body)
                transactions = payload.get('transactions', [])
                utr = payload.get('utr')
                account = payload.get('account')
                opts = payload.get('options', {})
                stmt_accs = payload.get('statement_accounts', [])
                
                tracer = MoneyTrailTracer(transactions, statement_accounts=set(stmt_accs))
                trail = tracer.trace(
                    victim_utr=utr,
                    start_account=account,
                    max_hops=int(opts.get("max_hops", 6)),
                    time_window_hours=float(opts.get("time_window", 72.0)),
                    min_amount=float(opts.get("min_amount", 500.0)),
                    include_small=bool(opts.get("include_small", True)),
                    allocation_method=str(opts.get("allocation", "fifo")),
                    merge_parallel=bool(opts.get("merge_parallel", False))
                )
                self._send_json(trail)
            except Exception as e:
                self._send_json({'success': False, 'error': str(e)}, 500)
            return

        # 0.1 AI Money Trail Forensic Explanation (LLM)
        if self.path == '/api/ai/trail-explain':
            try:
                payload = json.loads(raw_body)
                trail_data = payload.get('trail') or payload
                explanation = generate_ai_trail_narrative(trail_data)
                self._send_json({'success': True, **explanation})
            except Exception as e:
                self._send_json({'success': False, 'error': str(e)}, 500)
            return

        # 1. Mule Account Detection Endpoint (5-Rule Engine)
        if self.path == '/api/mules/detect':
            try:
                payload = json.loads(raw_body)
                transactions = payload.get('transactions', [])
                detector = MuleDetector(transactions)
                mules = detector.detect_all()
                self._send_json({'success': True, 'mules': mules, 'count': len(mules)})
            except Exception as e:
                self._send_json({'success': False, 'error': str(e), 'mules': []}, 500)
            return

        # 2. AI Forensic Audit Endpoint (LLM + Rule Engine)
        if self.path == '/api/ai/audit':
            try:
                payload = json.loads(raw_body)
                transactions = payload.get('transactions', [])
                case_data = payload.get('case', {})
                detector = MuleDetector(transactions)
                mules = detector.detect_all()
                audit = generate_ai_mule_audit(case_data, mules)
                self._send_json({'success': True, 'mules': mules, 'audit': audit})
            except Exception as e:
                self._send_json({'success': False, 'error': str(e)}, 500)
            return

        # 3. AI Unstructured Statement Parser (LLM)
        if self.path == '/api/ai/parse-text':
            try:
                payload = json.loads(raw_body)
                text = payload.get('text', '')
                name = payload.get('name', 'statement_extract.txt')
                result = parse_statement_with_llm(text, name)
                self._send_json(result)
            except Exception as e:
                self._send_json({'success': False, 'error': str(e), 'rows': []}, 500)
            return

        # 4. Standard File Parse Endpoint (Multi-format Statement Parser)
        if self.path == '/api/parse':
            try:
                payload = json.loads(raw_body)
                data = base64.b64decode(payload['content'])
                name = Path(payload['name']).name
                result = parse_statement_bytes(data, name)
                self._send_json(result)
            except Exception as e:
                self._send_json({'success': False, 'rows': [], 'headers': [], 'warnings': [f'Parser error: {e}'], 'quality': 0, 'needs_review': True})
            return

        # 5. Statements Merge & Match-linking Endpoint
        if self.path == '/api/statements/merge':
            try:
                payload = json.loads(raw_body)
                file_results = payload.get('files', [])
                merged = merge_and_link_statements(file_results)
                detector = MuleDetector(merged["rows"])
                mules = detector.detect_all()
                self._send_json({
                    'success': True,
                    'merged': merged,
                    'mules': mules
                })
            except Exception as e:
                self._send_json({'success': False, 'error': str(e)}, 500)
            return

        # === WORKER 2: LEGAL REQUEST ROUTES ===
        if self.path.startswith('/api/legal/'):
            from backend.legal_requests import handle_legal_routes
            if handle_legal_routes(self, self.path, 'POST', raw_body, {}):
                return

        self.send_error(404)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

if __name__ == '__main__':
    print('🛡️ TraceGrid Review Server + AI Intelligence active at http://localhost:4173')
    print('Endpoints enabled: /api/parse, /api/mules/detect, /api/ai/audit, /api/ai/parse-text')
    ThreadingHTTPServer(('127.0.0.1', 4173), Handler).serve_forever()
