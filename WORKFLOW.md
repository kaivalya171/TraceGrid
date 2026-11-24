# 🛡️ TraceGrid — Complete System Workflow & Architecture

TraceGrid is an offline-first, explainable cyber-financial forensics workstation designed for law enforcement agencies, cybercrime police stations, and financial intelligence units. It reconstructs multi-hop money routing syndicates, scores suspect mule accounts using an explainable 5-rule heuristic engine, and generates AI-powered forensic investigation dossiers with statutory legal action plans under the **Bharatiya Nagarik Suraksha Sanhita (BNSS 2023)**.

---

## 1. System Architecture Overview

TraceGrid operates as a unified client-server architecture designed for zero cloud latency, high privacy, and air-gapped demo resilience.

```mermaid
flowchart TD
    subgraph Client["Frontend Client (Single Page App - app.js)"]
        UI["User Interface (HTML5 / Vanilla JS)"]
        State["Central State Store (state)"]
        LocalEngine["Client-Side 5-Rule Engine (flags)"]
        GraphEngine["BFS Money Trail Pathfinder"]
        ReportGen["BNSS 2023 Legal Notice Generator"]
    end

    subgraph Server["Local Forensics Server (serve.py / FastAPI)"]
        Router["HTTP Request Dispatcher"]
        ParserHub["Multi-Format Parser Hub"]
        PDFPlumber["PDF Table Extractor (pdfplumber)"]
        ExcelPlumber["Excel Sheet Reader (openpyxl/xlrd)"]
        LLMParser["Gemini Unstructured Statement Extractor"]
        BackendEngine["Python MuleDetector Engine"]
        AIAudit["Gemini 3.8 Flash Forensic Profiler"]
        FallbackAudit["Deterministic Heuristic Fallback Engine"]
    end

    subgraph AICloud["Google Gemini AI"]
        GeminiFlash["gemini-3.8-flash API"]
    end

    UI --> State
    State --> LocalEngine
    State --> GraphEngine
    State --> ReportGen

    UI -- "POST /api/parse" --> ParserHub
    ParserHub --> PDFPlumber
    ParserHub --> ExcelPlumber
    ParserHub -- "Messy / Unstructured" --> LLMParser
    LLMParser --> GeminiFlash

    UI -- "POST /api/mules/detect" --> BackendEngine
    UI -- "POST /api/ai/audit" --> AIAudit
    AIAudit -- "Live API Request" --> GeminiFlash
    AIAudit -- "On Error / Offline" --> FallbackAudit
```

---

## 2. End-to-End User & Data Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Officer as Investigating Officer
    participant Browser as TraceGrid UI (app.js)
    participant Server as Forensics Server (serve.py)
    participant AI as Gemini 3.8 Flash / Fallback

    Note over Officer,Browser: Phase 1: Intake & Evidence Ingestion
    Officer->>Browser: Enter FIR / Complaint details & upload statements (PDF, XLSX, CSV, TXT)
    Browser->>Server: POST /api/parse (Base64 file payloads)
    Server-->>Browser: Normalized transactions & column mappings

    Note over Browser: Phase 2: Heuristic Analysis & Entity Linking
    Browser->>Browser: Build entity ledger (inflow, outflow, timestamps)
    Browser->>Browser: Run explainable 5-rule scoring engine across all accounts

    Note over Officer,AI: Phase 3: AI Syndicate Profiling
    Officer->>Browser: Click "🤖 Run LLM Forensic Audit"
    Browser->>Server: POST /api/ai/audit (Case context + Top flagged mules)
    Server->>AI: Evaluate Modus Operandi & syndicate structure
    AI-->>Server: JSON (Syndicate roles, confidence, §94/§106 BNSS action plan)
    Server-->>Browser: AI Forensic Briefing payload
    Browser->>Officer: Display explainable risk chips, suspect ranking & AI Dossier

    Note over Officer,Browser: Phase 4: Trail Tracing & Legal Action
    Officer->>Browser: Inspect Hop-by-Hop Money Trail from victim UTR
    Officer->>Browser: Generate §106 BNSS 2023 Bank Debit-Freeze Notice
    Browser->>Officer: Print / Export statutory notice PDF
