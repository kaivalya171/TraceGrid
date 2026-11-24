"""
Pre-seeded Multi-Case Forensic Repository for Cross-Case Intelligence & Syndicate Radar.

Cases:
- Case A (CR-2026-OCT-4287): Sunrise Investment Syndicate (Crypto/Trading fraud)
- Case B (TG-2026-0841): Work-from-Home Telegram Task Scam
- Case C (FIR-2026-NOV-9102): Fake Electricity Bill Phishing Scam

Shared Forensic Links:
- Shared Bank Account: SUNRISE TRADERS (50100234567801) across Cases A and B
- Shared Hosting IP: 198.51.100.24 across Cases A, B, and C
- Shared UPI: ravi@xupi across Cases A and B
- Shared Secondary Mule: R K EXPORTS (XBNK0003344) across Cases A and C
- Shared Phone: +91-9876543210 across Cases B and C
- Shared Collector: ACC-MA-1108 across Cases B and C
"""

CASES_DATABASE = [
    {
        "case_id": "CR-2026-OCT-4287",
        "title": "Sunrise Investment Syndicate",
        "modus_operandi": "High-Yield Algorithmic Crypto & Forex Trading Scam",
        "victim_name": "Meera Nair",
        "victim_account": "ACC-VIC-4287",
        "loss_amount": 485000.0,
        "complaint_date": "2026-10-14T10:42:15",
        "police_station": "Cyber Crime Police Station, Jaipur City",
        "primary_account": "SUNRISE TRADERS (50100234567801)",
        "primary_ip": "198.51.100.24",
        "primary_upi": "ravi@xupi",
        "utr": "428714563201",
        "status": "UNDER_INVESTIGATION",
        "indicators": [
            "198.51.100.24",
            "phish-sbi-portal.top",
            "secure-payee-demo.test",
            "ravi@xupi",
            "50100234567801",
            "XBNK0003344",
            "+91-9811223344"
        ],
        "accounts": [
            {
                "account_no": "50100234567801",
                "holder_name": "SUNRISE TRADERS",
                "bank": "HDFC Bank",
                "ifsc": "HDFC0001234",
                "role": "Hop 1 Primary Aggregator",
                "amount": 485000.0,
                "layer": 1
            },
            {
                "account_no": "60200987654302",
                "holder_name": "KIRAN ENTERPRISES",
                "bank": "ICICI Bank",
                "ifsc": "ICIC0005678",
                "role": "Hop 2 Layering Mule",
                "amount": 260000.0,
                "layer": 2
            },
            {
                "account_no": "XBNK0003344",
                "holder_name": "R K EXPORTS",
                "bank": "Axis Bank",
                "ifsc": "UTIB0003344",
                "role": "Hop 2 Layering Mule",
                "amount": 175000.0,
                "layer": 2
            }
        ],
        "infrastructure": {
            "ips": ["198.51.100.24"],
            "domains": [
                {
                    "domain": "phish-sbi-portal.top",
                    "ip": "198.51.100.24",
                    "registrar": "NameCheap Inc.",
                    "nameserver": "ns1.offshoredns.top",
                    "created": "2026-09-28"
                },
                {
                    "domain": "secure-payee-demo.test",
                    "ip": "198.51.100.24",
                    "registrar": "PublicDomainRegistry",
                    "nameserver": "ns1.offshoredns.top",
                    "created": "2026-08-01"
                }
            ],
            "hosting_provider": "DigitalOcean VPS Netherlands / Offshore ASN"
        },
        "phones": ["+91-9811223344"],
        "transactions": [
            {
                "datetime": "2026-10-14 10:42:15",
                "from": "MEERA NAIR (ACC-VIC-4287)",
                "to": "SUNRISE TRADERS (50100234567801)",
                "amount": 485000.0,
                "utr": "428714563201",
                "mode": "IMPS",
                "narration": "IMPS/CR/428714563201/MEERA NAIR/INVEST_OCT"
            },
            {
                "datetime": "2026-10-14 11:05:00",
                "from": "SUNRISE TRADERS (50100234567801)",
                "to": "KIRAN ENTERPRISES (60200987654302)",
                "amount": 260000.0,
                "utr": "428715009182",
                "mode": "NEFT",
                "narration": "NEFT/KIRAN ENTERPRISES/TRF"
            },
            {
                "datetime": "2026-10-14 11:12:30",
                "from": "SUNRISE TRADERS (50100234567801)",
                "to": "R K EXPORTS (XBNK0003344)",
                "amount": 175000.0,
                "utr": "428715123901",
                "mode": "RTGS",
                "narration": "RTGS/R K EXPORTS/EXPORT ADVANCE"
            }
        ]
    },
    {
        "case_id": "TG-2026-0841",
        "title": "Work-from-Home Telegram Task Scam",
        "modus_operandi": "Prepaid Task Rating, Video Liking & Crypto Escrow Commission Fraud",
        "victim_name": "Aarav Sample",
        "victim_account": "ACC-VIC-2041",
        "loss_amount": 185000.0,
        "complaint_date": "2026-08-14T11:30:00",
        "police_station": "State Cyber Crime Cell, Jaipur",
        "primary_account": "SUNRISE TRADERS (50100234567801)",
        "primary_ip": "198.51.100.24",
        "primary_upi": "ravi@xupi",
        "utr": "SYN240814A001",
        "status": "UNDER_INVESTIGATION",
        "indicators": [
            "198.51.100.24",
            "secure-payee-demo.test",
            "verify-wallet-demo.test",
            "ravi@xupi",
            "50100234567801",
            "ACC-MA-1108",
            "+91-9876543210"
        ],
        "accounts": [
            {
                "account_no": "ACC-MA-1108",
                "holder_name": "MA TRADERS",
                "bank": "State Bank of India",
                "ifsc": "SBIN0004455",
                "role": "Hop 1 Fan-In Collector Mule",
                "amount": 185000.0,
                "layer": 1
            },
            {
                "account_no": "50100234567801",
                "holder_name": "SUNRISE TRADERS",
                "bank": "HDFC Bank",
                "ifsc": "HDFC0001234",
                "role": "Hop 2 Syndicate Consolidator (Cross-Case)",
                "amount": 145000.0,
                "layer": 2
            }
        ],
        "infrastructure": {
            "ips": ["198.51.100.24"],
            "domains": [
                {
                    "domain": "secure-payee-demo.test",
                    "ip": "198.51.100.24",
                    "registrar": "PublicDomainRegistry",
                    "nameserver": "ns1.offshoredns.top",
                    "created": "2026-08-01"
                },
                {
                    "domain": "verify-wallet-demo.test",
                    "ip": "198.51.100.24",
                    "registrar": "PublicDomainRegistry",
                    "nameserver": "ns1.offshoredns.top",
                    "created": "2026-08-05"
                }
            ],
            "hosting_provider": "DigitalOcean VPS Netherlands / Offshore ASN"
        },
        "phones": ["+91-9876543210"],
        "transactions": [
            {
                "datetime": "2026-08-14 09:41:20",
                "from": "AARAV SAMPLE (ACC-VIC-2041)",
                "to": "MA TRADERS (ACC-MA-1108)",
                "amount": 185000.0,
                "utr": "SYN240814A001",
                "mode": "UPI",
                "narration": "UPI/CR/SYN240814A001/AARAV SAMPLE/ravi@xupi"
            },
            {
                "datetime": "2026-08-14 10:15:45",
                "from": "MA TRADERS (ACC-MA-1108)",
                "to": "SUNRISE TRADERS (50100234567801)",
                "amount": 145000.0,
                "utr": "SYN240814B009",
                "mode": "IMPS",
                "narration": "IMPS/DR/SYN240814B009/SUNRISE TRADERS/SETTLEMENT"
            }
        ]
    },
    {
        "case_id": "FIR-2026-NOV-9102",
        "title": "Fake Electricity Bill Phishing",
        "modus_operandi": "Urgent Disconnection Notice SMS with Malicious APK / Gateway Phishing",
        "victim_name": "Vikram Singh",
        "victim_account": "ACC-VIC-9102",
        "loss_amount": 240000.0,
        "complaint_date": "2026-11-02T16:15:30",
        "police_station": "Cyber Crime Police Station, Jodhpur Rural",
        "primary_account": "ACC-MA-1108",
        "primary_ip": "198.51.100.24",
        "primary_upi": "vikram.power@ybl",
        "utr": "428791023812",
        "status": "UNDER_INVESTIGATION",
        "indicators": [
            "198.51.100.24",
            "203.0.113.77",
            "power-bill-update.online",
            "parivahan-challan-pay.online",
            "XBNK0003344",
            "ACC-MA-1108",
            "+91-9876543210"
        ],
        "accounts": [
            {
                "account_no": "ACC-MA-1108",
                "holder_name": "MA TRADERS",
                "bank": "State Bank of India",
                "ifsc": "SBIN0004455",
                "role": "Hop 1 Rapid Drain Collector",
                "amount": 240000.0,
                "layer": 1
            },
            {
                "account_no": "XBNK0003344",
                "holder_name": "R K EXPORTS",
                "bank": "Axis Bank",
                "ifsc": "UTIB0003344",
                "role": "Hop 2 Layering Mule (Cross-Case)",
                "amount": 180000.0,
                "layer": 2
            }
        ],
        "infrastructure": {
            "ips": ["198.51.100.24", "203.0.113.77"],
            "domains": [
                {
                    "domain": "power-bill-update.online",
                    "ip": "198.51.100.24",
                    "registrar": "Hostinger Operations",
                    "nameserver": "ns1.offshoredns.top",
                    "created": "2026-10-25"
                },
                {
                    "domain": "parivahan-challan-pay.online",
                    "ip": "203.0.113.77",
                    "registrar": "Hostinger Operations",
                    "nameserver": "ns1.offshoredns.top",
                    "created": "2026-10-30"
                }
            ],
            "hosting_provider": "Cloudflare Fronted / DigitalOcean Netherlands Origin"
        },
        "phones": ["+91-9876543210"],
        "transactions": [
            {
                "datetime": "2026-11-02 16:15:30",
                "from": "VIKRAM SINGH (ACC-VIC-9102)",
                "to": "MA TRADERS (ACC-MA-1108)",
                "amount": 240000.0,
                "utr": "428791023812",
                "mode": "RTGS",
                "narration": "RTGS/BILL-PAY-DISCON/VIKRAM SINGH"
            },
            {
                "datetime": "2026-11-02 16:40:10",
                "from": "MA TRADERS (ACC-MA-1108)",
                "to": "R K EXPORTS (XBNK0003344)",
                "amount": 180000.0,
                "utr": "428791024991",
                "mode": "NEFT",
                "narration": "NEFT/COMMERCIAL ADVANCE/R K EXPORTS"
            }
        ]
    }
]


def get_all_cases():
    """Returns a list of all registered cases."""
    return list(CASES_DATABASE)


def get_case_by_id(case_id: str):
    """Retrieve a single case by its case_id."""
    for c in CASES_DATABASE:
        if c["case_id"].upper() == case_id.upper():
            return c
    return None
