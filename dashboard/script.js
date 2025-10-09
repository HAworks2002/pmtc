const byId = id => document.getElementById(id);
const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));

// --- Sample data -----------------------------------------------------------
const sampleAssets = [
  {
    id: 'LAP001',
    name: 'Laptop Dell XPS 13',
    category: 'Electronics',
    location: 'IT Department',
    assignedTo: 'John Smith',
    lastSeen: '2024-01-10T14:30:00',
    daysMissing: 5,
    priority: 'High',
    status: 'Missing',
    value: 1500
  },
  {
    id: 'PHN003',
    name: 'iPhone 13 Pro',
    category: 'Electronics',
    location: 'Head Office',
    assignedTo: 'Aisha Patel',
    lastSeen: '2024-01-07T09:10:00',
    daysMissing: 8,
    priority: 'Critical',
    status: 'Missing',
    value: 1200
  },
  {
    id: 'CHA112',
    name: 'Ergonomic Chair',
    category: 'Furniture',
    location: 'Head Office',
    assignedTo: '—',
    lastSeen: '2023-12-21T10:00:00',
    daysMissing: 25,
    priority: 'Medium',
    status: 'Missing',
    value: 300
  },
  {
    id: 'CAR021',
    name: 'Toyota Hilux',
    category: 'Vehicle',
    location: 'Warehouse',
    assignedTo: 'Fleet',
    lastSeen: '2024-01-12T19:00:00',
    daysMissing: 2,
    priority: 'High',
    status: 'Recovered',
    value: 28000
  },
  {
    id: 'LAP014',
    name: 'Lenovo ThinkPad X1',
    category: 'Electronics',
    location: 'IT Department',
    assignedTo: 'Jane Doe',
    lastSeen: '2024-01-09T12:00:00',
    daysMissing: 6,
    priority: 'Critical',
    status: 'Missing',
    value: 1800
  }
];

// --- State ----------------------------------------------------------------
const state = {
  all: [...sampleAssets],
  query: '',
  category: '',
  location: '',
  priority: '',
  status: '',
  period: 'all',
  sort: null,
};

const priorityRank = p => ({ Critical: 4, High: 3, Medium: 2, Low: 1 }[p] || 0);

// --- Helpers ---------------------------------------------------------------
function formatMoney(n) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}
function formatDate(iso) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}\n${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}

function applyFilters(data) {
  const now = Date.now();
  let rows = data.filter(r => {
    if (state.query) {
      const q = state.query.toLowerCase();
      const hay = `${r.name} ${r.id} ${r.assignedTo}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (state.category && r.category !== state.category) return false;
    if (state.location && r.location !== state.location) return false;
    if (state.priority && r.priority !== state.priority) return false;
    if (state.status && r.status !== state.status) return false;
    if (state.period !== 'all') {
      const days = (now - new Date(r.lastSeen).getTime()) / (1000 * 60 * 60 * 24);
      if (days > Number(state.period)) return false;
    }
    return true;
  });

  if (state.sort === 'days') {
    rows.sort((a,b) => b.daysMissing - a.daysMissing);
  } else if (state.sort === 'priority') {
    rows.sort((a,b) => priorityRank(b.priority) - priorityRank(a.priority));
  } else if (state.sort === 'value') {
    rows.sort((a,b) => (b.value||0) - (a.value||0));
  }

  return rows;
}

function updateStats(rows) {
  byId('statTotal').textContent = String(rows.filter(r => r.status === 'Missing').length);
  const totalValue = rows.reduce((s, r) => s + (r.value || 0), 0);
  byId('statValue').textContent = formatMoney(totalValue);
  byId('statCritical').textContent = String(rows.filter(r => r.priority === 'Critical').length);
  byId('statHigh').textContent = String(rows.filter(r => r.priority === 'High').length);
}

function render() {
  const rows = applyFilters(state.all);
  const tbody = byId('assetsTbody');
  tbody.innerHTML = '';

  rows.forEach(r => {
    const tr = document.createElement('tr');

    const tdAsset = document.createElement('td');
    tdAsset.innerHTML = `<div class="asset-main">${r.name}</div><div class="asset-sub">${r.id} • ${r.category.toUpperCase()}</div>`;

    const tdLoc = document.createElement('td');
    tdLoc.textContent = r.location;

    const tdAss = document.createElement('td');
    tdAss.textContent = r.assignedTo;

    const tdSeen = document.createElement('td');
    tdSeen.textContent = formatDate(r.lastSeen);

    const tdDays = document.createElement('td');
    tdDays.innerHTML = `<span style="color: var(--success); font-weight: 700;">${r.daysMissing} days</span>`;

    const tdPri = document.createElement('td');
    const priClass = r.priority.toLowerCase();
    tdPri.innerHTML = `<span class="pill ${priClass}">${r.priority.toUpperCase()}</span>`;

    const tdStatus = document.createElement('td');
    const stClass = r.status.toLowerCase();
    tdStatus.innerHTML = `<span class="status ${stClass}">${r.status.toUpperCase()}</span>`;

    const tdAct = document.createElement('td');
    const wrap = document.createElement('div');
    wrap.className = 'row-actions';

    const view = document.createElement('button');
    view.className = 'icon-pill';
    view.title = 'View details';
    view.textContent = '👁️';

    const mark = document.createElement('button');
    mark.className = 'icon-pill';
    mark.title = r.status === 'Missing' ? 'Mark as recovered' : 'Mark as missing';
    mark.textContent = r.status === 'Missing' ? '✅' : '⚠️';
    mark.addEventListener('click', () => {
      r.status = r.status === 'Missing' ? 'Recovered' : 'Missing';
      render();
    });

    wrap.append(view, mark);
    tdAct.appendChild(wrap);

    tr.append(tdAsset, tdLoc, tdAss, tdSeen, tdDays, tdPri, tdStatus, tdAct);
    tbody.appendChild(tr);
  });

  byId('listTitle').textContent = `Missing Assets (${rows.length})`;
  updateStats(rows);
}

// --- Events ---------------------------------------------------------------
function bindControls() {
  byId('globalSearch').addEventListener('input', e => {
    state.query = e.target.value.trim();
    render();
  });
  byId('assetSearch').addEventListener('input', e => {
    state.query = e.target.value.trim();
    render();
  });

  byId('filterCategory').addEventListener('change', e => { state.category = e.target.value; render(); });
  byId('filterLocation').addEventListener('change', e => { state.location = e.target.value; render(); });
  byId('filterPriority').addEventListener('change', e => { state.priority = e.target.value; render(); });
  byId('filterStatus').addEventListener('change', e => { state.status = e.target.value; render(); });
  byId('filterPeriod').addEventListener('change', e => { state.period = e.target.value || 'all'; render(); });

  $$('.btn.sort').forEach(btn => btn.addEventListener('click', () => {
    state.sort = btn.dataset.sort;
    render();
  }));

  byId('clearFilters').addEventListener('click', () => {
    state.query = '';
    state.category = '';
    state.location = '';
    state.priority = '';
    state.status = '';
    state.period = 'all';
    state.sort = null;

    byId('globalSearch').value = '';
    byId('assetSearch').value = '';
    byId('filterCategory').value = '';
    byId('filterLocation').value = '';
    byId('filterPriority').value = '';
    byId('filterStatus').value = '';
    byId('filterPeriod').value = 'all';

    render();
  });
}

function init() {
  byId('year').textContent = new Date().getFullYear();
  bindControls();
  render();
}

init();
