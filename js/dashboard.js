(function(){
  'use strict';

  /** Data **/
  const assets = [
    { id: 'LAP001', name: 'Laptop Dell XPS 13', category: 'Electronics', location: 'IT Department', assignedTo: 'John Smith', lastSeen: '2024-01-10 14:30:00', daysMissing: 5, priority: 'High', status: 'Missing', value: 1200 },
    { id: 'MON233', name: 'Monitor LG 27"', category: 'Electronics', location: 'Marketing', assignedTo: 'Sara Miller', lastSeen: '2024-01-06 16:15:00', daysMissing: 9, priority: 'Critical', status: 'Missing', value: 300 },
    { id: 'CHA881', name: 'Ergo Chair', category: 'Furniture', location: 'IT Department', assignedTo: 'Harish', lastSeen: '2023-12-29 09:05:00', daysMissing: 17, priority: 'Medium', status: 'Missing', value: 200 },
    { id: 'TAB512', name: 'iPad Pro 11"', category: 'Electronics', location: 'Marketing', assignedTo: 'John Smith', lastSeen: '2024-01-11 10:00:00', daysMissing: 4, priority: 'Low', status: 'Found', value: 800 },
    { id: 'CAM902', name: 'CCTV Dome Cam', category: 'Electronics', location: 'IT Department', assignedTo: 'Emily', lastSeen: '2024-01-08 11:40:00', daysMissing: 7, priority: 'High', status: 'Missing', value: 500 },
  ];

  /** Elements **/
  const tbody = document.querySelector('#assetsTable tbody');
  const totalCountEl = document.getElementById('totalCount');

  const el = id => document.getElementById(id);
  const filters = {
    search: el('assetSearch'),
    category: el('filterCategory'),
    location: el('filterLocation'),
    priority: el('filterPriority'),
    status: el('filterStatus'),
    time: el('filterTime'),
    clear: el('clearFilters')
  };

  const globalSearch = el('globalSearch');

  /** Helpers **/
  const priorityRank = p => ({ Critical: 4, High: 3, Medium: 2, Low: 1 }[p] || 0);

  function formatDateTime(dtStr){
    const d = new Date(dtStr.replace(' ', 'T'));
    if (isNaN(d)) return dtStr;
    return d.toISOString().slice(0,10) + ' ' + d.toTimeString().slice(0,5);
  }

  function createPriorityBadge(priority){
    return `<span class="badge-priority ${priority.toLowerCase()}">${priority.toUpperCase()}</span>`;
  }

  function createStatusBadge(status){
    return `<span class="badge-status">${status.toUpperCase()}</span>`;
  }

  function renderRows(rows){
    tbody.innerHTML = rows.map(a => `
      <tr>
        <td>
          <div class="d-flex flex-column">
            <strong>${a.name}</strong>
            <span class="tag">${a.id} • ${a.category.toUpperCase()}</span>
          </div>
        </td>
        <td>${a.location}</td>
        <td>${a.assignedTo}</td>
        <td>
          <div class="d-flex flex-column">
            <span>${formatDateTime(a.lastSeen)}</span>
          </div>
        </td>
        <td><span class="days-positive">${a.daysMissing} days</span></td>
        <td>${createPriorityBadge(a.priority)}</td>
        <td>${createStatusBadge(a.status)}</td>
        <td class="text-end">
          <div class="actions">
            <button class="btn btn-light btn-sm" title="View"><i class="fa-regular fa-eye"></i></button>
            <button class="btn btn-success btn-sm" title="Resolve"><i class="fa-solid fa-check"></i></button>
          </div>
        </td>
      </tr>
    `).join('');
    totalCountEl.textContent = rows.length.toString();
  }

  /** Filtering **/
  function applyFilters(){
    const term = (filters.search.value || globalSearch.value || '').toLowerCase().trim();
    const cat = filters.category.value;
    const loc = filters.location.value;
    const pri = filters.priority.value;
    const sta = filters.status.value;
    const days = parseInt(filters.time.value, 10);

    let rows = assets.filter(a => {
      if (term) {
        const blob = `${a.name} ${a.id} ${a.assignedTo}`.toLowerCase();
        if (!blob.includes(term)) return false;
      }
      if (cat && a.category !== cat) return false;
      if (loc && a.location !== loc) return false;
      if (pri && a.priority !== pri) return false;
      if (sta && a.status !== sta) return false;
      if (!isNaN(days)) {
        return a.daysMissing <= days;
      }
      return true;
    });

    // Optional sort memory
    if (currentSort){
      rows = sortRows(rows, currentSort);
    }

    renderRows(rows);
  }

  /** Sorting **/
  let currentSort = '';
  function sortRows(rows, key){
    const clone = rows.slice();
    switch(key){
      case 'days':
        clone.sort((a,b) => b.daysMissing - a.daysMissing);
        break;
      case 'priority':
        clone.sort((a,b) => priorityRank(b.priority) - priorityRank(a.priority));
        break;
      case 'value':
        clone.sort((a,b) => b.value - a.value);
        break;
      default:
        return rows;
    }
    return clone;
  }

  function hookSortButtons(){
    document.querySelectorAll('[data-sort]')
      .forEach(btn => btn.addEventListener('click', () => {
        currentSort = btn.getAttribute('data-sort');
        applyFilters();
      }));
  }

  /** Clear **/
  function hookClear(){
    filters.clear.addEventListener('click', () => {
      Object.values(filters).forEach(v => {
        if (v && 'value' in v) v.value = '';
      });
      globalSearch.value = '';
      currentSort = '';
      applyFilters();
    });
  }

  /** Bind filter events **/
  function bindFilterEvents(){
    [filters.search, globalSearch, filters.category, filters.location, filters.priority, filters.status, filters.time]
      .forEach(c => c && c.addEventListener('input', applyFilters));
  }

  // Init
  renderRows(assets);
  bindFilterEvents();
  hookSortButtons();
  hookClear();
})();
