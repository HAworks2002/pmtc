(function(){
  'use strict';

  // State
  const state = {
    data: [],
    filtered: [],
    page: 1,
    pageSize: 8,
    sortKey: 'date',
    sortDir: 'desc', // 'asc' | 'desc'
    filters: { leader:'', notes:'', range:'today', from:null, to:null },
    search: ''
  };

  // Helpers
  const $ = (sel, ctx=document) => ctx.querySelector(sel);
  const $$ = (sel, ctx=document) => Array.from(ctx.querySelectorAll(sel));
  const formatDate = (d) => new Date(d).toISOString().slice(0,10);
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));

  // Sample data generator (28-08-2025 mock and nearby)
  function generateMockData(){
    const leaders = ['John Smith','Fatima Noor','Luis Gomez','Aisha Khan','Chen Wei'];
    const notesList = [
      'All systems operational',
      'Routine maintenance completed',
      'Minor alert resolved',
      'Inspection done',
      'No incidents reported',
    ];
    const base = new Date('2025-08-23');
    const rows = [];
    for (let i=0;i<42;i++){
      const day = new Date(base.getTime() + (i%7)*24*3600*1000);
      rows.push({
        date: formatDate(day),
        shiftLeader: leaders[i % leaders.length],
        id: String(645762385 + i),
        notes: notesList[i % notesList.length]
      });
    }
    return rows.reverse();
  }

  // Renderers
  function renderHeading(){
    const el = $('#selectedDateHeading');
    if (!el) return;
    const first = state.filtered[0]?.date || state.data[0]?.date || formatDate(new Date());
    el.textContent = first;
  }

  function renderLeaderOptions(){
    const unique = Array.from(new Set(state.data.map(r => r.shiftLeader)));
    const select = $('#leaderSelect');
    if (!select) return;
    select.innerHTML = '<option value="">All</option>' + unique.map(l=>`<option value="${l}">${l}</option>`).join('');
  }

  function renderTable(){
    const tbody = $('#tableBody');
    if (!tbody) return;
    const start = (state.page-1)*state.pageSize;
    const pageRows = state.filtered.slice(start, start+state.pageSize);
    tbody.innerHTML = pageRows.map(r => `
      <tr>
        <td>${r.date}</td>
        <td>${r.shiftLeader}</td>
        <td>${r.id}</td>
        <td>${r.notes}</td>
      </tr>`).join('');
  }

  function renderPager(){
    const pages = Math.max(1, Math.ceil(state.filtered.length / state.pageSize));
    state.page = clamp(state.page, 1, pages);
    const cont = $('#pageNumbers');
    if (!cont) return;
    const nums = [];
    for (let i=1;i<=pages && i<=5;i++){
      nums.push(`<button class="num ${i===state.page?'active':''}" data-page="${i}">${i}</button>`);
    }
    cont.innerHTML = nums.join('');
    $('#prevPage').disabled = state.page<=1;
    $('#nextPage').disabled = state.page>=pages;
  }

  // Filtering/Sorting/Search pipeline
  function applyFilters(){
    const { leader, notes, range, from, to } = state.filters;
    const search = state.search.trim().toLowerCase();
    let rows = state.data.slice();

    if (range && range !== 'all'){
      let fromD, toD;
      const today = new Date();
      const startOfToday = new Date(formatDate(today));
      if (range === 'today'){ fromD = startOfToday; toD = new Date(startOfToday.getTime()+24*3600*1000-1); }
      else if (range === 'yesterday'){ const y = new Date(startOfToday.getTime()-24*3600*1000); fromD = y; toD = new Date(startOfToday.getTime()-1); }
      else if (range === 'last7'){ toD = new Date(); fromD = new Date(toD.getTime()-6*24*3600*1000); }
      else if (range === 'thisMonth'){ const d = new Date(); fromD = new Date(d.getFullYear(), d.getMonth(), 1); toD = new Date(d.getFullYear(), d.getMonth()+1, 0, 23,59,59,999); }
      else if (range === 'custom'){ fromD = from ? new Date(from) : null; toD = to ? new Date(to) : null; }
      rows = rows.filter(r => {
        const t = new Date(r.date).getTime();
        const afterFrom = !fromD || t >= fromD.getTime();
        const beforeTo = !toD || t <= toD.getTime();
        return afterFrom && beforeTo;
      });
    }

    if (leader) rows = rows.filter(r => r.shiftLeader === leader);
    if (notes) rows = rows.filter(r => r.notes.toLowerCase().includes(notes.toLowerCase()));

    if (search){
      rows = rows.filter(r => r.id.toLowerCase().includes(search));
    }

    rows.sort((a,b)=>{
      const dir = state.sortDir === 'asc' ? 1 : -1;
      const k = state.sortKey;
      let av=a[k], bv=b[k];
      if (k==='date'){ av=new Date(av).getTime(); bv=new Date(bv).getTime(); }
      if (av<bv) return -1*dir; if (av>bv) return 1*dir; return 0;
    });

    state.filtered = rows;
    state.page = 1;
    renderHeading();
    renderTable();
    renderPager();
  }

  function setSort(key){
    if (state.sortKey === key){
      state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      state.sortKey = key; state.sortDir = 'asc';
    }
    applyFilters();
  }

  // Export CSV
  function exportCSV(){
    const headers = ['Date','Shift leader','ID','Notes'];
    const rows = state.filtered.map(r => [r.date, r.shiftLeader, r.id, r.notes]);
    const csv = [headers].concat(rows).map(r => r.map(v => `"${String(v).replace(/"/g,'\"')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type:'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'daily-shift-reports.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  // Dark mode
  function setTheme(mode){
    document.documentElement.setAttribute('data-theme', mode);
    const darkToggle = $('#darkToggle');
    if (darkToggle) darkToggle.checked = mode === 'dark';
    localStorage.setItem('theme', mode);
  }

  function toggleTheme(){
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    setTheme(current === 'light' ? 'dark' : 'light');
  }

  // Wire up events
  function bindEvents(){
    $('#sidebarToggle')?.addEventListener('click', ()=>{
      $('.sidebar')?.classList.toggle('show');
    });

    // Search
    $('#searchInput')?.addEventListener('input', (e)=>{
      state.search = e.target.value;
      applyFilters();
    });

    // Sort by header click
    $$('th[data-key]').forEach(th => th.addEventListener('click', ()=> setSort(th.dataset.key)));

    // Pagination
    $('#pageNumbers')?.addEventListener('click', (e)=>{
      const btn = e.target.closest('.num');
      if (!btn) return;
      state.page = parseInt(btn.dataset.page, 10) || 1;
      renderTable();
      renderPager();
    });
    $('#prevPage')?.addEventListener('click', ()=>{ state.page = Math.max(1, state.page-1); renderTable(); renderPager(); });
    $('#nextPage')?.addEventListener('click', ()=>{ const max=Math.ceil(state.filtered.length/state.pageSize)||1; state.page = Math.min(max, state.page+1); renderTable(); renderPager(); });

    // Range dropdown
    const rangeBtn = $('#rangeBtn');
    const rangeMenu = $('#rangeMenu');
    rangeBtn?.addEventListener('click', ()=> rangeMenu.classList.toggle('show'));
    rangeMenu?.addEventListener('click', (e)=>{
      const b = e.target.closest('button[data-range]');
      if (!b) return;
      state.filters.range = b.dataset.range;
      rangeBtn.querySelector('.label').textContent = b.textContent;
      applyFilters();
      rangeMenu.classList.remove('show');
    });

    $('#applyCustom')?.addEventListener('click', ()=>{
      state.filters.range = 'custom';
      state.filters.from = $('#fromDate').value || null;
      state.filters.to = $('#toDate').value || null;
      rangeBtn.querySelector('.label').textContent = 'Custom';
      applyFilters();
      $('#rangeMenu').classList.remove('show');
    });

    // Filter panel
    $('#filterBtn')?.addEventListener('click', ()=>{
      const p = $('#filterPanel');
      if (!p) return; p.hidden = !p.hidden;
    });
    $('#applyFilters')?.addEventListener('click', ()=>{
      state.filters.leader = $('#leaderSelect').value;
      state.filters.notes = $('#notesInput').value.trim();
      applyFilters();
    });
    $('#clearFilters')?.addEventListener('click', ()=>{
      $('#leaderSelect').value = '';
      $('#notesInput').value = '';
      state.filters.leader = ''; state.filters.notes='';
      applyFilters();
    });

    // Export
    $('#exportBtn')?.addEventListener('click', exportCSV);

    // Dark mode
    $('#darkToggle')?.addEventListener('change', (e)=> setTheme(e.target.checked ? 'dark' : 'light'));

    // Close menus on outside click
    document.addEventListener('click', (e)=>{
      if (!e.target.closest('.dropdown')) $('#rangeMenu')?.classList.remove('show');
    });
  }

  // Init
  function init(){
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);

    state.data = generateMockData();
    state.filtered = state.data.slice();
    renderLeaderOptions();
    applyFilters();
    bindEvents();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
