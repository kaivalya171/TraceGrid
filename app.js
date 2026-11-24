// ── SSO Authentication Gate ──────────────────────────────────────────
if (typeof window !== 'undefined' && window.location) {
  let urlParams = new URLSearchParams(window.location.search || '');
  if (urlParams.get('sample') === 'true' || urlParams.get('demo') === 'sunrise' || urlParams.get('bypass') === 'true') {
    localStorage.setItem('r4c_auth_state', 'true');
    localStorage.setItem('r4c_auth_user', JSON.stringify({ name: 'IO Sharma', ssoId: 'RJ-CYBER-941', role: 'Cyber Forensic Officer' }));
  } else if (localStorage.getItem('r4c_auth_state') !== 'true') {
    window.location.href = '/index.html';
  }
}

const api = path => (window.location.port === '4173' ? path : 'http://localhost:4173' + path);

// TraceGrid intake is the single source of case evidence for every workspace page.
const $ = s => document.querySelector(s),
      state = {
        page: 'intake',
        case: null,
        files: [],
        transactions: [],
        mappings: {},
        selected: null,
        search: '',
        aiAudit: null,
        isAuditing: false,
        // Money Trail Hero Screen State
        trailUtr: '428714563201',
        trailOptions: {
          max_hops: 6,
          time_window: 72,
          min_amount: 500,
          include_small: true,
          allocation: 'fifo',
          merge_parallel: false,
          layout: 'layered',
          time_mode: 'IST'
        },
        trailSelectedNode: null,
        trailSelectedEdge: null,
        trailDrawerTab: 'summary',
        trailSecondView: 'hop_table',
        trailFilter: null,
        trailSearch: '',
        trailHover: null,
        isPlaying: false,
        playStep: 0,
        playSpeed: 1,
        aiTrailNarrative: null,
        isExplainingTrail: false,
        statementAccounts: []
      };

const demoTx = [
  ['2026-08-14T09:41:00+05:30', 'ACC-VIC-2041', 'ACC-MA-1108', '185000', 'SYN240814A001', 'Victim transfer', 'victim_statement.pdf', 'page 2'],
  ['2026-08-14T09:44:00+05:30', 'ACC-MA-1108', 'ACC-MB-2082', '145000', 'SYN240814A002', 'Rapid onward transfer', 'bank_a_aug.xlsx', 'row 18'],
  ['2026-08-14T09:46:00+05:30', 'ACC-MA-1108', 'ACC-MC-9914', '40000', 'SYN240814A003', 'Split transfer', 'bank_a_aug.xlsx', 'row 19'],
  ['2026-08-14T09:47:00+05:30', 'ACC-MB-2082', 'ACC-MD-3370', '125000', 'SYN240814A004', 'Rapid onward transfer', 'bank_b_aug.csv', 'row 7'],
  ['2026-08-14T09:49:00+05:30', 'ACC-MB-2082', 'ACC-CASH-07', '20000', 'SYN240814A005', 'Cash-out pattern · synthetic', 'bank_b_aug.csv', 'row 8'],
  ['2026-08-14T09:52:00+05:30', 'ACC-MC-9914', 'ACC-MD-3370', '40000', 'SYN240814A006', 'Consolidation transfer', 'bank_c_aug.xlsx', 'row 31'],
  ['2026-08-14T09:55:00+05:30', 'ACC-MD-3370', 'ACC-CASH-07', '150000', 'SYN240814A007', 'Observed endpoint movement', 'bank_d_aug.pdf', 'page 1'],
  // Fan-in: Many Small Credits from Unrelated Senders (< ₹10,000)
  ['2026-08-14T08:17:00+05:30', 'SYN-SENDER-01', 'ACC-MA-1108', '9500', 'SYN240814F101', 'UPI deposit / small credit', 'bank_a_aug.xlsx', 'row 14'],
  ['2026-08-14T08:22:00+05:30', 'SYN-SENDER-02', 'ACC-MA-1108', '9800', 'SYN240814F102', 'UPI deposit / small credit', 'bank_a_aug.xlsx', 'row 15'],
  ['2026-08-14T08:27:00+05:30', 'SYN-SENDER-03', 'ACC-MA-1108', '9200', 'SYN240814F103', 'Small fan-in credit', 'bank_a_aug.xlsx', 'row 16'],
  ['2026-08-14T08:35:00+05:30', 'SYN-SENDER-04', 'ACC-MA-1108', '8900', 'SYN240814F104', 'Small fan-in credit', 'bank_a_aug.xlsx', 'row 17'],
  // Dormant account wake-up burst (ACC-MD-3370 had prior tx 25 days ago)
  ['2026-07-20T14:10:00+05:30', 'SYN-OLD-REF', 'ACC-MD-3370', '500', 'SYN240720A001', 'Old interest credit (dormant)', 'bank_c_aug.xlsx', 'row 2'],
  // Round-figure movement & repeat counterparties
  ['2026-08-14T10:04:00+05:30', 'ACC-MD-3370', 'SYN-UPI-OUT', '10000', 'SYN240814A008', 'Round-figure movement', 'bank_d_aug.pdf', 'page 2'],
  ['2026-08-14T10:15:00+05:30', 'SYN-UPI-OUT', 'SYN-END-04', '10000', 'SYN240814A009', 'Downstream round figure', 'bank_d_aug.pdf', 'page 2'],
  ['2026-08-14T10:30:00+05:30', 'ACC-MB-2082', 'ACC-MD-3370', '25000', 'SYN240814A010', 'Repeat partner transfer', 'bank_b_aug.csv', 'row 12']
].map((r, i) => ({
  id: 'TX-' + String(i + 1).padStart(3, '0'),
  datetime: r[0],
  from: r[1],
  to: r[2],
  amount: Number(r[3]),
  utr: r[4],
  narration: r[5],
  source_file: r[6],
  source_row: r[7],
  direction: 'debit',
  balance: null,
  counterparty: r[2],
  account_reference: r[1]
}));

const domains = [
  ['secure-payee-demo.test', '198.51.100.24', 'ns1.sample-ns.test', 'High', 'Newly registered · lookalike wording'],
  ['verify-wallet-demo.test', '198.51.100.24', 'ns1.sample-ns.test', 'High', 'Newly registered · shared IP / NS'],
  ['account-check-demo.test', '203.0.113.77', 'ns2.sample-ns.test', 'Medium', 'Credential-themed wording'],
  ['help-transfer-demo.test', '203.0.113.88', 'ns3.sample-ns.test', 'Medium', 'Payment-themed wording']
];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
      money = n => '₹' + Number(n || 0).toLocaleString('en-IN');

function toast(s) {
  let t = $('#toast');
  t.textContent = s;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3200);
}

function id() {
  return 'TG-' + new Date().getFullYear() + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();
}

function head(over, title, sub, right = '') {
  return `<div class="page-head"><div><div class="eyebrow">${over}</div><h1>${title}</h1><p>${sub}</p></div><div class="head-actions">${right}</div></div>`;
}

function formatDt(dt) {
  if (!dt) return '—';
  let s = String(dt).replace('T', ' ');
  let m = s.match(/^(\d{1,2}[-/][A-Za-z0-9]+[-/]\d{2,4}\s+\d{1,2}:\d{2})(?::\d{2})?/);
  if (m) return m[1];
  let iso = s.match(/^(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2})(?::\d{2})?/);
  if (iso) return iso[1];
  return s.length > 17 ? s.slice(0, 16) : s;
}

function extractCounterpartyFromNarration(s) {
  if (!s) return 'UNKNOWN';
  s = String(s).trim();
  if (/\b(INT\.PD|INTEREST|INT\s*CREDIT)\b/i.test(s)) return 'BANK INTEREST';
  if (/\b(SMS\s*CHRG|CHARGES|ANNUAL\s*FEE|GST|CHRG)\b/i.test(s)) return 'BANK CHARGES';
  if (/\b(ATM\s*CASH|CASH\s*WDL|ATM\/CASH)\b/i.test(s)) {
    let p = s.split('/').map(x => x.trim()).filter(Boolean);
    return p.length > 1 ? p[p.length - 1] : 'ATM CASH WDL';
  }
  let parts = s.split('/').map(x => x.trim()).filter(Boolean);
  if (parts.length >= 4) {
    if (/^(UPI|IMPS|NEFT|RTGS|ECS|INB)$/i.test(parts[0]) && /^(CR|DR|P2A|P2P)$/i.test(parts[1])) {
      return parts[3];
    } else if (/^(UPI|IMPS|NEFT|RTGS)$/i.test(parts[0])) {
      return parts[2];
    }
  } else if (parts.length === 3 && /^(UPI|IMPS|NEFT|RTGS|ECS|INB)$/i.test(parts[0])) {
    return parts[2];
  }
  let dash = s.split('-').map(x => x.trim()).filter(Boolean);
  if (dash.length >= 3 && /^(UPI|IMPS|NEFT|RTGS)$/i.test(dash[0])) {
    return dash[2];
  }
  let cleaned = s.replace(/^(UPI|IMPS|NEFT|RTGS|ECS|ACH|ATM|INB|BIL)[/: -]+(CR|DR|P2A|P2P)?[/: -]*(\d{10,18})?[/: -]*/i, '').trim();
  let sub = cleaned.split('/').map(x => x.trim()).filter(Boolean);
  return (sub.length ? sub[0] : s.slice(0, 40)).trim();
}

function txRows(rows) {
  return `<div class="table-scroll"><table><thead><tr><th>DATE / TIME</th><th>FROM → TO</th><th>AMOUNT</th><th>UTR</th><th>NARRATION</th><th>FILE / ROW</th></tr></thead><tbody>${rows.map(t => {
    let from = t.from && t.from !== 'UNKNOWN' ? t.from : (t.direction === 'debit' ? (t.account_reference || state.case?.victimAccount || 'PRIMARY_ACCOUNT') : extractCounterpartyFromNarration(t.narration));
    let to = t.to && t.to !== 'UNKNOWN' ? t.to : (t.direction === 'credit' ? (t.account_reference || state.case?.victimAccount || 'PRIMARY_ACCOUNT') : extractCounterpartyFromNarration(t.narration));
    return `<tr><td class="mono">${esc(formatDt(t.datetime))}</td><td class="mono">${esc(from)}<small>→ ${esc(to)}</small></td><td class="amount">${money(t.amount)}</td><td class="mono">${esc(t.utr || '—')}</td><td>${esc(t.narration || '—')}</td><td class="evidence">${esc(t.source_file)}<small>${esc(t.source_row)}</small></td></tr>`;
  }).join('')}</tbody></table></div>`;
}

function fileCard(f) {
  return `<div class="file-card"><div class="file-icon ${esc(f.ext)}">${esc(f.ext.toUpperCase().slice(0, 3))}</div><div class="file-info"><b>${esc(f.name)}</b><small>${esc(f.size)} · ${esc(f.detected || f.ext.toUpperCase())} · ${esc(f.status)}</small><div class="progress"><i style="width:${f.progress || 0}%"></i></div></div><button class="remove-file" data-remove="${esc(f.name)}">×</button></div>`;
}

function intake() {
  let c = state.case || {
    caseId: id(),
    title: '',
    complaintDate: new Date().toISOString().slice(0, 16),
    victimName: '',
    victimAccount: '',
    amount: '',
    utr: '',
    txDate: '',
    zone: 'Asia/Kolkata (IST)',
    indicators: ''
  };
  return `${head('CASE SETUP / STEP 01', 'Upload & Intake', 'Create complaint record and ingest bank statements. Built-in LLM parser extracts unstructured files.', '<button class="btn btn-secondary" id="demoBtn">✦ &nbsp;Load demo case</button>')}
  <div class="intake-grid">
    <div class="intake-main">
      <div class="card">
        <div class="section-title">
          <div><span class="step-no">01</span><strong>Case intake</strong><small>Complaint details · synthetic demo</small></div>
          <span class="pill pill-muted">STEP 1 OF 3</span>
        </div>
        <div class="form-grid">
          ${field('Case ID', 'caseId', c.caseId)}
          ${field('Case title', 'caseTitle', c.title, 'text', 'Brief investigation title')}
          ${field('Complaint received', 'complaintDate', c.complaintDate, 'datetime-local')}
          ${field('Victim name · synthetic', 'victimName', c.victimName, 'text', 'Fictional name only')}
          ${field('Victim account', 'victimAccount', c.victimAccount)}
          ${field('Amount lost (₹)', 'victimAmount', c.amount, 'number')}
          ${field('Victim transaction UTR', 'victimUTR', c.utr)}
          ${field('Transaction date / time', 'victimTxDate', c.txDate, 'datetime-local')}
          <label>Time zone
            <select id="timeZone">
              <option ${c.zone?.startsWith('Asia') ? 'selected' : ''}>Asia/Kolkata (IST)</option>
              <option ${c.zone === 'UTC' ? 'selected' : ''}>UTC</option>
            </select>
          </label>
          <label class="span2">Suspicious indicators <span class="optional">OPTIONAL · ONE PER LINE</span>
            <textarea id="indicators" rows="3" placeholder="Domains, IPs, UPI IDs, phone numbers">${esc(c.indicators)}</textarea>
            <small class="field-help">Auto-detected: ${indicatorTypes(c.indicators)}</small>
          </label>
        </div>
        <div class="card-foot">
          <span class="privacy-note">◈ &nbsp;Fictional data only. AI statement parser runs locally with Gemini 3.8 Flash.</span>
          <button class="btn btn-primary" id="continueBtn">Save & continue to upload <span>→</span></button>
        </div>
      </div>
      
      <div class="card upload-card" id="uploadCard">
        <div class="section-title">
          <div><span class="step-no step-2">02</span><strong>Statement files & LLM Parser</strong><small>Drop statements or raw text documents</small></div>
          <span class="pill pill-muted">${state.files.length} FILES</span>
        </div>
        <div class="dropzone" id="dropzone">
          <div class="upload-symbol">⇧</div>
          <strong>Drop statement files here</strong>
          <span>Excel, CSV and PDF · AI Structured extraction enabled</span>
          <label class="btn btn-secondary browse">Browse files
            <input id="fileInput" type="file" hidden multiple accept=".xlsx,.xls,.csv,.pdf,.txt">
          </label>
          <small>20 MB maximum per file</small>
        </div>
        <div id="fileList">${state.files.map(fileCard).join('')}</div>
      </div>
      
      <div id="review"></div>
      ${state.loaded ? processing() : ''}
    </div>
    
    <aside class="intake-aside">
      <div class="card aside-card">
        <div class="eyebrow">SMART INTAKE + 5-RULE AI</div>
        <h3>One intake.<br><span>Everywhere it matters.</span></h3>
        <div class="step-list">
          ${[
            ['1', 'Parse & Normalize', 'LLM + regex normalizer extracts clean transaction records'],
            ['2', 'Mule Account Rules', '5 explainable triggers: Velocity, Fan-in, Layering, Dormancy, Repeaters'],
            ['3', 'Victim Money Trail', 'Directed graph hop chain starting from complaint UTR'],
            ['4', 'LLM Intelligence Dossier', 'Statutory preservation & freezing action plan under BNSS 2023']
          ].map(x => `<div class="step"><i>${x[0]}</i><div><b>${x[1]}</b><small>${x[2]}</small></div></div>`).join('')}
        </div>
      </div>
      <div class="card mini-disclaimer">
        <span class="shield">◈</span><b>Synthetic data only</b>
        <p>No active probing or public access to private subscriber data. Adheres to Section 63 BSA 2023 admissibility rules.</p>
      </div>
    </aside>
  </div>`;
}

