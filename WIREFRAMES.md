# 📐 TraceGrid — UI/UX Wireframe Specifications & Screening Submission

This document outlines the complete architectural wireframes, user interface schematics, component layouts, and user journey flows for the **TraceGrid** cyber financial crime workstation. Formatted for hackathon screening rounds, design reviews, and law enforcement stakeholder evaluation.

---

## 1. Information Architecture & Navigation Hierarchy

TraceGrid follows a task-oriented forensic workflow reflecting how an Investigating Officer (IO) conducts a cyber financial fraud inquiry from initial victim complaint to judicial court submission.

```mermaid
graph TD
    Root["TraceGrid Workspace (RAJSSO Authenticated)"]

    subgraph Phase1["1. Intake & Data Ingestion"]
        P1_1["Upload & Intake (FIR Metadata)"]
        P1_2["Statement Parser (Multi-Account Reconciliation)"]
        P1_3["Transactions (Multi-Filter Ledger)"]
        P1_4["Accounts Directory"]
    end

    subgraph Phase2["2. Heuristic Triage & AI Forensics"]
        P2_1["5-Rule Mule Detector (0-100 Score)"]
        P2_2["AI Forensic Briefing (Gemini 3.8 Flash)"]
        P2_3["Syndicate Role Profiling (Layer 1/2/Sink)"]
    end

    subgraph Phase3["3. Pathfinding & Threat Intelligence"]
        P3_1["Money Trail Graph (Hop 0 to Hop 4)"]
        P3_2["Dispersal Velocity & Latency Counter"]
        P3_3["Satark AI Brand & Phishing Radar"]
        P3_4["Historical DNS & CT Logs (SHA3-256)"]
    end

    subgraph Phase4["4. Inter-Case Linking & Legal Output"]
        P4_1["Cross-Case Overlap Matrix (Scam A vs B)"]
        P4_2["Syndicate Ring Radar (SYN-RING-APEX-01)"]
        P4_3["Statutory Legal Studio (BNSS §106/§94)"]
        P4_4["Section 63 BSA 2023 Judicial Certificate"]
    end

    Root --> Phase1
    Phase1 --> Phase2
    Phase2 --> Phase3
    Phase3 --> Phase4
```

---

## 2. Key Screen Wireframe Schematics

### Screen 1: Multi-Statement Intake & Ingestion Hub
**Purpose**: Collects victim FIR details, accepts multi-account PDF/Excel statements, detects column headers, and reconciles debit-credit balances before ingestion.

```text
+---------------------------------------------------------------------------------------------------------+
| [TG] TraceGrid Forensics   |   CASE: CR-2026-OCT-4287 (Active)   |   [● RAJSSO AUTHENTICATED]   [IO]   |
+---------------------------------------------------------------------------------------------------------+
| [1. Upload & Intake]  [2. Statement Parser]  [3. Transactions]  [4. Mules]  [5. Trail]  [6. Reports]    |
+---------------------------------------------------------------------------------------------------------+
|                                                                                                         |
| +-----------------------------------------------+ +---------------------------------------------------+ |
| | 1. COMPLAINT INTAKE (FIR METADATA)            | | 2. MULTI-STATEMENT DROPZONE                       | |
| +-----------------------------------------------+ +---------------------------------------------------+ |
| | Complaint / FIR Ref: [ CR-2026-OCT-4287     ] | |  + - - - - - - - - - - - - - - - - - - - - - -+   | |
| | Victim Name:         [ Meera Nair           ] | |  |                   [ 📄 ]                   |   | |
| | Reported Loss:       [ ₹4,85,000            ] | |  |   Drop PDF, Excel XLSX, CSV statements     |   | |
| | Victim Account:      [ ACC-VIC-4287 (HDFC)  ] | |  |   [ Browse Files ]  [ Ingest Sample Batch ]|   | |
| | Originating UTR:     [ 428714563201         ] | |  + - - - - - - - - - - - - - - - - - - - - - -+   | |
| |                                               | |                                                   | |
| | [ Save Complaint ]      [ ✦ Load Demo Case ]  | | INGESTED STATEMENTS (2 ACCOUNTS RECONCILED):      | |
| +-----------------------------------------------+ | +-----------------------------------------------+ | |
|                                                   | | [PDF] sunrise_traders.pdf   [ RECONCILED ✓ ]  | | |
|                                                   | |       HDFC Bank • A/c 50100234567801 • 38 txs | | |
|                                                   | +-----------------------------------------------+ | |
|                                                   | | [XLS] kiran_enterprises.xlsx [ RECONCILED ✓ ] | | |
|                                                   | |       ICICI Bank • A/c 001105029412 • 42 txs  | | |
|                                                   | +-----------------------------------------------+ | |
|                                                   +---------------------------------------------------+ |
+---------------------------------------------------------------------------------------------------------+
```