```

---

## 3. Step-by-Step Operational Phases

### Phase 1: Case Intake & Multi-Source Document Ingestion
1. **Case Registration**: The investigating officer enters or loads the victim's complaint details:
   - Case / Acknowledgment Number (e.g., `CR-2026-4412` / `2024-NCRB-MULE-01`)
   - Victim Name & Bank Account Number
   - Reported Financial Loss (e.g., `₹1,85,000`)
   - Initial Disputed Transaction UTR / Reference ID
2. **File Processing**: The intake engine ingests bank statements, UPI logs, and payment gateway extracts:
   - **CSV / TXT**: Parsed directly in-browser using intelligent delimiter and header auto-discovery.
   - **XLSX / XLS**: Parsed via `openpyxl` / `xlrd` on the local review server.
   - **Structured PDFs**: Scanned for tabular statements using `pdfplumber`.
   - **Unstructured / Scanned TXT Extracts**: Dispatched to `/api/ai/parse-text` where Google Gemini parses unstructured narratives into standard transaction records.
3. **Automated Schema Mapping**:
   Columns are mapped into uniform internal entities:
   `datetime` · `from` · `to` · `amount` · `direction` · `utr` · `narration` · `source_file`

---

### Phase 2: Explainable 5-Rule Mule Account Scoring Engine

Rather than relying on an opaque, unexplainable black-box machine learning model (which can be rejected in Indian courts under **Section 63 of the Bharatiya Sakshya Adhiniyam 2023**), TraceGrid calculates a transparent risk score ($0 - 100$) for every account using five deterministic financial crime rules:

```mermaid
flowchart LR
    subgraph Rules["5 Forensic Rules"]
        R1["1. Rapid In-Out (+30 pts)<br/>≥70% funds debited within 1–24h"]
        R2["2. Small Credits Fan-In (+25-30 pts)<br/>Multiple senders <₹10,000"]
        R3["3. Round-Figure Layering (+20 pts)<br/>Exact ₹10k/25k/50k/1L or % cuts"]
        R4["4. Dormant Wake-Up (+20 pts)<br/>≥14 days inactive + sudden burst"]
        R5["5. Repeat Entities (+15 pts)<br/>High velocity repeat counterparty"]
    end

    subgraph Score["Account Triage"]
        Total["Composite Score (0-100)"]
        Crit["Critical (≥80)"]
        High["High (55-79)"]
        Med["Medium (30-54)"]
        Low["Low (<30)"]
    end

    R1 --> Total
    R2 --> Total
    R3 --> Total
    R4 --> Total
    R5 --> Total
    Total --> Crit
    Total --> High
    Total --> Med
    Total --> Low
```

#### Detailed Rule Breakdown:
1. **Rapid In-Out (Pass-Through Velocity) — `+30 pts`**
   - **Mechanism**: Groups an account's credits and debits within rolling $1\text{ to }24\text{-hour}$ windows.
   - **Trigger**: An account receives credit and $\ge 70\%$ of the incoming money is transferred out within 24 hours while the net balance barely grows.
   - **Why It Matters**: Typical hallmark of an intermediary layering mule that holds no operational capital.
2. **Many Small Credits from Unrelated Senders (Fan-In) — `+25 to +30 pts`**
   - **Mechanism**: Identifies credits under ₹10,000 and counts distinct sending entities.
   - **Trigger**: $\ge 3$ distinct senders depositing small amounts below the ₹10,000 threshold.
   - **Why It Matters**: Common signature of a collection aggregator mule collecting UPI proceeds from multiple victims simultaneously.
3. **Round-Figure Layering & Chaining — `+20 pts`**
   - **Mechanism**: Checks for transactions that are exact multiples of ₹10,000, ₹25,000, ₹50,000, or ₹1,00,000, as well as chained transfers retaining a $2\% - 10\%$ commission cut.
   - **Trigger**: $\ge 2$ round transactions or a recognized commission-deducted onward pass-through.
   - **Why It Matters**: Indicates structured layering and cut deductions by syndicate handlers.
4. **Dormant Account Waking Up — `+20 pts`**
   - **Mechanism**: Evaluates intervals between consecutive transactions.
   - **Trigger**: A dormant gap of $\ge 14$ days followed by a sudden burst ($\ge 2$ transactions or $\ge ₹40,000$) within 48 hours.
   - **Why It Matters**: Rented, bought, or compromised accounts activated specifically for a fraud run.
5. **Repeated Counterparties — `+15 pts`**
   - **Mechanism**: Measures pairwise transaction frequency and velocity between entities.
   - **Trigger**: $\ge 2$ rapid transactions with the same beneficiary/counterparty.
   - **Why It Matters**: Pinpoints syndicates repeatedly shuttling money between trusted insider accounts.

---

### Phase 3: AI Forensic Intelligence & Statutory Action Plan

When the investigator clicks **"🤖 Run LLM Forensic Audit"**, the system bundles the case context with the top-flagged accounts and invokes the AI engine:

1. **Modus Operandi Synthesis**: Identifies the high-level money-laundering topology (e.g., *Multi-Tier Fan-In Collection Network*, *High-Velocity Layering Syndicate*).
2. **Syndicate Role Classification**: Assigns forensic roles to each suspect account:
   - **Layer 1 Aggregator**: Receives direct victim transfers or multiple small UPI deposits.
   - **Layer 2 Layerer**: Rapidly splits and forwards round figures to secondary hops.
   - **Terminal Cashout Point**: Siphons funds through ATMs, crypto OTCs, or synthetic merchants.
3. **Statutory Action Plan under BNSS 2023**:
   - **Section 106 BNSS 2023**: Immediate notice to Bank Nodal Officers to debit-freeze suspect accounts.
   - **Section 94 BNSS 2023**: Statutory order to NPCI and telecom operators for IP access logs, device MAC IDs, and UPI registration CDRs.
   - **Section 91 / 92 Statutory Summons**: Production of full KYC dossiers, account opening photographs, and linked signatory documents.
4. **Resilient Dual-Mode Execution**:
   - Primary: Live generation via `gemini-3.8-flash`.
   - Secondary: Deterministic fallback engine delivering complete forensic analysis if the API key is missing or offline.

---

### Phase 4: Money Trail Graph & Directed Hop Navigation

```mermaid
graph LR
    VIC["Victim Account<br/>(Hop 0)"] -->|"₹1,85,000<br/>(SYN240814A001)"| MA["ACC-MA-1108<br/>Layer 1 Aggregator<br/>(Score 55)"]
    MA -->|"₹1,45,000"| MB["ACC-MB-2082<br/>Layer 2 Layerer<br/>(Score 65)"]
    MA -->|"₹40,000"| MC["ACC-MC-9914<br/>Layer 2 Layerer<br/>(Score 50)"]
    MB -->|"₹125,000"| MD["ACC-MD-3370<br/>Critical Mule<br/>(Score 85)"]
    MC -->|"₹40,000"| MD
    MB -->|"₹20,000"| CASH["ACC-CASH-07<br/>ATM / Cash Sink"]
    MD -->|"₹150,000"| CASH

    classDef victim fill:#dbeafe,stroke:#1d4ed8,stroke-width:2px;
    classDef mule fill:#fee2e2,stroke:#b91c1c,stroke-width:2px;
    classDef cash fill:#fef3c7,stroke:#b45309,stroke-width:2px;
    class VIC victim;
    class MA,MB,MC,MD mule;
    class CASH cash;