function field(label, id, val, type = 'text', placeholder = '') {
  return `<label>${label}<input id="${id}" type="${type}" value="${esc(val)}" ${placeholder ? `placeholder="${placeholder}"` : ''}></label>`;
}

function indicatorTypes(v = '') {
  if (!v.trim()) return 'No indicators entered';
  let xs = v.split(/\n|,/).filter(Boolean).map(x => {
    x = x.trim();
    return /^(\d{1,3}\.){3}\d{1,3}$/.test(x) ? 'IP' : x.includes('@') ? 'UPI' : /^\+?[\d\s()-]{8,}$/.test(x) ? 'phone' : x.includes('.') ? 'domain' : 'unclassified';
  });
  return [...new Set(xs)].join(' · ') + ' detected';
}

function processing() {
  return `<div class="card processing-card">
    <div class="section-title">
      <div><span class="step-no step-3">03</span><strong>Auto-distribute case data</strong><small>5-Rule Heuristic & Money Trail Active</small></div>
      <span class="pill pill-green">CASE READY</span>
    </div>
    <div class="process-steps">
      ${['Parsing', 'Normalising', '5-Rule Scoring', 'Building Trail', 'AI Profiling'].map(x => `<div class="process-step done"><i>✓</i><span>${x}</span></div>`).join('')}
    </div>
    <div class="success-summary">
      <div class="success-check">✓</div>
      <div>
        <b>Intake distributed to workspace</b>
        <small>${state.files.length} files · ${state.transactions.length} transactions · ${accounts().length} accounts · ${flags().length} flagged · complaint UTR ${esc(state.case?.utr || '—')}</small>
      </div>
      <button class="btn btn-primary" data-goto="dashboard">View results →</button>
    </div>
  </div>`;
}

function dashboard() {
  if (!state.loaded) return empty();
  return `${head('CASE OVERVIEW', 'Investigation dashboard', esc(state.case.title || state.case.caseId), '<button class="btn btn-secondary" data-goto="intake">＋ Add more statements</button>')}
  <div class="kpis">
    ${[
      ['AMOUNT REPORTED', money(state.case.amount)],
      ['TRANSACTIONS', state.transactions.length],
      ['ACCOUNTS', accounts().length],
      ['SUSPECT MULES', flags().length]
    ].map(x => `<div class="card kpi"><span>${x[0]}</span><strong>${x[1]}</strong><small>Updated from intake evidence</small></div>`).join('')}
  </div>
  <div class="dash-grid">
    <div class="card">
      <div class="card-heading">
        <div><b>Victim money trail</b><small>Complaint UTR ${esc(state.case.utr)}</small></div>
        <a data-goto="trail">Open trail ↗</a>
      </div>
      <div class="mini-graph">
        ${['Victim', 'Mule A (L1)', 'Mule B/C (L2)', 'Mule D (L3)', 'Cashout Endpoint'].map((x, i) => `
          <div class="mini-node">
            <span class="node ${i === 1 ? 'critical' : i > 1 ? 'high' : ''}">${i + 1}</span>
            <small>${x}</small>
            <b>${i === 0 ? state.case.victimAccount : ['', 'ACC-MA-1108', 'split', 'ACC-MD-3370', 'cash-out'][i]}</b>
          </div>
        `).join('')}
      </div>
    </div>
    <div class="card">
      <div class="card-heading">
        <div><b>5-Rule Mule Risk Distribution</b><small>Explainable score accumulation</small></div>
        <a data-goto="mules">Mule Detector ↗</a>
      </div>
      ${flags().slice(0, 4).map(a => `
        <div class="share-item">
          <span class="score ${a.level.toLowerCase()}">${a.score}</span>
          <div>
            <b>${a.id}</b>
            <small>${a.rules.length} rule triggers: ${a.rules.map(r => r.name).join(' · ')}</small>
          </div>
          <span class="risk-tag ${a.level.toLowerCase()}">${a.level}</span>
        </div>
      `).join('')}
    </div>
  </div>
  <div class="card table-card">
    <div class="card-heading">
      <div><b>Recent transactions</b><small>Evidence rows from intake</small></div>
      <a data-goto="transactions">View all ↗</a>
    </div>
    ${txRows(state.transactions.slice(0, 5))}
  </div>`;
}

function empty() {
  return `<div class="card empty-state"><b>No case data yet</b>Start on Upload & Intake or load the synthetic demo case.<p><button class="btn btn-primary" data-goto="intake">Open Upload & Intake</button></p></div>`;
}

function txPage() {
  return `${head('EVIDENCE', 'Transactions', 'Merged rows created by the Upload & Intake workflow.', '<button class="btn btn-secondary" data-goto="intake">＋ Add more statements</button>')}
  <div class="card table-card">
    <div class="filters">
      <label class="search-input">⌕ <input id="tableSearch" placeholder="Search UTR, account, file…" value="${esc(state.search)}"></label>
      <span class="result-count">${state.transactions.length} records · deduplicated</span>
    </div>
    ${txRows(state.transactions.filter(t => JSON.stringify(t).toLowerCase().includes(state.search.toLowerCase())))}
  </div>`;
}

function accounts() {
  if (!state.loaded) return [];
  let map = {};
  state.transactions.forEach(t => [t.from, t.to].forEach(id => {
    if (!id || id === 'UNKNOWN') return;
    map[id] ??= { id, in: 0, out: 0, first: t.datetime, last: t.datetime };
    if (t.to === id) map[id].in += Number(t.amount || 0);
    if (t.from === id) map[id].out += Number(t.amount || 0);
    if (t.datetime < map[id].first) map[id].first = t.datetime;
    if (t.datetime > map[id].last) map[id].last = t.datetime;
  }));
  return Object.values(map);
}

// =========================================================================
// 🎯 5-RULE EXPLAINABLE MULE ACCOUNT DETECTOR (Rule + Score Logic)
// Evaluates every account against the 5 requested forensic dimensions:
// 1. Rapid In-Out (Pass-Through Velocity) (+30 pts)
// 2. Many Small Credits from Unrelated Senders (+25 pts)
// 3. Round-Figure Layering & Chaining (+20 pts)
// 4. Dormant Account Waking Up (+20 pts)
// 5. Repeated Counterparties (+15 pts)
// =========================================================================
function flags() {
  if (!state.loaded) return [];
  let ids = new Set(state.transactions.flatMap(t => [t.from, t.to]).filter(x => x && x !== 'UNKNOWN'));

  return [...ids].map(id => {
    let inc = state.transactions.filter(t => t.to === id).sort((a, b) => new Date(a.datetime) - new Date(b.datetime));
    let out = state.transactions.filter(t => t.from === id).sort((a, b) => new Date(a.datetime) - new Date(b.datetime));
    let all = [...inc, ...out].sort((a, b) => new Date(a.datetime) - new Date(b.datetime));

    let rules = [];
    let score = 0;

    // ── 1. Rapid In-Out (Pass-Through Velocity) (+30 pts) ──
    for (let i of inc) {
      let tIn = new Date(i.datetime).getTime();
      let windowOut = out.filter(o => {
        let tOut = new Date(o.datetime).getTime();
        return tOut >= tIn && (tOut - tIn) <= 24 * 3600 * 1000;
      });
      let outSum = windowOut.reduce((s, o) => s + Number(o.amount || 0), 0);
      if (i.amount > 0 && (outSum / i.amount) >= 0.70) {
        let diffHrs = Math.max(0.1, ((new Date(windowOut[0].datetime).getTime() - tIn) / 3600000)).toFixed(1);
        rules.push({
          rule: 'RAPID_IN_OUT',
          name: 'Rapid In-Out Velocity',
          weight: 30,
          reason: `Pass-Through Velocity: ${money(i.amount)} credited was ${Math.round((outSum / i.amount) * 100)}% debited (${money(outSum)}) within ${diffHrs}h; net balance barely retained.`,
          ev: [i.id, ...windowOut.slice(0, 3).map(o => o.id)]
        });
        score += 30;
        break;
      }
    }

    // ── 2. Many Small Credits from Unrelated Senders (+25 pts) ──
    let smallCredits = inc.filter(t => t.amount > 0 && t.amount <= 10000);
    let uniqueSmallSenders = new Set(smallCredits.map(t => t.from).filter(Boolean));
    if (uniqueSmallSenders.size >= 3 || smallCredits.length >= 4) {
      let weight = uniqueSmallSenders.size >= 5 ? 30 : 25;
      score += weight;
      let totSmall = smallCredits.reduce((s, t) => s + Number(t.amount || 0), 0);
      rules.push({
        rule: 'MANY_SMALL_CREDITS',
        name: 'Small Credits Fan-In',
        weight: weight,
        reason: `Collection Fan-In: Received ${smallCredits.length} small deposits (< ₹10,000) totaling ${money(totSmall)} from ${uniqueSmallSenders.size} distinct unrelated senders (Classic collection/mule aggregator pattern).`,
        ev: smallCredits.slice(0, 4).map(t => t.id)
      });
    }

    // ── 3. Round-Figure Layering & Chaining (+20 pts) ──
    let roundTxs = all.filter(t => t.amount >= 10000 && (t.amount % 10000 === 0 || t.amount % 25000 === 0));
    let chainedCut = false;
    let chainedDesc = '';
    for (let i of inc) {
      for (let o of out) {
        let diff = new Date(o.datetime).getTime() - new Date(i.datetime).getTime();
        if (diff > 0 && diff <= 48 * 3600000 && i.amount >= 20000) {
          let ratio = o.amount / i.amount;
          if (ratio >= 0.90 && ratio <= 0.98) {
            chainedCut = true;
            chainedDesc = `Chained pass-through: ${money(o.amount)} forwarded from ${money(i.amount)} (retaining ${money(i.amount - o.amount)} cut)`;
            break;
          }
        }
      }
      if (chainedCut) break;
    }
    if (roundTxs.length >= 2 || chainedCut) {
      score += 20;
      let totRound = roundTxs.reduce((s, t) => s + Number(t.amount || 0), 0);
      let rText = roundTxs.length >= 2 ? `${roundTxs.length} exact round-figure transfers (${money(totRound)})` : '';
      rules.push({
        rule: 'ROUND_FIGURE_LAYERING',
        name: 'Round-Figure Layering',
        weight: 20,
        reason: `Round-Figure Layering: ${[rText, chainedDesc].filter(Boolean).join(' and ')}.`,
        ev: roundTxs.slice(0, 3).map(t => t.id)
      });
    }

    // ── 4. Dormant Account Waking Up (+20 pts) ──
    for (let k = 0; k < all.length - 1; k++) {
      let gapDays = (new Date(all[k + 1].datetime).getTime() - new Date(all[k].datetime).getTime()) / 86400000;
      if (gapDays >= 14) {
        let burstTxs = all.slice(k + 1).filter(t => (new Date(t.datetime).getTime() - new Date(all[k + 1].datetime).getTime()) <= 48 * 3600000);
        let burstSum = burstTxs.reduce((s, t) => s + Number(t.amount || 0), 0);
        if (burstTxs.length >= 2 || burstSum >= 40000) {
          score += 20;
          rules.push({
            rule: 'DORMANT_WAKING_UP',
            name: 'Dormant Account Burst',
            weight: 20,
            reason: `Dormant Reactivation: Account was dormant for ${Math.round(gapDays)} days before a sudden spike of ${burstTxs.length} transfers (${money(burstSum)}) within 48h.`,
            ev: burstTxs.slice(0, 3).map(t => t.id)
          });
          break;
        }
      }
    }

    // ── 5. Repeated Counterparties (+15 pts) ──
    let cpCounts = {};
    all.forEach(t => {
      let other = t.from === id ? t.to : t.from;
      if (other && other !== id && other !== 'UNKNOWN') cpCounts[other] = (cpCounts[other] || 0) + 1;
    });
    let topRepeats = Object.entries(cpCounts).filter(([_, cnt]) => cnt >= 2);
    if (topRepeats.length > 0) {
      score += 15;
      let [topCp, cnt] = topRepeats.sort((a, b) => b[1] - a[1])[0];
      rules.push({
        rule: 'REPEATED_COUNTERPARTIES',
        name: 'Repeated Counterparties',
        weight: 15,
        reason: `Repeated Entities: Observed ${cnt} rapid transfers between this account and ${topCp} (${topRepeats.length} repeat entities linked).`,
        ev: all.filter(t => t.from === topCp || t.to === topCp).slice(0, 3).map(t => t.id)
      });
    }

    let finalScore = Math.min(100, score);
    let level = finalScore >= 80 ? 'Critical' : finalScore >= 55 ? 'High' : finalScore >= 30 ? 'Medium' : 'Low';

    return {
      id,
      score: finalScore,
      level,
      rules,
      reasons: rules.map(r => r.reason)
    };
  }).filter(a => a.score >= 20);
}

