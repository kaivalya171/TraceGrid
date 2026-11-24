# TraceGrid

TraceGrid is a standalone, synthetic-data-only financial crime investigation demo. It is kept in its own `TraceGrid` folder and does not depend on the AQI project.

## Run the review link

From this folder run:

```powershell
python serve.py
```

Then open [http://localhost:4173](http://localhost:4173). The demo uses only bundled synthetic data and works offline. Use **Load demo case** to populate the investigation, or enter a case and upload CSV, XLSX, XLS, or PDF statements. CSV and XLSX parsing works locally; PDF text-table extraction is enabled when `pdfplumber` is installed. Unrecognised columns show a review and mapping screen. Scanned PDFs are marked for review because this demo does not run OCR.

For PDF and legacy XLS extraction install the optional parsers: `python -m pip install pdfplumber xlrd`. The local parser server binds to `127.0.0.1` only. The optional FastAPI service is in `backend/`; install `backend/requirements.txt`, then run `uvicorn backend.main:app --reload --port 8000` for its API health endpoint.

## Demo walkthrough

1. Open **Upload & Intake**, enter or keep the synthetic victim complaint, then choose **Load demo case**.
2. Watch intake distribute the sample evidence into transactions, derived accounts, mule flags, complaint-UTR trail, and infrastructure intelligence.
3. Open **Mule Detector** and select an account to review the rules and supporting transaction evidence.
4. Open **Money Trail** to inspect the victim UTR's directed hop chain.
5. Open **Domains & IPs** to see cached public-source style demo findings and shared infrastructure.
6. Open **Reports** to print or save the case summary as PDF from the browser.

## Safeguards and explainability

Every risk flag is a rule with a plain-language explanation and transaction evidence references. All names, accounts, transactions, domains, and addresses are synthetic. The demo makes no bank connections, account actions, active probes, or non-public data requests. Network attribution is indicative only and cannot establish a person's identity or location. The optional API stores demo transactions in SQLite and exposes no external intelligence lookups.

## Structure

```text
TraceGrid/
  index.html          Offline-first single-page investigation workspace
  app.js              Intake, sample case, table, trail, risk and report UI
  styles.css          Responsive dark cyber-intelligence theme
  serve.py            Local review server
  backend/main.py     Optional FastAPI + SQLite API
  backend/requirements.txt
```
