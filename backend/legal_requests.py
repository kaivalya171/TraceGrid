"""
Statutory Legal Notice & Information Requisition Engine conforming to
Bharatiya Nagarik Suraksha Sanhita (BNSS), 2023 and Information Technology Act, 2000.

Provides automated drafting of formal notices to:
1. Banks (Debit Freeze Order under Section 106 BNSS 2023)
2. Banks (Summons for KYC & IP Login Audit Trail under Section 94 BNSS 2023)
3. Domain Registrars / Hosting Providers (Preservation & Takedown Notice u/s 94 BNSS & Sec 79(3)(b) IT Act 2000)
4. Telecom Service Providers (CDR / SDR Requisition under Section 94 BNSS 2023)
"""

import json
import re
import urllib.parse
from datetime import datetime
from typing import Dict, Any, Optional, Tuple, List


# --- Indian Rupee Currency Formatting & Words Helper ---

def format_inr(amount: Any) -> str:
    """Formats numeric amount into Indian currency format (e.g., ₹4,85,000)."""
    try:
        val = float(str(amount).replace(",", "").replace("₹", "").strip())
        is_neg = val < 0
        val = abs(val)
        int_part = int(val)
        dec_part = int(round((val - int_part) * 100))
        
        s = str(int_part)
        if len(s) > 3:
            last3 = s[-3:]
            remaining = s[:-3]
            groups = []
            while len(remaining) > 2:
                groups.insert(0, remaining[-2:])
                remaining = remaining[:-2]
            if remaining:
                groups.insert(0, remaining)
            formatted = ",".join(groups) + "," + last3
        else:
            formatted = s
            
        sign = "-" if is_neg else ""
        if dec_part > 0:
            return f"₹{sign}{formatted}.{dec_part:02d}"
        return f"₹{sign}{formatted}"
    except Exception:
        return f"₹{amount}"