```

- Traces funds starting from the victim's complaint UTR.
- Computes up to 5 downstream hops using a directed breadth-first traversal.
- Calculates hop latency (e.g. transfer onward within 3 to 14 minutes).
- Highlights terminal cash-out endpoints where money leaves the formal banking network.

---

### Phase 5: Legal Reporting & Statutory Freezing Notices

Under the **Reports** section, TraceGrid automatically compiles the investigation into an official **Bank Account Debit-Freeze Notice** conforming to statutory requirements:
- Addressed to: Bank Branch Manager / Nodal Cyber Crime Officer
- Legal Provision: **Section 106 Bharatiya Nagarik Suraksha Sanhita (BNSS 2023)**
- Evidence Appendix:
  - Account numbers, IFSC, and suspect holder names
  - Specific flagged UTRs, timestamps, and amounts
  - Rule triggers (velocity, fan-in count, round figures)
  - Statutory warning regarding non-compliance under Indian law
- One-click browser print / PDF export for immediate dispatch.

---

## 4. API Endpoints Reference

| Endpoint | Method | Input Payload | Output Response | Description |
|---|:---:|---|---|---|
| `/api/parse` | `POST` | `{"name": "...", "ext": "...", "content": "<base64>"}` | `{"rows": [...], "headers": [...], "format": "..."}` | Parses Excel, CSV, or PDF file into normalized transaction rows. |
| `/api/mules/detect` | `POST` | `{"transactions": [...]}` | `{"success": true, "mules": [...], "count": N}` | Evaluates all 5 rules across transactions and returns ranked suspect accounts. |
| `/api/ai/audit` | `POST` | `{"case": {...}, "transactions": [...]}` | `{"success": true, "mules": [...], "audit": {...}}` | Runs Gemini 3.8 Flash to generate MO, syndicate roles, and BNSS statutory steps. |
| `/api/ai/parse-text` | `POST` | `{"text": "...", "name": "..."}` | `{"success": true, "rows": [...], "mode": "..."}` | Uses LLM to extract structured rows from messy/unstructured statement text. |
| `/api/intel/dns-history` | `GET` | `?domain=...` | `{"success": true, "history": [...], "fast_flux_detected": bool}` | Retrieves historical A-record/NS changes and Fast-Flux IP shift telemetry. |
| `/api/intel/ct-logs` | `GET` | `?domain=...` | `{"success": true, "certificates": [...], "hash_algorithm": "SHA3-256"}` | Retrieves RFC 6962 Certificate Transparency logs, SAN subdomains, and SHA3-256 fingerprints. |
| `/api/legal/bsa-certificate` | `POST` | `{"case_id": "...", "officer_name": "..."}` | `{"success": true, "sha3_256_hash": "...", "certificate_text": "..."}` | Generates Section 63 BSA 2023 Electronic Evidence Admissibility Certificate with SHA3-256 hash. |

---

## 5. File Structure & Responsibilities

```text
r4c/
├── index.html               # Main single-page application entry point
├── app.js                   # Client state management, 5-rule engine, UI rendering, trail traversal
├── styles.css               # Clean cyber-forensics dark/light responsive layout & rule chips
├── serve.py                 # Multi-threaded Python HTTP review server with integrated API routing
├── .env.example             # Environment template for GEMINI_API_KEY
├── WORKFLOW.md              # Complete system workflow and architecture documentation
└── backend/
    ├── main.py              # Optional FastAPI alternative backend with SQLite persistence
    ├── mule_detector.py     # Standalone 5-rule heuristic scoring engine (MuleDetector class)
    ├── llm_parser.py        # Gemini 3.8 Flash LLM client + deterministic offline fallback
    └── requirements.txt     # Python dependencies (google-genai, pdfplumber, openpyxl, etc.)
```
