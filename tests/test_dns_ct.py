"""
Unit tests for Historical DNS & Certificate Transparency (CT) Analysis Engine.
Verifies historical DNS tracking, CT log extraction, SAN discovery,
and SHA3-256 cryptographic hashing (NIST FIPS 202).
"""

import unittest
from backend.dns_ct_history import (
    get_dns_history,
    get_ct_logs,
    compute_sha3_256,
    HISTORICAL_DNS_DATA,
    CERTIFICATE_TRANSPARENCY_DATA
)

class TestDNSAndCertificateTransparency(unittest.TestCase):

    def test_sha3_256_computation(self):
        """Test SHA3-256 standard hash calculation."""
        h = compute_sha3_256("test")
        self.assertEqual(len(h), 64)
        # Known SHA3-256 for empty string is a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a
        empty_h = compute_sha3_256("")
        self.assertEqual(empty_h, "a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a")

    def test_dns_history_known_domain(self):
        """Test DNS history retrieval for known case threat domain."""
        res = get_dns_history("sunrise-invest.in")
        self.assertTrue(res["success"])
        self.assertEqual(res["domain"], "sunrise-invest.in")
        self.assertGreaterEqual(res["record_count"], 2)
        ips = [r["ip"] for r in res["history"]]
        self.assertIn("198.51.100.24", ips)
        self.assertTrue(res["fast_flux_detected"])
        self.assertTrue(len(res["sha3_256_query_digest"]) == 64)

    def test_dns_history_dynamic_domain(self):
        """Test DNS history dynamic generation for unseen ad-hoc domain."""
        res = get_dns_history("unknown-fraud-site-2026.org")
        self.assertTrue(res["success"])
        self.assertEqual(res["record_count"], 2)
        self.assertTrue(len(res["history"][0]["ip"]) > 0)

    def test_ct_logs_known_domain(self):
        """Test Certificate Transparency logs and SAN subdomains."""
        res = get_ct_logs("sunrise-invest.in")
        self.assertTrue(res["success"])
        self.assertEqual(res["domain"], "sunrise-invest.in")
        self.assertGreaterEqual(res["certificate_count"], 2)
        self.assertIn("admin.sunrise-invest.in", res["discovered_subdomains"])
        self.assertIn("api.sunrise-invest.in", res["discovered_subdomains"])
        self.assertTrue(res["short_lived_certs_detected"])
        self.assertEqual(res["hash_algorithm"], "SHA3-256 (NIST FIPS 202)")
        self.assertTrue(len(res["sha3_256_audit_signature"]) == 64)

    def test_ct_logs_dynamic_domain(self):
        """Test CT logs dynamic fallback with SHA3-256 fingerprint."""
        res = get_ct_logs("new-scam-node.com")
        self.assertTrue(res["success"])
        self.assertGreaterEqual(len(res["discovered_subdomains"]), 3)
        self.assertTrue(len(res["certificates"][0]["sha3_256_fingerprint"]) == 64)

if __name__ == "__main__":
    unittest.main()
