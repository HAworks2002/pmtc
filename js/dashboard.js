(function(){
  const root = document.documentElement;
  const darkToggle = document.getElementById('darkModeToggle');
  const searchInput = document.getElementById('searchInput');
  const filterBtn = document.getElementById('filterBtn');
  const filterPanel = document.getElementById('filterPanel');
  const filterForm = document.getElementById('filterForm');
  const clearFiltersBtn = document.getElementById('clearFilters');
  const sortBtn = document.getElementById('sortBtn');
  const sortPanel = document.getElementById('sortPanel');
  const tableBody = document.querySelector('#reportsTable tbody');
  const pagination = document.getElementById('pagination');
  const exportBtn = document.getElementById('exportBtn');
  const todayBtn = document.getElementById('todayBtn');
  const selectedDateEl = document.getElementById('selectedDate');

  // Sidebar expand/collapse
  document.querySelectorAll('.menu-item.has-children > button').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const item = btn.closest('.menu-item');
      const open = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    })
  });

  // Dark mode
  const savedTheme = localStorage.getItem('theme');
  if(savedTheme==='dark'){
    root.classList.add('dark');
    if(darkToggle) darkToggle.checked = true;
  }
  if(darkToggle){
    darkToggle.addEventListener('change',()=>{
      const isDark = darkToggle.checked;
      root.classList.toggle('dark', isDark);
      localStorage.setItem('theme', isDark ? 'dark' : 'light');
    });
  }

  // Data - generate sample rows for demo
  const sampleDate = new Date('2025-08-23');
  const notes = 'All systems operational';
  const leaders = ['John Smith','Jane Miller','Alex Chen','Priya Singh'];
  const data = Array.from({length: 56}).map((_,i)=>{
    const d = new Date(sampleDate);
    d.setDate(sampleDate.getDate() + (i%4));
    return {
      date: d.toISOString().slice(0,10),
      leader: leaders[i % leaders.length],
      id: String(645762385 + (i%9)),
      notes
    };
  });

  // State
  let state = {
    search: '',
    startDate: '',
    endDate: '',
    sort: 'date_desc',
    page: 1,
    pageSize: 8
  };

  function setDateHeading(){
    const today = new Date();
    const dd = String(today.getDate()).padStart(2,'0');
    const mm = String(today.getMonth()+1).padStart(2,'0');
    const yyyy = today.getFullYear();
    selectedDateEl.textContent = `${dd}-${mm}-${yyyy}`;
  }
  setDateHeading();
  todayBtn?.addEventListener('click', setDateHeading);

  // UI helpers
  function togglePanel(button, panel){
    const isHidden = panel.hasAttribute('hidden');
    document.querySelectorAll('.dropdown-panel').forEach(p=>p.setAttribute('hidden',''));
    if(isHidden) panel.removeAttribute('hidden');
  }
  filterBtn?.addEventListener('click',()=>togglePanel(filterBtn, filterPanel));
  sortBtn?.addEventListener('click',()=>togglePanel(sortBtn, sortPanel));
  document.addEventListener('click',(e)=>{
    const t = e.target;
    if(!(t.closest('#filterBtn')||t.closest('#filterPanel')||t.closest('#sortBtn')||t.closest('#sortPanel'))){
      document.querySelectorAll('.dropdown-panel').forEach(p=>p.setAttribute('hidden',''));
    }
  });

  // Sorting selection
  sortPanel?.addEventListener('change', (e)=>{
    if(e.target.name==='sort'){
      state.sort = e.target.value;
      state.page = 1;
      render();
    }
  });

  // Filters
  filterForm?.addEventListener('submit',(e)=>{
    e.preventDefault();
    state.startDate = document.getElementById('startDate').value || '';
    state.endDate = document.getElementById('endDate').value || '';
    state.page = 1;
    render();
    filterPanel.setAttribute('hidden','');
  });
  clearFiltersBtn?.addEventListener('click',()=>{
    document.getElementById('startDate').value = '';
    document.getElementById('endDate').value = '';
    state.startDate = state.endDate = '';
    state.page = 1;
    render();
  });

  // Search
  searchInput?.addEventListener('input', ()=>{
    state.search = searchInput.value.trim();
    state.page = 1;
    render();
  });

  // Export CSV
  exportBtn?.addEventListener('click',()=>{
    const rows = getFilteredSorted();
    const header = ['Date','Shift leader','ID','Notes'];
    const csv = [header.join(',')].concat(rows.map(r=>[
      r.date,`"${r.leader}"`,r.id,`"${r.notes}"`
    ].join(','))).join('\n');
    const blob = new Blob([csv],{type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'daily-shift-reports.csv'; a.click();
    URL.revokeObjectURL(url);
  });

  // Data pipeline
  function inDateRange(dateStr){
    if(!state.startDate && !state.endDate) return true;
    const t = new Date(dateStr).getTime();
    if(state.startDate && t < new Date(state.startDate).getTime()) return false;
    if(state.endDate && t > new Date(state.endDate).getTime()) return false;
    return true;
  }

  function getFilteredSorted(){
    let rows = data.filter(r=>
      (!state.search || r.id.includes(state.search)) && inDateRange(r.date)
    );

    const collators = {
      date: (a,b)=> new Date(a.date) - new Date(b.date),
      leader: (a,b)=> a.leader.localeCompare(b.leader),
      id: (a,b)=> Number(a.id) - Number(b.id)
    };

    switch(state.sort){
      case 'date_asc': rows.sort(collators.date); break;
      case 'date_desc': rows.sort((a,b)=> collators.date(b,a)); break;
      case 'leader_asc': rows.sort(collators.leader); break;
      case 'leader_desc': rows.sort((a,b)=> collators.leader(b,a)); break;
      case 'id_asc': rows.sort(collators.id); break;
      case 'id_desc': rows.sort((a,b)=> collators.id(b,a)); break;
    }
    return rows;
  }

  function render(){
    const rows = getFilteredSorted();
    const {page,pageSize} = state;
    const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
    if(state.page>totalPages) state.page = totalPages;
    const start = (state.page-1)*pageSize;
    const pageRows = rows.slice(start, start+pageSize);

    // body
    tableBody.innerHTML = pageRows.map(r=>`<tr>
      <td>${r.date}</td>
      <td>${r.leader}</td>
      <td>${r.id}</td>
      <td>${r.notes}</td>
    </tr>`).join('');

    // pagination
    pagination.innerHTML = '';
    const addBtn = (label, page, disabled, active)=>{
      const b = document.createElement('button');
      b.className = 'pg'+(active?' active':'');
      b.textContent = label; b.disabled = !!disabled; b.addEventListener('click',()=>{state.page=page; render();});
      pagination.appendChild(b);
    };
    addBtn('⟨', Math.max(1, state.page-1), state.page===1, false);
    const pages = [];
    const windowSize = 5;
    let from = Math.max(1, state.page - 2);
    let to = Math.min(totalPages, from + windowSize -1);
    from = Math.max(1, to - windowSize + 1);
    for(let p=from;p<=to;p++) pages.push(p);
    pages.forEach(p=>addBtn(String(p), p, false, p===state.page));
    addBtn('⟩', Math.min(totalPages, state.page+1), state.page===totalPages, false);
  }

  render();
})();
