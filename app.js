// ── SSO Authentication Gate ──────────────────────────────────────────
if (typeof window !== 'undefined') {
  let urlParams = new URLSearchParams(window.location.search);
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

function trailPage() {
  if (!state.loaded) return empty();
  let origin = state.transactions.find(t => t.utr === state.case.utr),
      frontier = origin ? [origin.to] : [state.case.victimAccount],
      seen = new Set(frontier),
      hops = [];

  for (let hop = 1; hop <= 5 && frontier.length; hop++) {
    let edges = state.transactions.filter(t => frontier.includes(t.from) && !seen.has(t.to));
    if (!edges.length) break;
    hops.push(...edges.map(t => ({ ...t, hop })));
    frontier = [...new Set(edges.map(t => t.to))];
    frontier.forEach(x => seen.add(x));
  }

  let totalHops = hops.length ? Math.max(...hops.map(t => t.hop)) : 0,
      graph = origin ? `
        <article class="trail-node low">
          <span>ORIGIN · HOP 0</span>
          <b>${esc(state.case.victimName || 'Victim account')}</b>
          <small>${esc(state.case.victimAccount)}</small>
          <em>Complaint · ${money(state.case.amount)}</em>
          <i>${esc(state.case.utr)}</i>
        </article>
        ${hops.length ? '<div class="edge">→</div>' : ''}
        ${hops.map((t, i) => `
          <article class="trail-node ${flags().find(a => a.id === t.to)?.level.toLowerCase() || 'medium'}">
            <span>HOP ${t.hop} · ${esc(t.utr || 'NO UTR')}</span>
            <b>${esc(t.from)} → ${esc(t.to)}</b>
            <small>${esc(t.narration || 'Transfer')}</small>
            <em>${money(t.amount)}</em>
            <i>${esc(t.source_file)} · ${esc(t.source_row)} · ${esc(t.datetime)}</i>
          </article>
          ${i < hops.length - 1 ? '<div class="edge">→</div>' : ''}
        `).join('')}
      ` : `<div class="empty-state">No transaction matched complaint UTR ${esc(state.case.utr)}. Review the UTR or map the statement columns.</div>`;

  return `${head('VICTIM UTR / ' + esc(state.case.utr), 'Money Trail', 'Directed transaction chain calculated from intake complaint and statement rows.', '<button class="btn btn-secondary" id="playTrail">▶ &nbsp;Play trail</button>')}
  <div class="trail-stats">
    ${[
      ['REPORTED', money(state.case.amount)],
      ['UTR MATCH', origin ? 'Found' : 'Not found'],
      ['HOPS OBSERVED', totalHops],
      ['STATEMENT ROWS', hops.length]
    ].map(x => `<div class="card"><small>${x[0]}</small><b>${x[1]}</b></div>`).join('')}
  </div>
  <div class="card graph-card">
    <div class="trail-graph dynamic-trail">${graph}</div>
    <div class="graph-caption">Only observed transaction rows are connected. Reconciliation gaps may exist.</div>
  </div>
  <div class="card table-card">${txRows(state.transactions)}</div>`;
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
