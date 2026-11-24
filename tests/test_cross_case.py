"""
Comprehensive Unit Test Suite for Cross-Case Intelligence, Entity Extraction,
Pairwise Case Overlap Matrix, and Syndicate Fraud Ring Clustering.
"""

import unittest
from backend.cross_case_data import get_all_cases, get_case_by_id, CASES_DATABASE
from backend.cross_case import (
    CrossCaseEngine,
    get_cases_payload,
    get_case_detail_payload,
    get_cross_case_links_payload,
    get_syndicates_payload
)


class TestCrossCaseDataModel(unittest.TestCase):
    """Tier 1 & Tier 2: Validates data model structure and pre-seeded cases."""

    def test_cases_exist_and_count(self):
        cases = get_all_cases()
        self.assertGreaterEqual(len(cases), 3, "Must have at least 3 pre-seeded cases")
        case_ids = [c["case_id"] for c in cases]
        self.assertIn("CR-2026-OCT-4287", case_ids, "Case A must exist")
        self.assertIn("TG-2026-0841", case_ids, "Case B must exist")
        self.assertIn("FIR-2026-NOV-9102", case_ids, "Case C must exist")

    def test_case_a_structure(self):
        case_a = get_case_by_id("CR-2026-OCT-4287")
        self.assertIsNotNone(case_a)
        self.assertEqual(case_a["victim_name"], "Meera Nair")
        self.assertEqual(case_a["loss_amount"], 485000.0)
        self.assertEqual(case_a["primary_account"], "SUNRISE TRADERS (50100234567801)")
        self.assertEqual(case_a["primary_ip"], "198.51.100.24")
        self.assertEqual(case_a["primary_upi"], "ravi@xupi")
        self.assertTrue(len(case_a["accounts"]) >= 3)
        self.assertTrue(len(case_a["transactions"]) >= 1)

    def test_get_case_by_id_case_insensitive(self):
        case_lower = get_case_by_id("cr-2026-oct-4287")
        self.assertIsNotNone(case_lower)
        self.assertEqual(case_lower["case_id"], "CR-2026-OCT-4287")

    def test_get_case_by_id_not_found(self):
        non_existent = get_case_by_id("NON-EXISTENT-CASE-9999")
        self.assertIsNone(non_existent)


class TestEntityExtraction(unittest.TestCase):
    """Tier 1 & 2: Entity extraction from case data and IOC indicators."""

    def setUp(self):
        self.engine = CrossCaseEngine()

    def test_extract_entities_from_case_a(self):
        case_a = get_case_by_id("CR-2026-OCT-4287")
        entities = self.engine.extract_entities_from_case(case_a)
        self.assertGreater(len(entities), 0)

        types = {e["entity_type"] for e in entities}
        self.assertIn("BANK_ACCOUNT", types)
        self.assertIn("IP_ADDRESS", types)
        self.assertIn("UPI_HANDLE", types)
        self.assertIn("DOMAIN", types)

        # Check specific values
        values = {e["entity_value"] for e in entities}
        self.assertIn("50100234567801", values)
        self.assertIn("198.51.100.24", values)
        self.assertIn("ravi@xupi", values)

    def test_extract_entities_handles_empty_case(self):
        empty_case = {"case_id": "EMPTY-001", "title": "Empty"}
        entities = self.engine.extract_entities_from_case(empty_case)
        self.assertEqual(len(entities), 0)

    def test_extract_entities_deduplicates_ips(self):
        dup_case = {
            "case_id": "DUP-001",
            "title": "Dup Test",
            "primary_ip": "198.51.100.24",
            "infrastructure": {"ips": ["198.51.100.24", "198.51.100.24"]},
            "indicators": ["198.51.100.24"]
        }
        entities = self.engine.extract_entities_from_case(dup_case)
        ip_ents = [e for e in entities if e["entity_type"] == "IP_ADDRESS"]
        self.assertEqual(len(ip_ents), 1)
        self.assertEqual(ip_ents[0]["entity_value"], "198.51.100.24")