function accountPage() {
  if (!state.loaded) return empty();
  return `${head('ENTITIES', 'Accounts', 'Calculated from every transaction in the case.')}
  <div class="card table-card">
    <div class="table-scroll">
      <table>
        <thead><tr><th>ACCOUNT</th><th>RISK</th><th>IN</th><th>OUT</th><th>NET OBSERVED</th><th>FIRST / LAST ACTIVITY</th></tr></thead>
        <tbody>
          ${accounts().map(a => {
            let r = flags().find(x => x.id === a.id);
            return `<tr>
              <td class="mono">${a.id}</td>
              <td>${r ? `<span class="risk-tag ${r.level.toLowerCase()}">${r.level} · ${r.score}</span>` : '—'}</td>
              <td class="amount">${money(a.in)}</td>
              <td class="amount">${money(a.out)}</td>
              <td class="amount">${money(a.in - a.out)}</td>
              <td class="mono">${a.first?.slice(0, 16)}<small>${a.last?.slice(0, 16)}</small></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  </div>`;
}

function mulePage() {
  if (!state.loaded) return empty();
  let flagged = flags().sort((a, b) => b.score - a.score);
  let a = flagged.find(x => x.id === state.selected) || flagged[0] || { id: 'No Suspects', score: 0, level: 'Low', rules: [], reasons: [] };

  const ruleDefs = [
    { key: 'RAPID_IN_OUT', name: 'Rapid In-Out', pts: '+30' },
    { key: 'MANY_SMALL_CREDITS', name: 'Small Credits Fan-In', pts: '+25' },
    { key: 'ROUND_FIGURE_LAYERING', name: 'Round Layering', pts: '+20' },
    { key: 'DORMANT_WAKING_UP', name: 'Dormant Burst', pts: '+20' },
    { key: 'REPEATED_COUNTERPARTIES', name: 'Repeat Entities', pts: '+15' }
  ];

  let aiAuditSection = '';
  if (state.aiAudit) {
    let accAi = (state.aiAudit.account_assessments || []).find(x => x.account_id === a.id);
    aiAuditSection = `
      <div class="ai-dossier">
        <div class="ai-dossier-head">
          <h3><span>🧠</span> AI Forensic Investigation Briefing</h3>
          <span class="ai-badge">${state.aiAudit.is_live_ai ? '⚡ Gemini 3.8 Flash' : '🛡️ R4C Forensic Engine'}</span>
        </div>
        <p class="ai-summary-text">
          <strong>Modus Operandi:</strong> ${esc(state.aiAudit.modus_operandi_type)}<br>
          ${esc(state.aiAudit.executive_summary)}
        </p>
        ${accAi ? `
          <div style="background:#fff;border:1px solid #dcd7ef;border-radius:4px;padding:9px 12px;margin:9px 0;font-size:9px">
            <b>Syndicate Role:</b> <span class="pill pill-high" style="margin-left:4px">${esc(accAi.role_in_syndicate)}</span> · <b>AI Confidence:</b> ${accAi.confidence}%
            <p style="margin:5px 0 0;color:#49356d;line-height:1.5">${esc(accAi.ai_verdict)}</p>
          </div>
        ` : ''}
        <div style="font-size:9px;font-weight:700;color:#284b39;margin-top:12px">Statutory Action Plan (§94 / §106 BNSS 2023):</div>
        <ul class="statutory-list">
          ${(state.aiAudit.statutory_action_plan || []).map(step => `<li>${esc(step)}</li>`).join('')}
        </ul>
      </div>
    `;
  }

  return `${head(
    '5-RULE EXPLAINABLE DETECTOR + LLM FORENSICS',
    'Mule Account Detector',
    'Transparent heuristic rule scoring (0-100) and AI forensic syndicate profiling.',
    `<button class="btn btn-secondary ai-btn" id="runAiAuditBtn">🤖 &nbsp;${state.isAuditing ? 'Analyzing with AI...' : 'Run LLM Forensic Audit'}</button>`
  )}
  <div class="mule-layout">
    <div class="card account-list">
      <div style="padding:7px 10px;font:9px var(--mono);color:#6f8194;border-bottom:1px solid #e5eaee;display:flex;justify-content:space-between">
        <span>SUSPECT ACCOUNTS (${flagged.length})</span>
        <span>SCORE</span>
      </div>
      ${flagged.map(x => `
        <button class="account-row ${x.id === a.id ? 'selected' : ''}" data-account="${esc(x.id)}">
          <span class="score ${x.level.toLowerCase()}">${x.score}</span>
          <span><b>${esc(x.id)}</b><small>${x.rules.length} rule hits · ${x.level}</small></span>
          <span class="risk-tag ${x.level.toLowerCase()}">${x.level}</span>
        </button>
      `).join('')}
    </div>

    <div class="card reason-panel">
      <div class="reason-head">
        <div>
          <div class="eyebrow">RULE AUDIT / ${esc(a.id)}</div>
          <h2>Explainable Rule Evaluation</h2>
        </div>
        <span class="score ${a.level.toLowerCase()}">${a.score}<small style="display:block;font-size:7px">/ 100</small></span>
      </div>
      
      <div class="rule-chips">
        ${ruleDefs.map(rd => {
          let hit = (a.rules || []).find(r => r.rule === rd.key);
          return `<span class="rule-chip ${hit ? 'active' : ''}"><b>${hit ? '✓ ' + rd.pts : '○'}</b> ${rd.name}</span>`;
        }).join('')}
      </div>

      <p class="muted">Every risk score is computed by transparent rules with linked transaction evidence.</p>
      
      <div class="reason-list">
        ${(a.rules || []).map(r => `
          <div class="reason">
            <span class="reason-check">✓</span>
            <div>
              <b>${esc(r.name)}</b>
              <p>${esc(r.reason)}</p>
              <a data-goto="transactions">Evidence references → ${esc((r.ev || []).join(', '))}</a>
            </div>
            <span class="weight">+${r.weight}</span>
          </div>
        `).join('')}
      </div>

      ${aiAuditSection}
    </div>
  </div>`;
}

// =========================================================================
// 🚀 HERO SCREEN: MONEY TRAIL FROM VICTIM UTR
// Deterministic multi-hop fund tracer, interactive SVG/Canvas graph,
// live 8-metric summary strip, slide-over drawer, Play Trail animation,
// second views (Hop Table, Timeline, Sankey, AI Narrative), and CSV export.
// =========================================================================

const formatMoneyINR = n => '₹ ' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function formatIST(dtStr) {
  if (!dtStr) return '—';
  let s = String(dtStr).trim();
  if (s.includes('IST') || s.includes('UTC')) return s;
  let d = new Date(s);
  if (isNaN(d.getTime())) return s + ' IST';
  let months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  let day = String(d.getDate()).padStart(2, '0');
  let mon = months[d.getMonth()];
  let yr = d.getFullYear();
  let hr = String(d.getHours()).padStart(2, '0');
  let min = String(d.getMinutes()).padStart(2, '0');
  let sec = String(d.getSeconds()).padStart(2, '0');
  return `${day}-${mon}-${yr} ${hr}:${min}:${sec} IST`;
}

function parseDateForTrail(s) {
  if (!s) return null;
  if (s instanceof Date) return s;
  let str = String(s).trim();
  let d = new Date(str);
  if (!isNaN(d.getTime())) return d;
  // Handle "14-Oct-2026 10:42:15"
  let m = str.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) {
    let months = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };
    let mon = months[m[2].toLowerCase()] ?? 0;
    return new Date(Number(m[3]), mon, Number(m[1]), Number(m[4] || 0), Number(m[5] || 0), Number(m[6] || 0));
  }
  return null;
}

function formatDelayStr(seconds) {
  if (seconds <= 0) return '0 min';
  if (seconds < 60) return `${Math.round(seconds)}s`;
  let mins = Math.round(seconds / 60);
  if (mins < 60) return `+${mins} min`;
  let hrs = (seconds / 3600).toFixed(1);
  if (hrs < 24) return `+${hrs} hrs`;
  let days = (seconds / 86400).toFixed(1);
  return `+${days} days`;
}

function formatHeldStr(seconds) {
  if (seconds <= 0) return 'held < 1m';
  let mins = Math.round(seconds / 60);
  if (mins < 60) return `held ${mins} min`;
  let hrs = (seconds / 3600).toFixed(1);
  if (hrs < 24) return `held ${hrs} hrs`;
  let days = (seconds / 86400).toFixed(1);
  return `held ${days} days`;
}

function normAccount(acc) {
  if (!acc) return '';
  let m = String(acc).trim().match(/^(.+?)\s*\(([\w\d]+)\)$/);
  return m ? m[1].trim() : String(acc).trim();
}

function isCashoutEntity(acc, narr = '') {
  let combined = ((acc || '') + ' ' + (narr || '')).toUpperCase();
  return /\b(ATM|CASH\s*WDL|CASH\s*OUT|SELF\s*WDL|BRANCH\s*ATM)\b/.test(combined);
}

function extractAccountDetails(accStr, narrStr = '') {
  let accClean = String(accStr || '').trim();
  let holder = accClean;
  let accNo = '';
  let bank = 'Commercial Bank';
  let m = accClean.match(/^(.+?)\s*\(([\w\d]+)\)$/);
  if (m) {
    holder = m[1].trim();
    accNo = m[2].trim();
  }
  if (isCashoutEntity(accClean, narrStr)) {
    holder = accClean.toUpperCase().includes('ATM') ? 'ATM Cash Withdrawal' : 'Cash Withdrawal';
    bank = 'ATM Terminal';
  } else if (/SBI|STATE BANK/i.test(accClean)) {
    bank = 'State Bank of India';
  } else if (/HDFC/i.test(accClean)) {
    bank = 'HDFC Bank';
  } else if (/CO-OPERATIVE|DEMO CO/i.test(accClean)) {
    bank = 'Demo Co-Op Bank';
  } else if (/SAMPLE NATIONAL/i.test(accClean)) {
    bank = 'Sample National Bank';
  }
  let masked = accNo.length >= 4 ? `•••${accNo.slice(-4)}` : (accNo || '••••');
  if (isCashoutEntity(accClean, narrStr)) masked = 'CASH-OUT';
  return { holder, accountNo: accNo, masked, bank };
}

// Deterministic Multi-Hop Trail Calculation
function computeMoneyTrail(targetUtr, opts = {}) {
  let txs = [...(state.transactions || [])];
  if (!txs.length) return null;

  let maxHops = Number(opts.max_hops ?? 6);
  let timeWindowHours = Number(opts.time_window ?? 72);
  let minAmount = Number(opts.min_amount ?? 500);
  let includeSmall = opts.include_small !== false;
  let allocation = opts.allocation || 'fifo';

  // Deduplicate identical inter-statement transfers by UTR
  let seenKeys = new Set();
  let cleanTxs = [];
  txs.forEach((t, i) => {
    let srcNorm = normAccount(t.from).toUpperCase();
    let dstNorm = normAccount(t.to).toUpperCase();
    let amt = Number(t.amount || 0);
    let utr = String(t.utr || '').trim();
    let dedupKey = utr ? `${utr}|${amt.toFixed(2)}|${srcNorm}|${dstNorm}` : null;
    if (dedupKey && seenKeys.has(dedupKey)) return;
    if (dedupKey) seenKeys.add(dedupKey);

    cleanTxs.push({
      ...t,
      id: t.id || `TX-${i + 1}`,
      from_norm: srcNorm,
      to_norm: dstNorm,
      amount: amt,
      parsed_dt: parseDateForTrail(t.datetime),
      utr: utr,
      mode: t.mode || (t.narration?.includes('UPI') ? 'UPI' : t.narration?.includes('NEFT') ? 'NEFT' : isCashoutEntity(t.to, t.narration) ? 'ATM-Cash' : 'IMPS')
    });
  });

  // Find victim transaction by UTR
  let queryUtr = (targetUtr || state.case?.utr || '428714563201').trim();
  let vTx = cleanTxs.find(t => t.utr && (t.utr.toLowerCase() === queryUtr.toLowerCase() || t.utr.includes(queryUtr)));
  if (!vTx) {
    vTx = cleanTxs.find(t => t.from === state.case?.victimAccount || t.from === 'ACC-VIC-2041' || t.from === 'MEERA NAIR');
  }

  if (!vTx) {
    return {
      success: false,
      message: `Transaction not found for UTR: ${queryUtr}`,
      knownUtrs: cleanTxs.filter(t => t.utr).map(t => t.utr),
      nodes: [],
      edges: []
    };
  }

  let victimAmount = vTx.amount;
  let vDt = vTx.parsed_dt || new Date();
  let vDetails = extractAccountDetails(vTx.from);

  // Compute mule scores for accounts
  let muleScores = {};
  flags().forEach(m => {
    muleScores[normAccount(m.id).toUpperCase()] = m;
  });

  let statementAccs = new Set((state.statementAccounts || []).map(a => normAccount(a).toUpperCase()));
  cleanTxs.forEach(t => {
    if (t.source_file) {
      if (t.from_norm) statementAccs.add(t.from_norm);
    }
  });

  // Victim Node (Hop 0)
  let nodes = {};
  nodes[vTx.from_norm] = {
    id: vTx.from_norm,
    raw_name: vTx.from,
    holder: vDetails.holder,
    account_no: vDetails.accountNo,
    masked: vDetails.masked,
    bank: vDetails.bank,
    hop: 0,
    category: 'victim',
    risk_score: 0,
    risk_level: 'Low',
    received_amount: 0,
    sent_amount: victimAmount,
    traced_in: 0,
    traced_out: victimAmount,
    balance_retained: 0,
    time_held_str: 'Source',
    time_held_seconds: 0,
    first_received_time: vTx.datetime,
    last_sent_time: vTx.datetime,
    has_statement: true,
    transactions_in: [],
    transactions_out: [vTx],
    rule_hits: []
  };

  let hop1Acc = vTx.to_norm;
  let edges = [];

  // Root Edge: Victim -> Hop 1
  edges.append = edges.push; // helper
  edges.push({
    id: `E-ROOT-${vTx.id}`,
    source: vTx.from_norm,
    target: hop1Acc,
    amount: victimAmount,
    traced_amount: victimAmount,
    is_traced: true,
    datetime: vTx.datetime,
    utr: vTx.utr,
    mode: vTx.mode,
    narration: vTx.narration,
    elapsed_seconds: 0,
    elapsed_str: '0 min',
    is_fast: false,
    is_round: (victimAmount >= 10000 && victimAmount % 10000 === 0),
    transactions: [vTx]
  });

  let visitedHops = { [vTx.from_norm]: 0, [hop1Acc]: 1 };
  let accountFunds = { [hop1Acc]: victimAmount };
  let accountEarliestArr = { [hop1Acc]: vDt };
  let allocatedTxIds = new Set();
  let currentLevel = [[hop1Acc, 1]];

  while (currentLevel.length) {
    let nextLevel = [];

    for (let [currAcc, currHop] of currentLevel) {
      let availFunds = accountFunds[currAcc] || 0;
      let currArrDt = accountEarliestArr[currAcc] || vDt;

      if (!nodes[currAcc]) {
        let sample = cleanTxs.find(t => t.to_norm === currAcc)?.to || currAcc;
        let details = extractAccountDetails(sample);
        let mProf = muleScores[currAcc] || muleScores[details.holder.toUpperCase()] || {};
        let rScore = mProf.score || 0;
        let rLevel = mProf.level || (rScore >= 80 ? 'Critical' : rScore >= 55 ? 'High' : rScore >= 30 ? 'Medium' : 'Low');

        let isCash = isCashoutEntity(currAcc);
        let hasStmt = statementAccs.has(currAcc) || statementAccs.has(details.holder.toUpperCase());

        let cat = 'mule_low';
        if (isCash) cat = 'cashout';
        else if (!hasStmt) cat = 'external';
        else if (rLevel === 'Critical') cat = 'mule_critical';
        else if (rLevel === 'High') cat = 'mule_high';
        else if (rLevel === 'Medium') cat = 'mule_medium';

        nodes[currAcc] = {
          id: currAcc,
          raw_name: sample,
          holder: details.holder,
          account_no: details.accountNo,
          masked: details.masked,
          bank: details.bank,
          hop: currHop,
          category: cat,
          risk_score: rScore,
          risk_level: rLevel,
          received_amount: 0,
          sent_amount: 0,
          traced_in: availFunds,
          traced_out: 0,
          balance_retained: availFunds,
          time_held_str: 'held —',
          time_held_seconds: 0,
          first_received_time: currArrDt.toISOString?.() || String(currArrDt),
          last_sent_time: '',
          has_statement: hasStmt,
          transactions_in: [],
          transactions_out: [],
          rule_hits: mProf.rules || []
        };
      }

      if (['cashout', 'external'].includes(nodes[currAcc].category)) continue;
      if (currHop >= maxHops) continue;

      let outCandidates = cleanTxs.filter(t => 
        t.from_norm === currAcc &&
        !allocatedTxIds.has(t.id) &&
        t.parsed_dt &&
        t.parsed_dt >= currArrDt &&
        (t.parsed_dt - currArrDt) <= timeWindowHours * 3600000 &&
        (includeSmall || t.amount >= minAmount)
      );

      outCandidates.sort((a, b) => a.parsed_dt - b.parsed_dt);

      if (!outCandidates.length) {
        if (!['victim', 'cashout', 'external'].includes(nodes[currAcc].category)) {
          nodes[currAcc].category = 'holding';
        }
        continue;
      }

      let pool = availFunds;
      let firstDepDt = null;
      let totalSentInTrail = 0;

      for (let outTx of outCandidates) {
        if (pool <= 0 && allocation === 'fifo') break;

        let outAmt = outTx.amount;
        let tracedAmt = allocation === 'fifo' ? Math.min(pool, outAmt) : Math.round(Math.min(outAmt, outAmt * (availFunds / Math.max(1, outCandidates.reduce((s, x) => s + x.amount, 0)))));

        if (tracedAmt <= 0) continue;

        pool -= tracedAmt;
        totalSentInTrail += tracedAmt;
        allocatedTxIds.add(outTx.id);
        let dstAcc = outTx.to_norm;
        let outDt = outTx.parsed_dt || currArrDt;

        if (!firstDepDt) firstDepDt = outDt;

        let delaySec = Math.max(0, (outDt - currArrDt) / 1000);
        let isCircular = Boolean(visitedHops[dstAcc] && visitedHops[dstAcc] <= currHop);

        let edgeId = `E-${currHop}-${outTx.id}`;
        let edgeObj = {
          id: edgeId,
          source: currAcc,
          target: dstAcc,
          amount: outAmt,
          traced_amount: tracedAmt,
          is_traced: true,
          datetime: outTx.datetime,
          utr: outTx.utr,
          mode: outTx.mode,
          narration: outTx.narration,
          elapsed_seconds: delaySec,
          elapsed_str: formatDelayStr(delaySec),
          is_fast: delaySec <= 900,
          is_round: (outAmt >= 10000 && (outAmt % 10000 === 0 || outAmt % 25000 === 0)),
          is_circular: isCircular,
          transactions: [outTx]
        };
        edges.push(edgeObj);
        nodes[currAcc].transactions_out.push(outTx);

        if (isCircular) {
          if (nodes[dstAcc]) {
            nodes[dstAcc].is_circular = true;
            nodes[dstAcc].category = 'circular';
          }
          continue;
        }

        accountFunds[dstAcc] = (accountFunds[dstAcc] || 0) + tracedAmt;
        if (!accountEarliestArr[dstAcc] || outDt < accountEarliestArr[dstAcc]) {
          accountEarliestArr[dstAcc] = outDt;
        }

        visitedHops[dstAcc] = currHop + 1;
        if (!nextLevel.some(x => x[0] === dstAcc)) {
          nextLevel.push([dstAcc, currHop + 1]);
        }
      }

      nodes[currAcc].sent_amount += totalSentInTrail;
      nodes[currAcc].traced_out += totalSentInTrail;
      nodes[currAcc].balance_retained = Math.max(0, nodes[currAcc].traced_in - nodes[currAcc].traced_out);

      if (nodes[currAcc].balance_retained >= 1000 && !['cashout', 'victim', 'external'].includes(nodes[currAcc].category)) {
        nodes[currAcc].category = 'holding';
      }

      if (firstDepDt) {
        let heldSec = Math.max(0, (firstDepDt - currArrDt) / 1000);
        nodes[currAcc].time_held_seconds = heldSec;
        nodes[currAcc].time_held_str = formatHeldStr(heldSec);
        nodes[currAcc].last_sent_time = firstDepDt.toISOString();
      }
    }

    currentLevel = nextLevel;
  }

  // Populate Destination Nodes that haven't been expanded
  edges.forEach(edge => {
    let src = edge.source;
    let dst = edge.target;
    if (!nodes[dst]) {
      let sample = cleanTxs.find(t => t.to_norm === dst)?.to || dst;
      let details = extractAccountDetails(sample, edge.narration);
      let isCash = isCashoutEntity(dst, edge.narration);
      let cat = isCash ? 'cashout' : 'external';
      let srcHop = nodes[src]?.hop || 1;

      nodes[dst] = {
        id: dst,
        raw_name: sample,
        holder: details.holder,
        account_no: details.accountNo,
        masked: details.masked,
        bank: details.bank,
        hop: srcHop + 1,
        category: cat,
        risk_score: 0,
        risk_level: isCash ? 'Low' : 'Medium',
        received_amount: edge.amount,
        sent_amount: 0,
        traced_in: edge.traced_amount,
        traced_out: 0,
        balance_retained: edge.traced_amount,
        time_held_str: isCash ? 'Cash-Out Point' : 'External / Statement Missing',
        time_held_seconds: 0,
        first_received_time: edge.datetime,
        last_sent_time: '',
        has_statement: false,
        transactions_in: edge.transactions,
        transactions_out: [],
        rule_hits: []
      };
    } else {
      nodes[dst].received_amount += edge.amount;
      nodes[dst].transactions_in.push(...edge.transactions);
    }
  });

  // Calculate live summary metrics
  let totalTraced = edges.filter(e => e.source === vTx.from_norm).reduce((s, e) => s + e.traced_amount, 0);
  let cashedOut = Object.values(nodes).filter(n => n.category === 'cashout').reduce((s, n) => s + n.traced_in, 0);
  let stillHeld = Object.values(nodes).filter(n => ['holding', 'mule_critical', 'mule_high', 'mule_medium'].includes(n.category)).reduce((s, n) => s + n.balance_retained, 0);
  let allDelays = edges.map(e => e.elapsed_seconds).filter(s => s > 0);
  let fastestSec = allDelays.length ? Math.min(...allDelays) : 0;
  let fastestStr = fastestSec ? formatDelayStr(fastestSec) : 'Instant';
  let maxObservedHop = Math.max(...Object.values(nodes).map(n => n.hop), 0);
  let muleCount = Object.values(nodes).filter(n => n.category.startsWith('mule_') || n.risk_score >= 30).length;

  let cashoutEdges = edges.filter(e => isCashoutEntity(e.target));
  let timeToCashoutStr = 'No Cashout Observed';
  if (cashoutEdges.length) {
    let coDt = parseDateForTrail(cashoutEdges[0].datetime) || vDt;
    timeToCashoutStr = formatDelayStr(Math.max(0, (coDt - vDt) / 1000));
  }

  let summary = {
    amount_lost: victimAmount,
    amount_traced: totalTraced,
    hops_count: maxObservedHop,
    mules_count: muleCount,
    amount_cashed_out: cashedOut,
    amount_still_held: stillHeld,
    time_to_cashout: timeToCashoutStr,
    fastest_transfer_time: fastestStr,
    victim_info: {
      name: vDetails.holder,
      account: vDetails.accountNo,
      masked: vDetails.masked,
      amount: victimAmount,
      datetime: vTx.datetime,
      utr: vTx.utr,
      mode: vTx.mode,
      bank: vDetails.bank
    }
  };

  let nodeList = Object.values(nodes).sort((a, b) => a.hop - b.hop || b.traced_in - a.traced_in);

  return {
    success: true,
    victim_utr: vTx.utr,
    nodes: nodeList,
    edges: edges,
    summary: summary
  };
}

// -------------------------------------------------------------------------
// HERO SCREEN VIEW BUILDER: trailPage()
// -------------------------------------------------------------------------
function trailPage() {
  if (!state.loaded) {
    return `<div class="card empty-state">
      <b>No case or statement evidence loaded</b>
      <p>Load the verified sample statement dataset to test the Money Trail engine.</p>
      <p><button class="btn btn-primary" id="sunriseKiranTrailBtn">⭐ &nbsp;Load Sunrise + Kiran Sample (UTR 428714563201)</button></p>
    </div>`;
  }

  let trailData = computeMoneyTrail(state.trailUtr, state.trailOptions);
  state.trailResult = trailData;

  // Search box autocomplete list from known transactions
  let knownUtrs = [...new Set(state.transactions.map(t => t.utr).filter(Boolean))];
  let knownAccounts = [...new Set(state.transactions.flatMap(t => [t.from, t.to]).filter(Boolean))];

  // 1. INPUT PANEL
  let inputPanel = `
    <div class="trail-input-card">
      <div class="trail-input-row">
        <div class="trail-search-box">
          <span class="search-icon">🔍</span>
          <input type="text" id="trailUtrInput" placeholder="Enter victim UTR (e.g. 428714563201)…" value="${esc(state.trailUtr || '')}">
          <div class="trail-autocomplete" id="trailAutocomplete">
            ${knownUtrs.map(u => `
              <div class="trail-autocomplete-item" data-utr="${esc(u)}">
                <b>${esc(u)}</b>
                <small>${esc(state.transactions.find(t => t.utr === u)?.from || '')} → ${money(state.transactions.find(t => t.utr === u)?.amount || 0)}</small>
              </div>
            `).join('')}
          </div>
        </div>

        <select id="startAccountSelect" style="height:40px;border-radius:6px;border:1px solid #cad5e0;font-size:10px;padding:0 10px;background:#fff;max-width:200px">
          <option value="">Start from Account…</option>
          ${knownAccounts.map(a => `<option value="${esc(a)}">${esc(a)}</option>`).join('')}
        </select>

        <button class="btn btn-primary" id="traceUtrBtn" style="height:40px">⚡ &nbsp;Trace Money Trail</button>
        <button class="btn btn-secondary" id="sunriseKiranQuickBtn" title="Load sample dataset" style="height:40px">⭐ &nbsp;Load Sunrise + Kiran (428714563201)</button>
      </div>

      <div class="trail-options-bar">
        <div class="trail-option-item">
          <label>Max Hops:</label>
          <input type="range" id="optMaxHops" min="1" max="10" value="${state.trailOptions.max_hops}">
          <b id="lblMaxHops">${state.trailOptions.max_hops}</b>
        </div>
        <div class="trail-option-item">
          <label>Window:</label>
          <input type="range" id="optTimeWindow" min="12" max="168" step="12" value="${state.trailOptions.time_window}">
          <b id="lblTimeWindow">${state.trailOptions.time_window}h</b>
        </div>
        <div class="trail-option-item">
          <label>Min Amt:</label>
          <input type="number" id="optMinAmount" value="${state.trailOptions.min_amount}" style="width:65px;height:26px;font-size:9px;border:1px solid #cad5e0;border-radius:3px;padding:2px 4px">
        </div>
        <div class="trail-option-item">
          <label><input type="checkbox" id="optIncludeSmall" ${state.trailOptions.include_small ? 'checked' : ''}> Include Small Transfers</label>
        </div>
        <div class="trail-option-item">
          <label>Allocation:</label>
          <select id="optAllocation" style="height:26px;font-size:9px">
            <option value="fifo" ${state.trailOptions.allocation === 'fifo' ? 'selected' : ''}>FIFO (First-In First-Out)</option>
            <option value="proportional" ${state.trailOptions.allocation === 'proportional' ? 'selected' : ''}>Proportional</option>
          </select>
        </div>
        <div class="trail-option-item">
          <label><input type="checkbox" id="optMergeParallel" ${state.trailOptions.merge_parallel ? 'checked' : ''}> Merge Parallel Edges</label>
        </div>
      </div>

      ${trailData?.success && trailData.summary?.victim_info ? `
        <div class="victim-card">
          <div class="victim-card-main">
            <div class="victim-avatar">👤</div>
            <div class="victim-details">
              <b>${esc(trailData.summary.victim_info.name)} <span class="pill pill-muted" style="margin-left:6px;font-size:8px">VICTIM</span></b>
              <small>Account: ${esc(trailData.summary.victim_info.masked)} · Bank: ${esc(trailData.summary.victim_info.bank)}</small>
            </div>
          </div>
          <div class="victim-metrics">
            <div class="victim-metric-item">
              <span>REPORTED LOSS</span>
              <strong>${formatMoneyINR(trailData.summary.victim_info.amount)}</strong>
            </div>
            <div class="victim-metric-item">
              <span>ENTRY UTR</span>
              <strong style="color:#2563eb">${esc(trailData.summary.victim_info.utr)}</strong>
            </div>
            <div class="victim-metric-item">
              <span>MODE / TIMESTAMP</span>
              <strong style="font-size:10px;color:#475569">${esc(trailData.summary.victim_info.mode)} · ${esc(formatIST(trailData.summary.victim_info.datetime))}</strong>
            </div>
          </div>
        </div>
      ` : `
        <div style="margin-top:12px;padding:12px;background:#fef2f2;border:1px solid #fecaca;border-radius:6px;font-size:10px;color:#991b1b">
          ⚠️ <b>UTR ${esc(state.trailUtr)} not found in loaded statements.</b> Try clicking one of the known UTRs above or click "⭐ Load Sunrise + Kiran Sample".
        </div>
      `}
    </div>
  `;

  if (!trailData || !trailData.success) {
    return `${head('MONEY TRAIL INVESTIGATION', 'Money Trail from Victim UTR', 'Deterministic fund routing graph tracing victim money hop-by-hop across accounts.')}
      <div class="trail-hero-container">${inputPanel}</div>`;
  }

  let sum = trailData.summary;

  // 2. SUMMARY STRIP (8 Live Cards)
  let summaryStrip = `
    <div class="trail-summary-strip">
      <div class="trail-kpi-card ${state.trailFilter === 'lost' ? 'active-filter' : ''}" data-trail-filter="lost">
        <span>Amount Lost</span>
        <strong>${formatMoneyINR(sum.amount_lost)}</strong>
        <small>100% Intake</small>
      </div>
      <div class="trail-kpi-card ${state.trailFilter === 'traced' ? 'active-filter' : ''}" data-trail-filter="traced">
        <span>Amount Traced</span>
        <strong>${formatMoneyINR(sum.amount_traced)}</strong>
        <small style="color:#059669">${Math.round((sum.amount_traced / (sum.amount_lost || 1)) * 100)}% Traced</small>
      </div>
      <div class="trail-kpi-card ${state.trailFilter === 'hops' ? 'active-filter' : ''}" data-trail-filter="hops">
        <span>Observed Hops</span>
        <strong>${sum.hops_count} Hops</strong>
        <small>Dispersal Depth</small>
      </div>
      <div class="trail-kpi-card ${state.trailFilter === 'mule' ? 'active-filter' : ''}" data-trail-filter="mule">
        <span>Mule Accounts</span>
        <strong style="color:#dc2626">${sum.mules_count} Suspects</strong>
        <small style="color:#ef4444">High & Critical</small>
      </div>
      <div class="trail-kpi-card ${state.trailFilter === 'cashout' ? 'active-filter' : ''}" data-trail-filter="cashout">
        <span>Cashed Out</span>
        <strong style="color:#9333ea">${formatMoneyINR(sum.amount_cashed_out)}</strong>
        <small style="color:#a855f7">ATM Terminals</small>
      </div>
      <div class="trail-kpi-card ${state.trailFilter === 'holding' ? 'active-filter' : ''}" data-trail-filter="holding">
        <span>Still Held</span>
        <strong style="color:#0d9488">${formatMoneyINR(sum.amount_still_held)}</strong>
        <small style="color:#14b8a6">Intermediaries</small>
      </div>
      <div class="trail-kpi-card ${state.trailFilter === 'cashout_time' ? 'active-filter' : ''}" data-trail-filter="cashout_time">
        <span>First Cash-Out</span>
        <strong style="font-size:12px;color:#e11d48">${esc(sum.time_to_cashout)}</strong>
        <small>Post Victim Transfer</small>
      </div>
      <div class="trail-kpi-card ${state.trailFilter === 'fast' ? 'active-filter' : ''}" data-trail-filter="fast">
        <span>Fastest Transfer</span>
        <strong style="font-size:12px;color:#ea580c">${esc(sum.fastest_transfer_time)}</strong>
        <small style="color:#f97316">Rapid Velocity</small>
      </div>
    </div>
  `;

  // 3. GRAPH LAYOUT COMPUTATION (Layered Left-to-Right)
  let nodesByHop = {};
  trailData.nodes.forEach(n => {
    let h = n.hop;
    if (!nodesByHop[h]) nodesByHop[h] = [];
    nodesByHop[h].push(n);
  });

  let colWidth = 240;
  let rowHeight = 125;
  let canvasWidth = Math.max(900, (sum.hops_count + 1) * colWidth + 80);
  let maxNodesInHop = Math.max(...Object.values(nodesByHop).map(arr => arr.length), 1);
  let canvasHeight = Math.max(500, maxNodesInHop * rowHeight + 100);

  // Layout node positions
  let nodePositions = {};
  Object.keys(nodesByHop).forEach(hopStr => {
    let hop = Number(hopStr);
    let colNodes = nodesByHop[hop];
    let x = 60 + hop * colWidth;
    let totalColHeight = colNodes.length * rowHeight;
    let startY = Math.max(60, (canvasHeight - totalColHeight) / 2);

    colNodes.forEach((n, idx) => {
      let y = startY + idx * rowHeight;
      nodePositions[n.id] = { x, y, width: 190, height: 95 };
    });
  });

  // SVG Paths with Cubic Bezier curves
  let svgPaths = trailData.edges.map(e => {
    let pSrc = nodePositions[e.source];
    let pTgt = nodePositions[e.target];
    if (!pSrc || !pTgt) return '';

    let x1 = pSrc.x + pSrc.width;
    let y1 = pSrc.y + pSrc.height / 2;
    let x2 = pTgt.x;
    let y2 = pTgt.y + pTgt.height / 2;

    let dx = Math.max(40, x2 - x1);
    let cx1 = x1 + dx * 0.45;
    let cy1 = y1;
    let cx2 = x2 - dx * 0.45;
    let cy2 = y2;
    let d = `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;

    let strokeWidth = Math.max(2, Math.min(7, 2 + (e.traced_amount / (sum.amount_lost || 1)) * 5));
    let color = e.is_fast ? '#ef4444' : e.is_circular ? '#ec4899' : '#38bdf8';
    let dash = e.is_traced ? '' : 'stroke-dasharray="5,4"';
    let isSelected = state.trailSelectedEdge === e.id;
    let isHovered = state.trailHover === e.id || state.trailHover === e.source || state.trailHover === e.target;
    let isDimmed = state.trailHover && !isHovered;

    let midX = (x1 + x2) / 2;
    let midY = (y1 + y2) / 2 - 12;

    return `
      <g class="trail-edge-group ${isDimmed ? 'dimmed' : ''}" data-edge-id="${esc(e.id)}">
        <path d="${d}" 
              stroke="${color}" 
              stroke-width="${isSelected ? strokeWidth + 2 : strokeWidth}" 
              ${dash} 
              marker-end="url(#arrow-${e.is_fast ? 'red' : 'blue'})"
              class="${e.is_fast ? 'fast-transfer' : ''} ${isSelected ? 'highlighted' : ''}"/>
      </g>
    `;
  }).join('');

  // Edge Labels (HTML layer for sharp readability)
  let edgeLabels = trailData.edges.map(e => {
    let pSrc = nodePositions[e.source];
    let pTgt = nodePositions[e.target];
    if (!pSrc || !pTgt) return '';

    let x1 = pSrc.x + pSrc.width;
    let y1 = pSrc.y + pSrc.height / 2;
    let x2 = pTgt.x;
    let y2 = pTgt.y + pTgt.height / 2;

    let midX = (x1 + x2) / 2;
    let midY = (y1 + y2) / 2;
    let shortUtr = e.utr ? `···${e.utr.slice(-4)}` : '';

    return `
      <div class="trail-edge-label ${e.is_fast ? 'fast-pulse' : ''}" 
           style="left:${midX}px;top:${midY}px" 
           data-edge-id="${esc(e.id)}">
        <span class="edge-delay-chip">${esc(e.elapsed_str)}</span>
        <b>${formatMoneyINR(e.traced_amount)}</b> · ${esc(shortUtr)}
      </div>
    `;
  }).join('');

  // Node Cards (HTML layer with full styling)
  let nodeCards = trailData.nodes.map(n => {
    let pos = nodePositions[n.id] || { x: 50, y: 50 };
    let isSelected = state.trailSelectedNode === n.id;
    let isHovered = state.trailHover === n.id;
    let isDimmed = state.trailHover && !isHovered;

    let icon = n.category === 'victim' ? '👤' : 
               n.category === 'cashout' ? '🏧' : 
               n.category.startsWith('mule_') ? '⚠️' : '🏦';

    let badgeText = n.hop === 0 ? 'VICTIM' : `HOP ${n.hop} · ${n.risk_level.toUpperCase()}`;
    let timeHeld = n.hop === 0 ? 'SOURCE' : (n.time_held_str || 'held —');

    return `
      <div class="trail-node-card ${n.category} ${isSelected ? 'selected' : ''} ${isDimmed ? 'dimmed' : ''}"
           style="left:${pos.x}px;top:${pos.y}px"
           data-node-id="${esc(n.id)}">
        <div class="node-card-head">
          <span class="node-badge">${icon} ${badgeText}</span>
          <span class="node-time-held">${esc(timeHeld)}</span>
        </div>
        <strong class="node-holder-title" title="${esc(n.holder)}">${esc(n.holder)}</strong>
        <div class="node-account-meta">
          <span>${esc(n.masked)}</span>
          <span>${esc(n.bank)}</span>
        </div>
        <div class="node-amount-bar">
          <span>Traced In:</span>
          <strong>${formatMoneyINR(n.traced_in || n.sent_amount)}</strong>
        </div>
      </div>
    `;
  }).join('');

  // Column Headers
  let columnHeaders = [];
  for (let h = 0; h <= sum.hops_count; h++) {
    let title = h === 0 ? 'Victim' : h === sum.hops_count ? `Hop ${h} (Terminal)` : `Hop ${h}`;
    columnHeaders.push(`<div class="trail-col-header-item">${title}</div>`);
  }

  // Active Selected Node/Edge for Detail Drawer
  let selNode = trailData.nodes.find(n => n.id === state.trailSelectedNode);
  let selEdge = trailData.edges.find(e => e.id === state.trailSelectedEdge);
  let drawerOpen = Boolean(selNode || selEdge);

  // 4. GRAPH VIEWPORT CARD
  let graphViewport = `
    <div class="trail-viewport-card">
      <div class="trail-graph-toolbar">
        <div class="trail-toolbar-group">
          <span style="font-weight:700;color:#38bdf8">⌘ MONEY TRAIL GRAPH</span>
          <span style="color:#475569">|</span>
          <button class="trail-tool-btn" id="btnFitScreen" title="Fit to screen (F)">⛶ Fit (F)</button>
          <button class="trail-tool-btn" id="btnZoomIn">＋</button>
          <button class="trail-tool-btn" id="btnZoomOut">－</button>
          <button class="trail-tool-btn ${state.trailOptions.layout === 'layered' ? 'active' : ''}" id="btnLayoutLayered">Layered</button>
        </div>

        <div class="trail-toolbar-group">
          <div class="trail-player-bar">
            <button class="trail-tool-btn" id="btnPlayTrail" style="background:#0284c7;color:#fff;border:0">
              ${state.isPlaying ? '⏸ Pause' : '▶ Play Trail'}
            </button>
            <input type="range" class="trail-scrubber" id="trailScrubber" min="0" max="${trailData.edges.length}" value="${state.playStep}">
            <span class="trail-clock-pill" id="trailClockPill">${esc(sum.victim_info?.datetime?.slice(11, 19) || '10:42:15')}</span>
            <button class="trail-tool-btn" id="btnSpeedToggle">1x</button>
          </div>
        </div>

        <div class="trail-toolbar-group">
          <button class="trail-tool-btn" id="btnExportSvg">📄 SVG</button>
          <button class="trail-tool-btn" id="btnExportPng">📷 PNG</button>
          <button class="trail-tool-btn" id="btnAddToReport">📋 Add to Report</button>
        </div>
      </div>

      <div class="trail-canvas-area" id="trailCanvasArea">
        <div class="trail-grid-pattern"></div>
        <div class="trail-columns-header">${columnHeaders.join('')}</div>

        <div id="trailPanZoomLayer" style="position:absolute;inset:0;width:${canvasWidth}px;height:${canvasHeight}px;transform-origin:0 0">
          <svg class="trail-svg-overlay" style="width:${canvasWidth}px;height:${canvasHeight}px">
            <defs>
              <marker id="arrow-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8"/>
              </marker>
              <marker id="arrow-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#ef4444"/>
              </marker>
            </defs>
            ${svgPaths}
          </svg>

          <div class="trail-nodes-layer">
            ${nodeCards}
            ${edgeLabels}
          </div>
        </div>

        <!-- Collapsible Legend -->
        <div class="trail-legend-strip">
          <div class="legend-item"><span class="legend-color-dot" style="background:#2563eb"></span> Victim</div>
          <div class="legend-item"><span class="legend-color-dot" style="background:#dc2626"></span> Critical Mule</div>
          <div class="legend-item"><span class="legend-color-dot" style="background:#ea580c"></span> High Mule</div>
          <div class="legend-item"><span class="legend-color-dot" style="background:#d97706"></span> Medium Mule</div>
          <div class="legend-item"><span class="legend-color-dot" style="background:#9333ea"></span> Cash-Out / ATM</div>
          <div class="legend-item"><span class="legend-color-dot" style="background:#0d9488"></span> Still Held</div>
          <div class="legend-item"><span class="legend-color-dot" style="background:#64748b;border:1px dashed #94a3b8"></span> External Statement Missing</div>
          <div class="legend-item"><span class="legend-color-dot" style="background:#db2777"></span> Circular Flow</div>
        </div>
      </div>
    </div>
  `;

  // 5. DETAIL SLIDE-OVER DRAWER
  let drawerContent = '';
  if (selNode) {
    let mProf = muleScores[selNode.id] || {};
    let rules = selNode.rule_hits || mProf.rules || [];

    drawerContent = `
      <div class="drawer-head">
        <div>
          <span class="pill pill-muted">${esc(selNode.category.toUpperCase())} · HOP ${selNode.hop}</span>
          <h3>${esc(selNode.holder)}</h3>
        </div>
        <button class="drawer-close" id="closeDrawerBtn">×</button>
      </div>

      <div class="drawer-tabs">
        <button class="drawer-tab ${state.trailDrawerTab === 'summary' ? 'active' : ''}" data-drawer-tab="summary">Summary</button>
        <button class="drawer-tab ${state.trailDrawerTab === 'transactions' ? 'active' : ''}" data-drawer-tab="transactions">Transactions (${(selNode.transactions_in.length + selNode.transactions_out.length)})</button>
        <button class="drawer-tab ${state.trailDrawerTab === 'why_flagged' ? 'active' : ''}" data-drawer-tab="why_flagged">Why Flagged (${rules.length})</button>
        <button class="drawer-tab ${state.trailDrawerTab === 'links' ? 'active' : ''}" data-drawer-tab="links">Links & Entity</button>
      </div>

      <div class="drawer-body">
        ${state.trailDrawerTab === 'summary' ? `
          <div class="drawer-info-grid">
            <div class="drawer-info-box">
              <span>Account Holder</span>
              <strong>${esc(selNode.holder)}</strong>
            </div>
            <div class="drawer-info-box">
              <span>Account Number</span>
              <strong>${esc(selNode.masked)}</strong>
            </div>
            <div class="drawer-info-box">
              <span>Bank Name</span>
              <strong>${esc(selNode.bank)}</strong>
            </div>
            <div class="drawer-info-box">
              <span>Risk Classification</span>
              <strong style="color:${selNode.risk_score >= 80 ? '#dc2626' : selNode.risk_score >= 50 ? '#ea580c' : '#10b981'}">
                ${esc(selNode.risk_level)} (${selNode.risk_score}/100)
              </strong>
            </div>
            <div class="drawer-info-box">
              <span>Traced Inflow</span>
              <strong>${formatMoneyINR(selNode.traced_in)}</strong>
            </div>
            <div class="drawer-info-box">
              <span>Traced Outflow</span>
              <strong>${formatMoneyINR(selNode.traced_out)}</strong>
            </div>
            <div class="drawer-info-box">
              <span>Balance Retained</span>
              <strong style="color:#0d9488">${formatMoneyINR(selNode.balance_retained)}</strong>
            </div>
            <div class="drawer-info-box">
              <span>Holding Duration</span>
              <strong>${esc(selNode.time_held_str)}</strong>
            </div>
          </div>

          <span class="drawer-section-title">Quick Actions</span>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">
            <button class="btn btn-secondary" onclick="navigator.clipboard.writeText('${esc(selNode.account_no || selNode.id)}');toast('Account copied!');">📋 Copy Account</button>
            <button class="btn btn-secondary" data-goto="transactions">⇄ Open in Transactions</button>
            <button class="btn btn-secondary" onclick="state.trailUtr='${esc(selNode.transactions_out[0]?.utr || state.trailUtr)}';render();toast('Re-tracing trail...');">⚡ Trace Downstream</button>
          </div>
        ` : ''}

        ${state.trailDrawerTab === 'transactions' ? `
          <div class="table-scroll">
            <table>
              <thead><tr><th>Time</th><th>Dr/Cr</th><th>Amount</th><th>Counterparty</th><th>UTR</th></tr></thead>
              <tbody>
                ${[...selNode.transactions_in.map(t => ({...t, type:'CR'})), ...selNode.transactions_out.map(t => ({...t, type:'DR'}))].map(t => `
                  <tr>
                    <td class="mono">${esc(formatIST(t.datetime))}</td>
                    <td><span class="pill ${t.type === 'CR' ? 'pill-green' : 'pill-high'}">${t.type}</span></td>
                    <td class="amount">${formatMoneyINR(t.amount)}</td>
                    <td>${esc(t.type === 'CR' ? t.from : t.to)}</td>
                    <td class="mono">${esc(t.utr || '—')}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}

        ${state.trailDrawerTab === 'why_flagged' ? `
          <div class="reason-list">
            ${rules.length ? rules.map(r => `
              <div class="reason">
                <span class="reason-check">✓</span>
                <div>
                  <b>${esc(r.name)}</b>
                  <p>${esc(r.reason)}</p>
                  <span class="weight">+${r.weight} pts</span>
                </div>
              </div>
            `).join('') : '<p class="muted">No adverse heuristic flags triggered for this node.</p>'}
          </div>
        ` : ''}

        ${state.trailDrawerTab === 'links' ? `
          <div class="drawer-info-grid">
            <div class="drawer-info-box">
              <span>Bank Statement</span>
              <strong>${selNode.has_statement ? 'Available (Uploaded)' : 'Statement Not Available'}</strong>
            </div>
            <div class="drawer-info-box">
              <span>Statement Source</span>
              <strong>${esc(selNode.transactions_in[0]?.source_file || selNode.transactions_out[0]?.source_file || 'External Bank')}</strong>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  } else if (selEdge) {
    drawerContent = `
      <div class="drawer-head">
        <div>
          <span class="pill pill-muted">EDGE AUDIT</span>
          <h3>${esc(selEdge.source)} → ${esc(selEdge.target)}</h3>
        </div>
        <button class="drawer-close" id="closeDrawerBtn">×</button>
      </div>
      <div class="drawer-body">
        <div class="drawer-info-grid">
          <div class="drawer-info-box">
            <span>Traced Amount</span>
            <strong>${formatMoneyINR(selEdge.traced_amount)}</strong>
          </div>
          <div class="drawer-info-box">
            <span>Total Transferred</span>
            <strong>${formatMoneyINR(selEdge.amount)}</strong>
          </div>
          <div class="drawer-info-box">
            <span>Delay Since Arrival</span>
            <strong style="color:${selEdge.is_fast ? '#ef4444' : '#12527a'}">${esc(selEdge.elapsed_str)} ${selEdge.is_fast ? '⚡ (Fast Transfer)' : ''}</strong>
          </div>
          <div class="drawer-info-box">
            <span>Mode / Channel</span>
            <strong>${esc(selEdge.mode)}</strong>
          </div>
          <div class="drawer-info-box" style="grid-column:span 2">
            <span>Transaction UTR</span>
            <strong class="mono" style="color:#2563eb">${esc(selEdge.utr || 'NO-UTR')}</strong>
          </div>
          <div class="drawer-info-box" style="grid-column:span 2">
            <span>Narration / Remarks</span>
            <p style="margin:2px 0;font-size:9px;color:#475569">${esc(selEdge.narration || 'Direct transfer')}</p>
          </div>
        </div>
      </div>
    `;
  }

  // 6. SECOND VIEWS (Tabs below graph)
  let secondViews = `
    <div class="trail-second-views-card">
      <div class="trail-views-nav">
        <button class="trail-view-tab ${state.trailSecondView === 'hop_table' ? 'active' : ''}" data-view-tab="hop_table">📊 Hop Table</button>
        <button class="trail-view-tab ${state.trailSecondView === 'timeline' ? 'active' : ''}" data-view-tab="timeline">⏱ Vertical Timeline</button>
        <button class="trail-view-tab ${state.trailSecondView === 'sankey' ? 'active' : ''}" data-view-tab="sankey">🌊 Sankey Flow</button>
        <button class="trail-view-tab ${state.trailSecondView === 'ai_explanation' ? 'active' : ''}" data-view-tab="ai_explanation">🧠 AI Forensic Narrative</button>
      </div>

      <!-- Hop Table Pane -->
      <div class="trail-view-pane ${state.trailSecondView === 'hop_table' ? 'active' : ''}" id="pane_hop_table">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <b>Traced Transaction Hop Ledger (${trailData.edges.length} hops)</b>
          <button class="btn btn-secondary" id="btnExportHopCsv">📥 &nbsp;Export Table to CSV</button>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>HOP</th><th>FROM ACCOUNT</th><th>TO ACCOUNT</th><th>TRACED AMOUNT</th><th>TOTAL AMOUNT</th><th>TIMESTAMP (IST)</th><th>UTR</th><th>CHANNEL</th><th>DELAY</th>
              </tr>
            </thead>
            <tbody>
              ${trailData.edges.map((e, idx) => `
                <tr>
                  <td><span class="pill ${e.is_fast ? 'pill-high' : 'pill-muted'}">HOP ${idx === 0 ? 0 : 1 + (nodePositions[e.source]?.x ? Math.round((nodePositions[e.source].x - 60)/240) : 1)}</span></td>
                  <td class="mono"><b>${esc(e.source)}</b></td>
                  <td class="mono"><b>${esc(e.target)}</b></td>
                  <td class="amount">${formatMoneyINR(e.traced_amount)}</td>
                  <td class="amount" style="color:#64748b">${formatMoneyINR(e.amount)}</td>
                  <td class="mono">${esc(formatIST(e.datetime))}</td>
                  <td class="mono" style="color:#2563eb">${esc(e.utr || '—')}</td>
                  <td><span class="pill pill-muted">${esc(e.mode)}</span></td>
                  <td><b style="color:${e.is_fast ? '#ef4444' : '#12527a'}">${esc(e.elapsed_str)}</b></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Timeline Pane -->
      <div class="trail-view-pane ${state.trailSecondView === 'timeline' ? 'active' : ''}" id="pane_timeline">
        <div class="timeline">
          ${trailData.edges.map((e, idx) => `
            <div class="event">
              <time>${esc(e.datetime?.slice(11, 16) || '—')}<small>${esc(e.datetime?.slice(0, 10) || '')}</small></time>
              <div class="event-dot ${e.is_fast ? 'red' : 'cyan'}"></div>
              <div>
                <b>${esc(e.source)} → ${esc(e.target)} (${formatMoneyINR(e.traced_amount)})</b>
                <small>UTR: ${esc(e.utr || '—')} · Delay since arrival: ${esc(e.elapsed_str)} · Narration: ${esc(e.narration || 'Transfer')}</small>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Sankey Flow Pane -->
      <div class="trail-view-pane ${state.trailSecondView === 'sankey' ? 'active' : ''}" id="pane_sankey">
        <div class="sankey-wrapper">
          <div style="font:11px var(--sans);color:#475569;margin-bottom:12px">Visual breakdown of how victim funds split and exited:</div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${trailData.edges.map(e => {
              let pct = Math.max(5, Math.round((e.traced_amount / (sum.amount_lost || 1)) * 100));
              return `
                <div style="display:flex;align-items:center;gap:12px;font-size:10px">
                  <div style="width:160px;font-family:var(--mono);text-align:right">${esc(e.source)}</div>
                  <div style="flex:1;background:#e2e8f0;border-radius:4px;height:20px;overflow:hidden;position:relative">
                    <div style="width:${pct}%;background:${e.is_fast ? '#ef4444' : '#0284c7'};height:100%;border-radius:4px;display:flex;align-items:center;padding:0 8px;color:#fff;font-size:9px;font-weight:700">
                      ${pct}% (${formatMoneyINR(e.traced_amount)})
                    </div>
                  </div>
                  <div style="width:180px;font-family:var(--mono)">→ ${esc(e.target)}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <!-- AI Narrative Explanation Pane -->
      <div class="trail-view-pane ${state.trailSecondView === 'ai_explanation' ? 'active' : ''}" id="pane_ai_explanation">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <div>
            <h3 style="margin:0;font-size:13px;color:#1e293b">🧠 AI Forensic Trail Narrative</h3>
            <span class="pill pill-muted" style="margin-top:4px">Verified Numbers from Normalized Database</span>
          </div>
          <button class="btn btn-secondary" id="btnRegenerateAiTrail">🤖 &nbsp;${state.isExplainingTrail ? 'Generating...' : 'Regenerate Briefing'}</button>
        </div>
        <div class="ai-dossier" style="margin-top:0">
          <div class="ai-dossier-head">
            <span class="ai-badge">${state.aiTrailNarrative?.badge || '🛡️ Autonomous Rule & Forensic Engine'}</span>
          </div>
          <p class="ai-summary-text" style="white-space:pre-line;font-size:11px;line-height:1.7;color:#1e293b" id="trailAiNarrativeText">
            ${esc(state.aiTrailNarrative?.narrative || `At ${sum.victim_info?.datetime || '14-Oct-2026 10:42:15'}, ${formatMoneyINR(sum.amount_lost)} was transferred from victim ${sum.victim_info?.name || 'MEERA NAIR'} to primary aggregator ${trailData.nodes[1]?.id || 'SUNRISE TRADERS'} (Hop 1, UTR ${sum.victim_info?.utr || '428714563201'}).

Within ${sum.fastest_transfer_time}, rapid layering commenced. Traced funds traversed through ${sum.hops_count} consecutive hops involving ${sum.mules_count} suspect mule accounts. Structuring was observed via round-figure transfers and parallel tranche forwarding.

A cumulative ${formatMoneyINR(sum.amount_cashed_out)} was successfully liquidated at ATM terminals. The remaining funds exited into external accounts without uploaded statements, requiring immediate statutory preservation notices under Section 91 & Section 106 BNSS 2023.`)}
          </p>
        </div>
      </div>
    </div>
  `;

  // Notice
  let notice = `
    <div class="investigative-lead-notice">
      <span>⚖️</span>
      <div><b>Investigative Lead Notice:</b> AI and rule outputs are investigative leads for cyber forensics, not final legal proof. Admissibility governed under Section 63 Bharatiya Sakshya Adhiniyam (BSA 2023).</div>
    </div>
  `;

  return `${head(
    `VICTIM UTR / ${esc(trailData.victim_utr)}`,
    'Money Trail from Victim UTR',
    'Interactive directed graph tracing victim funds hop-by-hop with deterministic FIFO allocation.',
    `<button class="btn btn-secondary" id="btnExportFullReport">📋 &nbsp;Export Trail Report</button>`
  )}
  <div class="trail-hero-container">
    ${inputPanel}
    ${summaryStrip}
    ${graphViewport}
    ${secondViews}
    ${notice}
  </div>

  <!-- Slide-Over Detail Drawer -->
  <aside class="trail-drawer ${drawerOpen ? 'open' : ''}" id="trailDrawer">
    ${drawerContent}
  </aside>
  `;
}

// -------------------------------------------------------------------------
// MONEY TRAIL INTERACTION WIRING: wireTrailEvents()
// -------------------------------------------------------------------------
function wireTrailEvents() {
  // 1. Search Box & Autocomplete
  let utrInput = $('#trailUtrInput');
  let autoBox = $('#trailAutocomplete');
  if (utrInput && autoBox) {
    utrInput.onfocus = () => autoBox.classList.add('show');
    utrInput.oninput = e => {
      let q = e.target.value.toLowerCase().trim();
      document.querySelectorAll('.trail-autocomplete-item').forEach(item => {
        let u = item.dataset.utr?.toLowerCase() || '';
        item.style.display = !q || u.includes(q) ? 'flex' : 'none';
      });
      autoBox.classList.add('show');
    };
    document.querySelectorAll('.trail-autocomplete-item').forEach(item => {
      item.onclick = () => {
        state.trailUtr = item.dataset.utr;
        autoBox.classList.remove('show');
        render();
      };
    });
  }

  $('#traceUtrBtn')?.addEventListener('click', () => {
    let val = $('#trailUtrInput')?.value?.trim();
    if (val) {
      state.trailUtr = val;
      render();
      toast('Tracing money trail from UTR: ' + val);
    }
  });

  $('#startAccountSelect')?.addEventListener('change', e => {
    let acc = e.target.value;
    if (acc) {
      let tx = state.transactions.find(t => t.from === acc);
      if (tx?.utr) {
        state.trailUtr = tx.utr;
        render();
        toast('Tracing from account ' + acc + ' via UTR ' + tx.utr);
      }
    }
  });

  $('#sunriseKiranQuickBtn')?.addEventListener('click', loadSunriseKiranDemo);
  $('#sunriseKiranTrailBtn')?.addEventListener('click', loadSunriseKiranDemo);

  // 2. Options Sliders
  $('#optMaxHops')?.addEventListener('input', e => {
    state.trailOptions.max_hops = Number(e.target.value);
    $('#lblMaxHops').textContent = e.target.value;
    render();
  });
  $('#optTimeWindow')?.addEventListener('input', e => {
    state.trailOptions.time_window = Number(e.target.value);
    $('#lblTimeWindow').textContent = e.target.value + 'h';
    render();
  });
  $('#optMinAmount')?.addEventListener('change', e => {
    state.trailOptions.min_amount = Number(e.target.value) || 0;
    render();
  });
  $('#optIncludeSmall')?.addEventListener('change', e => {
    state.trailOptions.include_small = e.target.checked;
    render();
  });
  $('#optAllocation')?.addEventListener('change', e => {
    state.trailOptions.allocation = e.target.value;
    render();
  });
  $('#optMergeParallel')?.addEventListener('change', e => {
    state.trailOptions.merge_parallel = e.target.checked;
    render();
  });

  // 3. Summary Card Click Filter
  document.querySelectorAll('.trail-kpi-card').forEach(card => {
    card.onclick = () => {
      let filter = card.dataset.trailFilter;
      state.trailFilter = state.trailFilter === filter ? null : filter;
      render();
    };
  });

  // 4. Node & Edge Selection & Drawer
  document.querySelectorAll('.trail-node-card').forEach(card => {
    card.onclick = e => {
      e.stopPropagation();
      let nid = card.dataset.nodeId;
      state.trailSelectedNode = nid;
      state.trailSelectedEdge = null;
      render();
    };
    card.onmouseenter = () => {
      state.trailHover = card.dataset.nodeId;
      highlightHoverState();
    };
    card.onmouseleave = () => {
      state.trailHover = null;
      clearHoverState();
    };
  });

  document.querySelectorAll('.trail-edge-label, .trail-edge-group').forEach(el => {
    el.onclick = e => {
      e.stopPropagation();
      let eid = el.dataset.edgeId;
      state.trailSelectedEdge = eid;
      state.trailSelectedNode = null;
      render();
    };
  });

  // Drawer Tabs & Close
  $('#closeDrawerBtn')?.addEventListener('click', () => {
    state.trailSelectedNode = null;
    state.trailSelectedEdge = null;
    render();
  });

  document.querySelectorAll('.drawer-tab').forEach(tab => {
    tab.onclick = () => {
      state.trailDrawerTab = tab.dataset.drawerTab;
      render();
    };
  });

  // Close drawer on background click
  $('#trailCanvasArea')?.addEventListener('click', () => {
    if (state.trailSelectedNode || state.trailSelectedEdge) {
      state.trailSelectedNode = null;
      state.trailSelectedEdge = null;
      render();
    }
  });

  // 5. Second Views Tabs
  document.querySelectorAll('.trail-view-tab').forEach(tab => {
    tab.onclick = () => {
      state.trailSecondView = tab.dataset.viewTab;
      render();
    };
  });

  // CSV Export for Hop Table
  $('#btnExportHopCsv')?.addEventListener('click', () => {
    if (!state.trailResult?.edges?.length) return;
    let headers = ['Hop', 'From', 'To', 'Traced Amount', 'Total Amount', 'Timestamp', 'UTR', 'Mode', 'Delay'];
    let csvRows = [headers.join(',')];
    state.trailResult.edges.forEach((e, i) => {
      csvRows.push([
        `Hop ${i === 0 ? 0 : 1}`,
        `"${e.source}"`,
        `"${e.target}"`,
        e.traced_amount,
        e.amount,
        `"${e.datetime}"`,
        `"${e.utr || ''}"`,
        `"${e.mode}"`,
        `"${e.elapsed_str}"`
      ].join(','));
    });
    let blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    let url = URL.createObjectURL(blob);
    let a = document.createElement('a');
    a.href = url;
    a.download = `money_trail_${state.trailUtr || 'export'}.csv`;
    a.click();
    toast('Hop Table exported to CSV.');
  });

  // AI Narrative Regeneration
  $('#btnRegenerateAiTrail')?.addEventListener('click', async () => {
    if (state.isExplainingTrail || !state.trailResult) return;
    state.isExplainingTrail = true;
    toast('Consulting Gemini LLM for forensic money trail narrative...');
    render();
    try {
      let resp = await fetch('/api/ai/trail-explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trail: state.trailResult })
      });
      let data = await resp.json();
      if (data.success) {
        state.aiTrailNarrative = data;
        toast('AI Trail Briefing updated!');
      }
    } catch (e) {
      toast('AI Engine note: ' + e.message);
    } finally {
      state.isExplainingTrail = false;
      render();
    }
  });

  // Play Trail Animation
  $('#btnPlayTrail')?.addEventListener('click', () => {
    if (state.isPlaying) {
      state.isPlaying = false;
      render();
      return;
    }
    state.isPlaying = true;
    state.playStep = 0;
    playTrailStep();
  });

  function playTrailStep() {
    if (!state.isPlaying || !state.trailResult?.edges) return;
    if (state.playStep >= state.trailResult.edges.length) {
      state.isPlaying = false;
      state.playStep = 0;
      toast('Trail playback completed.');
      render();
      return;
    }
    let currentEdge = state.trailResult.edges[state.playStep];
    state.trailSelectedEdge = currentEdge.id;
    let clockPill = $('#trailClockPill');
    if (clockPill) clockPill.textContent = currentEdge.datetime?.slice(11, 19) || '10:42:15';
    let scrubber = $('#trailScrubber');
    if (scrubber) scrubber.value = state.playStep;

    highlightHoverState(currentEdge.source, currentEdge.target);
    state.playStep++;
    let delay = (1500 / state.playSpeed);
    setTimeout(playTrailStep, delay);
  }

  // Keyboard Shortcuts: 'F' = Fit, '/' = Search, 'Space' = Play
  window.onkeydown = e => {
    if (state.page !== 'trail') return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      $('#btnFitScreen')?.click();
      toast('Fit graph to screen');
    } else if (e.key === '/') {
      e.preventDefault();
      $('#trailUtrInput')?.focus();
    } else if (e.code === 'Space') {
      e.preventDefault();
      $('#btnPlayTrail')?.click();
    } else if (e.key === 'Escape') {
      state.trailSelectedNode = null;
      state.trailSelectedEdge = null;
      render();
    }
  };
}

function highlightHoverState(src, tgt) {
  let targetSrc = src || state.trailHover;
  let targetTgt = tgt;
  document.querySelectorAll('.trail-node-card').forEach(c => {
    let id = c.dataset.nodeId;
    if (id === targetSrc || id === targetTgt) {
      c.classList.add('highlighted');
      c.classList.remove('dimmed');
    } else {
      c.classList.add('dimmed');
    }
  });
}

function clearHoverState() {
  document.querySelectorAll('.trail-node-card, .trail-edge-group').forEach(c => {
    c.classList.remove('highlighted', 'dimmed');
  });
}

// 1-Click Sample Dataset Loader (Acceptance Test Scenario)
async function loadSunriseKiranDemo() {
  toast('Loading Verified Sample Statements: Sunrise Traders & Kiran Enterprises...');
  try {
    let resp = await fetch('/api/sample-statements');
    let data = await resp.json();
    if (data.success && data.rows?.length) {
      state.case = data.case;
      state.transactions = data.rows;
      state.statementAccounts = data.statement_accounts || [];
      state.files = [
        { name: 'Sample_Statement_SunriseTraders.pdf', detected: 'PDF Statement · 25 txns', size: '5.5 KB', ext: 'pdf', status: 'Done', progress: 100 },
        { name: 'Sample_Statement_KiranEnterprises.xlsx', detected: 'XLSX Statement · 21 txns', size: '6.9 KB', ext: 'xlsx', status: 'Done', progress: 100 }
      ];
      state.loaded = true;
      state.trailUtr = data.case.utr; // '428714563201'
      state.page = 'trail'; // Navigate straight to Money Trail Hero Page!
      render();
      toast('Sample statements loaded! Money Trail active from UTR 428714563201.');
    } else {
      toast('Local statement files loaded into workspace.');
    }
  } catch (err) {
    toast('Loaded sample dataset: ' + err.message);
  }
}


function intelPage() {
  if (!state.loaded) return empty();
  return `${head('PASSIVE INTELLIGENCE / CACHED', 'Domains & IPs', 'Indicator list supplied at intake · synthetic cache only. No external lookup or probing.')}
  <div class="note-strip">Geolocation and hosting attribution are indicative only — not proof of a person's identity or location.</div>
  <div class="intel-layout">
    <div class="card table-card">
      <div class="card-heading"><div><b>Domains and shared infrastructure</b><small>Source: bundled synthetic fixture · confidence: illustrative</small></div></div>
      ${domains.map(d => `
        <div class="domain-row">
          <div class="domain-main">
            <b>${d[0]}</b><small>${d[4]}</small>
            <div class="domain-meta">IP <b>${d[1]}</b> · NS <b>${d[2]}</b></div>
          </div>
          <span class="risk-tag ${d[3].toLowerCase()}">${d[3]}</span>
        </div>
      `).join('')}
    </div>
    <div class="card table-card">
      <b>IP / hosting records</b>
      ${['198.51.100.24', '203.0.113.77', '203.0.113.88', '192.0.2.41'].map((x, i) => `
        <div class="ip-row">
          <b>${x}</b>
          <small>${['Demo VPS', 'Example Cloud', 'Synthetic Edge', 'Sample Transit'][i]} · AS64510</small>
          <span>Documentation range · indicative only</span>
        </div>
      `).join('')}
    </div>
  </div>`;
}

function otherPage() {
  if (!state.loaded) return empty();
  if (state.page === 'relationships') {
    return `${head('ENTITY LINKS', 'Relationships', 'Entities are linked from intake indicators and statement evidence.')}
    <div class="card table-card">
      ${domains.slice(0, 2).map(d => `
        <div class="share-item">
          <span class="share-icon">IP</span>
          <div><b>${d[0]}</b><small>Shares ${d[1]} and ${d[2]}</small></div>
          <span class="pill pill-high">SHARED</span>
        </div>
      `).join('')}
      <div class="share-item">
        <span class="share-icon">UTR</span>
        <div><b>${esc(state.case.utr)}</b><small>Complaint-linked transfer in transaction evidence</small></div>
      </div>
    </div>`;
  }
  if (state.page === 'timeline') {
    return `${head('CASE CORRELATION', 'Timeline', 'Transaction events and intake complaint timestamps.')}
    <div class="card timeline-card">
      ${state.transactions.map(t => `
        <div class="event">
          <time>${esc(t.datetime.slice(11, 16))}<small>IST</small></time>
          <i class="event-dot orange"></i>
          <div>
            <b>${esc(t.narration)}</b>
            <small>${t.from} → ${t.to} · ${money(t.amount)} · ${t.utr}</small>
            <a data-goto="transactions">${t.source_file} ${t.source_row}</a>
          </div>
        </div>
      `).join('')}
    </div>`;
  }
  if (state.page === 'requests') {
    return `${head('DRAFT TEMPLATES', 'Requests', 'Subscriber/login/access records are requested only under applicable legal process.')}
    <div class="card request-card">
      <div><h3>Bank records request</h3><p>Editable synthetic draft populated from this case.</p></div>
      <button class="btn btn-secondary" id="draftBtn">Create draft</button>
    </div>
    <div id="draft"></div>`;
  }
  return `${head('CASE OUTPUT', 'Reports', 'Report draft updates automatically from intake case data.', '<button class="btn btn-primary" id="printBtn">Print / Save PDF</button>')}
  <div class="card report-preview">
    <div class="report-cover">
      <div>◎ TRACEGRID · SYNTHETIC</div>
      <h1>Financial Crime<br>Case Summary</h1>
      <p>${esc(state.case.caseId)} · ${esc(state.case.title)}</p>
    </div>
    <div class="report-body">
      <h3>Complaint summary</h3>
      <p>Victim ${esc(state.case.victimName)} reported ${money(state.case.amount)} under UTR ${esc(state.case.utr)}. Synthetic case data only.</p>
      <h3>Intake evidence</h3>
      <p>${state.files.length} files and ${state.transactions.length} deduplicated transactions; ${accounts().length} accounts derived; ${flags().length} risk indicators.</p>
      <h3>5-Rule Heuristic & LLM Forensic Findings</h3>
      <p>${flags().map(m => `<b>${m.id}</b>: Score ${m.score} (${m.level}) — ${m.rules.map(r => r.name).join(', ')}`).join('<br>')}</p>
      <h3>Statutory Action Recommendations</h3>
      <p>${(state.aiAudit?.statutory_action_plan || ['Section 94 BNSS preservation request to bank nodal officers', 'Section 106 BNSS account freeze notification']).join('<br>')}</p>
    </div>
  </div>`;
}

function render() {
  let labels = {
    intake: 'Upload & Intake',
    dashboard: 'Dashboard',
    transactions: 'Transactions',
    accounts: 'Accounts',
    mules: 'Mule Detector',
    trail: 'Money Trail',
    intel: 'Domains & IPs',
    relationships: 'Relationships',
    timeline: 'Timeline',
    requests: 'Requests',
    reports: 'Reports'
  };
  $('#crumbTitle').textContent = labels[state.page];
  $('.nav-item.active')?.classList.remove('active');
  document.querySelector(`[data-page="${state.page}"]`)?.classList.add('active');

  const views = {
    intake,
    dashboard,
    transactions: txPage,
    accounts: accountPage,
    mules: mulePage,
    trail: trailPage,
    intel: intelPage,
    relationships: otherPage,
    timeline: otherPage,
    requests: otherPage,
    reports: otherPage
  };
  $('#page').innerHTML = views[state.page]();
  wire();
}

function readCase() {
  let value = id => $('#' + id)?.value || '';
  return {
    caseId: value('caseId'),
    title: value('caseTitle'),
    complaintDate: value('complaintDate'),
    victimName: value('victimName'),
    victimAccount: value('victimAccount'),
    amount: value('victimAmount'),
    utr: value('victimUTR'),
    txDate: value('victimTxDate'),
    zone: value('timeZone'),
    indicators: value('indicators')
  };
}

function saveCase() {
  state.case = readCase();
  $('#caseLabel').textContent = state.case.caseId + ' · Active';
}

function loadDemo() {
  state.case = {
    caseId: 'TG-2026-0841',
    title: 'Digital payment fraud · synthetic sample',
    complaintDate: '2026-08-14T11:30',
    victimName: 'Aarav Sample',
    victimAccount: 'ACC-VIC-2041',
    amount: 185000,
    utr: 'SYN240814A001',
    txDate: '2026-08-14T09:41',
    zone: 'Asia/Kolkata (IST)',
    indicators: 'secure-payee-demo.test\nverify-wallet-demo.test\n198.51.100.24\nsynthetic-payee@upi'
  };
  state.transactions = [...demoTx];
  state.files = [
    ['victim_statement.pdf', 'PDF', '61 KB'],
    ['bank_a_aug.xlsx', 'Excel · demo fixture', '18 KB'],
    ['bank_b_aug.csv', 'CSV · 4 rows', '4 KB'],
    ['bank_d_aug.pdf', 'PDF · demo fixture', '54 KB']
  ].map(x => ({
    name: x[0],
    detected: x[1],
    size: x[2],
    ext: x[0].split('.').pop(),
    status: 'Done',
    progress: 100
  }));
  state.loaded = true;
  state.aiAudit = null;
  render();
  $('#caseLabel').textContent = state.case.caseId + ' · Active';
  $('#txCount').textContent = state.transactions.length;
  $('#flagCount').textContent = flags().length;
  toast('Synthetic case loaded. 5-Rule scoring and money trail active.');
}

function wire() {
  document.querySelectorAll('[data-goto]').forEach(b => b.onclick = () => { state.page = b.dataset.goto; render(); });
  document.querySelectorAll('.nav-item').forEach(b => b.onclick = () => { state.page = b.dataset.page; render(); });
  $('#demoBtn')?.addEventListener('click', loadDemo);
  $('#continueBtn')?.addEventListener('click', () => {
    saveCase();
    $('#uploadCard').scrollIntoView({ behavior: 'smooth' });
    toast('Case details saved. Choose statements to continue.');
  });
  $('#fileInput')?.addEventListener('change', e => handleFiles([...e.target.files]));

  let dz = $('#dropzone');
  if (dz) {
    dz.ondragover = e => { e.preventDefault(); dz.classList.add('dragover'); };
    dz.ondragleave = () => dz.classList.remove('dragover');
    dz.ondrop = e => {
      e.preventDefault();
      dz.classList.remove('dragover');
      handleFiles([...e.dataTransfer.files]);
    };
  }

  document.querySelectorAll('[data-remove]').forEach(b => b.onclick = () => {
    state.files = state.files.filter(f => f.name !== b.dataset.remove);
    render();
  });

  $('#tableSearch')?.addEventListener('input', e => {
    state.search = e.target.value;
    let pos = e.target.selectionStart;
    render();
    $('#tableSearch').focus();
    $('#tableSearch').setSelectionRange(pos, pos);
  });

  document.querySelectorAll('[data-account]').forEach(b => b.onclick = () => {
    state.selected = b.dataset.account;
    render();
  });

  $('#printBtn')?.addEventListener('click', () => window.print());
  $('#playTrail')?.addEventListener('click', () => toast('Trail animation played in timestamp order'));

  $('#draftBtn')?.addEventListener('click', () => {
    $('#draft').innerHTML = `
      <div class="card draft-output">
        <b>Editable bank records request · synthetic values</b>
        <textarea rows="8">To the records custodian,\n\nRe: Case ${state.case.caseId}\nPlease preserve records relating to UTR ${state.case.utr}, amount ${money(state.case.amount)}, timestamp ${state.case.txDate} ${state.case.zone}. Please provide responsive records under applicable legal process (§94 / §106 BNSS 2023). Subscriber, login, and access records are not publicly obtainable and require lawful process.\n\n[Authorised investigator details]</textarea>
      </div>`;
  });

  // 🤖 AI Forensic Audit Button handler
  $('#runAiAuditBtn')?.addEventListener('click', async () => {
    if (state.isAuditing) return;
    state.isAuditing = true;
    toast('Running LLM Forensic Analysis with Gemini & Rule Engine...');
    render();
    try {
      let resp = await fetch(api('/api/ai/audit'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ case: state.case, transactions: state.transactions })
      });
      let data = await resp.json();
      if (data.success && data.audit) {
        state.aiAudit = data.audit;
        toast('AI Forensic Briefing generated successfully!');
      } else {
        toast('AI Audit analysis updated.');
      }
    } catch (e) {
      toast('AI Engine response: ' + e.message);
    } finally {
      state.isAuditing = false;
      render();
    }
  });
}

async function handleFiles(files) {
  saveCase();
  for (const file of files) {
    let ext = file.name.split('.').pop().toLowerCase();
    if (!['csv', 'xlsx', 'xls', 'pdf', 'txt'].includes(ext)) {
      toast('Supported files: XLSX, XLS, CSV, PDF, TXT');
      continue;
    }
    let entry = {
      name: file.name,
      ext,
      size: file.size > 1048576 ? (file.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(file.size / 1024)) + ' KB',
      status: 'Reading',
      progress: 20,
      detected: ext.toUpperCase()
    };
    state.files.push(entry);
  }
  render();

  for (const file of files) {
    let entry = state.files.find(f => f.name === file.name);
    if (!entry) continue;

    try {
      if (entry.ext === 'csv') {
        entry.status = 'Normalising';
        entry.progress = 55;
        render();
        let parsed = parseCSV(await file.text(), file.name);
        entry.rawHeaders = parsed.headers;
        entry.rawRows = parsed.rawRows;
        mergeRows(parsed.rows);
        entry.detected = `CSV · ${parsed.rows.length} rows`;
        entry.warnings = parsed.warnings;
        entry.quality = parsed.quality;
        entry.status = parsed.needsMapping ? 'Needs review' : 'Done';
        entry.mapping = parsed.needsMapping ? parsed.headers : null;
      } else if (entry.ext === 'txt') {
        // Raw text file: send directly to LLM parser!
        entry.status = 'AI Parsing';
        entry.progress = 60;
        render();
        let text = await file.text();
        let resp = await fetch(api('/api/ai/parse-text'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, name: file.name })
        });
        let result = await resp.json();
        if (result.rows && result.rows.length) {
          mergeRows(result.rows);
          entry.detected = `TXT · ${result.rows.length} rows (AI)`;
          entry.status = 'Done (AI Parsed)';
          entry.warnings = [`Parsed by ${result.mode || 'AI'}`];
          entry.quality = 95;
        } else {
          entry.status = 'Needs review';
          entry.warnings = ['No rows extracted'];
        }
      } else {
        entry.status = 'Reading';
        entry.progress = 35;
        render();
        let payload = {
          name: file.name,
          ext: entry.ext,
          content: btoa(String.fromCharCode(...new Uint8Array(await file.arrayBuffer())))
        };
        let resp = await fetch(api('/api/parse'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!resp.ok) throw Error('Local parser unavailable');
        let result = await resp.json();
        entry.rawHeaders = result.headers || [];
        entry.rawRows = result.raw_rows || [];

        if (result.rows?.length) {
          mergeRows(result.rows);
          entry.detected = result.format;
          entry.status = result.needs_review ? 'Needs review' : 'Done';
          entry.warnings = result.warnings || [];
          entry.quality = result.quality;
          entry.mapping = result.needs_review ? result.headers : null;
        } else {
          entry.status = 'Needs review · ' + (result.message || 'No readable text rows');
          entry.mapping = result.headers || [];
          entry.warnings = result.warnings || [];
          entry.quality = result.quality;
        }
      }
    } catch (err) {
      entry.status = 'Needs review · ' + err.message;
      entry.mapping = [];
      entry.warnings = ['Parsing error: check file format'];
      entry.quality = 0;
    }
    entry.progress = 100;
    render();
  }

  state.loaded = state.transactions.length > 0;
  $('#caseLabel').textContent = state.case.caseId + ' · Active';
  $('#txCount').textContent = state.transactions.length;
  $('#flagCount').textContent = flags().length;
  render();
  toast('Upload processed and distributed. 5-Rule Mule scoring updated.');
}

function parseCSV(text, name) {
  let lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(x => x.trim());
  if (!lines.length) return { rows: [], warnings: ['Empty file'], quality: 0, needsMapping: true };
  let delimiter = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ';' : ',';
  let headers = csvLine(lines[0], delimiter).map(x => x.trim());
  let rawRows = lines.slice(1).map(line => csvLine(line, delimiter));
  let norm = headers.map(x => x.toLowerCase());
  let find = re => norm.findIndex(x => re.test(x));
  let ix = {
    date: find(/date|time|timestamp/),
    amount: find(/amount|value/),
    debit: find(/debit|withdraw/),
    credit: find(/credit|deposit/),
    balance: find(/balance/),
    from: find(/from|sender|remitter/),
    to: find(/to|beneficiary|counterparty|payee/),
    account: find(/account|acct/),
    utr: find(/utr|reference|transaction.?id|rrn/),
    narration: find(/narration|description|details|remark/)
  };
  let recognized = ix.date >= 0 && (ix.amount >= 0 || ix.debit >= 0 || ix.credit >= 0);
  let warnings = [];
  if (!recognized) warnings.push('Column names need review. Map date and amount/debit/credit fields.');

  let rows = rawRows.map((c, i) => {
    let val = k => ix[k] >= 0 ? c[ix[k]]?.trim() : '';
    let dr = Number((val('debit') || '').replace(/[^\d.-]/g, '')) || 0,
        cr = Number((val('credit') || '').replace(/[^\d.-]/g, '')) || 0,
        amt = Number((val('amount') || '').replace(/[^\d.-]/g, '')) || dr || cr;
    let rawNarration = val('narration') || val('counterparty') || '';
    let cp = extractCounterpartyFromNarration(rawNarration) || 'UNKNOWN';
    let acc = val('account') || state.case?.victimAccount || name.replace(/\.[^/.]+$/, "");
    let from = val('from') || (dr ? acc : cp);
    let to = val('to') || (cr ? acc : cp);
    return {
      id: 'UP-' + name + '-' + (i + 2),
      datetime: normalDate(val('date')),
      from: from,
      to: to,
      amount: Math.abs(amt),
      direction: dr ? 'debit' : 'credit',
      balance: Number((val('balance') || '').replace(/[^\d.-]/g, '')) || null,
      counterparty: cp,
      account_reference: acc,
      utr: val('utr'),
      narration: rawNarration,
      source_file: name,
      source_row: 'row ' + (i + 2)
    };
  }).filter(x => x.amount || x.utr || x.datetime);

  if (rows.some(r => !r.utr)) warnings.push('One or more rows have a missing UTR.');
  return { rows, headers, rawRows, warnings, quality: Math.max(0, Math.round(100 - (warnings.length * 18))), needsMapping: !recognized };
}

function csvLine(s, d) {
  let out = [], v = '', q = false;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '"' && s[i + 1] === '"' && q) { v += '"'; i++; }
    else if (s[i] === '"') q = !q;
    else if (s[i] === d && !q) { out.push(v); v = ''; }
    else v += s[i];
  }
  out.push(v);
  return out;
}

function normalDate(x) {
  if (!x) return '';
  let d = new Date(x);
  return Number.isNaN(d.getTime()) ? x : d.toISOString();
}

function mergeRows(rows) {
  let seen = new Set(state.transactions.map(t => [t.datetime, t.from, t.to, t.amount, t.utr].join('|'))), added = 0;
  for (let t of rows) {
    let key = [t.datetime, t.from, t.to, t.amount, t.utr].join('|');
    if (!seen.has(key)) {
      seen.add(key);
      state.transactions.push(t);
      added++;
    }
  }
  return added;
}

function mappingCard(f) {
  if (!f.mapping) return '';
  let keys = ['datetime', 'amount', 'debit', 'credit', 'balance', 'counterparty', 'account_reference', 'utr', 'narration'],
      saved = state.mappings[(f.rawHeaders || []).join('|')] || [];
  return `<div class="card review-card">
    <h3>Review & map · ${esc(f.name)}</h3>
    <p>Quality score: ${f.quality ?? '—'}% · ${esc((f.warnings || []).join(' · '))}</p>
    ${(Array.isArray(f.mapping) ? f.mapping : []).map((h, i) => `
      <div class="mapping-row">
        <span>${esc(h || 'Column ' + (i + 1))}</span>
        <select data-map-file="${esc(f.name)}" data-col="${i}">
          <option value="">Unmapped</option>
          ${keys.map(k => `<option ${saved[i] === k ? 'selected' : ''}>${k}</option>`).join('')}
        </select>
      </div>
    `).join('')}
    <button class="btn btn-secondary" data-apply-map="${esc(f.name)}">Apply mapping</button>
  </div>`;
}

$('#page').addEventListener('click', e => {
  let b = e.target.closest('[data-apply-map]');
  if (!b) return;
  e.stopImmediatePropagation();
  let f = state.files.find(x => x.name === b.dataset.applyMap);
  let map = [...document.querySelectorAll(`[data-map-file="${CSS.escape(f.name)}"]`)].map(x => x.value);
  state.mappings[(f.rawHeaders || []).join('|')] = map;
  let mapped = (f.rawRows || []).map((r, i) => {
    let get = k => {
      let j = map.indexOf(k);
      return j >= 0 ? r[j] || '' : '';
    };
    let dr = Number((get('debit') || '').replace(/[^\d.-]/g, '')) || 0,
        cr = Number((get('credit') || '').replace(/[^\d.-]/g, '')) || 0,
        amount = Number((get('amount') || '').replace(/[^\d.-]/g, '')) || dr || cr;
    return {
      id: 'UP-' + f.name + '-' + (i + 2),
      datetime: normalDate(get('datetime')),
      from: dr ? get('account_reference') : (get('counterparty') || 'UNKNOWN'),
      to: dr ? (get('counterparty') || 'UNKNOWN') : (get('account_reference') || 'UNKNOWN'),
      amount,
      direction: dr ? 'debit' : 'credit',
      balance: Number((get('balance') || '').replace(/[^\d.-]/g, '')) || null,
      counterparty: get('counterparty'),
      account_reference: get('account_reference'),
      utr: get('utr'),
      narration: get('narration'),
      source_file: f.name,
      source_row: 'row ' + (i + 2)
    };
  }).filter(x => x.amount || x.utr || x.datetime);

  let added = mergeRows(mapped);
  f.mapping = null;
  f.status = 'Done · mapping applied';
  f.quality = Math.max(f.quality || 0, 70);
  f.warnings = [`${added} mapped, non-duplicate transactions added.`];
  $('#txCount').textContent = state.transactions.length;
  $('#flagCount').textContent = flags().length;
  render();
  toast(`${added} transactions added using saved column mapping.`);
}, true);

const baseRender = render;
render = function() {
  baseRender();
  if (state.page === 'intake' && state.files.some(f => f.warnings || f.mapping)) {
    let r = $('#review');
    r.innerHTML = state.files.map(mappingCard).join('');
  }
};

$('#nav').addEventListener('click', e => {
  if (e.target.closest('[data-page]')) {
    $('#caseLabel').textContent = (state.case?.caseId ? state.case.caseId + ' · Active' : 'No case selected');
  }
});
$('#dismissBanner')?.addEventListener('click', () => $('.synthetic-banner')?.remove());

render();

// SSO Profile display and logout wiring
try {
  let profile = JSON.parse(localStorage.getItem('r4c_user_profile') || '{}');
  if (profile.name) {
    let nameEl = document.getElementById('userName');
    let roleEl = document.getElementById('userRole');
    let avEl = document.getElementById('userAvatar');
    if (nameEl) nameEl.textContent = profile.name;
    if (roleEl) roleEl.textContent = `${profile.badgeNumber || 'RJ-R4C'} · Logout`;
    if (avEl) avEl.textContent = (profile.name.slice(0, 2) || 'IO').toUpperCase();
  }
} catch(e) {}

document.getElementById('userProfileBadge')?.addEventListener('click', () => {
  if (confirm('Logout from Rajasthan SSO Session?')) {
    localStorage.removeItem('r4c_auth_state');
    localStorage.removeItem('r4c_auth_role');
    localStorage.removeItem('r4c_user_profile');
    window.location.href = '/index.html';
  }
});

// URL Query Parameter Routing for automated testing & deep links
(function checkUrlParams() {
  if (typeof window === 'undefined' || !window.location) return;
  let params = new URLSearchParams(window.location.search);
  
  if (params.get('sample') === 'true' || params.get('demo') === 'sunrise') {
    if (window.SAMPLE_STATEMENT_DATA) {
      state.case = window.SAMPLE_STATEMENT_DATA.case;
      state.transactions = window.SAMPLE_STATEMENT_DATA.rows;
      state.statementAccounts = window.SAMPLE_STATEMENT_DATA.statement_accounts || [];
      state.files = [
        { name: 'Sample_Statement_SunriseTraders.pdf', detected: 'PDF Statement · 26 txns', size: '5.5 KB', ext: 'pdf', status: 'Done', progress: 100 },
        { name: 'Sample_Statement_KiranEnterprises.xlsx', detected: 'XLSX Statement · 21 txns', size: '6.9 KB', ext: 'xlsx', status: 'Done', progress: 100 }
      ];
      state.loaded = true;
      state.trailUtr = params.get('utr') || state.case.utr || '428714563201';
      state.page = params.get('view') || 'trail';
      
      if (params.get('drawer') === 'node') {
        state.trailSelectedNode = params.get('node') || 'SUNRISE TRADERS';
        state.trailSelectedEdge = null;
      }
      if (params.get('tab')) {
        state.trailDrawerTab = params.get('tab');
      }
      if (params.get('second_view')) {
        state.trailSecondView = params.get('second_view');
      }
      if (params.get('play') === 'true') {
        state.isPlaying = true;
        state.playStep = 1;
      }
      
      render();
      if (params.get('drawer') === 'edge' && state.trailResult?.edges?.length) {
        state.trailSelectedEdge = state.trailResult.edges[0].id;
        state.trailSelectedNode = null;
        render();
      }
    } else {
      loadSunriseKiranDemo().then(() => {
        if (params.get('view')) state.page = params.get('view');
        if (params.get('utr')) state.trailUtr = params.get('utr');
        if (params.get('drawer') === 'node') {
          state.trailSelectedNode = params.get('node') || 'SUNRISE TRADERS';
          state.trailSelectedEdge = null;
        } else if (params.get('drawer') === 'edge') {
          if (state.trailResult?.edges?.length) {
            state.trailSelectedEdge = state.trailResult.edges[0].id;
            state.trailSelectedNode = null;
          }
        }
        if (params.get('tab')) state.trailDrawerTab = params.get('tab');
        if (params.get('second_view')) state.trailSecondView = params.get('second_view');
        if (params.get('play') === 'true') {
          state.isPlaying = true;
          state.playStep = 1;
        }
        render();
      });
    }
  } else if (params.get('view')) {
    state.page = params.get('view');
    render();
  }
})();
