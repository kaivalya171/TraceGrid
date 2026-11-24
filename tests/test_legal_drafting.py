"""
Unit tests for Statutory Legal Notice & Information Requisition Engine (Worker 2).
Verifies BNSS 2023 & IT Act 2000 statutory templates, token interpolation,
validation, and API endpoint integration.
"""

import json
import unittest
from backend.legal_requests import (
    format_inr,
    amount_to_indian_words,
    list_templates,
    generate_legal_draft,
    handle_legal_routes,
    TEMPLATES_META
)


class MockHTTPHandler:
    """Mock handler simulating SimpleHTTPRequestHandler for route testing."""
    def __init__(self):
        self.response_status = None
        self.response_data = None

    def _send_json(self, data, status=200):
        self.response_status = status
        self.response_data = data


class TestLegalDrafting(unittest.TestCase):

    def test_currency_formatting_and_words(self):
        """Test Indian currency formatting and number to words conversion."""
        self.assertEqual(format_inr(485000), "₹4,85,000")
        self.assertEqual(format_inr("185000"), "₹1,85,000")
        self.assertEqual(format_inr(10000000), "₹1,00,00,000")

        words = amount_to_indian_words(485000)
        self.assertIn("Rupees Four Lakh Eighty Five Thousand Only", words.replace("-", " "))

        words_crore = amount_to_indian_words(12500000)
        self.assertIn("One Crore", words_crore)

    def test_list_templates(self):
        """Verify that all 4 statutory templates are registered and properly described."""
        templates = list_templates()
        self.assertEqual(len(templates), 4)
        template_ids = {t["id"] for t in templates}
        self.assertEqual(template_ids, {"BANK_FREEZE", "BANK_KYC", "REGISTRAR_NOTICE", "TELECOM_CDR"})

        for t in templates:
            self.assertIn("statutory_authority", t)
            self.assertIn("compliance_deadline_hours", t)
            self.assertIn("description", t)
            self.assertIn("required_fields", t)

    def test_bank_freeze_template(self):
        """Verify Bank Account Debit Freeze Notice under Section 106 BNSS 2023."""
        draft = generate_legal_draft("BANK_FREEZE", {
            "account_no": "501009998881",
            "bank_name": "Axis Bank",
            "branch": "Pink City Branch",
            "ifsc": "UTIB0001234",
            "holder_name": "MULE ENTERPRISES",
            "amount": 750000,
            "utr": "AXIS2611001",
            "victim_name": "Rajesh Kumar",
            "case_id": "CR-2026-NOV-9901"
        })

        self.assertTrue(draft["success"])
        self.assertEqual(draft["template_type"], "BANK_FREEZE")
        self.assertEqual(draft["compliance_deadline_hours"], 2)
        self.assertIn("Section 106", draft["statutory_authority"])
        self.assertIn("BNSS", draft["statutory_authority"])

        body = draft["notice_body"]
        # Statutory citations
        self.assertIn("SECTION 106 OF THE BHARATIYA NAGARIK SURAKSHA SANHITA (BNSS), 2023", body)
        self.assertIn("SECTION 102 OF CODE OF CRIMINAL PROCEDURE", body)
        self.assertIn("Section 223", body)
        self.assertIn("Section 228", body)
        self.assertIn("SECTION 63 OF THE BHARATIYA SAKSHYA ADHINIYAM (BSA), 2023", body)

        # Token interpolation
        self.assertIn("501009998881", body)
        self.assertIn("Axis Bank", body)
        self.assertIn("Pink City Branch", body)
        self.assertIn("UTIB0001234", body)
        self.assertIn("MULE ENTERPRISES", body)
        self.assertIn("₹7,50,000", body)
        self.assertIn("AXIS2611001", body)
        self.assertIn("Rajesh Kumar", body)

        # Mailto URL verification
        self.assertTrue(draft["mailto_url"].startswith("mailto:"))
        self.assertIn("subject=", draft["mailto_url"])
        self.assertIn("body=", draft["mailto_url"])

    def test_bank_kyc_template(self):
        """Verify Summons for Bank KYC & Net-Banking IP Login Logs under Section 94 BNSS 2023."""
        draft = generate_legal_draft("BANK_KYC", {
            "account_no": "60200987654302",
            "bank_name": "State Bank of India",
            "branch": "Jodhpur Main",
            "holder_name": "KIRAN ENTERPRISES"
        })

        self.assertTrue(draft["success"])
        self.assertEqual(draft["compliance_deadline_hours"], 48)
        self.assertIn("Section 94", draft["statutory_authority"])
        self.assertIn("BNSS", draft["statutory_authority"])

        body = draft["notice_body"]
        # Statutory citations & demands
        self.assertIn("SECTION 94 OF THE BHARATIYA NAGARIK SURAKSHA SANHITA (BNSS), 2023", body)
        self.assertIn("SECTION 91 OF CODE OF CRIMINAL PROCEDURE", body)
        self.assertIn("Account Opening Form (AOF)", body)
        self.assertIn("IPv4 / IPv6", body)
        self.assertIn("MAC address", body)
        self.assertIn("SECTION 63 BSA 2023", body)
        self.assertIn("60200987654302", body)
        self.assertIn("KIRAN ENTERPRISES", body)

    def test_registrar_hosting_notice_template(self):
        """Verify Domain & Web Hosting Preservation / Takedown Notice under Section 94 BNSS & Sec 79(3)(b) IT Act."""
        draft = generate_legal_draft("REGISTRAR_NOTICE", {
            "domain": "phish-sbi-portal.top",
            "ip": "198.51.100.24",
            "ns": "ns1.sample-dns.test",
            "abuse_contact": "abuse@sample-registrar.test"
        })

        self.assertTrue(draft["success"])
        self.assertEqual(draft["compliance_deadline_hours"], 24)
        self.assertIn("Section 94 BNSS 2023", draft["statutory_authority"])
        self.assertIn("Section 79(3)(b)", draft["statutory_authority"])
        self.assertIn("Information Technology Act", draft["statutory_authority"])

        body = draft["notice_body"]
        self.assertIn("phish-sbi-portal.top", body)
        self.assertIn("198.51.100.24", body)
        self.assertIn("ns1.sample-dns.test", body)
        self.assertIn("180 DAYS", body)
        self.assertIn("UNMASK WHOIS PRIVACY", body)
        self.assertIn("DNS SINKHOLING", body)
        self.assertIn("SECTION 79(3)(b)", body)
        self.assertEqual(draft["recipient_email"], "abuse@sample-registrar.test")

    def test_telecom_cdr_template(self):
        """Verify Telecom Service Provider Notice for CDR / SDR under Section 94 BNSS 2023."""
        draft = generate_legal_draft("TELECOM_CDR", {
            "mobile_no": "+91-9876543210",
            "telecom_provider": "Reliance Jio Infocomm Ltd."
        })

        self.assertTrue(draft["success"])
        self.assertEqual(draft["compliance_deadline_hours"], 48)
        self.assertIn("Section 94", draft["statutory_authority"])

        body = draft["notice_body"]
        self.assertIn("+91-9876543210", body)
        self.assertIn("Reliance Jio Infocomm Ltd.", body)
        self.assertIn("SUBSCRIBER DETAIL RECORD (SDR)", body)
        self.assertIn("CUSTOMER APPLICATION FORM (CAF)", body)
        self.assertIn("CALL DETAIL RECORD (CDR)", body)
        self.assertIn("Cell ID", body)
        self.assertIn("Azimuth", body)
        self.assertIn("IMEI", body)
        self.assertIn("GPRS / DATA SESSION IP ALLOCATION LOGS", body)
        self.assertIn("SECTION 63 BSA 2023", body)

    def test_invalid_template_type(self):
        """Verify that an unknown template type raises a descriptive ValueError."""
        with self.assertRaises(ValueError) as ctx:
            generate_legal_draft("INVALID_TEMPLATE_TYPE")
        self.assertIn("Unknown template_type", str(ctx.exception))

    def test_http_api_routes(self):
        """Verify mock HTTP handler integration for GET and POST endpoints."""
        handler = MockHTTPHandler()

        # 1. GET /api/legal/templates
        handled = handle_legal_routes(handler, "/api/legal/templates", "GET", None, {})
        self.assertTrue(handled)
        self.assertEqual(handler.response_status, 200)
        self.assertTrue(handler.response_data["success"])
        self.assertEqual(handler.response_data["count"], 4)

        # 2. POST /api/legal/draft with valid payload
        post_body = json.dumps({
            "template_type": "BANK_FREEZE",
            "entity_data": {
                "account_no": "50100234567801",
                "bank_name": "HDFC Bank",
                "amount": 485000
            }
        }).encode("utf-8")
        handled = handle_legal_routes(handler, "/api/legal/draft", "POST", post_body, {})
        self.assertTrue(handled)
        self.assertEqual(handler.response_status, 200)
        self.assertTrue(handler.response_data["success"])
        self.assertIn("50100234567801", handler.response_data["notice_body"])

        # 3. POST /api/legal/draft with invalid template
        bad_body = json.dumps({"template_type": "NOT_A_REAL_TEMPLATE"}).encode("utf-8")
        handled = handle_legal_routes(handler, "/api/legal/draft", "POST", bad_body, {})
        self.assertTrue(handled)
        self.assertEqual(handler.response_status, 400)
        self.assertFalse(handler.response_data["success"])

        # 4. GET /api/legal/draft with query parameters
        query = {"template_type": ["BANK_KYC"], "account_no": ["987654321"]}
        handled = handle_legal_routes(handler, "/api/legal/draft", "GET", None, query)
        self.assertTrue(handled)
        self.assertEqual(handler.response_status, 200)
        self.assertIn("987654321", handler.response_data["notice_body"])


if __name__ == '__main__':
    unittest.main()