class TestInvertedIndexAndSharedEntities(unittest.TestCase):
    """Tier 2 & 3: Inverted indexing across multiple cases."""

    def setUp(self):
        self.engine = CrossCaseEngine()
        self.index = self.engine.build_inverted_index()

    def test_inverted_index_maps_multi_case_entities(self):
        # IP 198.51.100.24 must appear in all 3 cases
        ip_key = ("IP_ADDRESS", "198.51.100.24")
        self.assertIn(ip_key, self.index)
        ip_record = self.index[ip_key]
        self.assertEqual(len(ip_record["cases"]), 3)
        self.assertEqual(ip_record["severity"], "CRITICAL")

        # Bank account 50100234567801 must appear in Cases A and B
        acc_key = ("BANK_ACCOUNT", "50100234567801")
        self.assertIn(acc_key, self.index)
        acc_record = self.index[acc_key]
        self.assertEqual(len(acc_record["cases"]), 2)
        self.assertEqual(acc_record["total_volume"], 630000.0)
        self.assertEqual(acc_record["severity"], "CRITICAL")

    def test_get_shared_entities_filter(self):
        all_shared = self.engine.get_shared_entities()
        self.assertGreaterEqual(len(all_shared), 5)

        # Filter by Case A: must include entities that link Case A to another case
        case_a_shared = self.engine.get_shared_entities(case_id="CR-2026-OCT-4287")
        for ent in case_a_shared:
            self.assertIn("CR-2026-OCT-4287", ent["case_ids"])


class TestPairwiseCaseOverlap(unittest.TestCase):
    """Tier 3: Pairwise overlap showing Scam A and Scam B sharing accounts/IPs."""

    def setUp(self):
        self.engine = CrossCaseEngine()

    def test_overlap_between_case_a_and_case_b(self):
        overlap = self.engine.compute_pairwise_overlap("CR-2026-OCT-4287", "TG-2026-0841")
        self.assertIsNotNone(overlap)
        self.assertTrue(overlap["has_overlap"])
        self.assertGreaterEqual(overlap["overlap_score"], 90, "Case A and B have massive overlap")

        # Shared Bank Account
        acc_vals = [a["entity_value"] for a in overlap["common_accounts"]]
        self.assertIn("50100234567801", acc_vals, "Must detect shared Sunrise Traders account")

        # Shared Hosting IP
        ip_vals = [ip["entity_value"] for ip in overlap["common_ips"]]
        self.assertIn("198.51.100.24", ip_vals, "Must detect shared 198.51.100.24 IP")

        # Shared UPI
        upi_vals = [u["entity_value"] for u in overlap["common_upis"]]
        self.assertIn("ravi@xupi", upi_vals, "Must detect shared ravi@xupi handle")

        # Combined volume for Sunrise Traders across Cases A and B
        sunrise_acc = next(a for a in overlap["common_accounts"] if a["entity_value"] == "50100234567801")
        self.assertEqual(sunrise_acc["combined_amount"], 630000.0)

    def test_overlap_between_case_a_and_case_c(self):
        overlap = self.engine.compute_pairwise_overlap("CR-2026-OCT-4287", "FIR-2026-NOV-9102")
        self.assertIsNotNone(overlap)
        self.assertTrue(overlap["has_overlap"])

        # Shared Secondary Mule: R K EXPORTS (XBNK0003344)
        acc_vals = [a["entity_value"] for a in overlap["common_accounts"]]
        self.assertIn("XBNK0003344", acc_vals, "Must detect shared R K Exports mule")

        # Shared Hosting IP
        ip_vals = [ip["entity_value"] for ip in overlap["common_ips"]]
        self.assertIn("198.51.100.24", ip_vals)

    def test_overlap_between_case_b_and_case_c(self):
        overlap = self.engine.compute_pairwise_overlap("TG-2026-0841", "FIR-2026-NOV-9102")
        self.assertIsNotNone(overlap)
        self.assertTrue(overlap["has_overlap"])

        # Shared Phone Number
        phone_vals = [p["entity_value"] for p in overlap["common_phones"]]
        self.assertIn("+91-9876543210", phone_vals, "Must detect shared +91-9876543210 phone")

        # Shared Collector Account
        acc_vals = [a["entity_value"] for a in overlap["common_accounts"]]
        self.assertIn("ACC-MA-1108", acc_vals)

    def test_overlap_same_case_returns_none(self):
        overlap = self.engine.compute_pairwise_overlap("CR-2026-OCT-4287", "CR-2026-OCT-4287")
        self.assertIsNone(overlap)

    def test_overlap_invalid_case_returns_none(self):
        overlap = self.engine.compute_pairwise_overlap("INVALID_A", "TG-2026-0841")
        self.assertIsNone(overlap)