def amount_to_indian_words(amount: Any) -> str:
    """Converts a monetary amount into formal Indian English words (Rupees ... Only)."""
    try:
        val = int(abs(float(str(amount).replace(",", "").replace("₹", "").strip())))
    except Exception:
        return f"Rupees {amount} Only"

    if val == 0:
        return "Rupees Zero Only"

    units = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
             "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
             "Seventeen", "Eighteen", "Nineteen"]
    tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"]

    def convert_upto_999(n: int) -> str:
        parts = []
        if n >= 100:
            parts.append(units[n // 100] + " Hundred")
            n %= 100
        if n >= 20:
            parts.append(tens[n // 10])
            n %= 10
        if n > 0:
            parts.append(units[n])
        return " ".join(parts).strip()

    crore = val // 10000000
    val %= 10000000
    lakh = val // 100000
    val %= 100000
    thousand = val // 1000
    val %= 1000
    hundreds = val

    result = []
    if crore:
        result.append(convert_upto_999(crore) + " Crore")
    if lakh:
        result.append(convert_upto_999(lakh) + " Lakh")
    if thousand:
        result.append(convert_upto_999(thousand) + " Thousand")
    if hundreds:
        result.append(convert_upto_999(hundreds))

    return "Rupees " + " ".join(result).strip() + " Only"


# --- Default Case & Authority Values ---

DEFAULT_CASE_CONTEXT = {
    "police_station": "Cyber Crime Police Station, Jaipur Range, Rajasthan",
    "state_dept": "Rajasthan Police — Cyber Crime Investigation Division",
    "case_id": "CR-2026-OCT-4287",
    "fir_no": "FIR No. 4287/2026",
    "fir_date": "18-Oct-2026",
    "bns_sections": "u/s 318(4), 319(2), 336(3), 338, 340(2) Bharatiya Nyaya Sanhita (BNS), 2023 and Sec 66C, 66D Information Technology Act, 2000",
    "io_name": "Inspector Rajesh Sharma",
    "io_designation": "Station House Officer / Investigating Officer (Cyber)",
    "io_rank": "Police Inspector (Cyber Crime)",
    "io_phone": "+91-141-2740000",
    "io_email": "sho.cyber.jaipur@rajasthan.gov.in",
    "victim_name": "Meera Nair",
    "victim_account": "ACC-VIC-4287",
    "amount": 485000,
    "utr": "428714563201",
    "tx_date": "2026-10-18 10:42 IST",
    "bank_name": "HDFC Bank",
    "branch": "Jaipur Main Branch",
    "account_no": "50100234567801",
    "ifsc": "HDFC0001234",
    "holder_name": "SUNRISE TRADERS",
    "domain": "secure-payee-demo.test",
    "ip": "198.51.100.24",
    "ns": "ns1.sample-ns.test",
    "abuse_contact": "abuse-compliance@sample-registrar.test",
    "mobile_no": "+91-9876543210",
    "telecom_provider": "Bharti Airtel Ltd."
}


# --- Statutory Notice Templates Specifications ---

TEMPLATES_META = {
    "BANK_FREEZE": {
        "id": "BANK_FREEZE",
        "title": "Bank Account Debit Freeze Order",
        "statutory_authority": "Section 106 Bharatiya Nagarik Suraksha Sanhita (BNSS), 2023",
        "former_provision": "Section 102 Code of Criminal Procedure (CrPC), 1973",
        "target_category": "Bank / Financial Intermediary",
        "compliance_deadline_hours": 2,
        "description": "Urgent statutory debit-freeze and lien marking directive to bank nodal officers to preserve victim funds from further layering or cash withdrawal.",
        "required_fields": ["account_no", "bank_name"],
        "recommended_fields": ["amount", "utr", "ifsc", "holder_name", "victim_name", "case_id"]
    },
    "BANK_KYC": {
        "id": "BANK_KYC",
        "title": "Summons for KYC Dossier & Net-Banking IP Login Logs",
        "statutory_authority": "Section 94 Bharatiya Nagarik Suraksha Sanhita (BNSS), 2023",
        "former_provision": "Section 91 Code of Criminal Procedure (CrPC), 1973",
        "target_category": "Bank / Financial Intermediary",
        "compliance_deadline_hours": 48,
        "description": "Statutory summons for production of certified Account Opening Form (AOF), KYC identity cards, registered mobile/email, and complete timestamped IPv4/IPv6 login audit trail.",
        "required_fields": ["account_no", "bank_name"],
        "recommended_fields": ["holder_name", "ifsc", "case_id"]
    },
    "REGISTRAR_NOTICE": {
        "id": "REGISTRAR_NOTICE",
        "title": "Domain & Hosting Preservation / Takedown Notice",
        "statutory_authority": "Section 94 BNSS 2023 r/w Section 79(3)(b) Information Technology Act, 2000",
        "former_provision": "Section 91 CrPC r/w Sec 79(3)(b) IT Act",
        "target_category": "Domain Registrar / Web Hosting / Cloud Provider",
        "compliance_deadline_hours": 24,
        "description": "Emergency statutory preservation and disclosure order to unmask Whois registrant identity, retain 180-day server access logs, and suspend/sinkhole active phishing domains.",
        "required_fields": ["domain"],
        "recommended_fields": ["ip", "ns", "abuse_contact", "case_id"]
    },
    "TELECOM_CDR": {
        "id": "TELECOM_CDR",
        "title": "Telecom Service Provider Notice for CDR / SDR",
        "statutory_authority": "Section 94 Bharatiya Nagarik Suraksha Sanhita (BNSS), 2023",
        "former_provision": "Section 91 Code of Criminal Procedure (CrPC), 1973",
        "target_category": "Telecom Service Provider (TSP)",
        "compliance_deadline_hours": 48,
        "description": "Statutory requisition for Subscriber Detail Record (SDR), Customer Application Form (CAF), and Call Detail Record (CDR) with Cell Tower ID, Azimuth, and handset IMEI history.",
        "required_fields": ["mobile_no"],
        "recommended_fields": ["telecom_provider", "case_id"]
    }
}


# --- Template Generators ---

def generate_bank_freeze_notice(ctx: Dict[str, Any]) -> Dict[str, Any]:
    """
    Template 1: Bank Account Debit Freeze Order under Section 106 BNSS 2023 (formerly Sec 102 CrPC).
    """
    amount_formatted = format_inr(ctx.get("amount", 0))
    amount_words = amount_to_indian_words(ctx.get("amount", 0))
    ref_no = f"CCPS/JPR/{datetime.now().year}/FRZ-{ctx.get('case_id', '4287')[-4:]}"
    today_str = datetime.now().strftime("%d-%b-%Y")

    subject = (
        f"URGENT: STATUTORY NOTICE U/S 106 BNSS 2023 FOR IMMEDIATE DEBIT FREEZE "
        f"ON SUSPECT ACCOUNT NO. {ctx.get('account_no')} — REF: {ctx.get('fir_no', ctx.get('case_id'))}"
    )

    body = f"""OFFICE OF THE SUPERINTENDENT OF POLICE
CYBER CRIME POLICE STATION, JAIPUR RANGE
{ctx.get('police_station', 'Cyber Crime Police Station, Jaipur, Rajasthan').upper()}
Email: {ctx.get('io_email')} | Helpline: 1930 / {ctx.get('io_phone')}
----------------------------------------------------------------------------------------------------
DISPATCH REF NO: {ref_no}                                        DATED: {today_str}

MOST URGENT // CYBER FRAUD PROCEEDS RECOVERY // TIME SENSITIVE (2-HOUR WINDOW)

To,
The Nodal Cyber Crime Officer / Branch Manager,
{ctx.get('bank_name', 'The Concerned Bank')},
Branch: {ctx.get('branch', 'Main Branch')}, IFSC: {ctx.get('ifsc', 'NOT SPECIFIED')}.

SUB: STATUTORY ORDER UNDER SECTION 106 OF THE BHARATIYA NAGARIK SURAKSHA SANHITA (BNSS), 2023
     (FORMERLY SECTION 102 OF CODE OF CRIMINAL PROCEDURE, 1973) FOR IMMEDIATE DEBIT FREEZE / 
     LIEN MARKING ON ACCOUNT NO: {ctx.get('account_no')}.

REF: 1. Case FIR No: {ctx.get('fir_no', 'FIR No. 4287/2026')} dated {ctx.get('fir_date', '18-Oct-2026')}
     2. Offences Registered: {ctx.get('bns_sections')}
     3. National Cyber Crime Reporting Portal (NCRP) Acknowledgement: {ctx.get('case_id')}
     4. Disputed Transaction UTR: {ctx.get('utr')}

Sir / Madam,

1. WHEREAS, an investigation into a sophisticated digital financial fraud is underway at this Police Station pursuant to a formal complaint lodged by victim {ctx.get('victim_name')}, wherein an amount of {amount_formatted} ({amount_words}) was fraudulently siphoned off from the victim's account ({ctx.get('victim_account')}) on {ctx.get('tx_date')} under Transaction UTR {ctx.get('utr')}.

2. AND WHEREAS, digital forensic analysis and Money Trail hop-by-hop tracking have established that the stolen proceeds of crime were routed directly or through immediate layering into the following suspect account maintained at your bank:

   • Beneficiary Account Name   : {ctx.get('holder_name')}
   • Beneficiary Account Number : {ctx.get('account_no')}
   • Bank Name & Branch         : {ctx.get('bank_name')} ({ctx.get('branch')})
   • IFSC Code                  : {ctx.get('ifsc')}
   • Siphoned Amount Credited   : {amount_formatted} ({amount_words})
   • Associated Transaction UTR : {ctx.get('utr')}

3. NOW THEREFORE, by virtue of statutory powers vested in me under SECTION 106 OF THE BHARATIYA NAGARIK SURAKSHA SANHITA (BNSS), 2023, you are HEREBY DIRECTED TO:
   
   a) Immediately execute an absolute DEBIT FREEZE / LIEN to the extent of {amount_formatted} (or the entire available balance if less) on Account No. {ctx.get('account_no')}, preventing any outward withdrawal, ATM withdrawal, UPI, IMPS, RTGS, NEFT, cheque clearance, or net-banking debit.
   
   b) Transmit a written confirmation of compliance along with the EXACT RETAINED/FREEZED BALANCE to this Cyber Crime Police Station via reply email ({ctx.get('io_email')}) WITHIN TWO (2) HOURS of the receipt of this statutory notice.
   
   c) Furnish a certified statement of account for the subject account from date of inception to till date in password-free PDF and CSV formats.
   
   d) If any portion of the stolen funds has already been layered into secondary accounts, immediately provide the downstream beneficiary account details, IFSC, and outbound transaction UTRs to enable onward rapid preservation.

4. MANDATORY STATUTORY WARNING:
   Take note that non-compliance with or undue delay in executing this statutory freeze order will attract criminal prosecution under Section 223 (Disobedience to order duly promulgated by public servant) and Section 228 (Omission to produce document or deliver up thing to public servant) of the Bharatiya Nyaya Sanhita (BNS), 2023, along with reporting to the Reserve Bank of India (RBI) Regulatory Oversight Cell.

5. A certificate under SECTION 63 OF THE BHARATIYA SAKSHYA ADHINIYAM (BSA), 2023 (formerly Section 65B of Indian Evidence Act) verifying the authenticity of all electronic account logs and statements must accompany your official compliance report.

Issued under my hand and seal of office on this {today_str}.

Investigating Officer:
{ctx.get('io_name')}
{ctx.get('io_designation')}
{ctx.get('police_station')}
Contact: {ctx.get('io_phone')} | Official Email: {ctx.get('io_email')}
"""
    return {
        "success": True,
        "template_type": "BANK_FREEZE",
        "statutory_authority": TEMPLATES_META["BANK_FREEZE"]["statutory_authority"],
        "compliance_deadline_hours": 2,
        "recipient_type": "BANK",
        "subject": subject,
        "notice_body": body.strip(),
        "reference_no": ref_no
    }


def generate_bank_kyc_notice(ctx: Dict[str, Any]) -> Dict[str, Any]:
    """
    Template 2: Summons for Bank KYC & Net-Banking IP Login Audit Logs under Section 94 BNSS 2023 (formerly Sec 91 CrPC).
    """
    ref_no = f"CCPS/JPR/{datetime.now().year}/SUM-{ctx.get('case_id', '4287')[-4:]}"
    today_str = datetime.now().strftime("%d-%b-%Y")

    subject = (
        f"STATUTORY SUMMONS U/S 94 BNSS 2023 FOR PRODUCTION OF KYC DOSSIER & "
        f"NET-BANKING IP LOGIN AUDIT LOGS — ACC NO: {ctx.get('account_no')} ({ctx.get('bank_name')})"
    )

    body = f"""OFFICE OF THE INVESTIGATING OFFICER
CYBER CRIME POLICE STATION, JAIPUR RANGE
{ctx.get('police_station', 'Cyber Crime Police Station, Jaipur, Rajasthan').upper()}
Email: {ctx.get('io_email')} | Phone: {ctx.get('io_phone')}
----------------------------------------------------------------------------------------------------
DISPATCH REF NO: {ref_no}                                        DATED: {today_str}

REQUISITION FOR PRODUCTION OF ELECTRONIC EVIDENCE // STRICT 48-HOUR TIMELINE

To,
The Nodal Officer (Law Enforcement / Cyber Crime Cell),
{ctx.get('bank_name', 'The Concerned Bank')},
Branch: {ctx.get('branch', 'Main Branch')}, IFSC: {ctx.get('ifsc', 'NOT SPECIFIED')}.

SUB: SUMMONS UNDER SECTION 94 OF THE BHARATIYA NAGARIK SURAKSHA SANHITA (BNSS), 2023
     (FORMERLY SECTION 91 OF CODE OF CRIMINAL PROCEDURE, 1973) FOR PRODUCTION OF CERTIFIED 
     KYC DOCUMENTS AND IP LOGIN AUDIT LOGS RELATING TO ACCOUNT NO: {ctx.get('account_no')}.

REF: Case FIR No: {ctx.get('fir_no', 'FIR No. 4287/2026')} | Case ID: {ctx.get('case_id')}
     Sections of Law: {ctx.get('bns_sections')}
     Suspect Account: {ctx.get('account_no')} ({ctx.get('holder_name', 'Account Holder')})

Sir / Madam,

1. WHEREAS, the above-referenced cyber crime case is being investigated by the undersigned officer under Chapter XIII of the Bharatiya Nagarik Suraksha Sanhita (BNSS), 2023, regarding systematic cyber financial deception, unauthorized computer access, and illicit layering of criminal proceeds.

2. AND WHEREAS, during the forensic inquiry, Account No. {ctx.get('account_no')} titled in the name of '{ctx.get('holder_name')}' maintained at your {ctx.get('branch')} branch (IFSC: {ctx.get('ifsc')}) has surfaced as an operational mule account used for receiving and dissipating proceeds of crime.

3. NOW THEREFORE, by virtue of the powers conferred upon me under SECTION 94 OF THE BHARATIYA NAGARIK SURAKSHA SANHITA (BNSS), 2023, you are HEREBY SUMMONED AND DIRECTED to produce before the undersigned, via secure electronic transmission to {ctx.get('io_email')}, within FORTY-EIGHT (48) HOURS of the receipt of this notice, the following certified records:

   I. COMPLETE KYC & ACCOUNT OPENING DOSSIER:
      a) Certified copy of Account Opening Form (AOF) with customer signature card.
      b) Clear copy of Proof of Identity (POI) and Proof of Address (POA) submitted at account opening (e.g., Aadhaar Card, PAN Card, Passport, Voter ID).
      c) Registered mobile number, registered email address, and history of any change of mobile number or email ID since inception.
      d) In-person verification (IPV) / Video-KYC (V-KYC) recording and geo-coordinates captured during KYC onboarding.

   II. INTERNET BANKING & MOBILE APP IP LOGIN AUDIT TRAIL:
      a) Complete date-and-time stamped login logs (in UTC and IST) for all Net-Banking and Mobile Banking sessions from {ctx.get('tx_date', 'Date of Inception')} to till date.
      b) Source IPv4 / IPv6 addresses, destination IP, and source port numbers for every transaction and login event.
      c) Device telemetry: Device Make, Model, Operating System version, IMEI, MAC address, and Mobile App Device Fingerprint.

   III. DETAILED FINANCIAL LEDGER & COUNTERPARTIES:
      a) Certified statement of accounts in Microsoft Excel (.xlsx) or CSV format from 01-Jan-2026 to date.
      b) Complete remittance/beneficiary details for all inward UPI, IMPS, RTGS, and NEFT credits exceeding ₹10,000, including sender name, remitter account number, sender bank, and RRN/UTR.

4. CERTIFICATION UNDER SECTION 63 BSA 2023:
   As required under Section 63 of the Bharatiya Sakshya Adhiniyam, 2023 (BSA), all digital printouts and electronic records must be accompanied by a statutory certificate signed by the Systems Administrator or Authorized Signatory of the bank.

5. NON-COMPLIANCE WARNING:
   Please note that deliberate suppression of evidence or failure to comply with this summons within the stipulated 48 hours will render the responsible officer liable to penal consequences under Section 228 of the Bharatiya Nyaya Sanhita, 2023.

Given under my hand and official seal.

{ctx.get('io_name')}
{ctx.get('io_designation')}
{ctx.get('police_station')}
Email: {ctx.get('io_email')} | Office: {ctx.get('io_phone')}
"""
    return {
        "success": True,
        "template_type": "BANK_KYC",
        "statutory_authority": TEMPLATES_META["BANK_KYC"]["statutory_authority"],
        "compliance_deadline_hours": 48,
        "recipient_type": "BANK",
        "subject": subject,
        "notice_body": body.strip(),
        "reference_no": ref_no
    }


def generate_registrar_hosting_notice(ctx: Dict[str, Any]) -> Dict[str, Any]:
    """
    Template 3: Domain Registrar & Web Hosting Preservation / Takedown Notice under
    Section 94 BNSS & Section 79(3)(b) Information Technology Act, 2000.
    """
    ref_no = f"CCPS/JPR/{datetime.now().year}/REG-{ctx.get('case_id', '4287')[-4:]}"
    today_str = datetime.now().strftime("%d-%b-%Y")

    subject = (
        f"EMERGENCY PRESERVATION & TAKEDOWN NOTICE U/S 94 BNSS 2023 R/W SEC 79(3)(b) IT ACT — "
        f"DOMAIN: {ctx.get('domain')} / IP: {ctx.get('ip')}"
    )

    body = f"""OFFICE OF THE SUPERINTENDENT OF POLICE
CYBER CRIME POLICE STATION, JAIPUR RANGE
{ctx.get('police_station', 'Cyber Crime Police Station, Jaipur, Rajasthan').upper()}
Email: {ctx.get('io_email')} | Incident Helpline: 1930 / {ctx.get('io_phone')}
----------------------------------------------------------------------------------------------------
DISPATCH REF NO: {ref_no}                                        DATED: {today_str}

STATUTORY INTERMEDIARY DIRECTIVE // EMERGENCY 24-HOUR ACTION REQUIRED

To,
The Abuse / Legal Compliance Officer & Law Enforcement Liaison,
Registrar / Web Hosting Provider / Cloud Infrastructure: {ctx.get('abuse_contact', 'Abuse Desk')},
Target Domain Name : {ctx.get('domain')}
Associated Host IP : {ctx.get('ip', 'NOT SPECIFIED')}
Nameservers        : {ctx.get('ns', 'NOT SPECIFIED')}

SUB: NOTICE UNDER SECTION 94 OF THE BHARATIYA NAGARIK SURAKSHA SANHITA (BNSS), 2023 READ WITH 
     SECTION 79(3)(b) & SECTION 69A OF THE INFORMATION TECHNOLOGY ACT, 2000 FOR EMERGENCY 
     PRESERVATION OF ELECTRONIC EVIDENCE AND SUSPENSION / TAKEDOWN OF PHISHING INFRASTRUCTURE.

REF: Case FIR No: {ctx.get('fir_no', 'FIR No. 4287/2026')} registered under:
     {ctx.get('bns_sections')}
     Target Malicious Infrastructure: {ctx.get('domain')} (Resolving to IP: {ctx.get('ip')})

Sir / Madam,

1. NOTICE IS HEREBY GIVEN that the Cyber Crime Police Station, Jaipur Range is investigating an organized interstate cyber fraud racket. Forensic analysis of phishing campaigns, malicious link distribution, and cyber infrastructure has revealed that the domain:
   
   DOMAIN NAME       : {ctx.get('domain')}
   RESOLVED IP       : {ctx.get('ip')}
   AUTHORITATIVE NS  : {ctx.get('ns')}
   
   has been weaponized to impersonate legitimate payment gateways, banking portals, and government utilities to harvest victims' banking credentials, OTPs, and private keys, thereby orchestrating unauthorized fund transfers.

2. STATUTORY DIRECTIVES UNDER BNSS 2023 & IT ACT 2000:
   In accordance with powers under Section 94 BNSS 2023 and the statutory duty of intermediaries under Section 79(3)(b) of the Information Technology Act, 2000 (Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021), you are HEREBY DIRECTED TO EXECUTE THE FOLLOWING WITHIN TWENTY-FOUR (24) HOURS:

   A. EMERGENCY PRESERVATION OF ELECTRONIC LOGS (180 DAYS):
      Immediately preserve and archive all digital records relating to the subject domain and hosting server, including web server access logs, error logs, FTP logs, SSH login logs, database snapshots, and DNS zone configurations, with timestamp and source IP/port mapping, for a mandatory minimum period of 180 days.

   B. DISCLOSURE OF REGISTRANT & SUBSCRIBER IDENTITY (UNMASK WHOIS PRIVACY):
      Produce the complete unmasked Whois and billing dossier of the subscriber/account holder who registered or leased {ctx.get('domain')} or IP {ctx.get('ip')}, specifically:
      • Full Registrant Name, physical billing address, contact phone numbers, and email IDs.
      • Mode of payment (Credit/Debit Card last 4 digits, PayPal ID, Bank Account, or Cryptocurrency Wallet TX hash / wallet address).
      • Source IP address and timestamp recorded at the time of domain registration and DNS modification.

   C. IMMEDIATE MITIGATION / DNS SINKHOLING:
      Immediately suspend domain resolution (ClientHold / ServerHold) or redirect DNS traffic to a law enforcement landing page to protect public citizens from active credential theft.

3. LEGAL OBLIGATION:
   Under Section 79(3)(b) of the IT Act, 2000, upon receiving actual knowledge by an order or notification issued by the appropriate Government or its agency, the intermediary is mandated to expeditiously remove or disable access to the unlawful material. Failure to do so will result in forfeiture of intermediary safe harbor protection under Section 79(1) of the IT Act, exposing the entity to vicarious liability and abetment charges under the Bharatiya Nyaya Sanhita, 2023.

4. Furnish the preserved records accompanied by a Section 63 Bharatiya Sakshya Adhiniyam, 2023 Certificate via encrypted email to {ctx.get('io_email')}.

Issued by:
{ctx.get('io_name')}
{ctx.get('io_designation')}
{ctx.get('police_station')}
Contact: {ctx.get('io_phone')} | Email: {ctx.get('io_email')}
"""
    return {
        "success": True,
        "template_type": "REGISTRAR_NOTICE",
        "statutory_authority": TEMPLATES_META["REGISTRAR_NOTICE"]["statutory_authority"],
        "compliance_deadline_hours": 24,
        "recipient_type": "HOSTING_REGISTRAR",
        "subject": subject,
        "notice_body": body.strip(),
        "reference_no": ref_no
    }


def generate_telecom_cdr_notice(ctx: Dict[str, Any]) -> Dict[str, Any]:
    """
    Template 4: Telecom Service Provider Notice for CDR / SDR under Section 94 BNSS 2023 (formerly Sec 91 CrPC).
    """
    ref_no = f"CCPS/JPR/{datetime.now().year}/TEL-{ctx.get('case_id', '4287')[-4:]}"
    today_str = datetime.now().strftime("%d-%b-%Y")

    subject = (
        f"STATUTORY NOTICE U/S 94 BNSS 2023 FOR PRODUCTION OF SDR & CDR "
        f"WITH CELL TOWER LOCATION — MOBILE NO: {ctx.get('mobile_no')} ({ctx.get('telecom_provider')})"
    )

    body = f"""OFFICE OF THE SUPERINTENDENT OF POLICE
CYBER CRIME POLICE STATION, JAIPUR RANGE
{ctx.get('police_station', 'Cyber Crime Police Station, Jaipur, Rajasthan').upper()}
Email: {ctx.get('io_email')} | Emergency Phone: {ctx.get('io_phone')}
----------------------------------------------------------------------------------------------------
DISPATCH REF NO: {ref_no}                                        DATED: {today_str}

REQUISITION FOR TELECOMMUNICATION SUBSCRIBER EVIDENCE // 48-HOUR STATUTORY TIMELINE

To,
The Nodal Officer (Law Enforcement / Cyber Cell),
{ctx.get('telecom_provider', 'Telecom Service Provider')},
Rajasthan Telecom Circle / Concerned Nodal Center.

SUB: STATUTORY REQUISITION NOTICE UNDER SECTION 94 OF THE BHARATIYA NAGARIK SURAKSHA SANHITA (BNSS), 
     2023 (FORMERLY SECTION 91 CrPC) FOR PRODUCTION OF SUBSCRIBER DETAIL RECORD (SDR) AND CALL 
     DETAIL RECORD (CDR) WITH TOWER ID FOR MOBILE NO: {ctx.get('mobile_no')}.

REF: Case FIR No: {ctx.get('fir_no', 'FIR No. 4287/2026')} | Case ID: {ctx.get('case_id')}
     Sections of Law: {ctx.get('bns_sections')}
     Target Mobile Number: {ctx.get('mobile_no')}

Sir / Madam,

1. WHEREAS, the Cyber Crime Police Station is conducting investigation into an organized cyber syndicate engaged in digital fraud, identity spoofing, and extortion. During the analysis of call traffic, OTP reception, and cyber telemetry, the following mobile number has been found directly implicated:

   • Target Mobile Number (MSISDN) : {ctx.get('mobile_no')}
   • Telecom Service Provider      : {ctx.get('telecom_provider')}
   • Incident Relevant Time Window : 01-Jan-2026 to till date

2. NOW THEREFORE, by virtue of statutory powers conferred upon me under SECTION 94 OF THE BHARATIYA NAGARIK SURAKSHA SANHITA (BNSS), 2023, you are HEREBY DIRECTED TO FURNISH the following records in password-free electronic format to {ctx.get('io_email')} WITHIN FORTY-EIGHT (48) HOURS:

   I. SUBSCRIBER DETAIL RECORD (SDR) & CUSTOMER APPLICATION FORM (CAF):
      a) Customer Application Form (CAF) along with uploaded digital Proof of Identity (POI) and Proof of Address (POA).
      b) Live customer photo taken at the time of e-KYC or SIM issuance.
      c) Point of Sale (POS) Agent / Retailer Name, Agent ID, and geographical shop address where the SIM was activated.
      d) Date of original activation, alternate contact mobile number, and local reference address.

   II. CALL DETAIL RECORD (CDR) WITH CELL TOWER LOCATIONS:
      a) Complete CDR (Incoming calls, Outgoing calls, SMS sent/received) for the period {ctx.get('tx_date', '01-Jan-2026')} to date.
      b) Cell ID (First Cell ID and Last Cell ID) for each event, along with Azimuth angle.
      c) Master Cell Tower Dump / Address Chart indicating the physical latitude, longitude, and site address of every Cell ID appearing in the CDR.

   III. HANDSET IMEI PAIRING HISTORY:
      a) List of all IMEI numbers used in conjunction with the target MSISDN during the last 6 months.
      b) List of all other mobile numbers (MSISDNs) used in the same handset IMEIs.

   IV. GPRS / DATA SESSION IP ALLOCATION LOGS:
      a) NAT/CGNAT translation logs showing dynamic IPv4/IPv6 allocated to the MSISDN along with exact source port and destination port mapping for digital banking sessions.

3. MANDATORY SECTION 63 BSA 2023 CERTIFICATE:
   In compliance with Section 63 of the Bharatiya Sakshya Adhiniyam, 2023, you are required to append a signed electronic certificate validating that the telecommunication logs were retrieved from automated logging servers in the ordinary course of business without tampering.

4. FAILURE TO COMPLY WARNING:
   Default in compliance with this lawful requisition without valid cause is punishable under Section 228 of the Bharatiya Nyaya Sanhita (BNS), 2023.

Given under my hand and official seal.

{ctx.get('io_name')}
{ctx.get('io_designation')}
{ctx.get('police_station')}
Contact: {ctx.get('io_phone')} | Email: {ctx.get('io_email')}
"""
    return {
        "success": True,
        "template_type": "TELECOM_CDR",
        "statutory_authority": TEMPLATES_META["TELECOM_CDR"]["statutory_authority"],
        "compliance_deadline_hours": 48,
        "recipient_type": "TELECOM",
        "subject": subject,
        "notice_body": body.strip(),
        "reference_no": ref_no
    }


# --- Dispatch Helper & Mailto URL Generator ---

def build_mailto_url(to_email: str, subject: str, body: str) -> str:
    """Constructs a standard mailto: URL with properly encoded subject and body."""
    query = urllib.parse.urlencode({
        "subject": subject,
        "body": body
    }, quote_via=urllib.parse.quote)
    return f"mailto:{to_email}?{query}"


# --- Master Notice Generator ---

def generate_legal_draft(template_type: str, entity_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """
    Validates inputs and compiles a statutory notice draft matching the requested template type.
    """
    if not template_type:
        raise ValueError("template_type is required")

    norm_type = template_type.upper().strip()
    if norm_type not in TEMPLATES_META:
        valid_types = ", ".join(TEMPLATES_META.keys())
        raise ValueError(f"Unknown template_type '{template_type}'. Must be one of: {valid_types}")

    # Merge default case context with entity overrides
    merged_ctx = dict(DEFAULT_CASE_CONTEXT)
    if entity_data:
        for k, v in entity_data.items():
            if v is not None and str(v).strip() != "":
                merged_ctx[k] = v

    if norm_type == "BANK_FREEZE":
        res = generate_bank_freeze_notice(merged_ctx)
    elif norm_type == "BANK_KYC":
        res = generate_bank_kyc_notice(merged_ctx)
    elif norm_type == "REGISTRAR_NOTICE":
        res = generate_registrar_hosting_notice(merged_ctx)
    elif norm_type == "TELECOM_CDR":
        res = generate_telecom_cdr_notice(merged_ctx)
    else:
        raise ValueError(f"Unsupported template type: {norm_type}")

    # Attach metadata & dispatch helper
    meta = TEMPLATES_META[norm_type]
    res["template_title"] = meta["title"]
    res["former_provision"] = meta["former_provision"]
    res["target_category"] = meta["target_category"]
    res["context_used"] = {k: merged_ctx.get(k) for k in meta["required_fields"] + meta.get("recommended_fields", [])}

    # Recipient email derivation
    recipient_email = "nodal.cyber@bank-portal.test"
    if norm_type in ("BANK_FREEZE", "BANK_KYC"):
        bank_slug = re.sub(r'[^a-z0-9]+', '', str(merged_ctx.get('bank_name', 'bank')).lower())
        recipient_email = f"cybercell.nodal@{bank_slug}.bank.test"
    elif norm_type == "REGISTRAR_NOTICE":
        recipient_email = merged_ctx.get("abuse_contact", "abuse@domain-registrar.test")
    elif norm_type == "TELECOM_CDR":
        tel_slug = re.sub(r'[^a-z0-9]+', '', str(merged_ctx.get('telecom_provider', 'telecom')).lower())
        recipient_email = f"lea.nodal@{tel_slug}.telecom.test"

    res["recipient_email"] = recipient_email
    res["mailto_url"] = build_mailto_url(recipient_email, res["subject"], res["notice_body"])
    return res


def list_templates() -> List[Dict[str, Any]]:
    """Returns the list of available statutory templates and their requirements."""
    return list(TEMPLATES_META.values())


# --- HTTP Handler Helper for serve.py ---

def handle_legal_routes(handler, path: str, method: str, body_bytes: Optional[bytes], query: Dict[str, Any]) -> bool:
    """
    Hook called from serve.py to handle /api/legal/* endpoints.
    Returns True if route was handled, False otherwise.
    """
    if path == "/api/legal/templates" and method == "GET":
        templates = list_templates()
        handler._send_json({"success": True, "templates": templates, "count": len(templates)})
        return True

    if path == "/api/legal/draft":
        if method == "POST":
            try:
                payload = json.loads(body_bytes.decode("utf-8") or "{}") if body_bytes else {}
                template_type = payload.get("template_type", "BANK_FREEZE")
                entity_data = payload.get("entity_data", {})
                result = generate_legal_draft(template_type, entity_data)
                handler._send_json(result)
            except ValueError as ve:
                handler._send_json({"success": False, "error": str(ve)}, 400)
            except Exception as e:
                handler._send_json({"success": False, "error": f"Internal error drafting notice: {str(e)}"}, 500)
            return True

        if method == "GET":
            try:
                template_type = query.get("template_type", ["BANK_FREEZE"])[0]
                entity_data = {k: v[0] for k, v in query.items() if k != "template_type"}
                result = generate_legal_draft(template_type, entity_data)
                handler._send_json(result)
            except ValueError as ve:
                handler._send_json({"success": False, "error": str(ve)}, 400)
            except Exception as e:
                handler._send_json({"success": False, "error": str(e)}, 500)
            return True

    return False
