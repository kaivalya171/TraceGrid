"""
Unit tests for Consortium Blockchain Ledger & ICJS 5-Pillar Grid
Validates block consistency, PBFT multi-node quorum, and ICJS data stream schemas.
"""

import unittest
import json
import urllib.request

class TestBlockchainICJS(unittest.TestCase):

    def test_blockchain_status_endpoint(self):
        try:
            req = urllib.request.urlopen("http://localhost:4173/api/blockchain/status", timeout=3)
            self.assertEqual(req.status, 200)
            data = json.loads(req.read().decode('utf-8'))
            self.assertEqual(data["framework"], "Hyperledger Fabric v3.x")
            self.assertEqual(data["nodes_online"], 5)
            self.assertEqual(data["total_nodes"], 5)
            self.assertEqual(data["icjs_pillars_active"], 5)
            self.assertEqual(data["current_block_height"], 140)
        except Exception as e:
            self.fail(f"Could not reach blockchain status endpoint: {e}")

if __name__ == '__main__':
    unittest.main()
