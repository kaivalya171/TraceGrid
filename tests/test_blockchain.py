"""
Unit tests for Consortium Blockchain Ledger
Validates block consistency and PBFT multi-node quorum.
"""

import unittest
import json
import urllib.request

class TestBlockchainConsortium(unittest.TestCase):

    def test_blockchain_status_endpoint(self):
        try:
            req = urllib.request.urlopen("http://localhost:4173/api/blockchain/status", timeout=3)
            self.assertEqual(req.status, 200)
            data = json.loads(req.read().decode('utf-8'))
            self.assertEqual(data["framework"], "Hyperledger Fabric v3.x")
            self.assertEqual(data["nodes_online"], 5)
            self.assertEqual(data["total_nodes"], 5)
            self.assertEqual(data["current_block_height"], 6)
        except Exception as e:
            self.fail(f"Could not reach blockchain status endpoint: {e}")

if __name__ == '__main__':
    unittest.main()
