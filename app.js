// PanelShop OS — Application Logic (100% LocalStorage, Zero-Install)

const STORAGE_KEY = 'panelshop_os_v1';
const STAGES = ['RFQ', 'Design / CAD', 'Parts Ordered', 'Fab & Wiring', 'QA / FAT', 'Shipped'];

let state = loadState();
let activeQuoteId = null;
let activeJobId = null;
let editingPartId = null;

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.settings && parsed.settings.shopName === 'Apex Industrial Controls LLC') {
        parsed.settings.shopName = 'Celestial Group LLC';
        parsed.settings.email = 'quotes@celestialgroupllc.com';
        parsed.settings.website = 'www.celestialgroupllc.com';
      }
      return parsed;
    }
  } catch (e) {
    console.warn('Could not load saved state, using starter data.', e);
  }
  return deepClone(INITIAL_DATA);
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  updateSidebarMeta();
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtMoney(n) {
  const num = Number(n) || 0;
  return '$' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// ---------- QUOTE FINANCIAL ENGINE ----------
function calcQuote(q) {
  const s = state.settings;
  const qty = Math.max(1, Number(q.qty) || 1);
  let bomCost = 0;
  let bomSell = 0;

  (q.bom || []).forEach(row => {
    const lineCost = (Number(row.qty) || 0) * (Number(row.unitCost) || 0);
    const lineSell = lineCost * (1 + (Number(row.markup) || 0) / 100);
    bomCost += lineCost;
    bomSell += lineSell;
  });

  const consumablesPct = Number(q.consumablesPct) || 0;
  const consumablesCost = bomCost * (consumablesPct / 100);
  const consumablesSell = consumablesCost * (1 + (Number(s.defaultMarkup) || 25) / 100);

  const laborSell =
    (Number(q.hrsDesign) || 0) * (Number(s.rateDesign) || 110) +
    (Number(q.hrsPlc) || 0) * (Number(s.ratePlc) || 125) +
    (Number(q.hrsFab) || 0) * (Number(s.rateFab) || 85) +
    (Number(q.hrsWire) || 0) * (Number(s.rateWire) || 85) +
    (Number(q.hrsQa) || 0) * (Number(s.rateQa) || 95);

  // Estimate internal labor cost at ~55% of billable shop rate for margin visibility
  const laborCost = laborSell * 0.55;
  const otherFees = Number(q.otherFees) || 0;

  const unitCost = bomCost + consumablesCost + laborCost + otherFees;
  const unitSell = bomSell + consumablesSell + laborSell + otherFees;
  const totalCost = unitCost * qty;
  const totalSell = unitSell * qty;
  const profit = totalSell - totalCost;
  const marginPct = totalSell > 0 ? (profit / totalSell) * 100 : 0;

  return {
    qty, bomCost, bomSell, consumablesCost, consumablesSell,
    laborCost, laborSell, otherFees, unitCost, unitSell, totalCost, totalSell, profit, marginPct
  };
}

// ---------- NAVIGATION ----------
function switchView(viewName) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === viewName));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add('active');

  if (viewName === 'dashboard') renderDashboard();
  if (viewName === 'quotes') { closeQuoteEditor(); renderQuotesTable(); }
  if (viewName === 'jobs') { closeJobDetail(); renderJobsTable(); }
  if (viewName === 'parts') renderPartsTable();
  if (viewName === 'calculators') renderCalculators();
  if (viewName === 'compliance') renderCompliance();
  if (viewName === 'settings') renderSettings();
}

function updateSidebarMeta() {
  const name = state.settings.shopName || 'Celestial Group LLC';
  document.getElementById('sidebarShopName').textContent = name;
  const mobName = document.getElementById('mobileShopName');
  if (mobName) mobName.textContent = name;
  const ulDone = state.ulChecklist.filter(x => x.done).length;
  const ulPct = Math.round((ulDone / Math.max(1, state.ulChecklist.length)) * 100);
  document.getElementById('sidebarUlPct').textContent = `${ulPct}%`;
  document.getElementById('sidebarUlBar').style.width = `${ulPct}%`;
}

function toggleMobileSidebar(forceOpen) {
  const sb = document.getElementById('sidebar');
  const bd = document.getElementById('sidebarBackdrop');
  if (!sb || !bd) return;
  const open = typeof forceOpen === 'boolean' ? forceOpen : !sb.classList.contains('open');
  sb.classList.toggle('open', open);
  bd.classList.toggle('open', open);
}

