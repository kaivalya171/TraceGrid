"""Local-only TraceGrid web server and offline XLSX/PDF parsing endpoint."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from email.parser import BytesParser
from email.policy import default
import base64, csv, io, json, os, re, zipfile
from xml.etree import ElementTree as ET

ROOT=Path(__file__).resolve().parent
os.chdir(ROOT)
FIELDS=('datetime','debit','credit','amount','balance','counterparty','account_reference','utr','narration')
def norm(s): return re.sub(r'[^a-z0-9]+','',str(s).lower())
def parse_table(headers, rows, name):
    keys=[norm(h) for h in headers]
    def ix(*terms): return next((i for i,k in enumerate(keys) if any(t in k for t in terms)),-1)
    indexes={'date':ix('date','time','timestamp'),'debit':ix('debit','withdraw'),'credit':ix('credit','deposit'),'amount':ix('amount','value'),'balance':ix('balance'),'counterparty':ix('counterparty','beneficiary','payee','sender','remitter','description'),'account':ix('account','acct'),'utr':ix('utr','reference','transactionid','rrn'),'narration':ix('narration','description','details','remark')}
    recognized=indexes['date']>=0 and any(indexes[k]>=0 for k in ('amount','debit','credit'))
    result=[]
    for i,row in enumerate(rows,2):
        def val(key):
            j=indexes[key]
            return str(row[j]).strip() if j>=0 and j<len(row) and row[j] is not None else ''
        def num(v):
            try:return abs(float(re.sub(r'[^\d.\-]','',str(v).replace(',','')) or 0))
            except:return 0
        debit,credit=num(val('debit')),num(val('credit')); amount=num(val('amount')) or debit or credit
        if not amount and not val('utr') and not val('date'): continue
        result.append({'id':f'UP-{name}-{i}','datetime':val('date'),'from':val('account') if debit else (val('counterparty') or 'UNKNOWN'),'to':val('counterparty') if debit else (val('account') or 'UNKNOWN'),'amount':amount,'direction':'debit' if debit else 'credit','balance':num(val('balance')) or None,'counterparty':val('counterparty'),'account_reference':val('account'),'utr':val('utr'),'narration':val('narration') or val('counterparty'),'source_file':name,'source_row':f'row {i}'})
    warnings=[]
    if not recognized:warnings.append('Could not identify date and amount columns; map columns to continue.')
    if any(not r['utr'] for r in result):warnings.append('One or more rows have no UTR.')
    if not result:warnings.append('No readable transaction rows were found.')
    return {'rows':result,'headers':[str(x) for x in headers],'raw_rows':rows,'warnings':warnings,'quality':max(0,100-18*len(warnings)),'needs_review':not recognized or bool(warnings)}

def read_xlsx(data,name):
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        shared=[]
        if 'xl/sharedStrings.xml' in z.namelist():
            root=ET.fromstring(z.read('xl/sharedStrings.xml'))
            shared=[''.join(t.text or '' for t in e.iter('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t')) for e in root]
        sheets=sorted(x for x in z.namelist() if re.fullmatch(r'xl/worksheets/sheet\d+\.xml',x))
        if not sheets:return {'rows':[],'headers':[],'raw_rows':[],'warnings':['Workbook has no readable worksheets.'],'quality':0,'needs_review':True}
        root=ET.fromstring(z.read(sheets[0])); ns={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}; table=[]
        for row in root.findall('.//m:sheetData/m:row',ns):
            cells=[]
            for c in row.findall('m:c',ns):
                ref=c.get('r',''); col=re.match(r'[A-Z]+',ref); pos=0
                for ch in (col.group(0) if col else 'A'):pos=pos*26+ord(ch)-64
                while len(cells)<pos:cells.append('')
                v=c.find('m:v',ns); value=v.text if v is not None else ''
                if c.get('t')=='s' and value:value=shared[int(value)]
                if c.get('t')=='inlineStr':value=''.join(t.text or '' for t in c.iter('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t'))
                cells[pos-1]=value
            table.append(cells)
    result=parse_table(table[0] if table else [],table[1:],name);result['raw_rows']=table[1:];return result

def read_xls(data,name):
    import xlrd
    book=xlrd.open_workbook(file_contents=data);sheet=book.sheet_by_index(0)
    table=[[sheet.cell_value(r,c) for c in range(sheet.ncols)] for r in range(sheet.nrows)]
    result=parse_table(table[0] if table else [],table[1:],name);result['raw_rows']=table[1:];return result

class Handler(SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path!='/api/parse':self.send_error(404);return
        try:
            payload=json.loads(self.rfile.read(int(self.headers.get('Content-Length',0))))
            data=base64.b64decode(payload['content']);name=Path(payload['name']).name;ext=payload['ext'].lower()
            if ext=='xlsx': result=read_xlsx(data,name);result['format']='Excel workbook · first worksheet'
            elif ext=='xls':
                try:result=read_xls(data,name);result['format']='Excel legacy workbook · first sheet'
                except ImportError:result={'rows':[],'headers':[],'warnings':['Install xlrd for legacy XLS support, or convert to XLSX/CSV.'],'quality':0,'needs_review':True,'message':'Legacy XLS parser dependency is not installed'}
            elif ext=='pdf':
                try:
                    import pdfplumber
                    with pdfplumber.open(io.BytesIO(data)) as pdf:
                        tables=[]
                        for page in pdf.pages:
                            tables.extend(page.extract_tables() or [])
                        if tables:
                            result=parse_table(tables[0][0],tables[0][1:],name)
                        else:
                            text='\n'.join(p.extract_text() or '' for p in pdf.pages)
                            result={'rows':[],'headers':[],'warnings':['PDF has no extractable transaction table. It may be scanned; OCR is not enabled in this demo.'],'quality':0,'needs_review':True,'message':'Scanned or unstructured PDF'}
                        result['format']=f'PDF · {len(pdf.pages)} pages'
                except ImportError:result={'rows':[],'headers':[],'warnings':['Install pdfplumber to parse PDFs. Scanned PDFs need OCR.'],'quality':0,'needs_review':True,'message':'PDF parser dependency is not installed'}
            else:raise ValueError('Unsupported file type')
            body=json.dumps(result).encode();self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
        except Exception as e:
            body=json.dumps({'rows':[],'headers':[],'warnings':[f'Parser error: {e}'],'quality':0,'needs_review':True}).encode();self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
    def end_headers(self):
        self.send_header('Cache-Control','no-store');super().end_headers()

if __name__=='__main__':
    print('TraceGrid review link: http://localhost:4173')
    print('Local parsing endpoint is active; no network lookups are performed.')
    ThreadingHTTPServer(('127.0.0.1',4173),Handler).serve_forever()
