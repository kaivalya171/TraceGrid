/**
 * Consortium Blockchain Ledger & ICJS 5-Pillar Interoperability Grid
 * Replicated from NyayaVault e-Sakshya 2.8 (Hyperledger Fabric v3.x / PBFT)
 * Adapted for TraceGrid Cyber Investigation Platform
 */

(function () {
  'use strict';

  // 1. Initial Peer Nodes from NyayaVault National Repository
  const CONSORTIUM_NODES = [
    {
      id: 'NODE-01-POLICE',
      name: 'Delhi Police CCTNS Core Node',
      hindiName: 'दिल्ली पुलिस सीसीटीएनएस कोर नोड',
      organization: 'Delhi Police HQ, MSO Building, ITO',
      ip: '10.144.12.8 (Govt NIC-NET Leased Line)',
      status: 'ONLINE',
      blockHeight: 140,
      latencyMs: 12,
      peerRole: 'VALIDATOR',
      location: 'Delhi Police Headquarters, ITO, New Delhi'
    },
    {
      id: 'NODE-02-COURT',
      name: 'Delhi High Court / CIS Judicial Node',
      hindiName: 'दिल्ली उच्च न्यायालय / सीआईएस न्यायिक नोड',
      organization: 'e-Courts Registry, Saket District Court',
      ip: '10.144.18.22 (Judicial Dedicated WAN)',
      status: 'ONLINE',
      blockHeight: 140,
      latencyMs: 8,
      peerRole: 'ORDERER',
      location: 'Saket District Courts Complex, New Delhi'
    },
    {
      id: 'NODE-03-CFSL',
      name: 'CFSL Central CBI Forensics Node',
      hindiName: 'सीएफएसएल केंद्रीय सीबीआई फोरेंसिक नोड',
      organization: 'Directorate of Forensic Science Services (DFSS), Lodhi Road',
      ip: '10.144.40.104 (NIC Secure Lab Net)',
      status: 'ONLINE',
      blockHeight: 140,
      latencyMs: 15,
      peerRole: 'VALIDATOR',
      location: 'CFSL Complex, Lodhi Road, New Delhi'
    },
    {
      id: 'NODE-04-PROS',
      name: 'Directorate of Prosecution Node',
      hindiName: 'अभियोजन निदेशालय नोड',
      organization: 'Law Department, Govt of NCT Delhi',
      ip: '10.144.60.19 (Govt Intranet)',
      status: 'ONLINE',
      blockHeight: 140,
      latencyMs: 10,
      peerRole: 'ENDORSER',
      location: 'Delhi Secretariat, IP Estate, New Delhi'
    },
    {
      id: 'NODE-05-NCRB',
      name: 'NCRB National Crime Records Node',
      hindiName: 'एनसीआरबी राष्ट्रीय अपराध रिकॉर्ड नोड',
      organization: 'National Crime Records Bureau, Mahipalpur, New Delhi',
      ip: '10.144.0.1 (National CCTNS Master Gateway)',
      status: 'ONLINE',
      blockHeight: 140,
      latencyMs: 14,
      peerRole: 'ANCHOR',
      location: 'NCRB Complex, Mahipalpur, New Delhi'
    }
  ];

  // 2. ICJS 5-Pillars Status Matrix
  const ICJS_PILLARS = [
    {
      pillarId: 'CCTNS_POLICE',
      pillarName: 'Police (CCTNS)',
      hindiName: 'पुलिस (सीसीटीएनएस)',
      systemCode: 'CCTNS-V5',
      status: 'ONLINE',
      recordsSynced: 22,
      description: 'FIRs, Seizure Memos, Charge Sheets, Arrest Memos'
    },
    {
      pillarId: 'ECOURTS_CIS',
      pillarName: 'e-Courts (CIS 3.2)',
      hindiName: 'ई-कोर्ट्स (सीआईएस 3.2)',
      systemCode: 'CIS-DISTRICT-COURT',
      status: 'ONLINE',
      recordsSynced: 0,
      description: 'Bail Orders, Case Docket Filings, Summons, Judgments'
    },
    {
      pillarId: 'EFORENSICS_DFSS',
      pillarName: 'e-Forensics (CFSL)',
      hindiName: 'ई-फोरेंसिक (सीएफएसएल)',
      systemCode: 'DFSS-LIMS-SECURE',
      status: 'ONLINE',
      recordsSynced: 6,
      description: 'DNA Reports, Ballistic Analysis, Chemical Assays, Cyber Forensics'
    },
    {
      pillarId: 'EPROSECUTION',
      pillarName: 'e-Prosecution',
      hindiName: 'ई-अभियोजन',
      systemCode: 'EPROS-PORTAL',
      status: 'ONLINE',
      recordsSynced: 15,
      description: 'Scrutiny Reports, Legal Opinions, Witness Summons, Appeals'
    },
    {
      pillarId: 'EPRISONS',
      pillarName: 'e-Prisons',
      hindiName: 'ई-कारागार',
      systemCode: 'EPRISONS-NATIONAL',
      status: 'ONLINE',
      recordsSynced: 15,
      description: 'Custody Warrants, Production Orders, Remand Records, Medical Reports'
    }
  ];

  // 3. Complete Initial Blockchain Blocks dataset from NyayaVault
  const INITIAL_BLOCKS = [
    {
      blockNumber: 140,
      timestamp: '2026-09-28T09:23:43.385Z',
      prevHash: '0x29212653c0cee339bff4a0d7e09d214a56bcd6bd58d7cd954830fec935f34c9a',
      blockHash: '0x649f5fb58edecdbd82494408c3c0b49158d5ec6e8725ecaa116dcc65f338a8c3',
      validatorNode: 'Node-2 (Delhi Police - Sou)',
      merkleRoot: '0xe0ac55d188287272e5df8e9530a44fe1374289fc4ac7261b668cb8a398bd8a0e',
      transactions: [
        {
          txId: '0xe0ac55d188287272e5df8e9530a44fe1374289fc4ac7261b668cb8a398bd8a0e',
          docId: 'DOC-2026-7461-SIT',
          caseNumber: 'FIR/AUTH/SHO-59525',
          action: 'REGISTER_SITE_PLAN',
          executedBy: 'Inspector Rajeshwar K. Mishra (DL-POL-SHO-9941)',
          role: 'SHO',
          status: 'COMMITTED',
          timestamp: '2026-09-28T09:23:43.385Z'
        }
      ]
    },
    {
      blockNumber: 139,
      timestamp: '2026-09-28T09:08:27.098Z',
      prevHash: '0x0e3f595f5b72b769fcfee55f8dea0e8be8b07032e3edad6b80dcafe53cef9bdb',
      blockHash: '0x29212653c0cee339bff4a0d7e09d214a56bcd6bd58d7cd954830fec935f34c9a',
      validatorNode: 'Node-2 (e-Courts/CFSL Receiving Node)',
      merkleRoot: '0x4645cf514dca08a2e5219363b098689a113916519148b2c472ad4135dd43135b',
      transactions: [
        {
          txId: '0x4645cf514dca08a2e5219363b098689a113916519148b2c472ad4135dd43135b',
          docId: 'DOC-2026-6356-CYB',
          caseNumber: 'FIR/145450/2026/CYBER',
          action: 'CUSTODY_TRANSFER_ACCEPTED',
          executedBy: 'Inspector Rajeshwar K. Mishra -> Dr. Priya Swaminathan',
          role: 'FORENSIC',
          status: 'COMMITTED',
          timestamp: '2026-09-28T09:08:27.098Z'
        }
      ]
    },
    {
      blockNumber: 138,
      timestamp: '2026-09-28T09:07:42.717Z',
      prevHash: '0x964ec00a5fa081b9186cd4b0412e991cd148d4f52d6fc7fc329031962067119d',
      blockHash: '0x0e3f595f5b72b769fcfee55f8dea0e8be8b07032e3edad6b80dcafe53cef9bdb',
      validatorNode: 'Node-1 (MHA-CCTNS Transfer Sentinel)',
      merkleRoot: '0xe7bc588e42c483f4045741300cb75ad66413e1c5d79cc727203e03c12daf1143',
      transactions: [
        {
          txId: '0xe7bc588e42c483f4045741300cb75ad66413e1c5d79cc727203e03c12daf1143',
          docId: 'DOC-2026-6356-CYB',
          caseNumber: 'FIR/145450/2026/CYBER',
          action: 'INITIATE_CUSTODY_TRANSFER',
          executedBy: 'Inspector Rajeshwar K. Mishra -> Dr. Priya Swaminathan',
          role: 'SHO',
          status: 'COMMITTED',
          timestamp: '2026-09-28T09:07:42.717Z'
        }
      ]
    },
    {
      blockNumber: 137,
      timestamp: '2026-09-28T07:22:39.569Z',
      prevHash: '0x8575f6e145227f725b0ff51417219d380de4ec5ba7e03df4287e593b217d1577',
      blockHash: '0x964ec00a5fa081b9186cd4b0412e991cd148d4f52d6fc7fc329031962067119d',
      validatorNode: 'Node-2 (e-Courts/CFSL Receiving Node)',
      merkleRoot: '0x69fb6ddf080dd3bc67110eab106b9e4c7c3d16d17e00d812a9d6e36cd33cd194',
      transactions: [
        {
          txId: '0x69fb6ddf080dd3bc67110eab106b9e4c7c3d16d17e00d812a9d6e36cd33cd194',
          docId: 'DOC-2026-3341-CYB',
          caseNumber: 'FIR/159481/2026/CYBER',
          action: 'CUSTODY_TRANSFER_REJECTED_ALERT',
          executedBy: 'Advocate Alok Nath Sharma (Recipient Rejected)',
          role: 'PROSECUTOR',
          status: 'FLAGGED',
          timestamp: '2026-09-28T07:22:39.569Z'
        }
      ]
    },
    {
      blockNumber: 136,
      timestamp: '2026-09-28T07:22:39.561Z',
      prevHash: '0x9bbf4f32ae725f8baecf5b5f2699f90667609645d3b30a38d6799e1d94396754',
      blockHash: '0x8575f6e145227f725b0ff51417219d380de4ec5ba7e03df4287e593b217d1577',
      validatorNode: 'Node-1 (MHA-CCTNS Transfer Sentinel)',
      merkleRoot: '0xe40f0cd0f474110b805a4203c61e927ce7b58c13b8bd2f638ed8d68c6c27aa51',
      transactions: [
        {
          txId: '0xe40f0cd0f474110b805a4203c61e927ce7b58c13b8bd2f638ed8d68c6c27aa51',
          docId: 'DOC-2026-3341-CYB',
          caseNumber: 'FIR/159481/2026/CYBER',
          action: 'INITIATE_CUSTODY_TRANSFER',
          executedBy: 'Dr. Priya Swaminathan -> Sh. Alok Verma',
          role: 'FORENSIC',
          status: 'COMMITTED',
          timestamp: '2026-09-28T07:22:39.561Z'
        }
      ]
    },
    {
      blockNumber: 135,
      timestamp: '2026-09-28T07:22:39.543Z',
      prevHash: '0xa7ad401c30032fe6dd04d2649819c13d3a8b9dd3008f843099bef2ced927c017',
      blockHash: '0x9bbf4f32ae725f8baecf5b5f2699f90667609645d3b30a38d6799e1d94396754',
      validatorNode: 'Node-2 (e-Courts/CFSL Receiving Node)',
      merkleRoot: '0x08aa2fd2c52802ccd908752de104bee91efb33dcac4f419771442a8ec5314cf5',
      transactions: [
        {
          txId: '0x08aa2fd2c52802ccd908752de104bee91efb33dcac4f419771442a8ec5314cf5',
          docId: 'DOC-2026-3341-CYB',
          caseNumber: 'FIR/159481/2026/CYBER',
          action: 'CUSTODY_TRANSFER_ACCEPTED',
          executedBy: 'Inspector Rajeshwar K. Mishra -> Dr. Priya Swaminathan',
          role: 'FORENSIC',
          status: 'COMMITTED',
          timestamp: '2026-09-28T07:22:39.543Z'
        }
      ]
    },
    {
      blockNumber: 134,
      timestamp: '2026-09-28T07:22:39.537Z',
      prevHash: '0xedb8c55733d4eef30eb0e396f1ba4f975e1c8dfb8fde793b79fde2762b22aeeb',
      blockHash: '0xa7ad401c30032fe6dd04d2649819c13d3a8b9dd3008f843099bef2ced927c017',
      validatorNode: 'Node-1 (MHA-CCTNS Transfer Sentinel)',
      merkleRoot: '0x56b496dec8470a26e2b4be8cd49359c32062ea28061a7712e7e7f3b17fef484c',
      transactions: [
        {
          txId: '0x56b496dec8470a26e2b4be8cd49359c32062ea28061a7712e7e7f3b17fef484c',
          docId: 'DOC-2026-3341-CYB',
          caseNumber: 'FIR/159481/2026/CYBER',
          action: 'INITIATE_CUSTODY_TRANSFER',
          executedBy: 'Inspector Rajeshwar K. Mishra -> Dr. Priya Swaminathan',
          role: 'SHO',
          status: 'COMMITTED',
          timestamp: '2026-09-28T07:22:39.537Z'
        }
      ]
    },
    {
      blockNumber: 133,
      timestamp: '2026-09-28T07:22:39.530Z',
      prevHash: '0xad78969f98fcc5d5421e22399ba749eda36617a9e3375064645d086ff80379ef',
      blockHash: '0xedb8c55733d4eef30eb0e396f1ba4f975e1c8dfb8fde793b79fde2762b22aeeb',
      validatorNode: 'Node-2 (Delhi Police - Sou)',
      merkleRoot: '0xf0e1a79b840ed5183fed5bcf00d1657dc84ec8d4f0b3f029a54dc03c47b2aa9a',
      transactions: [
        {
          txId: '0xf0e1a79b840ed5183fed5bcf00d1657dc84ec8d4f0b3f029a54dc03c47b2aa9a',
          docId: 'DOC-2026-3341-CYB',
          caseNumber: 'FIR/159481/2026/CYBER',
          action: 'REGISTER_CYBER_FORENSIC',
          executedBy: 'Inspector Rajeshwar K. Mishra (DL-POL-SHO-9941)',
          role: 'SHO',
          status: 'COMMITTED',
          timestamp: '2026-09-28T07:22:39.530Z'
        }
      ]
    },
    {
      blockNumber: 132,
      timestamp: '2026-09-28T07:22:39.497Z',
      prevHash: '0xd89222104697c91b91cc06705033b2986e40ba0f6eb3d052b4a8e85f56dd7c23',
      blockHash: '0xad78969f98fcc5d5421e22399ba749eda36617a9e3375064645d086ff80379ef',
      validatorNode: 'Node-1 (MHA-CCTNS Handover Sentinel)',
      merkleRoot: '0x9cd514f9a33a8d21156e7f97a739b03b1ff5e4d25e734e98e6c2e55efb23e67e',
      transactions: [
        {
          txId: '0x9cd514f9a33a8d21156e7f97a739b03b1ff5e4d25e734e98e6c2e55efb23e67e',
          docId: 'DOC-2026-9139-BAL',
          caseNumber: 'FIR/159481/2026/CYBER',
          action: 'CUSTODY_TRANSFER',
          executedBy: 'Inspector Rajeshwar K. Mishra -> Dr. Rajesh Kumar',
          role: 'SHO',
          status: 'COMMITTED',
          timestamp: '2026-09-28T07:22:39.497Z'
        }
      ]
    },
    {
      blockNumber: 131,
      timestamp: '2026-09-28T07:22:39.489Z',
      prevHash: '0x4a47f2318691c9cb597bd2c9d931b6a09b9bdedb1d70fd1a24d0eec4f938a06b',
      blockHash: '0xd89222104697c91b91cc06705033b2986e40ba0f6eb3d052b4a8e85f56dd7c23',
      validatorNode: 'Node-4 (Central Forensic S)',
      merkleRoot: '0xacbfa3d912899fd864b3b135c1d2eaf1bbf64931ce9353380df747602be50711',
      transactions: [
        {
          txId: '0xacbfa3d912899fd864b3b135c1d2eaf1bbf64931ce9353380df747602be50711',
          docId: 'DOC-2026-9139-BAL',
          caseNumber: 'FIR/159481/2026/CYBER',
          action: 'REGISTER_BALLISTIC_REPORT',
          executedBy: 'Dr. Priya Swaminathan (CFSL-CBI-SC-552)',
          role: 'FORENSIC',
          status: 'COMMITTED',
          timestamp: '2026-09-28T07:22:39.489Z'
        }
      ]
    }
  ];

  // State Management
  const STORAGE_KEY = 'tracegrid_blockchain_blocks_v1';
  let blocks = [];
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      blocks = JSON.parse(saved);
    }
  } catch (e) {
    console.warn('Could not load cached blocks:', e);
  }
  if (!blocks || !Array.isArray(blocks) || blocks.length === 0) {
    blocks = INITIAL_BLOCKS;
  }

  let searchQuery = '';
  let showAllNodes = false;

  function formatShortHash(hash, headLen = 8, tailLen = 8) {
    if (!hash || hash.length <= headLen + tailLen + 3) return hash || '—';
    return `${hash.slice(0, headLen)}...${hash.slice(-tailLen)}`;
  }

  function formatDateTime(isoStr) {
    if (!isoStr) return '—';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-GB') + ', ' + d.toLocaleTimeString('en-GB');
    } catch (e) {
      return isoStr;
    }
  }

  // Generate SHA-256 / SHA3 compatible random mock hex
  function generateTxHex(bytes = 32) {
    const array = new Uint8Array(bytes);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(array);
    } else {
      for (let i = 0; i < bytes; i++) array[i] = Math.floor(Math.random() * 256);
    }
    return '0x' + Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
  }

  // Render the entire page
  function renderBlockchainPage() {
    const totalBlocks = blocks.length;
    const highestBlock = blocks[0]?.blockNumber || 140;

    // Filter blocks by search query
    const filtered = blocks.filter(b => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        b.blockNumber.toString().includes(q) ||
        (b.blockHash && b.blockHash.toLowerCase().includes(q)) ||
        (b.prevHash && b.prevHash.toLowerCase().includes(q)) ||
        (b.validatorNode && b.validatorNode.toLowerCase().includes(q)) ||
        b.transactions.some(t =>
          (t.txId && t.txId.toLowerCase().includes(q)) ||
          (t.docId && t.docId.toLowerCase().includes(q)) ||
          (t.caseNumber && t.caseNumber.toLowerCase().includes(q)) ||
          (t.action && t.action.toLowerCase().includes(q)) ||
          (t.executedBy && t.executedBy.toLowerCase().includes(q))
        )
      );
    });

    return `
      <div class="blockchain-view">
        
        <!-- 1. Header Banner -->
        <div class="gov-card p-4">
          <div class="bc-header-banner">
            <div class="bc-header-left">
              <div class="bc-cpu-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="4" y="4" width="16" height="16" rx="2"/>
                  <rect x="9" y="9" width="6" height="6"/>
                  <path d="M15 2v2"/><path d="M9 2v2"/><path d="M20 15h2"/><path d="M20 9h2"/>
                  <path d="M9 20v2"/><path d="M15 20v2"/><path d="M2 9h2"/><path d="M2 15h2"/>
                </svg>
              </div>
              <div>
                <div class="bc-title-row">
                  <h2 class="bc-title">Consortium Blockchain Ledger & ICJS 5-Pillar Interoperability Grid</h2>
                  <span class="bc-badge-fabric">HYPERLEDGER FABRIC v3.x</span>
                </div>
                <p class="bc-subtitle">PBFT Multi-Node Consensus • Non-Repudiation • Inter-Agency Trust Layer for CCTNS, e-Courts, and Forensics</p>
              </div>
            </div>
            <div>
              <button class="bc-commit-btn" id="btnRegisterOnChain">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>
                Register Evidence On-Chain
              </button>
            </div>
          </div>
        </div>

        <!-- 2. National Judicial Consortium Status Banner -->
        <div class="gov-card p-4">
          <div class="bc-consensus-card">
            <div class="bc-consensus-left">
              <div class="bc-network-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="16" y="16" width="6" height="6" rx="1"/>
                  <rect x="2" y="16" width="6" height="6" rx="1"/>
                  <rect x="9" y="2" width="6" height="6" rx="1"/>
                  <path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/>
                  <path d="M12 12V8"/>
                </svg>
              </div>
              <div>
                <div class="bc-consensus-title">
                  <span>National Judicial Consortium: 5/5 Validator Nodes Online</span>
                  <span class="bc-quorum-badge">PBFT 100% QUORUM</span>
                </div>
                <div class="bc-consensus-sub">Multi-agency consensus trust layer active across Courts, Police, CFSL Forensic Labs, and Prosecution.</div>
              </div>
            </div>
            <div class="bc-consensus-right">
              <span class="bc-managed-badge">Managed by NIC National Grid</span>
              <button class="bc-toggle-nodes-btn" id="btnToggleNodeTelemetry">
                ${showAllNodes ? 'Hide Node Telemetry ▲' : 'Show 5 Node Telemetry ▼'}
              </button>
            </div>
          </div>

          <!-- Peer Nodes Telemetry Grid (Toggled) -->
          ${showAllNodes ? `
            <div class="bc-nodes-grid" id="bcNodesGrid">
              ${CONSORTIUM_NODES.map(node => `
                <div class="bc-node-box">
                  <div class="bc-node-top">
                    <span class="bc-role-tag">${node.peerRole}</span>
                    <span class="bc-latency">${node.latencyMs}ms</span>
                  </div>
                  <div class="bc-node-name">${node.name}</div>
                  <div class="bc-node-org">${node.organization}</div>
                  <div class="bc-node-footer">
                    <div>IP: ${node.ip.split(' ')[0]}</div>
                    <div>Height: #${highestBlock}</div>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <!-- 3. ICJS 5-Pillars Matrix -->
        <div class="gov-card p-5 bc-pillars-card">
          <div class="bc-pillars-header">
            <div class="bc-pillars-title">
              <span class="icon">☊</span>
              <span>ICJS 5-Pillars Inter-Operability Data Stream:</span>
            </div>
            <div class="bc-pillars-principle">Principle: "One Data, One Entry"</div>
          </div>

          <div class="bc-pillars-grid">
            ${ICJS_PILLARS.map(p => `
              <div class="bc-pillar-card">
                <div class="bc-pillar-top">
                  <span>${p.systemCode}</span>
                  <span class="bc-pillar-online">ONLINE</span>
                </div>
                <div class="bc-pillar-name">${p.pillarName}</div>
                <div class="bc-pillar-synced">${p.recordsSynced} records synced</div>
                <div class="bc-pillar-desc">${p.description}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- 4. Immutable Consortium Block Ledger -->
        <div class="gov-card p-5">
          <div class="bc-explorer-head">
            <div class="bc-explorer-titles">
              <h3>Immutable Consortium Block Ledger</h3>
              <p>Complete chronological ledger of evidentiary registrations, custody handovers, and DSC signatures.</p>
            </div>
            <div class="bc-actions-row">
              <div class="bc-search-box">
                <span class="bc-search-icon">⌕</span>
                <input 
                  type="text" 
                  id="bcSearchInput" 
                  class="bc-search-input" 
                  placeholder="Search by Block #, TX ID, Case No..." 
                  value="${searchQuery.replace(/"/g, '&quot;')}"
                />
              </div>
            </div>
          </div>

          <div class="bc-blocks-list" style="margin-top: 16px;">
            ${filtered.length === 0 ? `
              <div style="padding: 30px; text-align: center; color: #64748b; font-size: 12px;">
                No consortium blocks matching "<b>${searchQuery}</b>".
              </div>
            ` : filtered.map(b => `
              <div class="bc-block-card">
                <!-- Top Line -->
                <div class="bc-block-top">
                  <div class="bc-block-badge-group">
                    <span class="bc-block-num">BLOCK #${b.blockNumber}</span>
                    <span class="bc-block-validator">Validated by: <strong>${b.validatorNode}</strong></span>
                  </div>
                  <div class="bc-block-time">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    <span>${formatDateTime(b.timestamp)}</span>
                  </div>
                </div>

                <!-- Dual Hash Grid -->
                <div class="bc-hashes-row">
                  <div class="bc-hash-box" title="${b.blockHash}">
                    <span class="bc-hash-label">Block Hash:</span>
                    <span class="bc-hash-val">${b.blockHash}</span>
                  </div>
                  <div class="bc-hash-box" title="${b.prevHash}">
                    <span class="bc-hash-label">Previous Hash:</span>
                    <span class="bc-hash-val prev">${b.prevHash}</span>
                  </div>
                </div>

                <!-- Transactions -->
                <div class="bc-txs-container">
                  ${b.transactions.map(tx => `
                    <div class="bc-tx-row">
                      <div class="bc-tx-head">
                        <div class="bc-tx-meta">
                          <span class="bc-action-pill">${tx.action}</span>
                          <span class="bc-case-num">${tx.caseNumber}</span>
                          <span class="bc-dot-sep">•</span>
                          <span class="bc-doc-id">${tx.docId}</span>
                        </div>
                        <span class="bc-status-pill ${tx.status === 'FLAGGED' ? 'flagged' : 'committed'}">
                          ${tx.status}
                        </span>
                      </div>
                      <div class="bc-tx-sub">
                        <div class="bc-caller" title="${tx.executedBy}">
                          Caller: <strong>${tx.executedBy}</strong> (${tx.role})
                        </div>
                        <div class="bc-txid">TX: ${formatShortHash(tx.txId, 8, 8)}</div>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        </div>

      </div>
    `;
  }

  // Wiring user interactions
  function wireEvents() {
    // 1. Search filter input
    const searchInput = document.getElementById('bcSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        const pageEl = document.getElementById('page');
        if (pageEl) {
          pageEl.innerHTML = renderBlockchainPage();
          wireEvents();
          // Restore focus to end of input
          const newInp = document.getElementById('bcSearchInput');
          if (newInp) {
            newInp.focus();
            newInp.setSelectionRange(newInp.value.length, newInp.value.length);
          }
        }
      });
    }

    // 2. Toggle Peer Node Telemetry
    const toggleBtn = document.getElementById('btnToggleNodeTelemetry');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        showAllNodes = !showAllNodes;
        const pageEl = document.getElementById('page');
        if (pageEl) {
          pageEl.innerHTML = renderBlockchainPage();
          wireEvents();
        }
      });
    }

    // 3. Register On-Chain Modal Dialog
    const registerBtn = document.getElementById('btnRegisterOnChain');
    if (registerBtn) {
      registerBtn.addEventListener('click', () => {
        openRegisterModal();
      });
    }
  }

  function openRegisterModal() {
    const existing = document.getElementById('bcRegisterModal');
    if (existing) existing.remove();

    const activeCaseId = (window.state && window.state.case && window.state.case.caseId) ? window.state.case.caseId : 'CASE-RJ-2026-0814';
    const activeUtr = (window.state && window.state.trailUtr) ? window.state.trailUtr : '428714563201';

    const modalHtml = `
      <div class="bc-modal-backdrop" id="bcRegisterModal">
        <div class="bc-modal-dialog">
          <div class="bc-modal-head">
            <h3>Register & Commit Evidence to Consortium Blockchain (PBFT)</h3>
            <button class="bc-modal-close" id="bcModalCloseBtn">×</button>
          </div>
          <div class="bc-modal-body">
            <div class="bc-form-group">
              <label>Consortium Action</label>
              <select id="bcModalAction">
                <option value="REGISTER_MONEY_TRAIL_EVIDENCE">REGISTER_MONEY_TRAIL_EVIDENCE (BNSS §106 / BSA §63)</option>
                <option value="REGISTER_MULE_ACCOUNTS_ALERT">REGISTER_MULE_ACCOUNTS_ALERT (5-Rule Detection)</option>
                <option value="REGISTER_FREEZE_ORDER">REGISTER_FREEZE_ORDER (Statutory Notice 106 BNSS)</option>
                <option value="REGISTER_CASE_DOSSIER">REGISTER_CASE_DOSSIER (Full Forensic Graph)</option>
              </select>
            </div>
            <div class="bc-form-group">
              <label>FIR / Case Reference</label>
              <input type="text" id="bcModalCaseNum" value="${activeCaseId}" />
            </div>
            <div class="bc-form-group">
              <label>Evidence Document / Entity Identifier</label>
              <input type="text" id="bcModalDocId" value="EVD-2026-UTR-${activeUtr.slice(0, 8)}" />
            </div>
            <div class="bc-form-group">
              <label>Endorsing Authority & Station</label>
              <input type="text" id="bcModalCaller" value="Inspector Rajeshwar K. Mishra (RJ-CYBER-CELL-01)" />
            </div>
            <div class="bc-form-group">
              <label>Hash Standard for Merkle Root & Block Proof</label>
              <select id="bcModalHashAlg">
                <option value="SHA3-256">SHA3-256 (Keccak-256 BSA 2023 Compliant)</option>
                <option value="SHA-256">SHA-256 (NIST FIPS 180-4)</option>
              </select>
            </div>
          </div>
          <div class="bc-modal-foot">
            <button class="btn btn-secondary" id="bcModalCancelBtn">Cancel</button>
            <button class="btn btn-primary" id="bcModalSubmitBtn">Commit Block to Chain</button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);

    const modalEl = document.getElementById('bcRegisterModal');
    const close = () => modalEl && modalEl.remove();

    document.getElementById('bcModalCloseBtn')?.addEventListener('click', close);
    document.getElementById('bcModalCancelBtn')?.addEventListener('click', close);

    document.getElementById('bcModalSubmitBtn')?.addEventListener('click', () => {
      const action = document.getElementById('bcModalAction').value;
      const caseNumber = document.getElementById('bcModalCaseNum').value || activeCaseId;
      const docId = document.getElementById('bcModalDocId').value || 'DOC-2026-GEN';
      const executedBy = document.getElementById('bcModalCaller').value || 'IO Inspector';

      const highest = blocks[0]?.blockNumber || 140;
      const newBlockNumber = highest + 1;
      const prevHash = blocks[0]?.blockHash || '0x649f5fb58edecdbd82494408c3c0b49158d5ec6e8725ecaa116dcc65f338a8c3';
      const newBlockHash = generateTxHex(32);
      const newTxId = generateTxHex(32);

      const newBlock = {
        blockNumber: newBlockNumber,
        timestamp: new Date().toISOString(),
        prevHash: prevHash,
        blockHash: newBlockHash,
        validatorNode: 'Node-1 (Delhi Police CCTNS Core Node)',
        merkleRoot: newTxId,
        transactions: [
          {
            txId: newTxId,
            docId: docId,
            caseNumber: caseNumber,
            action: action,
            executedBy: executedBy,
            role: 'IO',
            status: 'COMMITTED',
            timestamp: new Date().toISOString()
          }
        ]
      };

      // Add to front of chain
      blocks.unshift(newBlock);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(blocks));
      } catch (e) {}

      // Update ICJS synced count
      ICJS_PILLARS[0].recordsSynced += 1;

      close();

      if (typeof window.toast === 'function') {
        window.toast(`⛓️ Block #${newBlockNumber} COMMITTED to Consortium Ledger with 100% PBFT Quorum!`);
      }

      const pageEl = document.getElementById('page');
      if (pageEl) {
        pageEl.innerHTML = renderBlockchainPage();
        wireEvents();
      }
    });
  }

  // Export module globally
  window.BlockchainIcjsModule = {
    renderBlockchainPage,
    wireEvents,
    getBlocks: () => blocks,
    getNodes: () => CONSORTIUM_NODES,
    getPillars: () => ICJS_PILLARS
  };

})();
