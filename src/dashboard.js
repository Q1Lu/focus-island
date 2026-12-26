/* Focus Island — Personal Life OS Dashboard
   Synthesizing: AthleteData + Habitlark + FocusHero + Money Planner + Pinvale + Loadstar + Not Another Planner + Mullion Kit */
(() => {
  const T = window.__TAURI__;
  const invoke = (cmd, args) => (T?.core?.invoke ? T.core.invoke(cmd, args) : Promise.resolve(null));
  const listen = (ev, cb) => (T?.event?.listen ? T.event.listen(ev, cb) : Promise.resolve(() => {}));

  const $ = s => document.querySelector(s);
  const pad = n => String(n).padStart(2, '0');
  const WD = ['日', '一', '二', '三', '四', '五', '六'];
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayStr = () => ymd(new Date());
  const parseDate = s => {
    const [y, m, d] = String(s).split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  };
  const addDays = (s, n) => {
    const d = parseDate(s);
    d.setDate(d.getDate() + n);
    return ymd(d);
  };
  const daysInMonth = ym => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
  const md = s => `${+s.slice(5, 7)} 月 ${+s.slice(8, 10)} 日`;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const moneyFmt = n => `$${Math.round(n).toLocaleString('en-US')}`;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const jget = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  /* ---------- SVG Icons ---------- */
  const ICONS = {
    today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
    habits: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    projects: '<path d="M3 6h10M3 12h16M3 18h7"/><circle cx="17" cy="6" r="2"/><circle cx="14" cy="18" r="2"/>',
    money: '<rect x="2" y="6" width="20" height="13" rx="2.5"/><path d="M2 10h20M7 15h4"/>',
    life: '<polygon points="12 2 19 7 19 17 12 22 5 17 5 7 12 2"/><circle cx="12" cy="12" r="2.5"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    flame: '<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 1.5 1.5 2 2 2 .5-3-.5-5 1-8"/>',
    play: '<polygon points="6 4 20 12 6 20 6 4"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    left: '<path d="M15 6l-6 6 6 6"/>',
    right: '<path d="M9 6l6 6-6 6"/>',
    drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    bed: '<path d="M3 18v-8M3 14h18v4M21 14a4 4 0 0 0-4-4h-6v4"/>',
    run: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    book: '<path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    pen: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
    video: '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
    tasks: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 10l2.5 2.5L16 7.5M8 15h8"/>',
    notes: '<path d="M15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9l-6-6z"/><path d="M15 3v6h6"/>',
    pin: '<path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
    bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'
  };
  const ic = (n, cls = '') => `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  /* ---------- Seed & Persistent State ---------- */
  const T0 = todayStr();
  const rnd = s => {
    let h = 2166136261;
    for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h ^= h >>> 13;
    h = Math.imul(h, 1540483477);
    return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
  };

  const DEFAULT_HABITS = [
    { id: 'code', name: '深度寫程式', icon: 'code', color: '#60a5fa', goal: 60, step: 30, unit: '分鐘' },
    { id: 'move', name: '運動訓練', icon: 'run', color: '#fb923c', goal: 30, step: 15, unit: '分鐘' },
    { id: 'read', name: '閱讀學習', icon: 'book', color: '#a3e635', goal: 20, step: 10, unit: '頁' },
    { id: 'water', name: '喝水達標', icon: 'drop', color: '#38bdf8', goal: 8, step: 1, unit: '杯' },
    { id: 'early', name: '早起作息', icon: 'bed', color: '#facc15', goal: 1, step: 1, unit: '' },
    { id: 'journal', name: '每日三行覆盤', icon: 'pen', color: '#34d399', goal: 1, step: 1, unit: '' }
  ];

  function seedHabitLogs(habits) {
    const logs = {};
    for (let i = 110; i >= 1; i--) {
      const d = addDays(T0, -i);
      logs[d] = {};
      const dayEnergy = 0.45 + 0.45 * rnd('day-' + d);
      for (const h of habits) {
        const r = rnd(d + h.id);
        if (r < dayEnergy) logs[d][h.id] = h.goal;
        else if (h.goal > 1 && r < dayEnergy + 0.2) logs[d][h.id] = Math.max(h.step || 1, Math.round((h.goal * 0.5) / (h.step || 1)) * (h.step || 1));
        else logs[d][h.id] = 0;
      }
    }
    logs[T0] = { code: 30, move: 0, read: 10, water: 4, early: 1, journal: 0 };
    return logs;
  }

  const DEFAULT_BUDGETS = {
    餐飲: { limit: 7500, color: '#fb923c' },
    交通: { limit: 1800, color: '#38bdf8' },
    購物: { limit: 4000, color: '#a78bfa' },
    娛樂: { limit: 2500, color: '#f472b6' },
    學習: { limit: 2200, color: '#34d399' }
  };

  const DEFAULT_PROJECTS = [
    {
      id: 'p1', name: 'Focus Island 個人生活系統', color: '#7c6df7',
      tasks: [
        { id: 'pt1', name: '動態島極細黑線 & 結束按鈕', startOffset: -5, dur: 3, done: true },
        { id: 'pt2', name: '主視窗多圖表儀表板架構', startOffset: -1, dur: 4, done: false },
        { id: 'pt3', name: 'Google Calendar & Tasks 雙向同步', startOffset: 2, dur: 4, done: false }
      ]
    },
    {
      id: 'p2', name: '學習與作品集衝刺', color: '#34d399',
      tasks: [
        { id: 'pt4', name: '整理設計系統與元件庫', startOffset: -3, dur: 5, done: true },
        { id: 'pt5', name: '完成專題簡報與 Demo 影片', startOffset: 1, dur: 5, done: false }
      ]
    }
  ];

  const DB = jget('fi_dash_v2', null) || (() => {
    const prev = jget('fi_dash_v1', null);
    const init = {
      theme: prev?.theme || 'dark',
      accent: prev?.accent || 'indigo',
      habits: prev?.habits || DEFAULT_HABITS,
      habitLogs: prev?.habitLogs || seedHabitLogs(DEFAULT_HABITS),
      budgets: DEFAULT_BUDGETS,
      expenses: [],
      bills: [],
      goals: [],
      projects: DEFAULT_PROJECTS,
      sleep: prev?.sleep || { [T0]: 7.5 },
      journal: prev?.journal || { [T0]: '' }
    };
    jset('fi_dash_v2', init);
    return init;
  })();
  const saveDB = () => jset('fi_dash_v2', DB);

  /* ---------- Shared State with Dynamic Island (Pomodoro, Tasks, Google) ---------- */
  let P = Object.assign({ mode: 'focus', running: false, endAt: 0, startAt: 0, remMs: 25 * 60e3, cycles: 0, todoId: '', todoTitle: '' }, jget('fi_pomo', {}));
  let pomoLogs = jget('fi_pomo_logs', []);
  let localTodos = jget('fi_todos', [
    { id: 't1', text: '整理本週 Google Calendar 行程', due: T0, dueTime: '18:00', done: false },
    { id: 't2', text: '檢視本月分類預算與固定帳單', due: T0, dueTime: '', done: false },
    { id: 't3', text: '完成專題簡報大綱', due: addDays(T0, 2), dueTime: '14:00', done: false }
  ]);
  const savePomo = () => jset('fi_pomo', P);
  const savePomoLogs = () => jset('fi_pomo_logs', pomoLogs);
  const saveLocalTodos = () => jset('fi_todos', localTodos);

  const G = { connected: false, email: '', syncing: false, calendars: [], events: [], tasks: [], taskLists: [], defaultListId: '@default' };

  /* ---------- Sticky Notes Shared Store ---------- */
  function loadStickies() {
    const arr = jget('fi_stickies', null);
    if (Array.isArray(arr) && arr.length) return arr;
    const init = [{ id: uid(), title: '隨手記', content: '', color: 'yellow', updatedAt: Date.now() }];
    jset('fi_stickies', init);
    return init;
  }
  let stickies = loadStickies();
  function saveStickies() {
    jset('fi_stickies', stickies);
    invoke('sticky_sync').catch(() => {});
  }

  /* ---------- UI View State ---------- */
  const UI = {
    view: 'today',
    day: T0,
    habitView: 'list', // 'list' (TickTick) | 'heatmap' (FocusHero)
    habitSel: '',
    taskList: 'today', // 'today' | 'week7' | 'all' | 'done' | listId
    taskSel: '',
    taskDoneOpen: true,
    calMode: 'month', // 'month' | 'week' | 'day'
    calMonth: T0.slice(0, 7),
    calSel: T0,
    moneyDay: T0,
    moneyCat: '',
    goalExtra: 1000,
    moveFrom: '餐飲',
    moveTo: '購物',
    moveAmt: 300
  };

  /* ---------- Google Sync (Calendar & Tasks only) ---------- */
  async function syncGoogle(manual = false) {
    if (G.syncing) return;
    G.syncing = true;
    updateTopStatus();
    try {
      const st = await invoke('google_status');
      if (st) {
        G.connected = !!st.connected;
        G.email = st.email || '';
      }
      if (G.connected) {
        const set = jget('fi_set', {});
        const cals = await invoke('google_list_calendars');
        if (Array.isArray(cals)) {
          G.calendars = cals;
          if (!Array.isArray(set.calIds)) {
            set.calIds = cals.filter(c => !c.name.startsWith('生活手帳・')).map(c => c.id);
            if (!set.calIds.length && cals.length) set.calIds = [cals[0].id];
            jset('fi_set', set);
          }
        }
        const calIds = Array.isArray(set.calIds) && set.calIds.length ? set.calIds : ['primary'];
        const [evs, tp] = await Promise.all([
          invoke('google_get_events', { calendarIds: calIds, daysBack: 35, daysAhead: 65 }),
          invoke('google_get_tasks')
        ]);
        if (Array.isArray(evs)) G.events = evs;
        if (tp && Array.isArray(tp.tasks)) {
          G.tasks = tp.tasks;
          G.taskLists = Array.isArray(tp.lists) ? tp.lists : [];
          G.defaultListId = tp.default_list_id || '@default';
        }
        if (manual) showToast('Google Calendar 與 Tasks 已同步');
      } else if (manual) {
        showToast('尚未連接 Google 帳號（請在動態島 → 設定中登入）');
      }
    } catch (e) {
      if (manual) showToast('同步失敗：' + e);
    }
    G.syncing = false;
    updateTopStatus();
    render();
  }

  function getAllTasks() {
    if (G.connected) {
      return G.tasks.map(t => ({
        id: t.id, listId: t.list_id, listTitle: t.list_title || '', text: t.title, due: t.due || '', notes: t.notes || '',
        done: !!t.done, isGoogle: true
      }));
    }
    return localTodos.map(t => ({
      id: t.id, listId: t.listId || 'inbox', listTitle: t.listTitle || '收集箱', text: t.text, due: t.due || '', dueTime: t.dueTime || '', notes: t.notes || '',
      done: !!t.done, isGoogle: false
    }));
  }

  function getEventsForDate(dateStr) {
    if (G.connected) {
      const calColorMap = new Map(G.calendars.map(c => [c.id, c.color || '#60a5fa']));
      const calNameMap = new Map(G.calendars.map(c => [c.id, c.name || '']));
      return G.events
        .filter(ev => ev.date === dateStr)
        .map(ev => ({
          start: ev.all_day ? '全天' : ev.start || '09:00',
          end: ev.end || '',
          title: ev.title,
          location: ev.location || '',
          calName: calNameMap.get(ev.cal_id) || '',
          meet_url: ev.meet_url || '',
          color: calColorMap.get(ev.cal_id) || '#60a5fa'
        }));
    }
    return [];
  }

  function isoWeekNumber(dateStr) {
    const d = parseDate(dateStr);
    const target = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = target.getUTCDay() || 7;
    target.setUTCDate(target.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
    return Math.ceil((((target - yearStart) / 86400000) + 1) / 7);
  }

  function habTotalDays(h) {
    return Object.keys(DB.habitLogs).filter(ds => (DB.habitLogs[ds]?.[h.id] || 0) >= h.goal).length;
  }

  /* ---------- Calculations ---------- */
  const habVal = (d, h) => DB.habitLogs[d]?.[h.id] || 0;
  const habRate = (d, hId = '') => {
    const list = hId ? DB.habits.filter(h => h.id === hId) : DB.habits;
    if (!list.length) return 0;
    return list.reduce((s, h) => s + Math.min(1, habVal(d, h) / h.goal), 0) / list.length;
  };
  const habDoneCount = d => DB.habits.filter(h => habVal(d, h) >= h.goal).length;
  const habStreak = h => {
    let n = 0, cur = todayStr();
    if (habVal(cur, h) < h.goal) cur = addDays(cur, -1);
    while (habVal(cur, h) >= h.goal && n < 365) { n++; cur = addDays(cur, -1); }
    return n;
  };

  const spentOn = (prefix, cat = '') => DB.expenses
    .filter(x => x.date.startsWith(prefix) && (!cat || x.cat === cat))
    .reduce((s, x) => s + x.amt, 0);

  function safeToSpendInfo() {
    const t = todayStr(), ym = t.slice(0, 7);
    const totalBudget = Object.values(DB.budgets).reduce((s, b) => s + b.limit, 0);
    const monthSpent = spentOn(ym);
    const todaySpent = spentOn(t);
    const daysLeft = daysInMonth(ym) - +t.slice(8, 10) + 1;
    const remBeforeToday = totalBudget - (monthSpent - todaySpent);
    const dailyPlan = remBeforeToday / Math.max(1, daysLeft);
    return {
      totalBudget,
      monthSpent,
      todaySpent,
      daysLeft,
      remaining: totalBudget - monthSpent,
      safeToday: dailyPlan - todaySpent,
      dailyPlan
    };
  }

  /* ---------- Pomodoro Helpers ---------- */
  const pLeftMs = () => (P.running ? Math.max(0, P.endAt - Date.now()) : P.remMs);
  const fmtMMSS = ms => {
    const s = Math.ceil(Math.max(0, ms) / 1000);
    return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
  };
  function togglePomo(taskTitle = '') {
    if (taskTitle) {
      P.todoTitle = taskTitle;
      P.mode = 'focus';
      P.remMs = 25 * 60e3;
      P.running = true;
      P.startAt = Date.now();
      P.endAt = Date.now() + P.remMs;
    } else if (P.running) {
      P.remMs = pLeftMs();
      P.running = false;
      P.endAt = 0;
    } else {
      const ms = P.remMs > 1000 ? P.remMs : 25 * 60e3;
      if (!P.startAt) P.startAt = Date.now();
      P.running = true;
      P.endAt = Date.now() + ms;
    }
    savePomo();
    renderSidebarPomo();
    if (UI.view === 'today') render();
  }

  /* ---------- Theme & Accent ---------- */
  const ACCENTS = [
    ['indigo', '#7c6df7'],
    ['orange', '#f97316'],
    ['emerald', '#10b981'],
    ['rose', '#f43f5e'],
    ['amber', '#eab308']
  ];
  function applyTheme() {
    document.documentElement.dataset.theme = DB.theme || 'dark';
    document.documentElement.dataset.accent = DB.accent || 'indigo';
    $('#appShell')?.classList.toggle('sb-mini', !!DB.sbCollapsed);
    $('#btnTheme').innerHTML = ic(DB.theme === 'light' ? 'moon' : 'sun');
    $('#accentRow').innerHTML = ACCENTS.map(([k, hex]) =>
      `<button class="acc-dot${DB.accent === k ? ' on' : ''}" data-act="accent" data-id="${k}" style="background:${hex}" title="${k}"></button>`
    ).join('');
  }

  /* ---------- Toast ---------- */
  let undoFn = null, toastTimer = 0;
  function showToast(msg, onUndo = null) {
    undoFn = onUndo;
    $('#toast').innerHTML = `<span>${esc(msg)}</span>${onUndo ? '<button data-act="undo">復原</button>' : ''}`;
    $('#toast').classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('#toast').classList.remove('on'), 4800);
  }

  /* ---------- Sidebar & Topbar ---------- */
  const NAV_ITEMS = [
    ['today', 'today', '總覽今天'],
    ['tasks', 'tasks', '待辦清單'],
    ['habits', 'habits', '習慣'],
    ['cal', 'cal', '日曆'],
    ['notes', 'notes', '便利貼'],
    ['projects', 'projects', '專案甘特圖'],
    ['money', 'money', '記帳與預算'],
    ['life', 'life', '人生平衡與目標']
  ];

  function renderNav() {
    const openTasks = getAllTasks().filter(x => !x.done).length;
    $('#sbNav').innerHTML = NAV_ITEMS.map(([k, icon, label]) => `
      <button class="sb-item${UI.view === k ? ' on' : ''}" data-act="view" data-id="${k}" title="${label}">
        ${ic(icon)}<span>${label}</span>
        ${k === 'tasks' && openTasks ? `<span class="sb-badge num">${openTasks}</span>` : ''}
      </button>
    `).join('');
    $('#btnSettings')?.classList.toggle('on', UI.view === 'settings');
  }

  function renderSidebarPomo() {
    const left = pLeftMs();
    const total = 25 * 60e3;
    const pct = Math.round(Math.max(0, Math.min(1, 1 - left / total)) * 100);
    $('#sbPomo').innerHTML = `
      <div class="row">
        <span class="xs dim">${P.running ? '專注進行中' : '番茄鐘'}</span>
        <span class="sp"></span>
        <button class="btn-sec" style="height:26px;padding:0 9px;font-size:11.5px" data-act="pomo">
          ${ic(P.running ? 'pause' : 'play', 'ic-sm')}<span>${P.running ? '暫停' : '開始'}</span>
        </button>
      </div>
      <div class="sb-pomo-time num">${fmtMMSS(left)}</div>
      <div class="xs dim ell">${esc(P.todoTitle || '點待辦旁的時鐘開始專注')}</div>
      <div class="sb-pomo-bar"><i style="width:${pct}%"></i></div>
    `;
  }

  function updateTopStatus() {
    const b = $('#gStatusBadge');
    if (G.syncing) {
      b.textContent = 'Google 同步中…';
      b.className = 'g-badge';
    } else if (G.connected) {
      b.textContent = `Google 已連線・${G.email || 'Calendar & Tasks'}`;
      b.className = 'g-badge live';
    } else {
      b.textContent = '本機模式（可於動態島設定連接 Google）';
      b.className = 'g-badge';
    }
    const d = new Date();
    $('#topClock').textContent = `${d.getMonth() + 1}/${d.getDate()} 週${WD[d.getDay()]} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  /* ---------- View 1: Today Overview ---------- */
  function viewToday() {
    const d = UI.day, t = todayStr();
    const doneCnt = habDoneCount(d);
    const sf = safeToSpendInfo();
    const tasks = getAllTasks();
    const openTasks = tasks.filter(x => !x.done);
    const evs = getEventsForDate(d);
    const todayPomoMin = pomoLogs.filter(x => x.date === t).reduce((s, x) => s + (x.min || 0), 0);

    // 7-day week strip
    const monday = addDays(d, -((parseDate(d).getDay() + 6) % 7));
    const weekHtml = Array.from({ length: 7 }, (_, i) => {
      const ds = addDays(monday, i);
      const pct = Math.round(habRate(ds) * 100);
      return `<button class="wk-btn${ds === d ? ' on' : ''}" data-act="day" data-id="${ds}" ${ds > t ? 'disabled' : ''}>
        <span>${WD[parseDate(ds).getDay()]}</span>
        <span class="wk-ring num" style="--v:${pct}">${+ds.slice(8, 10)}</span>
      </button>`;
    }).join('');

    // Segmented Habit Ring SVG
    const C = 2 * Math.PI * 26;
    const segLen = DB.habits.length ? C / DB.habits.length : C;
    const ringSvg = `<svg class="kpi-mini-ring" viewBox="0 0 64 64">
      ${DB.habits.map((h, i) => {
        const p = Math.min(1, habVal(d, h) / h.goal);
        const arc = Math.max(2, segLen - 6);
        const rot = (i * 360) / DB.habits.length - 86;
        return `<circle cx="32" cy="32" r="26" fill="none" stroke="var(--panel-2)" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="${arc} ${C}" transform="rotate(${rot} 32 32)"/>` +
               (p > 0 ? `<circle cx="32" cy="32" r="26" fill="none" stroke="${h.color}" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="${arc * p} ${C}" transform="rotate(${rot} 32 32)"/>` : '');
      }).join('')}
    </svg>`;

    const nextEv = evs[0] || null;
    const waterHabit = DB.habits.find(h => h.id === 'water');
    const waterNow = waterHabit ? habVal(d, waterHabit) : 0;
    const waterGoal = waterHabit ? waterHabit.goal : 8;
    const sleepVal = DB.sleep[d] ?? 7.5;
    const journalVal = DB.journal[d] ?? '';

    const greeting = new Date().getHours() < 12 ? '早安' : new Date().getHours() < 18 ? '午安' : '晚安';

    return `
      <div class="page-head">
        <div>
          <h1>${greeting}，${md(d)} 星期${WD[parseDate(d).getDay()]}</h1>
          <p>${d === t ? `還有 ${openTasks.length} 項待辦・今日專注 ${todayPomoMin} 分鐘・本月安全花費每日 ${moneyFmt(Math.max(0, sf.safeToday))}` : '檢視歷史日期紀錄，點擊習慣卡可直接補打卡'}</p>
        </div>
        <div class="week-strip">${weekHtml}</div>
      </div>

      <!-- Bento KPI Row -->
      <div class="grid g-4" style="margin-bottom:16px">
        <section class="card kpi-card">
          <div class="row">
            <div>
              <div class="xs dim">今日習慣完成</div>
              <div class="kpi-val num" style="margin-top:6px">${doneCnt}<span class="sm dim"> / ${DB.habits.length}</span></div>
            </div>
            <span class="sp"></span>
            ${ringSvg}
          </div>
          <div class="xs dim">整體完成度 <b class="num" style="color:var(--ink)">${Math.round(habRate(d) * 100)}%</b></div>
        </section>

        <section class="card kpi-card hero-grad">
          <div class="row">
            <span class="xs dim">今天還可以花（Safe to Spend）</span>
            <span class="sp"></span>
            <span class="xs" style="background:rgba(255,255,255,.18);padding:2px 8px;border-radius:99px">剩 ${sf.daysLeft} 天</span>
          </div>
          <div class="kpi-val num" style="margin:6px 0">${sf.safeToday < 0 ? '-' : ''}${moneyFmt(Math.abs(sf.safeToday))}</div>
          <div class="xs dim num">今日已花 ${moneyFmt(sf.todaySpent)} ・ 本月剩餘 ${moneyFmt(sf.remaining)}</div>
        </section>

        <section class="card kpi-card">
          <div class="xs dim">今日待辦 & 專注</div>
          <div class="kpi-val num" style="margin:6px 0">${todayPomoMin}<span class="sm dim"> 分鐘</span></div>
          <div class="row">
            <span class="xs dim">待完成 ${openTasks.length} 項</span>
            <span class="sp"></span>
            <button class="btn-sec" style="height:26px;font-size:11.5px" data-act="pomo">${P.running ? '暫停專注' : '開始番茄鐘'}</button>
          </div>
        </section>

        <section class="card kpi-card">
          <div class="xs dim">今日焦點行程</div>
          ${nextEv ? `
            <div style="margin:6px 0">
              <div class="num" style="font-size:20px;font-weight:800">${esc(nextEv.start)}</div>
              <div class="sm ell" style="font-weight:700">${esc(nextEv.title)}</div>
            </div>
            <div class="row">
              <span class="xs dim">共 ${evs.length} 個行程</span>
              <span class="sp"></span>
              ${nextEv.meet_url ? `<button class="btn-sec" style="height:26px;font-size:11.5px" data-act="openurl" data-id="${esc(nextEv.meet_url)}">${ic('video', 'ic-sm')}加入會議</button>` : `<button class="btn-sec" style="height:26px;font-size:11.5px" data-act="view" data-id="cal">看月曆</button>`}
            </div>
          ` : `
            <div class="sm dim" style="margin:14px 0">這天沒有排定行程</div>
            <button class="btn-sec" style="height:26px;font-size:11.5px;width:max-content" data-act="view" data-id="cal">前往日曆</button>
          `}
        </section>
      </div>

      <!-- Habitlark Water-Fill Cards -->
      <section class="card" style="margin-bottom:16px">
        <div class="card-head">
          <h2>${ic('habits')} 今日習慣打卡</h2>
          <div class="row">
            <button class="btn-sec" data-act="modal" data-id="habit">${ic('plus', 'ic-sm')}新增習慣</button>
            <button class="btn-sec" data-act="view" data-id="habits">查看熱力牆 →</button>
          </div>
        </div>
        <div class="hab-grid">
          ${DB.habits.map(h => {
            const v = habVal(d, h);
            const pct = Math.min(100, Math.round((v / h.goal) * 100));
            const full = v >= h.goal;
            const st = habStreak(h);
            return `<div class="hab-card${full ? ' full' : ''}" style="--c:${h.color};--v:${pct}">
              <div class="hab-fill"></div>
              <div class="row">
                <span class="hab-ic">${ic(h.icon || 'check')}</span>
                <span class="sp"></span>
                ${st > 0 ? `<span class="hab-streak num">${ic('flame', 'ic-sm')}${st}</span>` : ''}
              </div>
              <div class="hab-name">${esc(h.name)}</div>
              <div class="row" style="margin-top:6px">
                <span class="xs num" style="font-weight:700">${h.goal > 1 ? `${v} / ${h.goal} ${esc(h.unit || '')}` : full ? '已完成' : '尚未打卡'}</span>
                <span class="sp"></span>
                <button class="hab-chk" data-act="hab" data-id="${h.id}" title="${full ? '重設今日' : '記錄進度'}">
                  ${full || h.goal === 1 ? ic('check', 'ic-sm') : `+${h.step || 1}`}
                </button>
              </div>
            </div>`;
          }).join('')}
        </div>
      </section>

      <!-- Lower Split: Tasks + Timeline & Micro-Trackers -->
      <div class="grid g-main-side">
        <section class="card">
          <div class="card-head">
            <h2>${ic('check')} 待辦清單 ${G.connected ? '<span class="xs good">Google Tasks</span>' : '<span class="xs dim">本機</span>'}</h2>
            <span class="xs dim num">${openTasks.length} 項未完成</span>
          </div>
          <ul>
            ${tasks.slice(0, 10).map(x => `
              <li class="list-row">
                <button class="chk-btn${x.done ? ' done' : ''}" data-act="todo" data-id="${esc(x.id)}" data-lid="${esc(x.listId || '')}">
                  ${x.done ? ic('check', 'ic-sm') : ''}
                </button>
                <div class="sp">
                  <div class="${x.done ? 'done-txt' : ''}" style="font-weight:600">${esc(x.text)}</div>
                  ${x.due ? `<div class="xs ${!x.done && x.due < t ? 'bad' : 'dim'} num">${esc(x.due)}${x.dueTime ? ' ' + esc(x.dueTime) : ''}</div>` : ''}
                </div>
                ${!x.done ? `<button class="btn-sec" style="height:28px;padding:0 9px" data-act="focusTask" data-id="${esc(x.text)}" title="用番茄鐘做這項">${ic('clock', 'ic-sm')}</button>` : ''}
              </li>
            `).join('') || '<li class="dim sm">目前沒有待辦，可在上方快速輸入新增！</li>'}
          </ul>
        </section>

        <div class="grid">
          <section class="card">
            <div class="card-head">
              <h2>${ic('cal')} 今日行程時間軸</h2>
              <span class="xs dim">${G.connected ? 'Google Calendar' : '範例排程'}</span>
            </div>
            <ul>
              ${evs.map(e => `
                <li class="ev-row">
                  <span class="xs num dim">${esc(e.start)}</span>
                  <span class="ev-bar" style="--c:${e.color}"></span>
                  <div class="ell">
                    <div style="font-weight:700" class="ell">${esc(e.title)}</div>
                    ${e.end ? `<div class="xs dim num">到 ${esc(e.end)}</div>` : ''}
                  </div>
                  ${e.meet_url ? `<button class="btn-sec" style="height:26px;font-size:11px" data-act="openurl" data-id="${esc(e.meet_url)}">加入</button>` : ''}
                </li>
              `).join('') || '<li class="dim sm">今日沒有行程</li>'}
            </ul>
          </section>

          <!-- Not Another Planner Style Micro-Trackers -->
          <section class="card">
            <div class="card-head"><h2>每日狀態微紀錄</h2></div>
            <div class="row" style="margin-bottom:14px">
              <div class="water-cup"><i style="height:${Math.min(100, Math.round((waterNow / waterGoal) * 100))}%"></i></div>
              <div class="sp">
                <div class="xs dim">喝水進度</div>
                <div class="num" style="font-size:20px;font-weight:800">${waterNow} <span class="xs dim">/ ${waterGoal} 杯</span></div>
              </div>
              <button class="btn-sec" data-act="water" data-id="-1">−</button>
              <button class="btn-pri sm" data-act="water" data-id="1">＋1 杯</button>
            </div>
            <div style="margin-bottom:12px">
              <div class="row" style="margin-bottom:4px">
                <span class="xs dim">昨晚睡眠</span><span class="sp"></span><b class="num">${sleepVal} 小時</b>
              </div>
              <input class="range-in" type="range" min="3" max="12" step="0.5" value="${sleepVal}" data-range="sleep">
            </div>
            <div>
              <div class="xs dim" style="margin-bottom:5px">今日一句話覆盤（自動儲存）</div>
              <input class="journal-in" id="journalIn" value="${esc(journalVal)}" placeholder="今天最值得記住的一件事…">
            </div>
          </section>
        </div>
      </div>
    `;
  }

  /* ---------- View: TickTick-Style 3-Column Tasks (image_2.png) ---------- */
  function viewTasks() {
    const t = todayStr();
    const w7 = addDays(t, 7);
    const all = getAllTasks();
    const openAll = all.filter(x => !x.done);
    const doneAll = all.filter(x => x.done);

    const todayCnt = openAll.filter(x => x.due && x.due <= t).length;
    const week7Cnt = openAll.filter(x => x.due && x.due <= w7).length;

    const lists = G.connected
      ? G.taskLists
      : [{ id: 'inbox', title: '收集箱' }];
    const dotColors = ['#60a5fa', '#34d399', '#fb923c', '#f43f5e', '#a78bfa', '#facc15'];

    let title = '今天';
    let filtered = [];
    if (UI.taskList === 'today') {
      title = '今天';
      filtered = all.filter(x => x.due && x.due <= t);
    } else if (UI.taskList === 'week7') {
      title = '未來 7 天';
      filtered = all.filter(x => x.due && x.due <= w7);
    } else if (UI.taskList === 'all') {
      title = '收集箱 / 全部';
      filtered = all;
    } else if (UI.taskList === 'done') {
      title = '已完成';
      filtered = doneAll;
    } else {
      const lObj = lists.find(l => l.id === UI.taskList);
      title = lObj?.title || '清單';
      filtered = all.filter(x => x.listId === UI.taskList);
    }

    const openList = UI.taskList === 'done' ? [] : filtered.filter(x => !x.done);
    const doneList = UI.taskList === 'done' ? filtered : filtered.filter(x => x.done);
    const selTask = all.find(x => x.id === UI.taskSel) || openList[0] || doneList[0] || null;

    return `
      <div class="page-head">
        <div>
          <h1>待辦清單</h1>
          <p>${G.connected ? '即時同步 Google Tasks 所有分類清單' : '本機待辦模式（可於動態島設定連接 Google Tasks）'}</p>
        </div>
      </div>

      <div class="tt-task-layout">
        <!-- 左欄：智慧清單 + Google Tasks 清單 -->
        <aside class="card" style="padding:12px">
          <div class="tt-list-nav">
            <button class="tt-list-item${UI.taskList === 'today' ? ' on' : ''}" data-act="taskList" data-id="today">
              ${ic('today', 'ic-sm')}<span class="sp">今天</span><span class="xs dim num">${todayCnt || ''}</span>
            </button>
            <button class="tt-list-item${UI.taskList === 'week7' ? ' on' : ''}" data-act="taskList" data-id="week7">
              ${ic('cal', 'ic-sm')}<span class="sp">未來 7 天</span><span class="xs dim num">${week7Cnt || ''}</span>
            </button>
            <button class="tt-list-item${UI.taskList === 'all' ? ' on' : ''}" data-act="taskList" data-id="all">
              ${ic('tasks', 'ic-sm')}<span class="sp">全部任務</span><span class="xs dim num">${openAll.length || ''}</span>
            </button>

            <div class="tt-list-sec">清單</div>
            ${lists.map((l, idx) => {
              const cnt = openAll.filter(x => x.listId === l.id).length;
              return `<button class="tt-list-item${UI.taskList === l.id ? ' on' : ''}" data-act="taskList" data-id="${esc(l.id)}">
                <span class="leg-dot" style="background:${dotColors[idx % dotColors.length]}"></span>
                <span class="sp ell">${esc(l.title)}</span>
                <span class="xs dim num">${cnt || ''}</span>
              </button>`;
            }).join('')}

            <div class="tt-list-sec">其他</div>
            <button class="tt-list-item${UI.taskList === 'done' ? ' on' : ''}" data-act="taskList" data-id="done">
              ${ic('check', 'ic-sm')}<span class="sp">已完成</span><span class="xs dim num">${doneAll.length || ''}</span>
            </button>
          </div>
        </aside>

        <!-- 中欄：任務列表 + 快速添加 + 折疊已完成 -->
        <section class="card" style="min-height:520px">
          <div class="card-head">
            <h2>${esc(title)}</h2>
            <span class="xs dim num">${openList.length} 項進行中</span>
          </div>

          ${UI.taskList !== 'done' ? `
            <form id="ttTaskAddForm" class="row" style="margin-bottom:12px">
              <input id="ttTaskIn" class="journal-in" placeholder="＋ 添加任務到「${esc(title)}」（Enter）" autocomplete="off">
              <input id="ttTaskDate" type="date" class="btn-sec" style="width:132px" value="${UI.taskList === 'today' ? t : ''}">
              <button type="submit" class="btn-pri sm">新增</button>
            </form>
          ` : ''}

          <div>
            ${openList.map(x => `
              <div class="tt-task-row${selTask && selTask.id === x.id ? ' sel' : ''}" data-act="taskSel" data-id="${esc(x.id)}">
                <button class="tt-sq-chk" data-act="todo" data-id="${esc(x.id)}" data-lid="${esc(x.listId || '')}" title="完成"></button>
                <div class="sp ell">
                  <div style="font-weight:600" class="ell">${esc(x.text)}</div>
                  ${x.due ? `<div class="xs ${x.due < t ? 'bad' : 'dim'} num">${esc(x.due)}${x.dueTime ? ' ' + esc(x.dueTime) : ''}</div>` : ''}
                </div>
                <button class="btn-sec" style="height:26px;padding:0 8px" data-act="focusTask" data-id="${esc(x.text)}" title="用番茄鐘做這項">${ic('clock', 'ic-sm')}</button>
              </div>
            `).join('') || (UI.taskList !== 'done' ? '<div class="dim sm" style="padding:16px 4px">這個清單目前沒有未完成任務</div>' : '')}
          </div>

          ${doneList.length ? `
            <div style="margin-top:14px">
              <button class="tt-group-head" data-act="toggleTaskDone">
                <span>${UI.taskDoneOpen ? '▾' : '▸'}</span>
                <span>已完成</span>
                <span class="num">${doneList.length}</span>
              </button>
              ${UI.taskDoneOpen ? doneList.slice(0, 30).map(x => `
                <div class="tt-task-row${selTask && selTask.id === x.id ? ' sel' : ''}" data-act="taskSel" data-id="${esc(x.id)}" style="opacity:.65">
                  <button class="tt-sq-chk done" data-act="todo" data-id="${esc(x.id)}" data-lid="${esc(x.listId || '')}" title="取消完成">${ic('check', 'ic-sm')}</button>
                  <span class="sp ell done-txt">${esc(x.text)}</span>
                </div>
              `).join('') : ''}
            </div>
          ` : ''}
        </section>

        <!-- 右欄：任務詳情 -->
        <aside class="card" style="min-height:520px">
          ${selTask ? `
            <div class="card-head">
              <h2>任務詳情</h2>
              <span class="xs dim">${esc(selTask.listTitle || '待辦')}</span>
            </div>
            <div style="font-size:17px;font-weight:800;margin-bottom:10px" class="${selTask.done ? 'done-txt' : ''}">${esc(selTask.text)}</div>
            <div class="grid" style="gap:10px;margin-bottom:16px">
              <div class="row xs dim"><span>狀態</span><span class="sp"></span><b style="color:${selTask.done ? 'var(--good)' : 'var(--ink)'}">${selTask.done ? '已完成' : '進行中'}</b></div>
              <div class="row xs dim"><span>到期日</span><span class="sp"></span><b class="num" style="color:var(--ink)">${esc(selTask.due || '無期限')}${selTask.dueTime ? ' ' + esc(selTask.dueTime) : ''}</b></div>
              ${selTask.notes ? `<div class="xs dim" style="padding:10px;border-radius:10px;background:var(--panel-2);white-space:pre-wrap">${esc(selTask.notes)}</div>` : ''}
            </div>
            <div class="row">
              <button class="btn-pri sm sp" data-act="todo" data-id="${esc(selTask.id)}" data-lid="${esc(selTask.listId || '')}">${selTask.done ? '標記為未完成' : '標記完成'}</button>
              ${!selTask.done ? `<button class="btn-sec" data-act="focusTask" data-id="${esc(selTask.text)}">${ic('clock', 'ic-sm')}專注</button>` : ''}
            </div>
          ` : '<div class="dim sm" style="padding:40px 10px;text-align:center">點選左側任一任務檢視詳情</div>'}
        </aside>
      </div>
    `;
  }

  /* ---------- View: TickTick-Style Habits + Heatmap Switcher (image.png) ---------- */
  function viewHabits() {
    const t = todayStr();

    // Heatmap View (FocusHero Multi-Track Annual Heatmaps)
    if (UI.habitView === 'heatmap') {
      const weeks = 32;
      const totalDays = weeks * 7;
      const startDay = addDays(t, -(totalDays - 1));
      const d30 = Array.from({ length: 30 }, (_, i) => addDays(t, -i));

      const tracksHtml = DB.habits.map(h => {
        let completedDays = 0, totalUnits = 0;
        const cells = [];
        for (let i = 0; i < totalDays; i++) {
          const ds = addDays(startDay, i);
          const v = habVal(ds, h);
          const ratio = Math.min(1, v / h.goal);
          if (ratio >= 1) completedDays++;
          totalUnits += v;
          const bg = ratio <= 0 ? 'var(--panel-2)' : `color-mix(in srgb, ${h.color} ${Math.round(22 + ratio * 78)}%, var(--panel-2))`;
          cells.push(`<i class="fh-cell${ds === t ? ' today' : ''}" style="background:${bg}" title="${ds}：${v}/${h.goal}${h.unit || ''}"></i>`);
        }
        const st = habStreak(h);
        return `
          <div class="fh-track">
            <div class="row">
              <span class="hab-ic" style="width:30px;height:30px;--c:${h.color};color:${h.color}">${ic(h.icon || 'check', 'ic-sm')}</span>
              <div>
                <div style="font-weight:800">${esc(h.name)}</div>
                <div class="xs dim num">近 ${weeks} 週達標 ${completedDays} 天・累計 ${totalUnits} ${esc(h.unit || '次')}</div>
              </div>
              <span class="sp"></span>
              <span class="hab-streak num" style="background:color-mix(in srgb,${h.color} 18%,transparent);color:${h.color}">${ic('flame', 'ic-sm')}${st} 天連續</span>
            </div>
            <div class="fh-grid-wrap"><div class="fh-grid">${cells.join('')}</div></div>
          </div>
        `;
      }).join('');

      const trendBars = d30.slice().reverse().map(ds => {
        const r = Math.round(habRate(ds) * 100);
        return `<button title="${md(ds)}：${r}%"><i style="height:${Math.max(4, r)}%"></i></button>`;
      }).join('');

      return `
        <div class="page-head">
          <div>
            <h1>習慣・熱力圖檢視</h1>
            <p>FocusHero 風格獨立貢獻熱力牆與近 30 天趨勢</p>
          </div>
          <div class="row">
            <div class="seg">
              <button data-act="habitView" data-id="list">清單打卡</button>
              <button class="on" data-act="habitView" data-id="heatmap">熱力圖</button>
            </div>
            <button class="btn-pri" data-act="modal" data-id="habit">${ic('plus', 'ic-sm')}新增習慣</button>
          </div>
        </div>
        <div class="grid" style="margin-bottom:16px">${tracksHtml}</div>
        <section class="card">
          <div class="card-head"><h2>近 30 天整體完成率趨勢</h2></div>
          <div class="bars-chart">${trendBars}</div>
        </section>
      `;
    }

    // Default TickTick List View (Sunday - Saturday 7-day circle check-in)
    const sunday = addDays(t, -parseDate(t).getDay());
    const weekDays = Array.from({ length: 7 }, (_, i) => addDays(sunday, i));
    const groups = ['早上', '下午', '晚上', '其他'];
    const selHabit = DB.habits.find(h => h.id === UI.habitSel) || DB.habits[0] || null;

    const groupsHtml = groups.map(grp => {
      const items = DB.habits.filter(h => (h.group || '其他') === grp);
      if (!items.length) return '';
      return `
        <div class="tt-group-head"><span>▾</span><span>${grp}</span><span class="num">${items.length}</span></div>
        ${items.map(h => {
          const totalD = habTotalDays(h);
          const streakD = habStreak(h);
          return `<div class="tt-hab-row${selHabit && selHabit.id === h.id ? ' sel' : ''}" data-act="habitSel" data-id="${h.id}">
            <div class="tt-hab-info">
              <span class="tt-hab-avatar" style="background:${h.color}">${ic(h.icon || 'check', 'ic-sm')}</span>
              <div class="ell">
                <div style="font-weight:700" class="ell">${esc(h.name)}</div>
                <div class="tt-hab-meta num">
                  <span style="display:inline-flex;align-items:center;gap:2px">${ic('bolt', 'ic-sm')}${totalD}天</span>
                  <span style="display:inline-flex;align-items:center;gap:2px">${ic('flame', 'ic-sm')}${streakD}天</span>
                </div>
              </div>
            </div>
            ${weekDays.map(ds => {
              const done = habVal(ds, h) >= h.goal;
              const fut = ds > t;
              return `<button class="tt-day-dot${done ? ' on' : ''}${fut ? ' fut' : ''}" data-act="habDay" data-id="${h.id}|${ds}" title="${ds} ${done ? '已完成（點擊取消）' : '點擊打卡'}">
                ${done ? ic('check', 'ic-sm') : ''}
              </button>`;
            }).join('')}
          </div>`;
        }).join('')}
      `;
    }).join('');

    // Mini 28-day calendar for selected habit in right detail panel
    let detailHtml = '<div class="dim sm" style="padding:40px 10px;text-align:center">點選左側習慣檢視詳細紀錄</div>';
    if (selHabit) {
      const last28 = Array.from({ length: 28 }, (_, i) => addDays(t, -(27 - i)));
      detailHtml = `
        <div class="row" style="margin-bottom:14px">
          <span class="tt-hab-avatar" style="background:${selHabit.color}">${ic(selHabit.icon || 'check', 'ic-sm')}</span>
          <div class="sp ell">
            <div style="font-size:16px;font-weight:800" class="ell">${esc(selHabit.name)}</div>
            <div class="xs dim">時段：${esc(selHabit.group || '其他')}・目標 ${selHabit.goal}${esc(selHabit.unit || '次')}/天</div>
          </div>
          <button class="btn-sec" style="height:28px;padding:0 8px" data-act="delHabit" data-id="${selHabit.id}" title="刪除習慣">${ic('trash', 'ic-sm')}</button>
        </div>
        <div class="grid g-2" style="margin-bottom:14px">
          <div style="background:var(--panel-2);padding:10px;border-radius:12px">
            <div class="xs dim">累計打卡</div>
            <div class="num" style="font-size:22px;font-weight:800;margin-top:2px">${habTotalDays(selHabit)} <span class="xs dim">天</span></div>
          </div>
          <div style="background:var(--panel-2);padding:10px;border-radius:12px">
            <div class="xs dim">目前連續</div>
            <div class="num" style="font-size:22px;font-weight:800;margin-top:2px;color:${selHabit.color}">${habStreak(selHabit)} <span class="xs dim">天</span></div>
          </div>
        </div>
        <div class="xs dim" style="margin-bottom:8px">近 28 天打卡紀錄（點擊可直接切換）</div>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px">
          ${last28.map(ds => {
            const done = habVal(ds, selHabit) >= selHabit.goal;
            return `<button class="tt-day-dot${done ? ' on' : ''}" style="${done ? `background:${selHabit.color};color:#101014` : ''};width:30px;height:30px;font-size:11px;font-weight:700" data-act="habDay" data-id="${selHabit.id}|${ds}" title="${ds}">${+ds.slice(8, 10)}</button>`;
          }).join('')}
        </div>
      `;
    }

    return `
      <div class="page-head">
        <div>
          <h1>習慣</h1>
          <p>點擊任一天圓點即可快速打卡，右側可切換「熱力圖」檢視方式</p>
        </div>
        <div class="row">
          <div class="seg">
            <button class="on" data-act="habitView" data-id="list">清單打卡</button>
            <button data-act="habitView" data-id="heatmap">熱力圖</button>
          </div>
          <button class="btn-pri" data-act="modal" data-id="habit">${ic('plus', 'ic-sm')}新增習慣</button>
        </div>
      </div>

      <div class="tt-hab-layout">
        <section class="card">
          <div class="tt-week-head">
            <div class="xs dim" style="font-weight:700">本週進度</div>
            ${weekDays.map(ds => `
              <div class="tt-wk-col${ds === t ? ' now' : ''}">
                <span>週${WD[parseDate(ds).getDay()]}</span>
                <b class="num">${+ds.slice(8, 10)}</b>
                <span class="tt-wk-ring" style="--v:${Math.round(habRate(ds) * 100)}"></span>
              </div>
            `).join('')}
          </div>
          ${groupsHtml || '<div class="dim sm" style="padding:20px">尚未建立習慣，點右上角「＋新增習慣」</div>'}
        </section>

        <aside class="card">${detailHtml}</aside>
      </div>
    `;
  }

  /* ---------- View: Samsung Calendar 3-Column Desktop Layout (No-Scroll Week View) ---------- */
  function viewCal() {
    const ym = UI.calMonth, sel = UI.calSel, t = todayStr();
    const first = `${ym}-01`;
    // Sunday-start calendar just like Samsung Calendar
    const offset = parseDate(first).getDay();
    const totalCells = Math.ceil((offset + daysInMonth(ym)) / 7) * 7;
    const rows = totalCells / 7;
    const startGrid = addDays(first, -offset);
    const allTasks = getAllTasks();

    const set = jget('fi_set', {});
    const selectedCalIds = Array.isArray(set.calIds) ? set.calIds : null;

    const selEvents = getEventsForDate(sel);
    const selTasks = allTasks.filter(x => x.due === sel);

    let centerHtml = '';
    if (UI.calMode === 'month') {
      const dowHeaders = `<div></div>` + ['週日', '週一', '週二', '週三', '週四', '週五', '週六']
        .map((label, idx) => `<div class="sam-dow${idx === 0 ? ' sun' : idx === 6 ? ' sat' : ''}">${label}</div>`).join('');
      let gridBody = '';
      for (let r = 0; r < rows; r++) {
        const rowStart = addDays(startGrid, r * 7);
        gridBody += `<div class="sam-wk-num num">${isoWeekNumber(rowStart)}</div>`;
        for (let c = 0; c < 7; c++) {
          const ds = addDays(rowStart, c);
          const evs = getEventsForDate(ds);
          const dow = parseDate(ds).getDay();
          const visibleEvs = evs.slice(0, 3);
          const extra = evs.length - visibleEvs.length;
          gridBody += `<button class="sam-cell${ds.startsWith(ym) ? '' : ' out'}${ds === t ? ' now' : ''}${ds === sel ? ' sel' : ''}" data-act="calSel" data-id="${ds}">
            <div class="sam-day-top num"><b class="${dow === 0 ? 'sun' : dow === 6 ? 'sat' : ''}">${+ds.slice(8, 10)}</b></div>
            ${visibleEvs.map(e => `<div class="sam-ev-chip" style="--c:${e.color}">${esc(e.title)}</div>`).join('')}
            ${extra > 0 ? `<div class="xs dim num">+${extra}</div>` : ''}
          </button>`;
        }
      }
      centerHtml = `<section class="card" style="padding:14px"><div class="sam-grid-wrap">${dowHeaders}${gridBody}</div></section>`;
    } else if (UI.calMode === 'week') {
      // No-Scroll 7-Column Week View (fits entirely in one viewport without vertical scrolling!)
      const sun = addDays(sel, -parseDate(sel).getDay());
      const days = Array.from({ length: 7 }, (_, i) => addDays(sun, i));
      centerHtml = `
        <div class="sam-week-noscroll">
          ${days.map(ds => {
            const dow = parseDate(ds).getDay();
            const evs = getEventsForDate(ds);
            const tks = allTasks.filter(x => x.due === ds && !x.done);
            return `<div class="sam-wk-daycol${ds === t ? ' now' : ''}${ds === sel ? ' sel' : ''}" data-act="calSel" data-id="${ds}">
              <div class="row" style="padding-bottom:6px;border-bottom:1px solid var(--line)">
                <span class="xs ${dow === 0 ? 'bad' : dow === 6 ? '' : 'dim'}" style="${dow === 6 ? 'color:#60a5fa' : ''}">週${WD[dow]}</span>
                <span class="sp"></span>
                <b class="num" style="font-size:15px">${+ds.slice(8, 10)}</b>
              </div>
              ${evs.map(e => `<div class="sam-wk-card" style="--c:${e.color}">
                <div class="xs dim num">${esc(e.start)}${e.end ? ' - ' + esc(e.end) : ''}</div>
                <div style="font-weight:700;margin-top:2px">${esc(e.title)}</div>
              </div>`).join('')}
              ${tks.map(x => `<div class="sam-wk-card" style="--c:var(--muted);border-style:dashed"><div class="xs dim">待辦</div><div>${esc(x.text)}</div></div>`).join('')}
              ${!evs.length && !tks.length ? '<div class="xs muted" style="margin-top:8px">無行程</div>' : ''}
            </div>`;
          }).join('')}
        </div>
      `;
    } else {
      // Day View
      centerHtml = `
        <section class="card" style="min-height:480px">
          <div class="card-head">
            <h2>${md(sel)} 星期${WD[parseDate(sel).getDay()]}</h2>
            <span class="xs dim num">${selEvents.length} 個行程</span>
          </div>
          <ul>
            ${selEvents.map(e => `<li class="ev-row">
              <span class="sm num dim">${esc(e.start)}</span>
              <span class="ev-bar" style="--c:${e.color}"></span>
              <div>
                <div style="font-weight:700">${esc(e.title)}</div>
                <div class="xs dim num">${e.end ? `${esc(e.start)} - ${esc(e.end)}` : '全天'}${e.location ? ' ・ ' + esc(e.location) : ''}</div>
              </div>
              ${e.meet_url ? `<button class="btn-sec" data-act="openurl" data-id="${esc(e.meet_url)}">加入會議</button>` : ''}
            </li>`).join('') || '<li class="dim sm" style="padding:20px 0">這天沒有行程</li>'}
          </ul>
        </section>
      `;
    }

    return `
      <div class="page-head">
        <div>
          <h1 class="num">${+ym.slice(0, 4)} 年 ${+ym.slice(5, 7)} 月</h1>
          <p>三星日曆三欄桌面版・可收合左側欄獲得更寬月曆空間</p>
        </div>
        <div class="row">
          <button class="btn-sec${UI.calShowLeft === false ? '' : ' on'}" data-act="toggleCalLeft">日曆選單</button>
          <button class="btn-sec" data-act="calMon" data-id="-1">${ic('left', 'ic-sm')}</button>
          <button class="btn-sec" data-act="calMon" data-id="0">今天</button>
          <button class="btn-sec" data-act="calMon" data-id="1">${ic('right', 'ic-sm')}</button>
        </div>
      </div>

      <div class="sam-cal-layout${UI.calShowLeft === false ? ' no-left' : ''}">
        <!-- 左欄：三星日曆風格檢視切換 + Google 多日曆勾選清單 -->
        ${UI.calShowLeft === false ? '' : `<aside class="card" style="padding:12px">
          <div class="tt-list-nav" style="margin-bottom:10px">
            <button class="tt-list-item${UI.calMode === 'month' ? ' on' : ''}" data-act="calMode" data-id="month">${ic('cal', 'ic-sm')}<span>月</span></button>
            <button class="tt-list-item${UI.calMode === 'week' ? ' on' : ''}" data-act="calMode" data-id="week">${ic('habits', 'ic-sm')}<span>週（免捲動）</span></button>
            <button class="tt-list-item${UI.calMode === 'day' ? ' on' : ''}" data-act="calMode" data-id="day">${ic('today', 'ic-sm')}<span>日</span></button>
          </div>
          <div class="tt-list-sec" style="border-top:1px solid var(--line);padding-top:10px">Google 日曆（${G.calendars.length}）</div>
          ${G.connected && G.calendars.length ? G.calendars.map(c => {
            const on = selectedCalIds ? selectedCalIds.includes(c.id) : c.primary;
            return `<button class="sam-cal-check" data-act="toggleGCal" data-id="${esc(c.id)}">
              <span class="sam-chk-dot${on ? ' on' : ''}" style="--c:${c.color || '#60a5fa'}">${on ? ic('check', 'ic-sm') : ''}</span>
              <span class="ell">${esc(c.name)}</span>
            </button>`;
          }).join('') : '<div class="xs dim" style="padding:8px">尚未連接 Google 帳號，請於設定中登入</div>'}
        </aside>`}

        <!-- 中欄：月曆 / 免捲動週曆 / 日檢視 -->
        <div>${centerHtml}</div>

        <!-- 右欄：原本三星手機底部的當日詳情，移至電腦右側 -->
        <aside class="card">
          <div class="row" style="margin-bottom:14px">
            <div class="kpi-val num" style="font-size:38px;color:#60a5fa">${+sel.slice(8, 10)}</div>
            <div>
              <div style="font-weight:800">週${WD[parseDate(sel).getDay()]}</div>
              <div class="xs dim">${md(sel)}</div>
            </div>
          </div>
          <ul style="margin-bottom:14px">
            ${selEvents.map(e => `<li class="ev-row">
              <span class="xs num dim">${esc(e.start)}</span>
              <span class="ev-bar" style="--c:${e.color}"></span>
              <div class="ell">
                <div style="font-weight:700" class="ell">${esc(e.title)}</div>
                <div class="xs dim num ell">${e.end ? `${esc(e.start)} - ${esc(e.end)}` : '全天'}${e.location ? ' ' + esc(e.location) : ''}</div>
              </div>
              ${e.meet_url ? `<button class="btn-sec" style="height:24px;font-size:11px;padding:0 7px" data-act="openurl" data-id="${esc(e.meet_url)}">加入</button>` : ''}
            </li>`).join('') || '<li class="dim sm">這天沒有行程</li>'}
          </ul>
          ${selTasks.length ? `
            <div class="xs dim" style="font-weight:700;margin:10px 0 6px;padding-top:10px;border-top:1px solid var(--line)">當日待辦</div>
            <ul style="margin-bottom:12px">
              ${selTasks.map(x => `<li class="list-row" style="padding:6px 0"><button class="tt-sq-chk${x.done ? ' done' : ''}" data-act="todo" data-id="${esc(x.id)}" data-lid="${esc(x.listId || '')}">${x.done ? ic('check', 'ic-sm') : ''}</button><span class="sm${x.done ? ' done-txt' : ''}">${esc(x.text)}</span></li>`).join('')}
            </ul>
          ` : ''}
          <form id="calQuickAdd" class="row" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)">
            <input id="calQuickIn" class="journal-in" placeholder="於 ${md(sel)} 新增待辦…">
            <button type="submit" class="btn-pri sm">＋</button>
          </form>
        </aside>
      </div>
    `;
  }

  /* ---------- View: Windows-Style Pinnable Sticky Notes ---------- */
  function viewNotes() {
    stickies = loadStickies();
    const colors = [['yellow', '#fde047'], ['blue', '#93c5fd'], ['green', '#86efac'], ['pink', '#f9a8d4'], ['purple', '#c4b5fd']];
    return `
      <div class="page-head">
        <div>
          <h1>便利貼（桌面自黏便箋）</h1>
          <p>隨手記下小事情，點「釘選到桌面」即可浮動常駐在桌面上（切回動態島也不會消失）</p>
        </div>
        <div class="row">
          <button class="btn-sec" data-act="openSticky" data-id="${stickies[0]?.id || ''}">${ic('pin', 'ic-sm')}開啟桌面便利貼</button>
          <button class="btn-pri" data-act="newSticky">${ic('plus', 'ic-sm')}新增便利貼</button>
        </div>
      </div>

      <div class="sticky-grid">
        ${stickies.map(n => `
          <div class="sticky-card" data-color="${n.color || 'yellow'}">
            <div class="sticky-card-top">
              ${colors.map(([ck, hex]) => `<button style="width:14px;height:14px;border-radius:50%;background:${hex};border:1.5px solid ${n.color === ck ? '#111' : 'rgba(0,0,0,.22)'}" data-act="stickyColor" data-id="${n.id}|${ck}"></button>`).join('')}
              <span class="sp"></span>
              <button class="btn-sec" style="height:24px;padding:0 8px;font-size:11px;background:rgba(255,255,255,.55);color:#111;border:0" data-act="openSticky" data-id="${n.id}" title="釘選浮動到桌面">📌 釘選桌面</button>
              <button class="btn-sec" style="height:24px;padding:0 6px;background:rgba(255,255,255,.45);color:#111;border:0" data-act="delSticky" data-id="${n.id}" title="刪除">✕</button>
            </div>
            <input data-stitle="${n.id}" value="${esc(n.title || '')}" placeholder="標題…">
            <textarea data-sbody="${n.id}" placeholder="寫點什麼…">${esc(n.content || '')}</textarea>
          </div>
        `).join('')}
      </div>
    `;
  }

  /* ---------- View 4: Loadstar Project Gantt Timeline ---------- */
  function viewProjects() {
    const windowDays = 14;
    const baseOffset = -5; // Today is at index 5 of 14
    const todayPct = ((0 - baseOffset) / windowDays) * 100;
    const totalTasks = DB.projects.reduce((s, p) => s + p.tasks.length, 0);
    const doneTasks = DB.projects.reduce((s, p) => s + p.tasks.filter(x => x.done).length, 0);

    return `
      <div class="page-head">
        <div>
          <h1>專案與甘特時間軸</h1>
          <p>Loadstar 風格跨週排程總覽・已完成 ${doneTasks}/${totalTasks} 個里程碑</p>
        </div>
        <button class="btn-pri" data-act="modal" data-id="project">${ic('plus', 'ic-sm')}新增里程碑</button>
      </div>

      <div class="grid g-3" style="margin-bottom:16px">
        ${DB.projects.map(p => {
          const d = p.tasks.filter(x => x.done).length;
          const pct = p.tasks.length ? Math.round((d / p.tasks.length) * 100) : 0;
          return `<section class="card">
            <div class="row" style="margin-bottom:8px">
              <span class="leg-dot" style="background:${p.color}"></span>
              <b class="ell">${esc(p.name)}</b>
              <span class="sp"></span>
              <b class="num">${pct}%</b>
            </div>
            <div class="bar" style="--c:${p.color}"><i style="width:${pct}%"></i></div>
            <div class="xs dim" style="margin-top:8px">${d} / ${p.tasks.length} 階段完成</div>
          </section>`;
        }).join('')}
      </div>

      <section class="card gantt-wrap">
        <div class="card-head">
          <h2>14 天甘特時間軸（紅線為今日）</h2>
          <span class="xs dim">點擊任務可切換完成狀態</span>
        </div>
        <div class="gantt-table">
          <div class="gantt-head">
            <div>專案 / 里程碑</div>
            <div>狀態</div>
            <div style="display:flex;justify-content:space-between">
              ${Array.from({ length: 7 }, (_, i) => `<span class="num">${addDays(T0, baseOffset + i * 2).slice(5)}</span>`).join('')}
            </div>
          </div>
          ${DB.projects.map(p => p.tasks.map(t => {
            const left = Math.max(0, Math.min(92, ((t.startOffset - baseOffset) / windowDays) * 100));
            const width = Math.max(8, Math.min(100 - left, (t.dur / windowDays) * 100));
            return `<div class="gantt-row">
              <div class="row">
                <button class="chk-btn${t.done ? ' done' : ''}" data-act="ptoggle" data-id="${p.id}|${t.id}">${t.done ? ic('check', 'ic-sm') : ''}</button>
                <div class="ell">
                  <div class="sm${t.done ? ' done-txt' : ''}" style="font-weight:700">${esc(t.name)}</div>
                  <div class="xs dim ell">${esc(p.name)}</div>
                </div>
              </div>
              <div><span class="xs" style="padding:2px 8px;border-radius:99px;background:var(--panel);color:${t.done ? 'var(--good)' : p.color};font-weight:700">${t.done ? '完成' : '進行中'}</span></div>
              <div class="gantt-track">
                <div class="gantt-today" style="left:${todayPct}%"></div>
                <div class="gantt-bar" style="left:${left}%;width:${width}%;--c:${p.color};opacity:${t.done ? 0.55 : 1}">${esc(t.name)}</div>
              </div>
            </div>`;
          }).join('')).join('')}
        </div>
      </section>
    `;
  }

  /* ---------- View 5: Money Planner Finance Dashboard ---------- */
  function viewMoney() {
    const t = todayStr(), ym = t.slice(0, 7);
    const sf = safeToSpendInfo();
    const dim = daysInMonth(ym);
    const days = Array.from({ length: dim }, (_, i) => `${ym}-${pad(i + 1)}`);
    const maxDay = Math.max(1, ...days.map(d => spentOn(d)));
    const selDay = UI.moneyDay.startsWith(ym) ? UI.moneyDay : t;

    // Donut chart segments
    const catEntries = Object.entries(DB.budgets).map(([cat, cfg]) => ({
      cat, color: cfg.color, limit: cfg.limit, amt: spentOn(ym, cat)
    }));
    const totalSpent = Math.max(1, catEntries.reduce((s, x) => s + x.amt, 0));
    const C = 2 * Math.PI * 58;
    let acc = 0;
    const donutSvg = `<svg class="donut-svg" viewBox="0 0 156 156">
      <circle cx="78" cy="78" r="58" fill="none" stroke="var(--panel-2)" stroke-width="18"/>
      ${catEntries.map(x => {
        const len = (x.amt / totalSpent) * C;
        const dashOffset = -acc;
        acc += len;
        const dimOpacity = UI.moneyCat && UI.moneyCat !== x.cat ? 0.28 : 1;
        return len > 0.5 ? `<circle cx="78" cy="78" r="58" fill="none" stroke="${x.color}" stroke-width="18" stroke-dasharray="${len} ${C}" stroke-dashoffset="${dashOffset}" transform="rotate(-90 78 78)" style="opacity:${dimOpacity};cursor:pointer" data-act="moneyCat" data-id="${x.cat}"/>` : '';
      }).join('')}
      <text x="78" y="74" text-anchor="middle" fill="var(--dim)" font-size="11">${UI.moneyCat || '本月總支出'}</text>
      <text x="78" y="94" text-anchor="middle" fill="var(--ink)" font-size="18" font-weight="800">${moneyFmt(UI.moneyCat ? spentOn(ym, UI.moneyCat) : sf.monthSpent)}</text>
    </svg>`;

    const filteredList = DB.expenses
      .filter(x => x.date.startsWith(ym) && (UI.moneyCat ? x.cat === UI.moneyCat : x.date === selDay))
      .slice().reverse();

    const unpaidBills = DB.bills.filter(b => !b.paid).reduce((s, b) => s + b.amt, 0);

    return `
      <div class="page-head">
        <div>
          <h1>記帳與安全花費</h1>
          <p>Money Planner 風格預算控管・在上方輸入「咖啡 85」即可自動分類記帳</p>
        </div>
        <button class="btn-pri" data-act="modal" data-id="expense">${ic('plus', 'ic-sm')}記一筆</button>
      </div>

      <div class="grid g-3" style="margin-bottom:16px">
        <section class="card kpi-card hero-grad">
          <div class="xs dim">Safe to Spend（今日可花額度）</div>
          <div class="kpi-val num" style="margin:6px 0">${sf.safeToday < 0 ? '-' : ''}${moneyFmt(Math.abs(sf.safeToday))}</div>
          <div class="xs dim num">本月預算 ${moneyFmt(sf.totalBudget)}・已用 ${Math.round((sf.monthSpent / Math.max(1, sf.totalBudget)) * 100)}%</div>
        </section>
        <section class="card kpi-card">
          <div class="xs dim">本月累計花費</div>
          <div class="kpi-val num" style="margin:6px 0">${moneyFmt(sf.monthSpent)}</div>
          <div class="xs ${sf.remaining >= 0 ? 'good' : 'bad'} num">${sf.remaining >= 0 ? `預算還剩 ${moneyFmt(sf.remaining)}` : `已超支 ${moneyFmt(-sf.remaining)}`}</div>
        </section>
        <section class="card kpi-card">
          <div class="xs dim">待繳固定帳單</div>
          <div class="kpi-val num" style="margin:6px 0">${moneyFmt(unpaidBills)}</div>
          <div class="xs dim">${DB.bills.filter(b => !b.paid).length} 筆尚未勾選繳費</div>
        </section>
      </div>

      <div class="grid g-main-side" style="margin-bottom:16px">
        <div class="grid">
          <section class="card">
            <div class="card-head">
              <h2>每日花費分布</h2>
              <span class="xs dim num">${md(selDay)}：${moneyFmt(spentOn(selDay))}</span>
            </div>
            <div class="bars-chart">
              ${days.map(ds => `<button class="${ds === selDay && !UI.moneyCat ? 'on' : ''}${ds > t ? ' fut' : ''}" data-act="moneyDay" data-id="${ds}" ${ds > t ? 'disabled' : ''} title="${md(ds)} ${moneyFmt(spentOn(ds))}"><i style="height:${ds > t ? 3 : Math.max(4, (spentOn(ds) / maxDay) * 100)}%"></i></button>`).join('')}
            </div>
            <div class="row xs dim num" style="margin-top:6px"><span>1 日</span><span class="sp"></span><span>${Math.ceil(dim / 2)} 日</span><span class="sp"></span><span>${dim} 日</span></div>
          </section>

          <section class="card">
            <div class="card-head">
              <h2>${UI.moneyCat ? `「${UI.moneyCat}」本月明細` : `${md(selDay)} 記帳明細`}</h2>
              ${UI.moneyCat ? `<button class="btn-sec" style="height:26px;font-size:11.5px" data-act="moneyCat" data-id="">顯示全部</button>` : ''}
            </div>
            <ul>
              ${filteredList.map(x => `<li class="list-row">
                <span class="leg-dot" style="background:${DB.budgets[x.cat]?.color || 'var(--accent)'}"></span>
                <div class="sp">
                  <div style="font-weight:600">${esc(x.note)}</div>
                  <div class="xs dim">${esc(x.cat)}・${x.date}</div>
                </div>
                <b class="num">${moneyFmt(x.amt)}</b>
                <button class="btn-sec" style="height:26px;padding:0 7px" data-act="delExp" data-id="${x.id}" title="刪除">${ic('trash', 'ic-sm')}</button>
              </li>`).join('') || '<li class="dim sm">目前沒有符合的記帳紀錄</li>'}
            </ul>
          </section>
        </div>

        <div class="grid">
          <section class="card">
            <div class="card-head"><h2>花費分類佔比（點擊篩選）</h2></div>
            <div class="donut-wrap">
              ${donutSvg}
              <div class="donut-legend">
                ${catEntries.map(x => `<button class="leg-btn${UI.moneyCat === x.cat ? ' on' : ''}" data-act="moneyCat" data-id="${UI.moneyCat === x.cat ? '' : x.cat}">
                  <span class="leg-dot" style="background:${x.color}"></span>
                  <span class="sp">${x.cat}</span>
                  <b class="num">${moneyFmt(x.amt)}</b>
                </button>`).join('')}
              </div>
            </div>
          </section>

          <section class="card">
            <div class="card-head"><h2>分類預算與移動預算</h2></div>
            <div class="grid" style="gap:11px;margin-bottom:14px">
              ${catEntries.map(x => {
                const over = x.amt > x.limit;
                return `<div>
                  <div class="row xs" style="margin-bottom:4px"><b>${x.cat}</b><span class="sp"></span><span class="num ${over ? 'bad' : 'dim'}">${moneyFmt(x.amt)} / ${moneyFmt(x.limit)}</span></div>
                  <div class="bar" style="--c:${over ? 'var(--bad)' : x.color}"><i style="width:${Math.min(100, (x.amt / Math.max(1, x.limit)) * 100)}%"></i></div>
                </div>`;
              }).join('')}
            </div>
            <div style="padding-top:10px;border-top:1px solid var(--line)">
              <div class="xs dim" style="margin-bottom:6px">快速調撥預算（Move Money）</div>
              <div class="row" style="flex-wrap:wrap">
                <select id="mvFrom" class="btn-sec">${Object.keys(DB.budgets).map(c => `<option value="${c}" ${UI.moveFrom === c ? 'selected' : ''}>從 ${c}</option>`).join('')}</select>
                <select id="mvTo" class="btn-sec">${Object.keys(DB.budgets).map(c => `<option value="${c}" ${UI.moveTo === c ? 'selected' : ''}>轉到 ${c}</option>`).join('')}</select>
                <button class="btn-pri sm" data-act="moveBudget">轉移 ${moneyFmt(UI.moveAmt)}</button>
              </div>
              <input class="range-in" type="range" min="100" max="2000" step="100" value="${UI.moveAmt}" data-range="moveAmt" style="margin-top:8px">
            </div>
          </section>
        </div>
      </div>

      <!-- Bills + Savings Goals Simulator (Money Planner) -->
      <div class="grid g-2">
        <section class="card">
          <div class="card-head">
            <h2>固定帳單（點擊打勾已繳）</h2>
            <button class="btn-sec" style="height:26px;font-size:11.5px" data-act="modal" data-id="bill">${ic('plus', 'ic-sm')}新增帳單</button>
          </div>
          <ul>
            ${DB.bills.map(b => `<li class="list-row">
              <button class="chk-btn${b.paid ? ' done' : ''}" data-act="bill" data-id="${b.id}">${b.paid ? ic('check', 'ic-sm') : ''}</button>
              <div class="sp"><div class="${b.paid ? 'done-txt' : ''}" style="font-weight:600">${esc(b.name)}</div><div class="xs dim">每月 ${b.dueDay} 日</div></div>
              <b class="num">${moneyFmt(b.amt)}</b>
              <button class="btn-sec" style="height:26px;padding:0 7px" data-act="delBill" data-id="${b.id}" title="刪除">${ic('trash', 'ic-sm')}</button>
            </li>`).join('') || '<li class="dim sm">尚未新增固定帳單，點右上角「＋新增帳單」建立</li>'}
          </ul>
        </section>

        <section class="card">
          <div class="card-head">
            <h2>存錢目標加速模擬</h2>
            <button class="btn-sec" style="height:26px;font-size:11.5px" data-act="modal" data-id="goal">${ic('plus', 'ic-sm')}新增目標</button>
          </div>
          ${DB.goals.length ? `
            <div class="row xs good num" style="margin-bottom:6px"><span>模擬每月多存</span><span class="sp"></span><b>+${moneyFmt(UI.goalExtra)}</b></div>
            <input class="range-in" type="range" min="0" max="6000" step="500" value="${UI.goalExtra}" data-range="goalExtra" style="margin-bottom:12px">
            <div class="grid" style="gap:12px">
              ${DB.goals.map(g => {
                const left = Math.max(0, g.target - g.saved);
                const baseMo = Math.ceil(left / Math.max(1, g.perMonth));
                const fastMo = Math.ceil(left / Math.max(1, g.perMonth + UI.goalExtra));
                const savedMo = Math.max(0, baseMo - fastMo);
                const pct = Math.min(100, Math.round((g.saved / Math.max(1, g.target)) * 100));
                return `<div>
                  <div class="row" style="margin-bottom:4px">
                    <b>${esc(g.name)}</b><span class="sp"></span>
                    <span class="xs ${savedMo > 0 ? 'good' : 'dim'} num">${savedMo > 0 ? `提早 ${savedMo} 個月達標` : `約 ${baseMo} 個月達標`}</span>
                  </div>
                  <div class="bar" style="--c:${g.color}"><i style="width:${pct}%"></i></div>
                  <div class="row xs dim num" style="margin-top:4px"><span>${moneyFmt(g.saved)} / ${moneyFmt(g.target)} (${pct}%)</span><span class="sp"></span><button class="btn-sec" style="height:22px;font-size:11px;padding:0 8px" data-act="addGoal" data-id="${g.id}">+存 $1,000</button><button class="btn-sec" style="height:22px;padding:0 6px" data-act="delGoal" data-id="${g.id}" title="刪除">${ic('trash', 'ic-sm')}</button></div>
                </div>`;
              }).join('')}
            </div>
          ` : '<div class="dim sm">尚未新增存錢目標，點右上角「＋新增目標」建立</div>'}
        </section>
      </div>
    `;
  }

  /* ---------- View 6: Life & Goals (Temporarily cleared for redesign) ---------- */
  function viewLife() {
    return `
      <div class="page-head">
        <div>
          <h1>人生平衡與目標</h1>
          <p>此頁面已清空，待後續一起討論並重新設計內容</p>
        </div>
      </div>
    `;
  }

  /* ---------- View: Unified Settings (Shared with Dynamic Island) ---------- */
  function viewSettings() {
    const set = jget('fi_set', { focusMin: 25, shortMin: 5, longMin: 15, autoMinimize: true, minimizeSec: 10 });
    return `
      <div class="page-head">
        <div>
          <h1>設定</h1>
          <p>與動態島共用設定中心（Focus Island v0.5.3）</p>
        </div>
      </div>

      <div class="grid g-2">
        <section class="card">
          <div class="card-head"><h2>外觀與主題</h2></div>
          <div class="grid" style="gap:14px">
            <div class="row">
              <div class="sp"><b>深色／淺色模式</b><div class="xs dim">切換主視窗明暗配色</div></div>
              <button class="btn-sec" data-act="toggleTheme">${DB.theme === 'dark' ? '目前：深色' : '目前：淺色'}</button>
            </div>
            <div class="row">
              <div class="sp"><b>主題強調色</b><div class="xs dim">同步套用於主視窗與獨立提醒彈窗</div></div>
              <div class="row">${ACCENTS.map(([k, hex]) => `<button class="acc-dot${DB.accent === k ? ' on' : ''}" data-act="accent" data-id="${k}" style="background:${hex}"></button>`).join('')}</div>
            </div>
            <div class="row">
              <div class="sp"><b>側邊欄模式</b><div class="xs dim">收合時只保留極簡無色圖示列</div></div>
              <button class="btn-sec" data-act="toggleSb">${DB.sbCollapsed ? '目前：純圖示收合' : '目前：完整展開'}</button>
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-head"><h2>獨立提醒視窗 & 系統</h2></div>
          <div class="grid" style="gap:14px">
            <div class="row">
              <div class="sp"><b>測試深色常駐提醒彈窗</b><div class="xs dim">預覽黑底白字＋主題色＋稍後提醒選單</div></div>
              <button class="btn-pri sm" data-act="testNotify">測試提醒</button>
            </div>
            <div class="row">
              <div class="sp"><b>Google Calendar & Tasks</b><div class="xs dim">${G.connected ? `已連線：${esc(G.email)}` : '尚未連線（可切回動態島 → 設定進行首次登入）'}</div></div>
              <button class="btn-sec" data-act="syncNow">立即同步</button>
            </div>
            <div class="row">
              <div class="sp"><b>檢查新版本（v0.5.3）</b><div class="xs dim">自動檢查 GitHub Releases 更新</div></div>
              <button class="btn-sec" data-act="checkUpd">檢查更新</button>
            </div>
            <div class="row">
              <div class="sp"><b>完全結束 Focus Island</b><div class="xs dim">關閉主視窗、動態島與背景常駐程式</div></div>
              <button class="btn-sec" style="color:var(--bad);border-color:rgba(255,107,114,.35)" data-act="quitApp">結束程式</button>
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-head"><h2>番茄鐘時間（與動態島同步）</h2></div>
          <div class="grid g-3">
            <label class="field">專注（分鐘）<input type="number" min="1" max="120" value="${set.focusMin || 25}" data-setnum="focusMin"></label>
            <label class="field">短休息（分鐘）<input type="number" min="1" max="60" value="${set.shortMin || 5}" data-setnum="shortMin"></label>
            <label class="field">長休息（分鐘）<input type="number" min="1" max="60" value="${set.longMin || 15}" data-setnum="longMin"></label>
          </div>
        </section>

        <section class="card">
          <div class="card-head"><h2>快捷鍵</h2></div>
          <div class="grid" style="gap:8px">
            <div class="row xs"><span class="dim">切換主視窗／動態島</span><span class="sp"></span><b>Alt + Shift + D</b></div>
            <div class="row xs"><span class="dim">開始／暫停番茄鐘</span><span class="sp"></span><b>Alt + Shift + P</b></div>
            <div class="row xs"><span class="dim">展開／收合動態島</span><span class="sp"></span><b>Alt + Shift + I</b></div>
            <div class="row xs"><span class="dim">快速輸入列</span><span class="sp"></span><b>Ctrl + K</b></div>
          </div>
        </section>
      </div>
    `;
  }

  /* ---------- Modals ---------- */
  function openModal(type) {
    const bd = $('#modalBackdrop'), card = $('#modalCard');
    if (type === 'habit') {
      card.innerHTML = `
        <h2 style="font-size:17px">新增習慣</h2>
        <form id="modalForm" data-mtype="habit" class="grid">
          <label class="field">習慣名稱<input name="name" required placeholder="例如：英文聽力 20 分鐘"></label>
          <div class="grid g-2">
            <label class="field">每日目標數值<input name="goal" type="number" min="1" value="1" required></label>
            <label class="field">單位（可留空）<input name="unit" placeholder="分鐘 / 頁 / 杯"></label>
          </div>
          <div class="grid g-2">
            <label class="field">時段分組<select name="group">
              <option value="早上">早上</option><option value="下午">下午</option>
              <option value="晚上">晚上</option><option value="其他" selected>其他</option>
            </select></label>
            <label class="field">代表色<select name="color">
              <option value="#60a5fa">天空藍</option><option value="#34d399">翠綠</option>
              <option value="#fb923c">活力橘</option><option value="#facc15">暖陽黃</option>
              <option value="#a78bfa">靛紫</option><option value="#f472b6">玫瑰粉</option>
            </select></label>
          </div>
          <label class="field">每次點擊增加<input name="step" type="number" min="1" value="1"></label>
          <div class="row" style="margin-top:6px"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">建立習慣</button></div>
        </form>
      `;
    } else if (type === 'expense') {
      card.innerHTML = `
        <h2 style="font-size:17px">記一筆花費</h2>
        <form id="modalForm" data-mtype="expense" class="grid">
          <label class="field">項目名稱<input name="note" required placeholder="例如：午餐牛肉麵"></label>
          <div class="grid g-2">
            <label class="field">金額<input name="amt" type="number" min="1" required placeholder="150"></label>
            <label class="field">分類<select name="cat">${Object.keys(DB.budgets).map(c => `<option value="${c}">${c}</option>`).join('')}</select></label>
          </div>
          <label class="field">日期<input name="date" type="date" value="${UI.moneyDay || todayStr()}"></label>
          <div class="row" style="margin-top:6px"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">儲存記帳</button></div>
        </form>
      `;
    } else if (type === 'bill') {
      card.innerHTML = `
        <h2 style="font-size:17px">新增固定帳單</h2>
        <form id="modalForm" data-mtype="bill" class="grid">
          <label class="field">帳單名稱<input name="name" required placeholder="例如：房租 / 手機費"></label>
          <div class="grid g-2">
            <label class="field">金額<input name="amt" type="number" min="1" required placeholder="1000"></label>
            <label class="field">每月繳費日<input name="dueDay" type="number" min="1" max="31" value="15" required></label>
          </div>
          <div class="row" style="margin-top:6px"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">新增帳單</button></div>
        </form>
      `;
    } else if (type === 'goal') {
      card.innerHTML = `
        <h2 style="font-size:17px">新增存錢目標</h2>
        <form id="modalForm" data-mtype="goal" class="grid">
          <label class="field">目標名稱<input name="name" required placeholder="例如：日本旅行基金"></label>
          <div class="grid g-2">
            <label class="field">目標金額<input name="target" type="number" min="1" required placeholder="30000"></label>
            <label class="field">目前已存<input name="saved" type="number" min="0" value="0"></label>
          </div>
          <label class="field">每月預計存入<input name="perMonth" type="number" min="1" value="3000" required></label>
          <div class="row" style="margin-top:6px"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">建立目標</button></div>
        </form>
      `;
    } else if (type === 'project') {
      card.innerHTML = `
        <h2 style="font-size:17px">新增專案里程碑</h2>
        <form id="modalForm" data-mtype="project" class="grid">
          <label class="field">所屬專案<select name="pid">${DB.projects.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
          <label class="field">里程碑名稱<input name="name" required placeholder="例如：完成記帳匯出 CSV"></label>
          <div class="grid g-2">
            <label class="field">開始（距今幾天）<input name="startOffset" type="number" min="-5" max="8" value="0"></label>
            <label class="field">持續天數<input name="dur" type="number" min="1" max="14" value="3"></label>
          </div>
          <div class="row" style="margin-top:6px"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">加入時間軸</button></div>
        </form>
      `;
    }
    bd.hidden = false;
    card.querySelector('input')?.focus();
  }
  function closeModal() { $('#modalBackdrop').hidden = true; }

  /* ---------- Main Render ---------- */
  function render() {
    applyTheme();
    renderNav();
    renderSidebarPomo();
    updateTopStatus();
    const views = { today: viewToday, tasks: viewTasks, habits: viewHabits, cal: viewCal, notes: viewNotes, projects: viewProjects, money: viewMoney, life: viewLife, settings: viewSettings };
    $('#viewport').innerHTML = (views[UI.view] || viewToday)();
  }

  /* ---------- Event Delegation ---------- */
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act, id = el.dataset.id;

    switch (act) {
      case 'view': UI.view = id; $('#viewport').scrollTop = 0; render(); break;
      case 'day': UI.day = id; render(); break;
      case 'accent': DB.accent = id; saveDB(); applyTheme(); if (UI.view === 'settings') render(); break;
      case 'toggleTheme': DB.theme = DB.theme === 'dark' ? 'light' : 'dark'; saveDB(); applyTheme(); if (UI.view === 'settings') render(); break;
      case 'toggleSb': DB.sbCollapsed = !DB.sbCollapsed; saveDB(); applyTheme(); if (UI.view === 'settings') render(); break;
      case 'toggleCalLeft': UI.calShowLeft = UI.calShowLeft === false ? true : false; render(); break;
      case 'syncNow': syncGoogle(true); break;
      case 'quitApp': invoke('quit_app').catch(() => {}); break;
      case 'testNotify':
        invoke('show_notification', {
          payload: {
            id: uid(),
            title: '早睡提醒',
            body: '黑底白字＋目前選擇的主題色，點擊稍後提醒可選時間',
            time_label: '',
            kind: 'task',
            task_id: null,
            list_id: null
          }
        }).catch(() => {});
        break;
      case 'checkUpd':
        showToast('正在檢查更新…');
        invoke('check_update').then(info => {
          if (info && info.version) {
            showToast(`發現新版本 v${info.version}，可點擊動態島 → 設定 → 關於安裝更新`);
          } else {
            showToast('目前已是最新版本');
          }
        }).catch(err => showToast('檢查更新失敗：' + err));
        break;
      case 'pomo': togglePomo(); break;
      case 'focusTask': togglePomo(id); showToast(`開始專注：${id}`); break;
      case 'openurl': invoke('open_external_url', { url: id }).catch(() => {}); break;
      case 'modal': openModal(id); break;
      case 'closeModal': closeModal(); break;
      case 'undo': undoFn?.(); undoFn = null; $('#toast').classList.remove('on'); render(); break;

      case 'habitView': UI.habitView = id; render(); break;
      case 'habitSel': UI.habitSel = id; render(); break;
      case 'habDay': {
        const [hid, ds] = id.split('|');
        const h = DB.habits.find(x => x.id === hid);
        if (!h || !ds) break;
        DB.habitLogs[ds] = DB.habitLogs[ds] || {};
        const done = (DB.habitLogs[ds][hid] || 0) >= h.goal;
        DB.habitLogs[ds][hid] = done ? 0 : h.goal;
        saveDB();
        render();
        break;
      }
      case 'hab': {
        const h = DB.habits.find(x => x.id === id);
        if (!h) break;
        const d = UI.day;
        DB.habitLogs[d] = DB.habitLogs[d] || {};
        const cur = DB.habitLogs[d][id] || 0;
        DB.habitLogs[d][id] = cur >= h.goal ? 0 : Math.min(h.goal, cur + (h.step || 1));
        saveDB();
        if (cur < h.goal && DB.habitLogs[d][id] >= h.goal) showToast(`已完成「${h.name}」！`);
        render();
        break;
      }
      case 'water': {
        const h = DB.habits.find(x => x.id === 'water');
        if (!h) break;
        const d = UI.day;
        DB.habitLogs[d] = DB.habitLogs[d] || {};
        DB.habitLogs[d].water = Math.max(0, (DB.habitLogs[d].water || 0) + Number(id));
        saveDB();
        render();
        break;
      }
      case 'delHabit': {
        DB.habits = DB.habits.filter(x => x.id !== id);
        saveDB();
        showToast('已刪除習慣');
        render();
        break;
      }
      case 'taskList': UI.taskList = id; UI.taskSel = ''; render(); break;
      case 'taskSel': UI.taskSel = id; render(); break;
      case 'toggleTaskDone': UI.taskDoneOpen = !UI.taskDoneOpen; render(); break;
      case 'todo': {
        const lid = el.dataset.lid || '';
        if (G.connected) {
          const t = G.tasks.find(x => x.id === id);
          if (t) {
            t.done = !t.done;
            render();
            invoke('google_toggle_task', { listId: lid || t.list_id, taskId: t.id, done: t.done }).catch(() => { t.done = !t.done; render(); });
          }
        } else {
          const t = localTodos.find(x => x.id === id);
          if (t) { t.done = !t.done; saveLocalTodos(); render(); }
        }
        break;
      }
      case 'calMode': UI.calMode = id; render(); break;
      case 'calSel': UI.calSel = id; UI.calMonth = id.slice(0, 7); render(); break;
      case 'calMon': {
        if (id === '0') { UI.calSel = todayStr(); UI.calMonth = UI.calSel.slice(0, 7); }
        else { const dt = parseDate(UI.calMonth + '-01'); dt.setMonth(dt.getMonth() + Number(id)); UI.calMonth = ymd(dt).slice(0, 7); }
        render();
        break;
      }
      case 'toggleGCal': {
        const set = jget('fi_set', {});
        const cur = new Set(Array.isArray(set.calIds) ? set.calIds : G.calendars.filter(c => c.primary).map(c => c.id));
        if (cur.has(id)) cur.delete(id); else cur.add(id);
        set.calIds = [...cur];
        jset('fi_set', set);
        render();
        syncGoogle(false);
        break;
      }
      case 'openSticky': {
        invoke('open_sticky', { noteId: id || null }).catch(() => {});
        break;
      }
      case 'newSticky': {
        const n = { id: uid(), title: '', content: '', color: 'yellow', updatedAt: Date.now() };
        stickies.unshift(n);
        saveStickies();
        render();
        break;
      }
      case 'stickyColor': {
        const [nid, ck] = id.split('|');
        const n = stickies.find(x => x.id === nid);
        if (n) { n.color = ck; saveStickies(); render(); }
        break;
      }
      case 'delSticky': {
        stickies = stickies.filter(x => x.id !== id);
        if (!stickies.length) stickies.push({ id: uid(), title: '隨手記', content: '', color: 'yellow', updatedAt: Date.now() });
        saveStickies();
        render();
        break;
      }
      case 'ptoggle': {
        const [pid, tid] = id.split('|');
        const p = DB.projects.find(x => x.id === pid);
        const t = p?.tasks.find(x => x.id === tid);
        if (t) { t.done = !t.done; saveDB(); render(); }
        break;
      }
      case 'moneyDay': UI.moneyDay = id; UI.moneyCat = ''; render(); break;
      case 'moneyCat': UI.moneyCat = id; render(); break;
      case 'delExp': {
        const removed = DB.expenses.find(x => x.id === id);
        DB.expenses = DB.expenses.filter(x => x.id !== id);
        saveDB();
        if (removed) showToast(`已刪除：${removed.note}`, () => { DB.expenses.push(removed); saveDB(); });
        render();
        break;
      }
      case 'moveBudget': {
        const from = $('#mvFrom')?.value || UI.moveFrom;
        const to = $('#mvTo')?.value || UI.moveTo;
        if (from === to) { showToast('請選擇兩個不同的分類'); break; }
        if (DB.budgets[from].limit < UI.moveAmt) { showToast(`${from} 預算不足`); break; }
        DB.budgets[from].limit -= UI.moveAmt;
        DB.budgets[to].limit += UI.moveAmt;
        UI.moveFrom = from; UI.moveTo = to;
        saveDB();
        showToast(`已從「${from}」轉移 ${moneyFmt(UI.moveAmt)} 至「${to}」`);
        render();
        break;
      }
      case 'bill': {
        const b = DB.bills.find(x => x.id === id);
        if (b) { b.paid = !b.paid; saveDB(); render(); }
        break;
      }
      case 'delBill': {
        DB.bills = DB.bills.filter(x => x.id !== id);
        saveDB();
        render();
        break;
      }
      case 'addGoal': {
        const g = DB.goals.find(x => x.id === id);
        if (g) { g.saved = Math.min(g.target, g.saved + 1000); saveDB(); showToast(`已為「${g.name}」存入 $1,000`); render(); }
        break;
      }
      case 'delGoal': {
        DB.goals = DB.goals.filter(x => x.id !== id);
        saveDB();
        render();
        break;
      }
    }
  });

  document.addEventListener('input', e => {
    if (e.target.id === 'journalIn') {
      DB.journal[UI.day] = e.target.value;
      saveDB();
      return;
    }
    if (e.target.dataset.stitle) {
      const n = stickies.find(x => x.id === e.target.dataset.stitle);
      if (n) { n.title = e.target.value; n.updatedAt = Date.now(); saveStickies(); }
      return;
    }
    if (e.target.dataset.sbody) {
      const n = stickies.find(x => x.id === e.target.dataset.sbody);
      if (n) { n.content = e.target.value; n.updatedAt = Date.now(); saveStickies(); }
      return;
    }
    if (e.target.dataset.range === 'sleep') {
      DB.sleep[UI.day] = parseFloat(e.target.value);
      saveDB();
      render();
      return;
    }
    if (e.target.dataset.range === 'goalExtra') {
      UI.goalExtra = parseInt(e.target.value, 10) || 0;
      render();
      return;
    }
    if (e.target.dataset.range === 'moveAmt') {
      UI.moveAmt = parseInt(e.target.value, 10) || 100;
      render();
      return;
    }
  });

  document.addEventListener('submit', async e => {
    if (e.target.id === 'ttTaskAddForm') {
      e.preventDefault();
      const inp = $('#ttTaskIn');
      const text = (inp?.value || '').trim();
      const due = $('#ttTaskDate')?.value || (UI.taskList === 'today' ? todayStr() : '');
      if (!text) return;
      inp.value = '';
      const isCustomList = !['today', 'week7', 'all', 'done'].includes(UI.taskList);
      if (G.connected) {
        const listId = isCustomList ? UI.taskList : G.defaultListId;
        try {
          const created = await invoke('google_add_task', { listId, title: text, dueDate: due || null, notes: null });
          if (created) {
            const lObj = G.taskLists.find(l => l.id === listId);
            if (lObj) created.list_title = lObj.title;
            G.tasks.unshift(created);
          }
          showToast(`已新增任務：${text}`);
        } catch (err) {
          showToast('新增失敗：' + err);
        }
      } else {
        localTodos.unshift({ id: uid(), listId: isCustomList ? UI.taskList : 'inbox', text, due, dueTime: '', done: false });
        saveLocalTodos();
        showToast(`已新增任務：${text}`);
      }
      render();
      return;
    }

    if (e.target.id === 'calQuickAdd') {
      e.preventDefault();
      const inp = $('#calQuickIn');
      const text = (inp?.value || '').trim();
      if (!text) return;
      inp.value = '';
      if (G.connected) {
        try {
          const created = await invoke('google_add_task', { listId: G.defaultListId, title: text, dueDate: UI.calSel, notes: null });
          if (created) G.tasks.unshift(created);
          showToast(`已新增至 ${md(UI.calSel)}：${text}`);
        } catch (err) {
          showToast('新增失敗：' + err);
        }
      } else {
        localTodos.unshift({ id: uid(), listId: 'inbox', text, due: UI.calSel, dueTime: '', done: false });
        saveLocalTodos();
        showToast(`已新增至 ${md(UI.calSel)}：${text}`);
      }
      render();
      return;
    }

    if (e.target.id === 'quickForm') {
      e.preventDefault();
      const inp = $('#quickInput');
      const raw = inp.value.trim();
      if (!raw) return;
      inp.value = '';
      const moneyMatch = raw.match(/^(.*\D)\s+\$?(\d{1,7})$/);
      if (moneyMatch) {
        const note = moneyMatch[1].trim();
        const amt = +moneyMatch[2];
        const kw = { 餐飲: /早|午|晚|餐|飯|麵|咖啡|飲料|茶|吃/, 交通: /捷運|公車|高鐵|加油|停車|Uber|計程車/i, 娛樂: /電影|遊戲|KTV|串流|Netflix/i, 學習: /書|課|文具|考試/ };
        const cat = Object.keys(kw).find(c => kw[c].test(note)) || '購物';
        const item = { id: uid(), date: todayStr(), cat, note, amt };
        DB.expenses.push(item);
        saveDB();
        showToast(`已記帳：${note} ${moneyFmt(amt)}（${cat}）`, () => { DB.expenses = DB.expenses.filter(x => x.id !== item.id); saveDB(); });
        render();
      } else {
        const w = raw.match(/今天|明天|後天/)?.[0];
        const tm = raw.match(/([01]?\d|2[0-3]):[0-5]\d/)?.[0] || '';
        const text = raw.replace(w || '', '').replace(tm, '').replace(/\s+/g, ' ').trim() || raw;
        const due = addDays(todayStr(), w === '明天' ? 1 : w === '後天' ? 2 : 0);
        if (G.connected) {
          try {
            const created = await invoke('google_add_task', { listId: G.defaultListId, title: text, dueDate: due, notes: tm ? `[${tm}]` : null });
            if (created) G.tasks.unshift(created);
            showToast(`已新增至 Google Tasks：${text}`);
          } catch (err) {
            showToast('新增失敗：' + err);
          }
        } else {
          const item = { id: uid(), listId: 'inbox', text, due, dueTime: tm, done: false };
          localTodos.unshift(item);
          saveLocalTodos();
          showToast(`已新增待辦：${text}`, () => { localTodos = localTodos.filter(x => x.id !== item.id); saveLocalTodos(); });
        }
        render();
      }
      return;
    }

    if (e.target.id === 'modalForm') {
      e.preventDefault();
      const fd = new FormData(e.target);
      const type = e.target.dataset.mtype;
      if (type === 'habit') {
        DB.habits.push({
          id: uid(),
          name: String(fd.get('name')).trim(),
          group: String(fd.get('group') || '其他'),
          icon: 'check',
          color: String(fd.get('color') || '#60a5fa'),
          goal: Math.max(1, +fd.get('goal') || 1),
          step: Math.max(1, +fd.get('step') || 1),
          unit: String(fd.get('unit') || '').trim()
        });
        saveDB();
        showToast('已新增習慣');
      } else if (type === 'expense') {
        DB.expenses.push({
          id: uid(),
          note: String(fd.get('note')).trim(),
          amt: Math.max(1, +fd.get('amt') || 0),
          cat: String(fd.get('cat') || '購物'),
          date: String(fd.get('date') || todayStr())
        });
        saveDB();
        showToast('已記錄花費');
      } else if (type === 'bill') {
        DB.bills.push({
          id: uid(),
          name: String(fd.get('name')).trim(),
          amt: Math.max(1, +fd.get('amt') || 0),
          dueDay: Math.max(1, Math.min(31, +fd.get('dueDay') || 15)),
          paid: false
        });
        saveDB();
        showToast('已新增固定帳單');
      } else if (type === 'goal') {
        const colors = ['#60a5fa', '#a78bfa', '#34d399', '#fb923c', '#f472b6'];
        DB.goals.push({
          id: uid(),
          name: String(fd.get('name')).trim(),
          target: Math.max(1, +fd.get('target') || 10000),
          saved: Math.max(0, +fd.get('saved') || 0),
          perMonth: Math.max(1, +fd.get('perMonth') || 1000),
          color: colors[DB.goals.length % colors.length]
        });
        saveDB();
        showToast('已建立存錢目標');
      } else if (type === 'project') {
        const p = DB.projects.find(x => x.id === fd.get('pid'));
        if (p) {
          p.tasks.push({
            id: uid(),
            name: String(fd.get('name')).trim(),
            startOffset: parseInt(fd.get('startOffset'), 10) || 0,
            dur: Math.max(1, parseInt(fd.get('dur'), 10) || 3),
            done: false
          });
          saveDB();
          showToast('已加入甘特時間軸');
        }
      }
      closeModal();
      render();
      return;
    }

    const mmId = e.target.dataset?.mmadd;
    if (mmId) {
      e.preventDefault();
      const inp = e.target.querySelector('input');
      const txt = inp?.value.trim();
      if (!txt) return;
      const node = DB.life.mindmap.find(x => x.id === mmId);
      if (node) { node.items.push({ id: uid(), text: txt, done: false }); saveDB(); render(); }
    }
  });

  $('#modalBackdrop').addEventListener('click', e => { if (e.target.id === 'modalBackdrop') closeModal(); });
  $('#btnCollapseSb')?.addEventListener('click', () => { DB.sbCollapsed = !DB.sbCollapsed; saveDB(); applyTheme(); });
  $('#btnSettings')?.addEventListener('click', () => { UI.view = 'settings'; $('#viewport').scrollTop = 0; render(); });
  $('#btnToIsland').addEventListener('click', () => invoke('open_island').catch(() => {}));
  $('#btnTheme').addEventListener('click', () => { DB.theme = DB.theme === 'dark' ? 'light' : 'dark'; saveDB(); applyTheme(); });
  $('#btnSync').addEventListener('click', () => syncGoogle(true));
  $('#btnQuit').addEventListener('click', () => invoke('quit_app').catch(() => {}));

  document.addEventListener('change', e => {
    const key = e.target.dataset?.setnum;
    if (key) {
      const set = jget('fi_set', {});
      set[key] = Math.max(1, Math.min(120, parseInt(e.target.value, 10) || 25));
      jset('fi_set', set);
      showToast('已更新番茄鐘時間設定');
    }
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      $('#quickInput')?.focus();
    } else if (e.key === 'Escape' && !$('#modalBackdrop').hidden) {
      closeModal();
    }
  });

  listen('sticky-updated', () => {
    stickies = loadStickies();
    if (UI.view === 'notes') render();
  });

  listen('mode-changed', ev => {
    if (ev.payload === 'dashboard') {
      P = Object.assign(P, jget('fi_pomo', {}));
      pomoLogs = jget('fi_pomo_logs', []);
      localTodos = jget('fi_todos', localTodos);
      syncGoogle(false);
      render();
    }
  });

  /* ---------- Init ---------- */
  render();
  syncGoogle(false);
  setInterval(() => {
    if (P.running && pLeftMs() <= 0) {
      P.running = false;
      P.remMs = 25 * 60e3;
      pomoLogs.push({ id: uid(), date: todayStr(), min: 25, title: P.todoTitle || '', at: Date.now() });
      savePomo();
      savePomoLogs();
      showToast('專注時間到！已記錄 25 分鐘');
      invoke('show_notification', {
        payload: {
          id: uid(),
          title: P.todoTitle ? `專注完成：${P.todoTitle}` : '專注時間到',
          body: '已完成 25 分鐘專注，起來休息一下吧',
          time_label: '',
          kind: 'pomo',
          task_id: null,
          list_id: null
        }
      }).catch(() => {});
    }
    renderSidebarPomo();
    updateTopStatus();
  }, 1000);
})();