class TestSyndicateFraudRingClusterer(unittest.TestCase):
    """Tier 3 & 4: Graph connected components algorithm detecting syndicates."""

    def setUp(self):
        self.engine = CrossCaseEngine()

    def test_syndicate_cluster_detection(self):
        syndicates = self.engine.detect_syndicates()
        self.assertGreaterEqual(len(syndicates), 1, "Must detect at least 1 active syndicate")

        apex_ring = syndicates[0]
        self.assertEqual(apex_ring["syndicate_id"], "SYN-RING-APEX-01")
        self.assertIn("CR-2026-OCT-4287", apex_ring["cases_involved"])
        self.assertIn("TG-2026-0841", apex_ring["cases_involved"])
        self.assertIn("FIR-2026-NOV-9102", apex_ring["cases_involved"])

        # Total exposure must aggregate victim losses across the 3 cases
        self.assertEqual(apex_ring["total_exposure"], 910000.0)

        # Primary bridge infrastructure
        self.assertEqual(apex_ring["primary_infrastructure_ip"], "198.51.100.24")
        self.assertIn("50100234567801", apex_ring["primary_mule_account"])
        self.assertGreaterEqual(apex_ring["risk_score"], 85)
        self.assertEqual(apex_ring["status"], "ACTIVE_OPERATING_RING")
        self.assertIn("BNSS §94 & §106", apex_ring["recommended_action"])


class TestCrossCaseAPISerializers(unittest.TestCase):
    """Tier 4: REST API serialization contracts."""

    def test_get_cases_payload(self):
        res = get_cases_payload()
        self.assertTrue(res["success"])
        self.assertGreaterEqual(res["count"], 3)
        c0 = res["cases"][0]
        self.assertIn("case_id", c0)
        self.assertIn("loss_amount", c0)
        self.assertIn("primary_account", c0)
        self.assertIn("primary_ip", c0)

    def test_get_case_detail_payload_valid(self):
        res = get_case_detail_payload("CR-2026-OCT-4287")
        self.assertTrue(res["success"])
        self.assertEqual(res["case"]["case_id"], "CR-2026-OCT-4287")

    def test_get_case_detail_payload_invalid(self):
        res = get_case_detail_payload("UNKNOWN-999")
        self.assertFalse(res["success"])
        self.assertIn("error", res)

    def test_get_cross_case_links_payload(self):
        res = get_cross_case_links_payload()
        self.assertTrue(res["success"])
        self.assertIn("summary", res)
        self.assertEqual(res["summary"]["total_cases"], 3)
        self.assertEqual(res["summary"]["linked_cases"], 3)
        self.assertEqual(res["summary"]["total_syndicated_exposure"], 910000.0)
        self.assertGreaterEqual(len(res["shared_entities"]), 5)
        self.assertGreaterEqual(len(res["case_links"]), 3)

    def test_get_syndicates_payload(self):
        res = get_syndicates_payload()
        self.assertTrue(res["success"])
        self.assertGreaterEqual(res["count"], 1)
        self.assertEqual(res["syndicates"][0]["syndicate_id"], "SYN-RING-APEX-01")


if __name__ == "__main__":
    unittest.main()