---

### Screen 2: 5-Rule Explainable Mule Detector & AI Dossier
**Purpose**: Triages accounts into risk tiers (0–100) using 5 transparent heuristic rules, lists specific transaction proof, and renders the LLM syndicate briefing.

```text
+---------------------------------------------------------------------------------------------------------+
| [TG] Mule Account Detector // Explainable Heuristic Triage & AI Intelligence                            |
+---------------------------------------------------------------------------------------------------------+
| SUSPECT ACCOUNTS (4)      | AUDIT TARGET: SUNRISE TRADERS (HDFC Bank, Jaipur Branch)                    |
| +-----------------------+ | +-------------------------------------------------------------------------+ |
| | SUNRISE TRADERS       | | | SCORE: [ 95 / 100 ] CRITICAL RISK    |   [ 🤖 Run LLM Forensic Audit ]  | |
| | A/c 50100234567801    | | | Total Inflow: ₹14,85,000  |  Outflow: ₹14,72,590  |  Retention: 0.8%    | |
| | Score: 95 [CRITICAL]  | | +-------------------------------------------------------------------------+ |
| +-----------------------+ |                                                                             |
| | KIRAN ENTERPRISES     | | EXPLAINABLE HEURISTIC RULE EVALUATION:                                      |
| | A/c 001105029412      | | [✓ +30 Rapid In-Out]  [✓ +25 Small Fan-In]  [✓ +20 Round Layering]         |
| | Score: 80 [HIGH]      | | [✓ +20 Dormant Wake-Up]                     [○ Repeat Entities (+0)]        |
| +-----------------------+ |                                                                             |
| | ACC-MD-3370           | | +-------------------------------------------------------------------------+ |
| | Axis Bank             | | | 🧠 AI FORENSIC INVESTIGATION BRIEFING (Gemini 3.8 Flash)                | |
| | Score: 65 [HIGH]      | | +-------------------------------------------------------------------------+ |
| +-----------------------+ | | Modus Operandi: Multi-Tier Fan-In Aggregation & Layering Syndicate      | |
| | ACC-CASH-07           | | | Layer 1 Aggregator received 14 micro-credits (< ₹10k) followed by       | |
| | Score: 20 [LOW]       | | | victim UTR 428714563201 (₹4.85L), evacuated within 14m into Layer 2.    | |
| +-----------------------+ | | Statutory Action: Issue Section 106 BNSS 2023 Debit-Freeze to HDFC.     | |
|                           | +-------------------------------------------------------------------------+ |
|                           |                                                                             |
|                           | TRANSACTION EVIDENCE REFERENCES:                                            |
|                           | • TX-001 (10:45 AM): ₹4,85,000 Credit from Meera Nair (UTR: 428714563201)   |
|                           | • TX-002 (10:49 AM): ₹3,40,000 Debit to Kiran Enterprises (Split Layer)    |
|                           | • TX-003 (10:52 AM): ₹1,40,000 Debit to ACC-MD-3370 (Round Figure)        |
+---------------------------------------------------------------------------------------------------------+
```

---

### Screen 3: Directed Money-Trail Graph (Hop-by-Hop Dispersal)
**Purpose**: Traces the victim's money hop-by-hop from complaint UTR down to the cash-out sink, calculating hop latency and terminal withdrawal points.

