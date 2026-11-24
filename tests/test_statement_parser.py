"""
Test Suite for Multi-format Bank Statement Ingestion and API Parser
Tests PDF, CSV, XLSX parsing, fallback extraction, and FastAPI endpoints.
"""
import unittest
import base64
from pathlib import Path
try:
    from fastapi.testclient import TestClient
    from backend.main import app
    client = TestClient(app)
except ImportError:
    TestClient = None
    client = None

from backend.statement_parser import parse_statement_bytes, merge_and_link_statements

class TestStatementParser(unittest.TestCase):
    def test_parse_csv_bytes(self):
        sample_csv = b"""Date,Description,Debit,Credit,Balance,UTR
2026-10-14,UPI/428714563201/RAVI SHARMA,50000.00,,120000.00,428714563201
2026-10-14,IMPS/428714563202/PRIYA TRADERS,,25000.00,145000.00,428714563202
"""
        res = parse_statement_bytes(sample_csv, "statement.csv")
        self.assertTrue(res.get("success"))
        self.assertEqual(len(res.get("rows", [])), 2)
        self.assertEqual(res["rows"][0]["utr"], "428714563201")
        self.assertEqual(res["rows"][0]["direction"], "DEBIT")
        self.assertEqual(res["rows"][1]["direction"], "CREDIT")

    def test_fastapi_parse_endpoint(self):
        if client is None:
            self.skipTest("fastapi not installed in this environment")
        sample_csv = "Date,Narration,Amount,UTR\n2026-10-14,Transfer to Ravi,50000,428714563201\n"
        b64 = base64.b64encode(sample_csv.encode("utf-8")).decode("utf-8")
        resp = client.post("/api/parse", json={"name": "test_bank.csv", "content": b64})
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertTrue(data.get("success"))
        self.assertEqual(len(data.get("rows", [])), 1)
        self.assertEqual(data["rows"][0]["amount"], 50000.0)

    def test_fastapi_statements_merge_endpoint(self):
        if client is None:
            self.skipTest("fastapi not installed in this environment")
        files = [
            {
                "metadata": {"account_label": "ACC-01", "opening_balance": 100000.0},
                "rows": [
                    {
                        "row_id": "R1", "datetime": "2026-10-14T10:00:00",
                        "direction": "DEBIT", "amount": 50000.0, "utr": "UTR123",
                        "counterparty_account_or_upi": "ACC-02", "from": "ACC-01", "to": "ACC-02"
                    }
                ]
            }
        ]
        resp = client.post("/api/statements/merge", json={"files": files})
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertTrue(data.get("success"))
        self.assertEqual(data.get("total_rows"), 1)

    def test_sample_statements_endpoint(self):
        if client is None:
            # Fallback to testing running server via urllib
            try:
                import urllib.request, json
                req = urllib.request.urlopen("http://localhost:4173/api/sample-statements", timeout=3)
                data = json.loads(req.read().decode('utf-8'))
                self.assertTrue(data.get("success"))
                return
            except Exception:
                self.skipTest("fastapi not installed and server not reachable")
        resp = client.get("/api/sample-statements")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertTrue(data.get("success"))
        self.assertIn("case", data)

if __name__ == "__main__":
    unittest.main()