// ---------- DASHBOARD ----------
function renderDashboard() {
  const activeJobs = state.jobs.filter(j => j.stage !== 'Shipped');
  const openQuotes = state.quotes.filter(q => q.status === 'Draft' || q.status === 'Sent');
  const pipelineVal = openQuotes.reduce((sum, q) => sum + calcQuote(q).totalSell, 0);
  const activeJobVal = activeJobs.reduce((sum, j) => sum + (Number(j.value) || 0), 0);
  const avgMargin = state.quotes.length
    ? state.quotes.reduce((s, q) => s + calcQuote(q).marginPct, 0) / state.quotes.length
    : 0;
  const ulDone = state.ulChecklist.filter(x => x.done).length;
  const ulPct = Math.round((ulDone / Math.max(1, state.ulChecklist.length)) * 100);

  document.getElementById('dashboardKpis').innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Active Shop Jobs</div>
      <div class="kpi-value">${activeJobs.length}</div>
      <div class="kpi-sub">${fmtMoney(activeJobVal)} in production</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Open Quote Pipeline</div>
      <div class="kpi-value">${fmtMoney(pipelineVal)}</div>
      <div class="kpi-sub">${openQuotes.length} open quote(s)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Avg Quoted Margin</div>
      <div class="kpi-value">${avgMargin.toFixed(1)}%</div>
      <div class="kpi-sub">Across ${state.quotes.length} quote(s)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">UL 508A Readiness</div>
      <div class="kpi-value">${ulPct}%</div>
      <div class="kpi-sub">${ulDone} of ${state.ulChecklist.length} milestones complete</div>
    </div>
  `;

  document.getElementById('pipelineCount').textContent = `${state.jobs.length} total job(s)`;
  document.getElementById('pipelineBoard').innerHTML = STAGES.map(stage => {
    const items = state.jobs.filter(j => j.stage === stage);
    return `
      <div class="pipeline-col">
        <div class="pipeline-col-header">
          <span>${esc(stage)}</span>
          <span class="badge badge-neutral">${items.length}</span>
        </div>
        ${items.length ? items.map(j => `
          <div class="pipeline-card" onclick="openJobFromAny('${j.id}')">
            <div class="pipeline-card-title">${esc(j.jobNumber)}</div>
            <div class="pipeline-card-meta">${esc(j.customer)}</div>
            <div class="pipeline-card-meta">${esc(j.project)}</div>
            <div class="pipeline-card-meta" style="margin-top:5px;">Due: ${esc(j.dueDate || 'TBD')}</div>
          </div>
        `).join('') : '<div style="font-size:12px;color:#94a3b8;padding:8px 2px;">No jobs</div>'}
      </div>
    `;
  }).join('');

  document.getElementById('dashRecentQuotes').innerHTML = state.quotes.length
    ? `<table class="data-table compact-table">
        <thead><tr><th>Quote #</th><th>Customer</th><th>Status</th><th class="num">Sell</th></tr></thead>
        <tbody>
          ${state.quotes.slice(0, 5).map(q => {
            const c = calcQuote(q);
            return `<tr style="cursor:pointer" onclick="openQuoteFromAny('${q.id}')">
              <td><strong>${esc(q.number)}</strong></td>
              <td>${esc(q.customer)}</td>
              <td>${statusBadge(q.status)}</td>
              <td class="num">${fmtMoney(c.totalSell)}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>`
    : '<p class="subtitle">No quotes yet. Click "+ New Quote / BOM" to create one.</p>';

  const nextUl = state.ulChecklist.filter(x => !x.done).slice(0, 4);
  document.getElementById('dashNextMilestones').innerHTML = nextUl.length
    ? nextUl.map(item => `
        <div class="check-item">
          <input type="checkbox" onchange="toggleChecklist('ulChecklist','${item.id}',true)" />
          <div>
            <div class="check-text"><strong>${esc(item.title)}</strong></div>
            <div class="check-note">${esc(item.note)}</div>
          </div>
        </div>
      `).join('')
    : '<p class="subtitle">All UL 508A checklist milestones completed!</p>';
}

function statusBadge(st) {
  const map = {
    Draft: 'badge-neutral',
    Sent: 'badge-blue',
    Approved: 'badge-green',
    Lost: 'badge-red',
    RFQ: 'badge-neutral',
    'Design / CAD': 'badge-blue',
    'Parts Ordered': 'badge-amber',
    'Fab & Wiring': 'badge-blue',
    'QA / FAT': 'badge-amber',
    Shipped: 'badge-green'
  };
  return `<span class="badge ${map[st] || 'badge-neutral'}">${esc(st)}</span>`;
}

// ---------- QUOTES & BOM ESTIMATOR ----------
function renderQuotesTable() {
  const tbody = document.getElementById('quotesTableBody');
  if (!state.quotes.length) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:24px;color:#64748b;">No quotes yet. Create your first quote above.</td></tr>';
    return;
  }
  tbody.innerHTML = state.quotes.map(q => {
    const c = calcQuote(q);
    return `
      <tr>
        <td><strong>${esc(q.number)}</strong></td>
        <td>
          <div><strong>${esc(q.customer || 'Unnamed Customer')}</strong></div>
          <div style="font-size:12px;color:#64748b;">${esc(q.project)}</div>
        </td>
        <td><span class="badge badge-neutral">${esc(q.scope)}</span></td>
        <td>${statusBadge(q.status)}</td>
        <td class="num">${fmtMoney(c.totalCost)}</td>
        <td class="num"><strong>${fmtMoney(c.totalSell)}</strong></td>
        <td class="num">${c.marginPct.toFixed(1)}%</td>
        <td>
          <button class="btn btn-sm btn-secondary" onclick="openQuoteEditor('${q.id}')">Edit</button>
          <button class="btn btn-sm btn-ghost" onclick="deleteQuote('${q.id}')" title="Delete">🗑️</button>
        </td>
      </tr>
    `;
  }).join('');
}

function openQuoteFromAny(id) {
  switchView('quotes');
  openQuoteEditor(id);
}

function createNewQuote() {
  const nextNum = `Q-${new Date().getFullYear()}-${String(state.quotes.length + 1).padStart(3, '0')}`;
  const q = {
    id: uid('q'),
    number: nextNum,
    status: 'Draft',
    customer: '',
    contact: '',
    project: '',
    scope: 'Build-to-Print',
    leadTime: '4–6 weeks ARO',
    nema: 'NEMA 12',
    voltage: '120VAC / 24VDC',
    hrsDesign: 4,
    hrsPlc: 0,
    hrsFab: 4,
    hrsWire: 12,
    hrsQa: 3,
    consumablesPct: state.settings.defaultConsumables || 10,
    otherFees: 0,
    qty: 1,
    notes: '',
    bom: []
  };
  state.quotes.unshift(q);
  saveState();
  openQuoteEditor(q.id);
}

function createQuoteFromKit(kitKey) {
  const kit = QUOTE_STARTER_KITS[kitKey];
  if (!kit) return;
  const nextNum = `Q-${new Date().getFullYear()}-${String(state.quotes.length + 1).padStart(3, '0')}`;
  const q = {
    id: uid('q'),
    number: nextNum,
    status: 'Draft',
    customer: '',
    contact: '',
    qty: 1,
    ...deepClone(kit)
  };
  state.quotes.unshift(q);
  saveState();
  openQuoteEditor(q.id);
  toast(`Loaded starter kit: ${kit.project}`);
}

function openQuoteEditor(id) {
  const q = state.quotes.find(x => x.id === id);
  if (!q) return;
  activeQuoteId = id;

  document.getElementById('quotesListContainer').style.display = 'none';
  document.getElementById('quoteEditorContainer').style.display = 'block';

  document.getElementById('qeTitle').textContent = `Quote ${q.number}`;
  document.getElementById('qeStatusBadge').textContent = q.status;
  document.getElementById('qeNumber').value = q.number || '';
  document.getElementById('qeStatus').value = q.status || 'Draft';
  document.getElementById('qeCustomer').value = q.customer || '';
  document.getElementById('qeContact').value = q.contact || '';
  document.getElementById('qeProject').value = q.project || '';
  document.getElementById('qeScope').value = q.scope || 'Build-to-Print';
  document.getElementById('qeLeadTime').value = q.leadTime || '';
  document.getElementById('qeNema').value = q.nema || 'NEMA 12';
  document.getElementById('qeVoltage').value = q.voltage || '';
  document.getElementById('qeHrsDesign').value = q.hrsDesign ?? 0;
  document.getElementById('qeHrsPlc').value = q.hrsPlc ?? 0;
  document.getElementById('qeHrsFab').value = q.hrsFab ?? 0;
  document.getElementById('qeHrsWire').value = q.hrsWire ?? 0;
  document.getElementById('qeHrsQa').value = q.hrsQa ?? 0;
  document.getElementById('qeConsumablesPct').value = q.consumablesPct ?? 10;
  document.getElementById('qeOtherFees').value = q.otherFees ?? 0;
  document.getElementById('qeQty').value = q.qty ?? 1;
  document.getElementById('qeNotes').value = q.notes || '';

  const s = state.settings;
  document.getElementById('rateDesignTag').textContent = `@ $${s.rateDesign}/hr`;
  document.getElementById('ratePlcTag').textContent = `@ $${s.ratePlc}/hr`;
  document.getElementById('rateFabTag').textContent = `@ $${s.rateFab}/hr`;
  document.getElementById('rateWireTag').textContent = `@ $${s.rateWire}/hr`;
  document.getElementById('rateQaTag').textContent = `@ $${s.rateQa}/hr`;

  renderQuoteBomRows(q);
  updateQuoteSummaryLive();
}

function closeQuoteEditor() {
  activeQuoteId = null;
  document.getElementById('quoteEditorContainer').style.display = 'none';
  document.getElementById('quotesListContainer').style.display = 'block';
}

function renderQuoteBomRows(q) {
  const tbody = document.getElementById('qeBomBody');
  if (!q.bom.length) {
    tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:18px;color:#64748b;">No BOM lines yet. Add a line, pick from library, or import a CSV.</td></tr>';
    return;
  }
  tbody.innerHTML = q.bom.map((row, idx) => {
    const lineSell = (Number(row.qty) || 0) * (Number(row.unitCost) || 0) * (1 + (Number(row.markup) || 0) / 100);
    return `
      <tr>
        <td><input type="text" value="${esc(row.partNum)}" onchange="updateBomField(${idx},'partNum',this.value)" /></td>
        <td><input type="text" value="${esc(row.mfr)}" onchange="updateBomField(${idx},'mfr',this.value)" /></td>
        <td><input type="text" value="${esc(row.desc)}" onchange="updateBomField(${idx},'desc',this.value)" /></td>
        <td>
          <select onchange="updateBomField(${idx},'ulStatus',this.value)">
            ${['UL Listed', 'UL Recognized', 'Non-UL'].map(u => `<option ${row.ulStatus === u ? 'selected' : ''}>${u}</option>`).join('')}
          </select>
        </td>
        <td><input type="number" class="num-input" min="0" step="1" value="${row.qty}" oninput="updateBomField(${idx},'qty',this.value)" /></td>
        <td><input type="number" class="num-input" min="0" step="0.01" value="${row.unitCost}" oninput="updateBomField(${idx},'unitCost',this.value)" /></td>
        <td><input type="number" class="num-input" min="0" step="1" value="${row.markup}" oninput="updateBomField(${idx},'markup',this.value)" /></td>
        <td class="num" id="bomLineSell-${idx}">${fmtMoney(lineSell)}</td>
        <td><button class="btn-icon" onclick="removeBomRow(${idx})" title="Remove">✕</button></td>
      </tr>
    `;
  }).join('');
}

function updateBomField(idx, field, val) {
  const q = state.quotes.find(x => x.id === activeQuoteId);
  if (!q || !q.bom[idx]) return;
  q.bom[idx][field] = ['qty', 'unitCost', 'markup'].includes(field) ? Number(val) || 0 : val;
  const row = q.bom[idx];
  const lineSell = (Number(row.qty) || 0) * (Number(row.unitCost) || 0) * (1 + (Number(row.markup) || 0) / 100);
  const cell = document.getElementById(`bomLineSell-${idx}`);
  if (cell) cell.textContent = fmtMoney(lineSell);
  updateQuoteSummaryLive();
}

function removeBomRow(idx) {
  const q = state.quotes.find(x => x.id === activeQuoteId);
  if (!q) return;
  q.bom.splice(idx, 1);
  renderQuoteBomRows(q);
  updateQuoteSummaryLive();
}

function syncQuoteFormToObject() {
  const q = state.quotes.find(x => x.id === activeQuoteId);
  if (!q) return null;
  q.number = document.getElementById('qeNumber').value.trim();
  q.status = document.getElementById('qeStatus').value;
  q.customer = document.getElementById('qeCustomer').value.trim();
  q.contact = document.getElementById('qeContact').value.trim();
  q.project = document.getElementById('qeProject').value.trim();
  q.scope = document.getElementById('qeScope').value;
  q.leadTime = document.getElementById('qeLeadTime').value.trim();
  q.nema = document.getElementById('qeNema').value;
  q.voltage = document.getElementById('qeVoltage').value.trim();
  q.hrsDesign = Number(document.getElementById('qeHrsDesign').value) || 0;
  q.hrsPlc = Number(document.getElementById('qeHrsPlc').value) || 0;
  q.hrsFab = Number(document.getElementById('qeHrsFab').value) || 0;
  q.hrsWire = Number(document.getElementById('qeHrsWire').value) || 0;
  q.hrsQa = Number(document.getElementById('qeHrsQa').value) || 0;
  q.consumablesPct = Number(document.getElementById('qeConsumablesPct').value) || 0;
  q.otherFees = Number(document.getElementById('qeOtherFees').value) || 0;
  q.qty = Math.max(1, Number(document.getElementById('qeQty').value) || 1);
  q.notes = document.getElementById('qeNotes').value;
  return q;
}

function updateQuoteSummaryLive() {
  const q = syncQuoteFormToObject();
  if (!q) return;
  const c = calcQuote(q);
  const marginClass = c.marginPct >= 30 ? 'margin-good' : c.marginPct >= 18 ? 'margin-warn' : 'margin-bad';
  document.getElementById('qeFinancialSummary').innerHTML = `
    <div class="summary-row"><span>BOM Materials (Sell / Unit)</span><span>${fmtMoney(c.bomSell)}</span></div>
    <div class="summary-row"><span>Wire &amp; Consumables (${q.consumablesPct}%)</span><span>${fmtMoney(c.consumablesSell)}</span></div>
    <div class="summary-row"><span>Engineering &amp; Shop Labor</span><span>${fmtMoney(c.laborSell)}</span></div>
    <div class="summary-row"><span>UL / Field Eval / Shipping</span><span>${fmtMoney(c.otherFees)}</span></div>
    <div class="summary-row"><span>Unit Price (× ${c.qty})</span><strong>${fmtMoney(c.unitSell)}</strong></div>
    <div class="summary-row total"><span>Total Customer Quote</span><span>${fmtMoney(c.totalSell)}</span></div>
    <div class="summary-row"><span>Est. Internal Cost</span><span>${fmtMoney(c.totalCost)}</span></div>
    <div class="summary-row ${marginClass}"><span>Est. Gross Profit / Margin</span><span>${fmtMoney(c.profit)} (${c.marginPct.toFixed(1)}%)</span></div>
  `;
}

function deleteQuote(id) {
  if (!confirm('Delete this quote?')) return;
  state.quotes = state.quotes.filter(q => q.id !== id);
  saveState();
  renderQuotesTable();
  toast('Quote deleted');
}

function convertQuoteToJob() {
  const q = syncQuoteFormToObject();
  if (!q) return;
  q.status = 'Approved';
  const c = calcQuote(q);
  const nextIdx = state.jobs.length + 1;
  const yr = new Date().getFullYear();
  const job = {
    id: uid('j'),
    jobNumber: `JOB-${yr}-${String(nextIdx).padStart(3, '0')}`,
    serial: `PNL-${String(yr).slice(-2)}${String(nextIdx).padStart(3, '0')}`,
    stage: q.scope === 'Full-Service' ? 'Design / CAD' : 'Parts Ordered',
    customer: q.customer || 'Unnamed Customer',
    po: '',
    dueDate: '',
    project: q.project || 'Control Panel Build',
    scope: q.scope,
    nema: q.nema,
    voltage: q.voltage,
    sccr: 'TBD (Per UL 508A SB)',
    drawingRev: 'Rev A',
    tech: '',
    value: Number(c.totalSell.toFixed(2)),
    notes: q.notes || '',
    parts: (q.bom || []).map(b => ({
      partNum: b.partNum,
      mfr: b.mfr,
      desc: b.desc,
      qty: b.qty * (q.qty || 1),
      status: 'To Order',
      vendorPo: '',
      lotSerial: ''
    })),
    fat: {
      inspector: '',
      date: '',
      hipot: '',
      items: deepClone(DEFAULT_FAT_TEMPLATE)
    }
  };
  state.jobs.unshift(job);
  saveState();
  toast(`Created ${job.jobNumber} from ${q.number}`);
  openJobFromAny(job.id);
}

// ---------- JOBS, TRACEABILITY & FAT ----------
function renderJobsTable() {
  const tbody = document.getElementById('jobsTableBody');
  if (!state.jobs.length) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:24px;color:#64748b;">No jobs yet. Convert a quote or create a blank job.</td></tr>';
    return;
  }
  tbody.innerHTML = state.jobs.map(j => {
    const items = (j.fat && j.fat.items) || [];
    const passed = items.filter(i => i.status === 'Pass' || i.status === 'N/A').length;
    return `
      <tr>
        <td><strong>${esc(j.jobNumber)}</strong></td>
        <td><code>${esc(j.serial)}</code></td>
        <td>
          <div><strong>${esc(j.customer)}</strong></div>
          <div style="font-size:12px;color:#64748b;">${esc(j.project)}</div>
        </td>
        <td>${esc(j.po || '—')}</td>
        <td>${statusBadge(j.stage)}</td>
        <td>${esc(j.dueDate || 'TBD')}</td>
        <td>${passed} / ${items.length}</td>
        <td>
          <button class="btn btn-sm btn-secondary" onclick="openJobDetail('${j.id}')">Open</button>
          <button class="btn btn-sm btn-ghost" onclick="deleteJob('${j.id}')" title="Delete">🗑️</button>
        </td>
      </tr>
    `;
  }).join('');
}

function openJobFromAny(id) {
  switchView('jobs');
  openJobDetail(id);
}

function createBlankJob() {
  const nextIdx = state.jobs.length + 1;
  const yr = new Date().getFullYear();
  const job = {
    id: uid('j'),
    jobNumber: `JOB-${yr}-${String(nextIdx).padStart(3, '0')}`,
    serial: `PNL-${String(yr).slice(-2)}${String(nextIdx).padStart(3, '0')}`,
    stage: 'Design / CAD',
    customer: '',
    po: '',
    dueDate: '',
    project: '',
    scope: 'Build-to-Print',
    nema: 'NEMA 12',
    voltage: '120VAC / 24VDC',
    sccr: '5kA RMS Sym',
    drawingRev: 'Rev A',
    tech: '',
    value: 0,
    notes: '',
    parts: [],
    fat: { inspector: '', date: '', hipot: '', items: deepClone(DEFAULT_FAT_TEMPLATE) }
  };
  state.jobs.unshift(job);
  saveState();
  openJobDetail(job.id);
}

function openJobDetail(id) {
  const j = state.jobs.find(x => x.id === id);
  if (!j) return;
  activeJobId = id;
  if (!j.fat) j.fat = { inspector: '', date: '', hipot: '', items: deepClone(DEFAULT_FAT_TEMPLATE) };

  document.getElementById('jobsListContainer').style.display = 'none';
  document.getElementById('jobDetailContainer').style.display = 'block';

  document.getElementById('jdTitle').textContent = `${j.jobNumber} — ${j.serial || 'No Serial'}`;
  document.getElementById('jdStageBadge').textContent = j.stage;

  document.getElementById('jdJobNumber').value = j.jobNumber || '';
  document.getElementById('jdSerial').value = j.serial || '';
  document.getElementById('jdStage').value = j.stage || 'Design / CAD';
  document.getElementById('jdCustomer').value = j.customer || '';
  document.getElementById('jdPo').value = j.po || '';
  document.getElementById('jdDueDate').value = j.dueDate || '';
  document.getElementById('jdProject').value = j.project || '';
  document.getElementById('jdScope').value = j.scope || 'Build-to-Print';
  document.getElementById('jdNema').value = j.nema || '';
  document.getElementById('jdVoltage').value = j.voltage || '';
  document.getElementById('jdSccr').value = j.sccr || '';
  document.getElementById('jdFla').value = j.fla || '';
  document.getElementById('jdDrawingRev').value = j.drawingRev || '';
  document.getElementById('jdTech').value = j.tech || '';
  document.getElementById('jdValue').value = j.value ?? 0;
  document.getElementById('jdNotes').value = j.notes || '';

  document.getElementById('jdFatInspector').value = j.fat.inspector || '';
  document.getElementById('jdFatDate').value = j.fat.date || '';
  document.getElementById('jdFatHipot').value = j.fat.hipot || '';

  renderJobParts(j);
  renderJobFat(j);
  if (!Array.isArray(j.wires)) j.wires = [];
  renderJobWires(j);
}

function closeJobDetail() {
  activeJobId = null;
  document.getElementById('jobDetailContainer').style.display = 'none';
  document.getElementById('jobsListContainer').style.display = 'block';
}

function renderJobParts(j) {
  const tbody = document.getElementById('jdPartsBody');
  if (!j.parts.length) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:18px;color:#64748b;">No components logged yet. Click "+ Add Component" to track procurement &amp; lot/serial numbers.</td></tr>';
    return;
  }
  tbody.innerHTML = j.parts.map((p, idx) => `
    <tr>
      <td><input type="text" value="${esc(p.partNum)}" onchange="updateJobPart(${idx},'partNum',this.value)" /></td>
      <td><input type="text" value="${esc(p.mfr)}" onchange="updateJobPart(${idx},'mfr',this.value)" /></td>
      <td><input type="text" value="${esc(p.desc)}" onchange="updateJobPart(${idx},'desc',this.value)" /></td>
      <td><input type="number" class="num-input" value="${p.qty}" onchange="updateJobPart(${idx},'qty',this.value)" /></td>
      <td>
        <select onchange="updateJobPart(${idx},'status',this.value)">
          ${['To Order', 'Ordered', 'Received', 'Installed'].map(st => `<option ${p.status === st ? 'selected' : ''}>${st}</option>`).join('')}
        </select>
      </td>
      <td><input type="text" placeholder="Vendor / PO" value="${esc(p.vendorPo)}" onchange="updateJobPart(${idx},'vendorPo',this.value)" /></td>
      <td><input type="text" placeholder="Lot / S/N" value="${esc(p.lotSerial)}" onchange="updateJobPart(${idx},'lotSerial',this.value)" /></td>
      <td><button class="btn-icon" onclick="removeJobPart(${idx})">✕</button></td>
    </tr>
  `).join('');
}