```text
+---------------------------------------------------------------------------------------------------------+
| [TG] Money Trail Pathfinder // Directed Fund Flow & Latency Analysis                                    |
+---------------------------------------------------------------------------------------------------------+
| LIVE SUMMARY STRIP:                                                                                     |
| [UTR: 428714563201]  [Loss: ₹4,85,000]  [Depth: 4 Hops]  [Time to Sink: 14 mins]  [Sink: ACC-CASH-07]   |
+---------------------------------------------------------------------------------------------------------+
|                                                                                                         |
| DIRECTED TRANSACTION GRAPH:                                                                             |
|                                                                                                         |
|  +--------------------+       3 mins       +--------------------+       4 mins (split)                  |
|  | HOP 0: ORIGIN      | -----------------> | HOP 1: AGGREGATOR  | -------------------+                  |
|  | Meera Nair (Victim)|   ₹4,85,000 (UTR)  | SUNRISE TRADERS    |                    |                  |
|  | ACC-VIC-4287       |                    | Score: 95 [CRIT]   |                    |                  |
|  +--------------------+                    +--------------------+                    |                  |
|                                                                                      v                  |
|                                            +--------------------+       7 mins     +------------------+ |
|                                            | HOP 3: SINK        | <--------------- | HOP 2: LAYERER   | |
|                                            | ATM Cashout Point  |     ₹2,00,000    | KIRAN ENTERPRISE | |
|                                            | ACC-CASH-07        |                  | Score: 80 [HIGH] | |
|                                            +--------------------+                  +------------------+ |
|                                                                                                         |
| [ ▶ Play Trail Animation ]   [ ⚖️ Draft Golden Window Chain Freeze ]   [ 📥 Export SVG Graph ]          |
+---------------------------------------------------------------------------------------------------------+
```

---

### Screen 4: Cross-Case Intelligence & Syndicate Radar
**Purpose**: Correlates separate police cases to find shared bank accounts, hosting IPs, or UPI IDs, identifying multi-FIR criminal rings.

```text
+---------------------------------------------------------------------------------------------------------+
| [TG] Cross-Case Relationships // Pairwise Overlap Matrix & Syndicate Clustering                        |
+---------------------------------------------------------------------------------------------------------+
| PAIRWISE CASE OVERLAP MATRIX:                      | RECURRING SYNDICATE PROFILE (SYN-RING-APEX-01):    |
| +------------------------------------------------+ | +------------------------------------------------+ |
| | CASE REF       | Scam A  | Scam B   | Scam C   | | | 🎯 SYNDICATE DOSSIER: SYN-RING-APEX-01         | |
| |----------------+---------+----------+----------| | | Linked Cases: 3 Police FIRs Across 2 Districts | |
| | Scam A (Sunrise|    —    | 94% [⚠️] | 38%      | | | Total Siphoned Amount: ₹18,40,000              | |
| | Scam B (Telegr)| 94% [⚠️]|    —     | 12%      | | +------------------------------------------------+ |
| | Scam C (Bill)  | 38%     | 12%      |    —     | | SHARED INFRASTRUCTURE IDENTIFIERS:               |
| +------------------------------------------------+ | • Bank A/c: SUNRISE TRADERS (Seen in Scam A & B) | |
|                                                    | • Hosting IP: 198.51.100.24 (Seen in 3 Cases)    | |
| PROVEN LINKAGE:                                    | • UPI ID: ravi@xupi (Seen in Scam A & B)         | |
| Scam A and Scam B share Bank Account 50100234567801|                                                  | |
| and Bulletproof Hosting IP 198.51.100.24.          | [ 🚨 Generate Multi-Jurisdiction Alert Notice ]  | |
+---------------------------------------------------------------------------------------------------------+
```

---

### Screen 5: Statutory Legal Studio & Section 63 BSA Certificate
**Purpose**: Generates pre-written statutory legal requests under the Bharatiya Nagarik Suraksha Sanhita (BNSS 2023) and court-admissible evidence certificates.

```text
+---------------------------------------------------------------------------------------------------------+
| [TG] Statutory Legal Studio // Police Notice Generator & Judicial Admissibility                         |
+---------------------------------------------------------------------------------------------------------+
| STATUTORY TEMPLATES:       | OFFICIAL POLICE NOTICE DISPATCH LETTERHEAD                                 |
| +------------------------+ | +------------------------------------------------------------------------+ |
| | 1. Bank Freeze Order   | | | [ 📋 Copy Notice ]  [ ✉ Open Email ]  [ 🖨️ Print Police PDF ]          | |
| |    Sec 106 BNSS 2023   | | +------------------------------------------------------------------------+ |
| |    (2h Emergency)      | | | GOVERNMENT OF RAJASTHAN · POLICE DEPARTMENT                            | |
| +------------------------+ | | CYBER CRIME POLICE STATION, JAIPUR RANGE, RAJASTHAN                     | |
| | 2. Bank KYC/IP Summons | | | NOTICE UNDER SECTION 106 BHARATIYA NAGARIK SURAKSHA SANHITA (BNSS 2023)| |
| |    Sec 94 BNSS (48h)   | | |                                                                        | |
| +------------------------+ | | TO: The Nodal Officer (Cyber Crime), HDFC Bank Ltd., Jaipur Main Branch | |
| | 3. Hosting Takedown    | | |                                                                        | |
| |    Sec 94 BNSS / IT Act| | | RE: IMMEDIATE DEBIT-FREEZE ORDER FOR ACCOUNT: 50100234567801           | |
| +------------------------+ | | (HOLDING ₹4,85,000 ROUTED VIA COMPLAINT UTR 428714563201).             | |
| | 4. Telecom CDR Requis. | | |                                                                        | |
| |    Sec 94 BNSS (48h)   | | | You are hereby ordered to immediately debit-freeze the above account   | |
| +------------------------+ | | holding proceeds of crime under Section 106 BNSS, 2023.                | |
|                            | |                                                                        | |
| [ 📜 Section 63 BSA 2023 | | | Cryptographic Digest: NIST FIPS 202 SHA3-256: 7C89B21F3D82A...         | |
|   Admissibility Cert ]   | | | Investigating Officer: Inspector Rajesh Sharma (Cyber Police Jaipur)   | |
+---------------------------------------------------------------------------------------------------------+
```

---

## 3. Design System & Wireframe Component Guide

| Component Category | Token / Element | Wireframe Rule |
|---|---|---|
| **Grid System** | 12-Column Responsive Grid | 24px gutters, max-width 1280px (`max-w-7xl`). |
| **Typography** | Numbers, Hashes, UTRs | Monospaced (`font-mono`, `DM Mono` / `JetBrains Mono`). |
| **Typography** | Body, Headings, Buttons | Sans-Serif (`Manrope` / `Inter`, 11px to 16px). |
| **Color Tokens** | Neutral Surface | Background `#F8FAFC`, Border `#E2E8F0`, Card `#FFFFFF`. |
| **Color Tokens** | High Risk / Critical | Badge `#FEE2E2`, Text `#DC2626`, Border `#FCA5A5`. |
| **Color Tokens** | Reconciled / Verified | Badge `#ECFDF5`, Text `#059669`, Border `#A7F3D0`. |
| **Color Tokens** | AI Forensics | Badge `#FAF5FF`, Text `#7E22CE`, Border `#E9D5FF`. |
| **Buttons** | Primary CTA | Solid Blue `#2563EB` with bold white text. |
| **Buttons** | Forensic / Legal Action | Emerald Green or Deep Purple with clean SVG icons. |

---

## 4. User Journey Map (Investigating Officer Workflow)

```mermaid
flowchart LR
    Step1["Step 1: Ingest FIR<br/>Enter Victim UTR & Upload Bank Statements"] --> Step2["Step 2: Rule Engine<br/>Compute 0-100 Mule Scores & Gemini Dossier"]
    Step2 --> Step3["Step 3: Money Trail<br/>Trace Hop 0 to Hop 4 to ATM Cashout Sink"]
    Step3 --> Step4["Step 4: Cross-Case Link<br/>Correlate Scam A & B across Shared IPs"]
    Step4 --> Step5["Step 5: Legal Action<br/>1-Click BNSS §106 Freeze & Sec 63 BSA Cert"]
```

---

## 5. Screening Round Submission Highlights

1. **Deterministic Accuracy**: Eliminates opaque hallucination; every risk score has a direct transaction evidence ID.
2. **Indian Statutory Compliance**: Pre-aligned with **BNSS 2023** (§106, §94), **BNS 2023**, and **BSA 2023** (§63 electronic admissibility with SHA3-256 seal).
3. **Speed to Action**: Reduces manual freeze notice preparation time from 35 minutes to under **4 seconds**.