function updateJobPart(idx, field, val) {
  const j = state.jobs.find(x => x.id === activeJobId);
  if (!j || !j.parts[idx]) return;
  j.parts[idx][field] = field === 'qty' ? Number(val) || 0 : val;
}

function removeJobPart(idx) {
  const j = state.jobs.find(x => x.id === activeJobId);
  if (!j) return;
  j.parts.splice(idx, 1);
  renderJobParts(j);
}

function renderJobFat(j) {
  const groups = {};
  j.fat.items.forEach((item, idx) => {
    if (!groups[item.group]) groups[item.group] = [];
    groups[item.group].push({ ...item, idx });
  });

  const passed = j.fat.items.filter(i => i.status === 'Pass' || i.status === 'N/A').length;
  document.getElementById('jdFatScore').textContent = `${passed} / ${j.fat.items.length} Verified`;

  document.getElementById('jdFatChecklist').innerHTML = Object.entries(groups).map(([grp, items]) => `
    <div class="check-group">
      <div class="check-group-title">${esc(grp)}</div>
      ${items.map(item => `
        <div class="fat-row">
          <span style="font-size:15px;">${item.status === 'Pass' ? '✅' : item.status === 'Fail' ? '❌' : item.status === 'N/A' ? '➖' : '⬜'}</span>
          <span>${esc(item.text)}</span>
          <select onchange="updateFatItem(${item.idx},'status',this.value)">
            ${['Pending', 'Pass', 'Fail', 'N/A'].map(st => `<option ${item.status === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
          <input type="text" placeholder="Notes / Reading" value="${esc(item.note)}" onchange="updateFatItem(${item.idx},'note',this.value)" />
        </div>
      `).join('')}
    </div>
  `).join('');
}

function updateFatItem(idx, field, val) {
  const j = state.jobs.find(x => x.id === activeJobId);
  if (!j || !j.fat.items[idx]) return;
  j.fat.items[idx][field] = val;
  if (field === 'status') renderJobFat(j);
}

function syncJobFormToObject() {
  const j = state.jobs.find(x => x.id === activeJobId);
  if (!j) return null;
  j.jobNumber = document.getElementById('jdJobNumber').value.trim();
  j.serial = document.getElementById('jdSerial').value.trim();
  j.stage = document.getElementById('jdStage').value;
  j.customer = document.getElementById('jdCustomer').value.trim();
  j.po = document.getElementById('jdPo').value.trim();
  j.dueDate = document.getElementById('jdDueDate').value;
  j.project = document.getElementById('jdProject').value.trim();
  j.scope = document.getElementById('jdScope').value;
  j.nema = document.getElementById('jdNema').value.trim();
  j.voltage = document.getElementById('jdVoltage').value.trim();
  j.sccr = document.getElementById('jdSccr').value.trim();
  j.fla = document.getElementById('jdFla').value.trim();
  j.drawingRev = document.getElementById('jdDrawingRev').value.trim();
  j.tech = document.getElementById('jdTech').value.trim();
  j.value = Number(document.getElementById('jdValue').value) || 0;
  j.notes = document.getElementById('jdNotes').value;
  j.fat.inspector = document.getElementById('jdFatInspector').value.trim();
  j.fat.date = document.getElementById('jdFatDate').value;
  j.fat.hipot = document.getElementById('jdFatHipot').value.trim();
  return j;
}

function deleteJob(id) {
  if (!confirm('Delete this job?')) return;
  state.jobs = state.jobs.filter(j => j.id !== id);
  saveState();
  renderJobsTable();
  toast('Job deleted');
}

// ---------- WIRE LIST & LABEL PRINTER EXPORT ----------
function renderJobWires(j) {
  const tbody = document.getElementById('jdWiresBody');
  if (!tbody) return;
  if (!j.wires || !j.wires.length) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:18px;color:#64748b;">No wires logged yet. Click "+ Add Wire" to build your wire list &amp; export Brady/Brother/Phoenix label CSVs.</td></tr>';
    return;
  }
  const circuits = Object.keys(NFPA_CIRCUIT_MAP);
  tbody.innerHTML = j.wires.map((w, idx) => `
    <tr>
      <td><input type="text" value="${esc(w.wireNum)}" onchange="updateJobWire(${idx},'wireNum',this.value)" placeholder="24V-201" /></td>
      <td>
        <select onchange="updateJobWire(${idx},'circuit',this.value)">
          ${circuits.map(c => `<option ${w.circuit === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
        </select>
      </td>
      <td><input type="text" value="${esc(w.color)}" onchange="updateJobWire(${idx},'color',this.value)" /></td>
      <td><input type="text" value="${esc(w.awg)}" onchange="updateJobWire(${idx},'awg',this.value)" /></td>
      <td><input type="text" value="${esc(w.from)}" onchange="updateJobWire(${idx},'from',this.value)" placeholder="PS1:+" /></td>
      <td><input type="text" value="${esc(w.to)}" onchange="updateJobWire(${idx},'to',this.value)" placeholder="TB2:1" /></td>
      <td style="text-align:center;"><input type="checkbox" ${w.checked ? 'checked' : ''} onchange="updateJobWire(${idx},'checked',this.checked)" /></td>
      <td><button class="btn-icon" onclick="removeJobWire(${idx})">✕</button></td>
    </tr>
  `).join('');
}

function updateJobWire(idx, field, val) {
  const j = state.jobs.find(x => x.id === activeJobId);
  if (!j || !j.wires[idx]) return;
  j.wires[idx][field] = val;
  if (field === 'circuit' && NFPA_CIRCUIT_MAP[val]) {
    j.wires[idx].color = NFPA_CIRCUIT_MAP[val].color;
    j.wires[idx].awg = NFPA_CIRCUIT_MAP[val].awg;
    renderJobWires(j);
  }
}

function removeJobWire(idx) {
  const j = state.jobs.find(x => x.id === activeJobId);
  if (!j) return;
  j.wires.splice(idx, 1);
  renderJobWires(j);
}

function exportWireLabelsCsv() {
  const j = syncJobFormToObject();
  if (!j || !j.wires || !j.wires.length) return toast('Add at least one wire first');
  // Standard 2-end wire label CSV (prints 2 labels per wire: From-end & To-end)
  const rows = [['LabelText', 'WireNumber', 'EndLocation', 'Color', 'AWG']];
  j.wires.forEach(w => {
    const num = (w.wireNum || '').replace(/,/g, '');
    rows.push([num, num, (w.from || '').replace(/,/g, ''), w.color, w.awg]);
    rows.push([num, num, (w.to || '').replace(/,/g, ''), w.color, w.awg]);
  });
  const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${j.jobNumber || 'panel'}-wire-labels-2x.csv`;
  a.click();
  toast(`Exported ${j.wires.length * 2} wire labels (2× ends) to CSV`);
}

function printWireCheckSheet() {
  const j = syncJobFormToObject();
  if (!j) return;
  const wires = j.wires || [];
  const html = `
    ${printHeaderHtml('Point-to-Point Continuity Check Sheet', `<strong>Job #:</strong> ${esc(j.jobNumber)}<br/><strong>Serial #:</strong> ${esc(j.serial)}<br/><strong>Drawing:</strong> ${esc(j.drawingRev)}`)}
    <table class="print-table">
      <thead>
        <tr><th>Wire #</th><th>Circuit</th><th>Color</th><th>AWG</th><th>From (Device:Term)</th><th>To (Device:Term)</th><th>Continuity</th></tr>
      </thead>
      <tbody>
        ${wires.map(w => `
          <tr>
            <td><strong>${esc(w.wireNum)}</strong></td>
            <td>${esc(w.circuit)}</td>
            <td>${esc(w.color)}</td>
            <td>${esc(w.awg)}</td>
            <td>${esc(w.from)}</td>
            <td>${esc(w.to)}</td>
            <td>${w.checked ? 'PASS' : '☐'}</td>
          </tr>
        `).join('') || '<tr><td colspan="7">No wires entered.</td></tr>'}
      </tbody>
    </table>
    <div class="print-signoff">
      <div><div class="sign-line">Wire Check Technician &amp; Date</div></div>
      <div><div class="sign-line">Multimeter Asset / Cal Due Date</div></div>
    </div>
  `;
  printDoc(html);
}

function printPanelNameplate() {
  const j = syncJobFormToObject();
  if (!j) return;
  const s = state.settings;
  const mfgDate = new Date().toISOString().slice(0, 7);
  const html = `
    <div style="max-width:5.5in;margin:24px auto;border:3px solid #000;border-radius:6px;padding:18px 22px;font-family:Arial,Helvetica,sans-serif;color:#000;">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #000;padding-bottom:10px;margin-bottom:12px;">
        <img src="assets/logo-engrave.svg" alt="${esc(s.shopName)}" style="height:44px;" />
        <div style="text-align:right;font-size:10px;font-weight:700;line-height:1.3;">
          INDUSTRIAL CONTROL PANEL<br/>
          BUILT TO NFPA 79 / UL 508A
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:12px;">
        <tr><td style="padding:4px 0;font-weight:700;width:42%;">SERIAL NUMBER:</td><td style="padding:4px 0;font-weight:800;">${esc(j.serial || 'TBD')}</td></tr>
        <tr><td style="padding:4px 0;font-weight:700;">MODEL / JOB #:</td><td style="padding:4px 0;">${esc(j.jobNumber)}</td></tr>
        <tr><td style="padding:4px 0;font-weight:700;">SUPPLY VOLTAGE:</td><td style="padding:4px 0;">${esc(j.voltage || '120VAC / 24VDC, 1Ph, 60Hz')}</td></tr>
        <tr><td style="padding:4px 0;font-weight:700;">FULL LOAD AMPS (FLA):</td><td style="padding:4px 0;">${esc(j.fla || 'TBD')}</td></tr>
        <tr><td style="padding:4px 0;font-weight:700;">SHORT-CIRCUIT RATING:</td><td style="padding:4px 0;">${esc(j.sccr || '5kA RMS SYM')}</td></tr>
        <tr><td style="padding:4px 0;font-weight:700;">ENCLOSURE TYPE:</td><td style="padding:4px 0;">${esc(j.nema || 'NEMA 12')}</td></tr>
        <tr><td style="padding:4px 0;font-weight:700;">SCHEMATIC / REV:</td><td style="padding:4px 0;">${esc(j.drawingRev || 'Rev A')}</td></tr>
        <tr><td style="padding:4px 0;font-weight:700;">MFG DATE (YYYY-MM):</td><td style="padding:4px 0;">${mfgDate}</td></tr>
      </table>
      <div style="border-top:1.5px solid #000;margin-top:10px;padding-top:6px;font-size:9.5px;display:flex;justify-content:space-between;">
        <span>${esc(s.shopName)} • ${esc(s.website || '')}</span>
        <span>DISCONNECT ALL POWER BEFORE SERVICING</span>
      </div>
    </div>
    <p style="text-align:center;font-size:11px;color:#475569;margin-top:14px;">
      Laser-Engrave / Lamacoid Nameplate Specification Sheet (Monochrome Vector Ready)
    </p>
  `;
  printDoc(html);
}

// ---------- PARTS LIBRARY ----------
function renderPartsTable() {
  const q = (document.getElementById('partsSearch').value || '').toLowerCase();
  const filtered = state.parts.filter(p =>
    `${p.partNum} ${p.mfr} ${p.category} ${p.desc} ${p.vendor}`.toLowerCase().includes(q)
  );
  const tbody = document.getElementById('partsTableBody');
  tbody.innerHTML = filtered.map(p => `
    <tr>
      <td><strong><code>${esc(p.partNum)}</code></strong></td>
      <td>${esc(p.mfr)}</td>
      <td>${esc(p.category)}</td>
      <td>${esc(p.desc)}</td>
      <td><span class="badge ${p.ulStatus === 'UL Listed' ? 'badge-green' : p.ulStatus === 'UL Recognized' ? 'badge-blue' : 'badge-amber'}">${esc(p.ulStatus)}</span></td>
      <td>${esc(p.vendor)}</td>
      <td class="num">${fmtMoney(p.cost)}</td>
      <td>
        <button class="btn btn-sm btn-secondary" onclick="openPartModal('${p.id}')">Edit</button>
        <button class="btn btn-sm btn-ghost" onclick="deletePart('${p.id}')">🗑️</button>
      </td>
    </tr>
  `).join('') || '<tr><td colspan="8" style="text-align:center;padding:20px;color:#64748b;">No matching parts.</td></tr>';
}

function openPartModal(id = null) {
  editingPartId = id;
  const p = id ? state.parts.find(x => x.id === id) : null;
  document.getElementById('partModalTitle').textContent = p ? 'Edit Library Part' : 'Add Part to Library';
  document.getElementById('pmPartNum').value = p ? p.partNum : '';
  document.getElementById('pmMfr').value = p ? p.mfr : '';
  document.getElementById('pmCategory').value = p ? p.category : 'Enclosure';
  document.getElementById('pmUlStatus').value = p ? p.ulStatus : 'UL Listed';
  document.getElementById('pmDesc').value = p ? p.desc : '';
  document.getElementById('pmVendor').value = p ? p.vendor : '';
  document.getElementById('pmCost').value = p ? p.cost : '';
  document.getElementById('partModal').style.display = 'grid';
}

function savePartModal() {
  const part = {
    id: editingPartId || uid('p'),
    partNum: document.getElementById('pmPartNum').value.trim(),
    mfr: document.getElementById('pmMfr').value.trim(),
    category: document.getElementById('pmCategory').value,
    ulStatus: document.getElementById('pmUlStatus').value,
    desc: document.getElementById('pmDesc').value.trim(),
    vendor: document.getElementById('pmVendor').value.trim(),
    cost: Number(document.getElementById('pmCost').value) || 0
  };
  if (!part.partNum) return toast('Part Number is required');
  if (editingPartId) {
    const idx = state.parts.findIndex(x => x.id === editingPartId);
    if (idx >= 0) state.parts[idx] = part;
  } else {
    state.parts.unshift(part);
  }
  saveState();
  document.getElementById('partModal').style.display = 'none';
  renderPartsTable();
  toast('Part saved to library');
}

function deletePart(id) {
  if (!confirm('Remove this part from the library?')) return;
  state.parts = state.parts.filter(p => p.id !== id);
  saveState();
  renderPartsTable();
  toast('Part removed');
}

// Library Picker for BOM
function openPickerModal() {
  document.getElementById('pickerSearch').value = '';
  renderPickerRows();
  document.getElementById('pickerModal').style.display = 'grid';
}

function renderPickerRows() {
  const q = (document.getElementById('pickerSearch').value || '').toLowerCase();
  const list = state.parts.filter(p => `${p.partNum} ${p.mfr} ${p.desc}`.toLowerCase().includes(q));
  document.getElementById('pickerTableBody').innerHTML = list.map(p => `
    <tr>
      <td><code>${esc(p.partNum)}</code></td>
      <td>${esc(p.mfr)}</td>
      <td>${esc(p.desc)}</td>
      <td>${esc(p.ulStatus)}</td>
      <td class="num">${fmtMoney(p.cost)}</td>
      <td><button class="btn btn-sm btn-primary" onclick="addLibraryPartToQuote('${p.id}')">+ Add</button></td>
    </tr>
  `).join('');
}

function addLibraryPartToQuote(partId) {
  const p = state.parts.find(x => x.id === partId);
  const q = state.quotes.find(x => x.id === activeQuoteId);
  if (!p || !q) return;
  q.bom.push({
    partNum: p.partNum,
    mfr: p.mfr,
    desc: p.desc,
    ulStatus: p.ulStatus,
    qty: 1,
    unitCost: p.cost,
    markup: state.settings.defaultMarkup || 25
  });
  renderQuoteBomRows(q);
  updateQuoteSummaryLive();
  toast(`Added ${p.partNum}`);
}

// CSV BOM Importer (expects columns: PartNum, Mfr, Description, Qty, UnitCost)
function handleBomCsvImport(file) {
  const reader = new FileReader();
  reader.onload = () => {
    const q = state.quotes.find(x => x.id === activeQuoteId);
    if (!q) return;
    const lines = reader.result.split(/\r?\n/).filter(l => l.trim());
    let added = 0;
    lines.forEach((line, idx) => {
      const cols = line.split(',').map(c => c.replace(/^"|"$/g, '').trim());
      if (idx === 0 && /part/i.test(cols[0])) return; // skip header row
      if (!cols[0]) return;
      q.bom.push({
        partNum: cols[0] || '',
        mfr: cols[1] || '',
        desc: cols[2] || '',
        ulStatus: 'UL Listed',
        qty: Number(cols[3]) || 1,
        unitCost: Number(cols[4]) || 0,
        markup: state.settings.defaultMarkup || 25
      });
      added++;
    });
    renderQuoteBomRows(q);
    updateQuoteSummaryLive();
    toast(`Imported ${added} BOM line(s)`);
  };
  reader.readAsText(file);
}

// ---------- ENGINEERING CALCULATORS ----------
let sccrComponents = [
  { name: 'Main Disconnect / UL 489 Circuit Breaker', type: 'Feeder / Main OCPD', sccr: 65, protection: 'None (Main)' },
  { name: 'Power Distribution Block (UL 1953)', type: 'Distribution', sccr: 10, protection: 'None (Standard)' },
  { name: 'Branch UL 489 Circuit Breakers', type: 'Branch OCPD', sccr: 10, protection: 'None (Standard)' },
  { name: '24VDC Industrial Power Supply (Input)', type: 'Power Supply', sccr: 5, protection: 'None (Standard)' }
];

let dcLoads = [
  { name: 'PLC + I/O Modules', qty: 1, amps: 1.2 },
  { name: 'HMI / Operator Touchpanel', qty: 1, amps: 0.8 },
  { name: '24VDC Solenoid Valves (Inductive)', qty: 6, amps: 0.45 },
  { name: 'Slim Interface Relays', qty: 12, amps: 0.02 }
];

function renderCalculators() {
  calcHeatLoad();
  calcWireSizing();
  renderSccrTable();
  renderDcBudget();
  calcFla();
}

function renderDcBudget() {
  const tbody = document.getElementById('dcBudgetBody');
  if (!tbody) return;
  tbody.innerHTML = dcLoads.map((l, idx) => `
    <tr>
      <td><input type="text" value="${esc(l.name)}" onchange="updateDcLoad(${idx},'name',this.value)" /></td>
      <td><input type="number" class="num-input" min="0" step="1" value="${l.qty}" oninput="updateDcLoad(${idx},'qty',this.value)" /></td>
      <td><input type="number" class="num-input" min="0" step="0.05" value="${l.amps}" oninput="updateDcLoad(${idx},'amps',this.value)" /></td>
      <td><button class="btn-icon" onclick="removeDcLoad(${idx})">✕</button></td>
    </tr>
  `).join('');
  updateDcBudgetSummary();
}

function updateDcLoad(idx, field, val) {
  if (!dcLoads[idx]) return;
  dcLoads[idx][field] = field === 'name' ? val : Number(val) || 0;
  updateDcBudgetSummary();
}

function removeDcLoad(idx) {
  dcLoads.splice(idx, 1);
  renderDcBudget();
}

function updateDcBudgetSummary() {
  const totalAmps = dcLoads.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.amps) || 0), 0);
  const totalWatts = totalAmps * 24;
  const withHeadroomAmps = totalAmps * 1.25;
  const withHeadroomWatts = withHeadroomAmps * 24;
  const standardSizes = [2.5, 5, 10, 20, 40];
  const recSize = standardSizes.find(sz => sz >= withHeadroomAmps) || Math.ceil(withHeadroomAmps);
  const isClass2 = withHeadroomWatts <= 100;

  document.getElementById('dcBudgetResult').innerHTML = `
    <div class="summary-lines">
      <div class="summary-row"><span>Total Connected 24VDC Load</span><strong>${totalAmps.toFixed(2)} A (${totalWatts.toFixed(0)} W)</strong></div>
      <div class="summary-row"><span>With 25% Design Headroom</span><strong>${withHeadroomAmps.toFixed(2)} A (${withHeadroomWatts.toFixed(0)} W)</strong></div>
      <div class="summary-row total"><span>Recommended 24VDC Power Supply</span><span>${recSize} A (${recSize * 24} W)</span></div>
    </div>
    <div style="margin-top:8px;font-size:12px;">
      ${isClass2
        ? '<span class="badge badge-green">NEC Class 2 Eligible (&le;100VA)</span> Per UL 508A (June 2025 rev.), use a Class 2 source certified to UL 1310, UL 61010-2-201, UL 61800-5-1, or UL 60947-4-1.'
        : '<span class="badge badge-amber">Non-Class 2 (&gt;100VA)</span> Requires UL 2367 electronic circuit breakers or supplementary branch fuses on 24VDC outputs. Add flyback diodes on DC solenoid coils!'}
    </div>
  `;
}

function calcFla() {
  const motor = Number(document.getElementById('flaMotor')?.value) || 0;
  const otherMotors = Number(document.getElementById('flaOtherMotors')?.value) || 0;
  const controls = Number(document.getElementById('flaControls')?.value) || 0;
  const aux = Number(document.getElementById('flaAux')?.value) || 0;

  // UL 508A Nameplate FLA = (Largest Motor * 1.25) + Other Motors + Controls + Aux
  const panelFla = (motor * 1.25) + otherMotors + controls + aux;
  const nameplateStr = motor > 0 ? `${panelFla.toFixed(1)} A (Largest Motor: ${motor.toFixed(1)} A)` : `${panelFla.toFixed(1)} A`;

  document.getElementById('flaResult').innerHTML = `
    <div class="summary-lines">
      <div class="summary-row"><span>Largest Motor × 125%</span><span>${(motor * 1.25).toFixed(1)} A</span></div>
      <div class="summary-row"><span>Other Motors + Controls + Aux</span><span>${(otherMotors + controls + aux).toFixed(1)} A</span></div>
      <div class="summary-row total"><span>UL 508A Nameplate FLA</span><span>${panelFla.toFixed(1)} A</span></div>
    </div>
    <div style="margin-top:8px;font-size:12px;color:#475569;">
      Copy into Job Overview FLA field: <code>${esc(nameplateStr)}</code>
    </div>
  `;
}

function calcHeatLoad() {
  const h = Number(document.getElementById('hcH')?.value) || 24;
  const w = Number(document.getElementById('hcW')?.value) || 24;
  const d = Number(document.getElementById('hcD')?.value) || 10;
  const mount = document.getElementById('hcMount')?.value || 'wall';
  const kFactor = Number(document.getElementById('hcMat')?.value) || 1.5; // W / (ft² · °F) approx scaled
  const watts = Number(document.getElementById('hcWatts')?.value) || 0;
  const amb = Number(document.getElementById('hcAmb')?.value) || 95;
  const maxInt = Number(document.getElementById('hcMaxInt')?.value) || 104;

  // Effective surface area in ft² (standard Hoffman/NEMA enclosure formula)
  let areaSqIn = 0;
  if (mount === 'wall') {
    // Front + 2 sides + top + bottom (back against wall)
    areaSqIn = (h * w) + 2 * (h * d) + 2 * (w * d);
  } else if (mount === 'free') {
    // Front + back + 2 sides + top (bottom on floor)
    areaSqIn = 2 * (h * w) + 2 * (h * d) + (w * d);
  } else {
    // Recessed (front only)
    areaSqIn = h * w;
  }
  const areaSqFt = areaSqIn / 144;
  const deltaT = maxInt - amb; // °F

  // Passive heat transfer Q = U * A * deltaT (U ≈ 0.22 W/ft²·°F for painted steel, scaled by material)
  const uVal = 0.22 * (kFactor / 1.5);
  const passiveWatts = deltaT > 0 ? uVal * areaSqFt * deltaT : 0;
  const externalGainWatts = deltaT < 0 ? uVal * areaSqFt * Math.abs(deltaT) : 0;
  const netHeatWatts = Math.max(0, watts + externalGainWatts - passiveWatts);
  const netBtuHr = netHeatWatts * 3.412;

  let recHtml = '';
  if (netHeatWatts <= 0) {
    recHtml = `<span class="badge badge-green">Passive Cooling Sufficient</span> Natural convection through enclosure walls handles the load.`;
  } else if (deltaT > 5) {
    // Fan CFM = (3.16 * Watts) / deltaT_F
    const reqCfm = (3.16 * netHeatWatts) / deltaT;
    recHtml = `<span class="badge badge-blue">Filtered Fan OR Heat Exchanger</span> Min <strong>${Math.ceil(reqCfm)} CFM</strong> fan (for NEMA 12) or <strong>${Math.ceil(netBtuHr)} BTU/hr</strong> closed-loop cooler (for NEMA 4/4X sealed).`;
  } else {
    recHtml = `<span class="badge badge-amber">Closed-Loop Enclosure A/C Required</span> Ambient is too close to or above target internal temp. Size A/C for at least <strong>${Math.ceil(netBtuHr * 1.15)} BTU/hr</strong> (includes 15% safety margin).`;
  }

  document.getElementById('hcResult').innerHTML = `
    <div class="summary-lines">
      <div class="summary-row"><span>Effective Surface Area</span><strong>${areaSqFt.toFixed(1)} ft²</strong></div>
      <div class="summary-row"><span>Temp Differential (ΔT = T_int − T_amb)</span><strong>${deltaT.toFixed(1)} °F</strong></div>
      <div class="summary-row"><span>Passive Enclosure Dissipation</span><span>${passiveWatts.toFixed(0)} W</span></div>
      <div class="summary-row total"><span>Net Heat to Remove</span><span>${netHeatWatts.toFixed(0)} W (${netBtuHr.toFixed(0)} BTU/hr)</span></div>
    </div>
    <div style="margin-top:10px;font-size:12.5px;">${recHtml}</div>
  `;
}

function calcWireSizing() {
  const amps = Number(document.getElementById('wsAmps')?.value) || 0;
  const contFactor = Number(document.getElementById('wsCont')?.value) || 1.25;
  const ambFactor = Number(document.getElementById('wsAmb')?.value) || 1.0;
  const cktType = document.getElementById('wsType')?.value || 'power';

  const designAmps = (amps * contFactor) / ambFactor;

  // UL 508A Table 28.1 / NEC 75°C Copper ampacity table
  const table = [
    { awg: '18 AWG', amp: 7, ocpd: 7, ctrlOnly: true },
    { awg: '16 AWG', amp: 10, ocpd: 10, ctrlOnly: true },
    { awg: '14 AWG', amp: 15, ocpd: 15 },
    { awg: '12 AWG', amp: 20, ocpd: 20 },
    { awg: '10 AWG', amp: 30, ocpd: 30 },
    { awg: '8 AWG', amp: 50, ocpd: 50 },
    { awg: '6 AWG', amp: 65, ocpd: 60 },
    { awg: '4 AWG', amp: 85, ocpd: 80 },
    { awg: '3 AWG', amp: 100, ocpd: 100 },
    { awg: '2 AWG', amp: 115, ocpd: 110 },
    { awg: '1 AWG', amp: 130, ocpd: 125 },
    { awg: '1/0 AWG', amp: 150, ocpd: 150 },
    { awg: '2/0 AWG', amp: 175, ocpd: 175 },
    { awg: '3/0 AWG', amp: 200, ocpd: 200 },
    { awg: '4/0 AWG', amp: 230, ocpd: 225 }
  ];

  const eligible = table.filter(r => cktType === 'control' ? true : !r.ctrlOnly);
  const match = eligible.find(r => r.amp >= designAmps);

  document.getElementById('wsResult').innerHTML = match ? `
    <div class="summary-lines">
      <div class="summary-row"><span>Adjusted Design Current</span><strong>${designAmps.toFixed(1)} A</strong></div>
      <div class="summary-row total"><span>Recommended Min Wire (75°C Cu)</span><span>${match.awg}</span></div>
      <div class="summary-row"><span>Max Ampacity (Base 75°C)</span><span>${match.amp} A</span></div>
      <div class="summary-row"><span>Typical Max OCPD (Breaker/Fuse)</span><span>${match.ocpd} A</span></div>
    </div>
  ` : `<div style="color:var(--danger);font-weight:600;">Exceeds 4/0 AWG (${designAmps.toFixed(1)} A) — use parallel conductors or busbars.</div>`;
}

function renderSccrTable() {
  const tbody = document.getElementById('sccrTableBody');
  if (!tbody) return;
  tbody.innerHTML = sccrComponents.map((c, idx) => `
    <tr>
      <td><input type="text" value="${esc(c.name)}" onchange="updateSccrRow(${idx},'name',this.value)" /></td>
      <td><input type="text" value="${esc(c.type)}" onchange="updateSccrRow(${idx},'type',this.value)" /></td>
      <td><input type="number" class="num-input" min="1" step="1" value="${c.sccr}" oninput="updateSccrRow(${idx},'sccr',this.value)" /></td>
      <td>
        <select onchange="updateSccrRow(${idx},'protection',this.value)">
          ${['None (Main)', 'None (Standard)', 'Current-Limiting Class J/CC Fuse', 'Control Transformer (≤10kVA)'].map(p => `<option ${c.protection === p ? 'selected' : ''}>${p}</option>`).join('')}
        </select>
      </td>
      <td><button class="btn-icon" onclick="removeSccrRow(${idx})">✕</button></td>
    </tr>
  `).join('');
  updateSccrSummary();
}

function updateSccrRow(idx, field, val) {
  if (!sccrComponents[idx]) return;
  sccrComponents[idx][field] = field === 'sccr' ? Number(val) || 0 : val;
  updateSccrSummary();
}

function removeSccrRow(idx) {
  sccrComponents.splice(idx, 1);
  renderSccrTable();
}

function updateSccrSummary() {
  if (!sccrComponents.length) {
    document.getElementById('sccrResult').innerHTML = '<span class="subtitle">Add power circuit components above to estimate panel SCCR.</span>';
    return;
  }
  // Identify weakest link (excluding items isolated behind a ≤10kVA control transformer)
  const powerItems = sccrComponents.filter(c => c.protection !== 'Control Transformer (≤10kVA)');
  const weakest = powerItems.reduce((min, c) => (c.sccr < min.sccr ? c : min), powerItems[0]);
  const hasClFuse = weakest.protection === 'Current-Limiting Class J/CC Fuse';

  document.getElementById('sccrResult').innerHTML = `
    <div class="summary-lines">
      <div class="summary-row total">
        <span>Estimated Overall Panel SCCR (Weakest Link)</span>
        <span style="color:${weakest.sccr >= 10 ? '#15803d' : '#b45309'}">${weakest.sccr} kA RMS Sym</span>
      </div>
      <div class="summary-row">
        <span>Bottleneck Component</span>
        <strong>${esc(weakest.name)} (${weakest.sccr} kA)</strong>
      </div>
    </div>
    <div style="margin-top:8px;font-size:12px;color:#475569;">
      ${hasClFuse
        ? '💡 Note: Because this component is marked as fed by a Current-Limiting Class J/CC fuse, you may be able to raise its effective SCCR using UL 508A Supplement SB Table SB4.2 peak let-through calculations.'
        : '💡 Tip: To increase panel SCCR above ' + weakest.sccr + ' kA, upgrade the bottleneck component or add an approved current-limiting feeder fuse (Class J, CC, RK1) per UL 508A Supplement SB.'}
    </div>
  `;
}

// ---------- COMPLIANCE & REFERENCE ----------
const FALLBACK_CODE_UPDATES = {
  lastChecked: '2026-12-23',
  checkedBy: 'Built-in Snapshot (open via http://localhost:8090 or Cloudflare for live JSON)',
  cadence: 'Monthly',
  standards: [
    {
      name: 'UL 508A — Industrial Control Panels',
      edition: '3rd Edition (June 26, 2025 Revisions)',
      badge: 'Active',
      highlights: [
        { title: 'Control Circuit Voltage (§ 66.12)', summary: 'Harmonized limits at 120 VAC and 250 VDC to match NFPA 79.' },
        { title: 'E-Stop Rule (§ 66.11.2)', summary: 'No longer universally mandatory on all operator-control panels; now driven by risk assessment (ISO 13850).' },
        { title: 'Expanded Class 2 Sources', summary: 'Permits Class 2 outputs certified under UL 61010-2-201 (PLCs), UL 61800-5-1 (VFDs), and UL 60947-4-1.' },
        { title: 'Machinery Disconnects & SCCR', summary: 'Clarified multi-panel disconnect handles, updated Table SB4.1 (601V–1000V), and UL 508 → UL 60947-4-1 shift.' }
      ]
    },
    {
      name: 'NFPA 79 — Electrical Standard for Industrial Machinery',
      edition: '2024 Active Edition & 2027 Second Draft',
      badge: 'Active + 2027 Draft',
      highlights: [
        { title: 'OT Cybersecurity (§ 4.10 — 2024)', summary: 'Networked machines/panels should have a documented cybersecurity risk assessment (ANSI/ISA 62443 / NIST).' },
        { title: 'Disconnect Labeling (2024)', summary: 'Clearer supply disconnect markings ("Machine Supply Circuit") for LOTO safety.' },
        { title: 'SPDs & Control OCPD (Ch. 7)', summary: 'Surge Protective Devices required for safety interlock circuits; clarified control circuit overcurrent protection.' },
        { title: '2027 Draft Preview', summary: 'Expanding formal scope up to 1000 VAC / 1500 VDC, Cu/Al supply conductor rules, and Robotics/AMR Annex.' }
      ]
    }
  ]
};

function renderCodeUpdatesData(feed) {
  const dateEl = document.getElementById('codeUpdatesDate');
  const metaEl = document.getElementById('codeUpdatesMeta');
  const box = document.getElementById('codeUpdatesContainer');
  if (!box) return;
  if (dateEl) dateEl.textContent = `Checked ${feed.lastChecked || 'Unknown'}`;
  if (metaEl) metaEl.textContent = `${feed.checkedBy || 'Standards Monitor'} • Schedule: ${feed.cadence || 'Monthly'}`;
  box.innerHTML = (feed.standards || []).map(std => `
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <h3 style="margin:0;">${esc(std.name)}</h3>
        <span class="badge badge-neutral">${esc(std.badge || std.edition || '')}</span>
      </div>
      <p class="subtitle" style="margin-bottom:8px;">${esc(std.edition || '')}</p>
      <ul style="padding-left:18px;font-size:13px;line-height:1.55;">
        ${(std.highlights || []).map(h => `<li><strong>${esc(h.title)}:</strong> ${esc(h.summary)}</li>`).join('')}
      </ul>
    </div>
  `).join('');
}

async function loadCodeUpdatesFeed(showToast = false) {
  try {
    const res = await fetch(`code-updates.json?t=${Date.now()}`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    renderCodeUpdatesData(data);
    if (showToast) toast(`Loaded standards feed (${data.lastChecked})`);
  } catch (e) {
    renderCodeUpdatesData(FALLBACK_CODE_UPDATES);
    if (showToast) toast('Using built-in snapshot (run via http://localhost:8090 for live JSON)');
  }
}

function renderCompliance() {
  loadCodeUpdatesFeed(false);
  const renderList = (key, containerId, pctId, barId) => {
    const list = state[key];
    const done = list.filter(x => x.done).length;
    const pct = Math.round((done / Math.max(1, list.length)) * 100);
    document.getElementById(pctId).textContent = `${pct}%`;
    document.getElementById(barId).style.width = `${pct}%`;
    document.getElementById(containerId).innerHTML = list.map(item => `
      <div class="check-item ${item.done ? 'done' : ''}">
        <input type="checkbox" ${item.done ? 'checked' : ''} onchange="toggleChecklist('${key}','${item.id}',this.checked)" />
        <div>
          <div class="check-text"><strong>${esc(item.title)}</strong></div>
          <div class="check-note">${esc(item.note)}</div>
        </div>
      </div>
    `).join('');
  };
  renderList('ulChecklist', 'ulChecklistContainer', 'ulCheckPct', 'ulCheckBar');
  renderList('aeroChecklist', 'aeroChecklistContainer', 'aeroCheckPct', 'aeroCheckBar');
}

function toggleChecklist(key, id, checked) {
  const item = state[key].find(x => x.id === id);
  if (item) item.done = checked;
  saveState();
  renderCompliance();
  if (document.getElementById('view-dashboard').classList.contains('active')) renderDashboard();
}

// ---------- SETTINGS ----------
function renderSettings() {
  const s = state.settings;
  document.getElementById('setShopName').value = s.shopName || '';
  document.getElementById('setAddress').value = s.address || '';
  document.getElementById('setPhone').value = s.phone || '';
  document.getElementById('setEmail').value = s.email || '';
  document.getElementById('setWebsite').value = s.website || '';
  document.getElementById('setUlFile').value = s.ulFile || '';
  document.getElementById('setRateDesign').value = s.rateDesign ?? 110;
  document.getElementById('setRatePlc').value = s.ratePlc ?? 125;
  document.getElementById('setRateFab').value = s.rateFab ?? 85;
  document.getElementById('setRateWire').value = s.rateWire ?? 85;
  document.getElementById('setRateQa').value = s.rateQa ?? 95;
  document.getElementById('setDefaultMarkup').value = s.defaultMarkup ?? 25;
  document.getElementById('setDefaultConsumables').value = s.defaultConsumables ?? 10;
  document.getElementById('setQuoteValidDays').value = s.quoteValidDays ?? 30;
  document.getElementById('setTerms').value = s.terms || '';
}

function saveSettings() {
  state.settings = {
    shopName: document.getElementById('setShopName').value.trim(),
    address: document.getElementById('setAddress').value.trim(),
    phone: document.getElementById('setPhone').value.trim(),
    email: document.getElementById('setEmail').value.trim(),
    website: document.getElementById('setWebsite').value.trim(),
    ulFile: document.getElementById('setUlFile').value.trim(),
    rateDesign: Number(document.getElementById('setRateDesign').value) || 110,
    ratePlc: Number(document.getElementById('setRatePlc').value) || 125,
    rateFab: Number(document.getElementById('setRateFab').value) || 85,
    rateWire: Number(document.getElementById('setRateWire').value) || 85,
    rateQa: Number(document.getElementById('setRateQa').value) || 95,
    defaultMarkup: Number(document.getElementById('setDefaultMarkup').value) || 25,
    defaultConsumables: Number(document.getElementById('setDefaultConsumables').value) || 10,
    quoteValidDays: Number(document.getElementById('setQuoteValidDays').value) || 30,
    terms: document.getElementById('setTerms').value
  };
  saveState();
  toast('Shop settings saved');
}

// ---------- PRINT DOCUMENTS (QUOTE, TRAVELER, FAT, CoC) ----------
function printDoc(html) {
  document.getElementById('printArea').innerHTML = `<div class="print-doc">${html}</div>`;
  window.print();
}

function printHeaderHtml(docTitle, docMeta) {
  const s = state.settings;
  return `
    <div class="print-header">
      <div>
        <img src="assets/logo-full.svg" alt="${esc(s.shopName)}" style="height:44px;margin-bottom:4px;" />
        <div>${esc(s.address)}</div>
        <div>${esc(s.phone)} | ${esc(s.email)} ${s.website ? '| ' + esc(s.website) : ''}</div>
        <div style="font-size:11px;color:#475569;margin-top:3px;">${esc(s.ulFile)}</div>
      </div>
      <div style="text-align:right;">
        <div class="print-title">${esc(docTitle)}</div>
        <div>${docMeta}</div>
      </div>
    </div>
  `;
}

function printCustomerQuote() {
  const q = syncQuoteFormToObject();
  if (!q) return;
  const c = calcQuote(q);
  const today = new Date().toLocaleDateString();
  const html = `
    ${printHeaderHtml('Quotation / Proposal', `<strong>Quote #:</strong> ${esc(q.number)}<br/><strong>Date:</strong> ${today}<br/><strong>Valid:</strong> ${state.settings.quoteValidDays} Days`)}
    <div class="print-meta-grid">
      <div>
        <strong>Prepared For:</strong><br/>
        ${esc(q.customer)}<br/>
        ${esc(q.contact)}
      </div>
      <div>
        <strong>Project:</strong> ${esc(q.project)}<br/>
        <strong>Scope:</strong> ${esc(q.scope)} | <strong>Rating:</strong> ${esc(q.nema)}<br/>
        <strong>Power:</strong> ${esc(q.voltage)} | <strong>Lead Time:</strong> ${esc(q.leadTime)}
      </div>
    </div>
    <table class="print-table">
      <thead>
        <tr><th>Description</th><th class="num">Qty</th><th class="num">Unit Price</th><th class="num">Extended</th></tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <strong>${esc(q.project)}</strong><br/>
            Scope: ${esc(q.scope)} | Enclosure: ${esc(q.nema)} | Power: ${esc(q.voltage)}<br/>
            Includes specified BOM components, industrial wiring per NFPA 79, labeling, point-to-point QA, and Factory Acceptance Test (FAT) report.
          </td>
          <td class="num">${c.qty}</td>
          <td class="num">${fmtMoney(c.unitSell)}</td>
          <td class="num"><strong>${fmtMoney(c.totalSell)}</strong></td>
        </tr>
      </tbody>
    </table>
    ${q.notes ? `<p style="margin-top:10px;"><strong>Project Notes &amp; Exclusions:</strong><br/>${esc(q.notes).replace(/\n/g, '<br/>')}</p>` : ''}
    <div style="margin-top:16px;font-size:11px;color:#334155;">
      <strong>Standard Terms &amp; Conditions:</strong><br/>
      ${esc(state.settings.terms).replace(/\n/g, '<br/>')}
    </div>
    <div class="print-signoff">
      <div><div class="sign-line">Customer PO Acceptance Signature &amp; Date</div></div>
      <div><div class="sign-line">Prepared By (${esc(state.settings.shopName)})</div></div>
    </div>
  `;
  printDoc(html);
}

function printJobTraveler() {
  const j = syncJobFormToObject();
  if (!j) return;
  const html = `
    ${printHeaderHtml('Shop Floor Job Traveler', `<strong>Job #:</strong> ${esc(j.jobNumber)}<br/><strong>Serial #:</strong> ${esc(j.serial)}<br/><strong>Due:</strong> ${esc(j.dueDate || 'TBD')}`)}
    <div class="print-meta-grid">
      <div>
        <strong>Customer:</strong> ${esc(j.customer)}<br/>
        <strong>PO #:</strong> ${esc(j.po || '—')}<br/>
        <strong>Project:</strong> ${esc(j.project)}
      </div>
      <div>
        <strong>Drawing / Rev:</strong> ${esc(j.drawingRev)}<br/>
        <strong>Enclosure:</strong> ${esc(j.nema)} | <strong>Power:</strong> ${esc(j.voltage)}<br/>
        <strong>SCCR:</strong> ${esc(j.sccr)} | <strong>Lead Tech:</strong> ${esc(j.tech || '—')}
      </div>
    </div>
    ${j.notes ? `<p style="margin-bottom:12px;"><strong>Special Instructions (FOD/ESD/Specs):</strong> ${esc(j.notes)}</p>` : ''}
    <h3>Component &amp; Traceability Log</h3>
    <table class="print-table">
      <thead><tr><th>Part #</th><th>Mfr</th><th>Description</th><th class="num">Qty</th><th>Status</th><th>Lot / Serial #</th></tr></thead>
      <tbody>
        ${(j.parts || []).map(p => `
          <tr>
            <td>${esc(p.partNum)}</td><td>${esc(p.mfr)}</td><td>${esc(p.desc)}</td>
            <td class="num">${p.qty}</td><td>${esc(p.status)}</td><td>${esc(p.lotSerial || '')}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    <div class="print-signoff">
      <div><div class="sign-line">Build Technician Sign-Off &amp; Date</div></div>
      <div><div class="sign-line">QA Release Sign-Off &amp; Date</div></div>
    </div>
  `;
  printDoc(html);
}

function printFatReport() {
  const j = syncJobFormToObject();
  if (!j) return;
  const html = `
    ${printHeaderHtml('Factory Acceptance Test (FAT) Report', `<strong>Job #:</strong> ${esc(j.jobNumber)}<br/><strong>Serial #:</strong> ${esc(j.serial)}<br/><strong>Test Date:</strong> ${esc(j.fat.date || new Date().toLocaleDateString())}`)}
    <div class="print-meta-grid">
      <div>
        <strong>Customer:</strong> ${esc(j.customer)} (PO: ${esc(j.po || '—')})<br/>
        <strong>Panel:</strong> ${esc(j.project)}<br/>
        <strong>Drawing Rev:</strong> ${esc(j.drawingRev)}
      </div>
      <div>
        <strong>Rating:</strong> ${esc(j.nema)} | <strong>Power:</strong> ${esc(j.voltage)}<br/>
        <strong>SCCR:</strong> ${esc(j.sccr)}<br/>
        <strong>Hi-Pot / Insulation:</strong> ${esc(j.fat.hipot || 'N/A')}
      </div>
    </div>
    <table class="print-table">
      <thead><tr><th>Section</th><th>Inspection Item</th><th>Result</th><th>Notes</th></tr></thead>
      <tbody>
        ${j.fat.items.map(i => `
          <tr>
            <td>${esc(i.group)}</td>
            <td>${esc(i.text)}</td>
            <td><strong>${esc(i.status)}</strong></td>
            <td>${esc(i.note || '')}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    <div class="print-signoff">
      <div><div class="sign-line">QA Inspector: ${esc(j.fat.inspector || '________________')} / Date</div></div>
      <div><div class="sign-line">Customer Witness (Optional) / Date</div></div>
    </div>
  `;
  printDoc(html);
}

function printCoc() {
  const j = syncJobFormToObject();
  if (!j) return;
  const today = new Date().toLocaleDateString();
  const html = `
    ${printHeaderHtml('Certificate of Conformance', `<strong>Date:</strong> ${today}<br/><strong>Job #:</strong> ${esc(j.jobNumber)}<br/><strong>Serial #:</strong> ${esc(j.serial)}`)}
    <div class="print-meta-grid">
      <div>
        <strong>Customer:</strong> ${esc(j.customer)}<br/>
        <strong>Customer PO #:</strong> ${esc(j.po || '—')}
      </div>
      <div>
        <strong>Assembly:</strong> ${esc(j.project)}<br/>
        <strong>Drawing / Rev:</strong> ${esc(j.drawingRev)}
      </div>
    </div>
    <p style="margin:18px 0;line-height:1.6;">
      <strong>${esc(state.settings.shopName)}</strong> hereby certifies that the industrial control panel assembly identified above
      (Serial Number: <strong>${esc(j.serial)}</strong>) has been fabricated, wired, inspected, and functionally tested in accordance with
      Customer Purchase Order <strong>${esc(j.po || 'on file')}</strong>, Drawing <strong>${esc(j.drawingRev)}</strong>, and applicable
      workmanship standards (NFPA 79 / UL 508A guidelines).
    </p>
    <p style="margin-bottom:14px;line-height:1.6;">
      All installed components are authentic OEM parts procured through authorized distribution channels. Component lot/serial traceability
      records and completed Factory Acceptance Test (FAT) documentation are maintained on file and enclosed with this shipment.
    </p>
    <table class="print-table">
      <thead><tr><th>Enclosure Rating</th><th>Voltage / Phase</th><th>SCCR Rating</th><th>Hi-Pot / Insulation</th></tr></thead>
      <tbody>
        <tr><td>${esc(j.nema)}</td><td>${esc(j.voltage)}</td><td>${esc(j.sccr)}</td><td>${esc(j.fat.hipot || 'Verified')}</td></tr>
      </tbody>
    </table>
    <div class="print-signoff">
      <div><div class="sign-line">Authorized Quality Representative — ${esc(state.settings.shopName)}</div></div>
      <div><div class="sign-line">Title &amp; Date</div></div>
    </div>
  `;
  printDoc(html);
}

// ---------- BACKUP / RESTORE ----------
function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `panelshop-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  toast('Backup downloaded');
}

function importBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!parsed.settings || !Array.isArray(parsed.quotes)) throw new Error('Invalid backup format');
      state = parsed;
      saveState();
      switchView('dashboard');
      toast('Backup restored successfully');
    } catch (e) {
      toast('Error: invalid backup file');
    }
  };
  reader.readAsText(file);
}

// ---------- EVENT WIRING ----------
document.addEventListener('DOMContentLoaded', () => {
  // Sidebar nav & mobile drawer
  document.getElementById('btnMobileMenu')?.addEventListener('click', () => toggleMobileSidebar());
  document.getElementById('sidebarBackdrop')?.addEventListener('click', () => toggleMobileSidebar(false));
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      switchView(btn.dataset.view);
      toggleMobileSidebar(false);
    });
  });
  document.querySelectorAll('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.goto));
  });

  // Dashboard buttons
  document.getElementById('btnDashNewQuote').addEventListener('click', () => { switchView('quotes'); createNewQuote(); });
  document.getElementById('btnDashNewPart').addEventListener('click', () => { switchView('parts'); openPartModal(); });

  // Quotes buttons
  document.getElementById('btnNewQuote').addEventListener('click', createNewQuote);
  document.getElementById('quoteKitSelect').addEventListener('change', e => {
    if (e.target.value) {
      createQuoteFromKit(e.target.value);
      e.target.value = '';
    }
  });
  document.getElementById('btnBackToQuotes').addEventListener('click', () => { closeQuoteEditor(); renderQuotesTable(); });
  document.getElementById('btnSaveQuote').addEventListener('click', () => {
    syncQuoteFormToObject();
    saveState();
    toast('Quote saved');
  });
  document.getElementById('btnPrintQuote').addEventListener('click', printCustomerQuote);
  document.getElementById('btnConvertToJob').addEventListener('click', convertQuoteToJob);
  document.querySelectorAll('.qe-calc').forEach(el => el.addEventListener('input', updateQuoteSummaryLive));
  document.getElementById('btnAddBomRow').addEventListener('click', () => {
    const q = state.quotes.find(x => x.id === activeQuoteId);
    if (!q) return;
    q.bom.push({ partNum: '', mfr: '', desc: '', ulStatus: 'UL Listed', qty: 1, unitCost: 0, markup: state.settings.defaultMarkup || 25 });
    renderQuoteBomRows(q);
  });
  document.getElementById('btnPickFromLibrary').addEventListener('click', openPickerModal);
  document.getElementById('btnImportBomCsv').addEventListener('click', () => document.getElementById('importBomCsvInput').click());
  document.getElementById('importBomCsvInput').addEventListener('change', e => {
    if (e.target.files[0]) handleBomCsvImport(e.target.files[0]);
    e.target.value = '';
  });

  // Jobs buttons
  document.getElementById('btnNewJob').addEventListener('click', createBlankJob);
  document.getElementById('btnBackToJobs').addEventListener('click', () => { closeJobDetail(); renderJobsTable(); });
  document.getElementById('btnSaveJob').addEventListener('click', () => {
    syncJobFormToObject();
    saveState();
    toast('Job saved');
  });
  document.getElementById('btnAddJobPart').addEventListener('click', () => {
    const j = state.jobs.find(x => x.id === activeJobId);
    if (!j) return;
    j.parts.push({ partNum: '', mfr: '', desc: '', qty: 1, status: 'To Order', vendorPo: '', lotSerial: '' });
    renderJobParts(j);
  });
  document.getElementById('btnPrintTraveler').addEventListener('click', printJobTraveler);
  document.getElementById('btnPrintNameplate').addEventListener('click', printPanelNameplate);
  document.getElementById('btnPrintFat').addEventListener('click', printFatReport);
  document.getElementById('btnPrintCoc').addEventListener('click', printCoc);
  document.getElementById('btnAddWireRow').addEventListener('click', () => {
    const j = state.jobs.find(x => x.id === activeJobId);
    if (!j) return;
    if (!Array.isArray(j.wires)) j.wires = [];
    const nextNum = `W-${String(j.wires.length + 101)}`;
    j.wires.push({ wireNum: nextNum, circuit: 'DC Control (+24V)', color: 'Blue', awg: '16 AWG', from: '', to: '', checked: false });
    renderJobWires(j);
  });
  document.getElementById('btnExportLabelsCsv').addEventListener('click', exportWireLabelsCsv);
  document.getElementById('btnPrintWireSheet').addEventListener('click', printWireCheckSheet);

  // Job detail tabs
  document.querySelectorAll('.tab').forEach(t => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
      document.querySelectorAll('.jtab-panel').forEach(p => p.classList.remove('active'));
      t.classList.add('active');
      document.getElementById(`jtab-${t.dataset.jtab}`).classList.add('active');
    });
  });

  // Parts library & modals
  document.getElementById('partsSearch').addEventListener('input', renderPartsTable);
  document.getElementById('btnAddLibraryPart').addEventListener('click', () => openPartModal());
  document.getElementById('btnClosePartModal').addEventListener('click', () => document.getElementById('partModal').style.display = 'none');
  document.getElementById('btnCancelPartModal').addEventListener('click', () => document.getElementById('partModal').style.display = 'none');
  document.getElementById('btnSavePartModal').addEventListener('click', savePartModal);
  document.getElementById('btnClosePickerModal').addEventListener('click', () => document.getElementById('pickerModal').style.display = 'none');
  document.getElementById('pickerSearch').addEventListener('input', renderPickerRows);

  // Engineering Calculators
  document.querySelectorAll('.hc-input').forEach(el => el.addEventListener('input', calcHeatLoad));
  document.querySelectorAll('.ws-input').forEach(el => el.addEventListener('input', calcWireSizing));
  document.getElementById('btnAddSccrRow').addEventListener('click', () => {
    sccrComponents.push({ name: 'New Component', type: 'Power Circuit', sccr: 5, protection: 'None (Standard)' });
    renderSccrTable();
  });
  document.getElementById('btnAddDcLoad').addEventListener('click', () => {
    dcLoads.push({ name: 'New 24VDC Load', qty: 1, amps: 0.5 });
    renderDcBudget();
  });
  document.querySelectorAll('.fla-input').forEach(el => el.addEventListener('input', calcFla));

  // Compliance feed reload
  document.getElementById('btnReloadCodeUpdates')?.addEventListener('click', () => loadCodeUpdatesFeed(true));

  // Settings & Backup
  document.getElementById('btnSaveSettings').addEventListener('click', saveSettings);
  document.getElementById('btnExportBackup').addEventListener('click', exportBackup);
  document.getElementById('btnImportBackup').addEventListener('click', () => document.getElementById('importBackupInput').click());
  document.getElementById('importBackupInput').addEventListener('change', e => {
    if (e.target.files[0]) importBackup(e.target.files[0]);
    e.target.value = '';
  });
  document.getElementById('btnResetDemo').addEventListener('click', () => {
    if (!confirm('Reset all quotes, jobs, and parts back to the starter sample data?')) return;
    state = deepClone(INITIAL_DATA);
    saveState();
    switchView('dashboard');
    toast('Reset to starter sample data');
  });

  // Initial render
  updateSidebarMeta();
  renderDashboard();
});
