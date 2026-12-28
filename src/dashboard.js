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
  const fmtSlashDate = s => (s ? String(s).replace(/-/g, '/') : '');
  const parseSlashDate = raw => {
    const s = String(raw || '').trim();
    if (!s) return '';
    let m = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
    if (m) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
    m = s.match(/^(\d{1,2})[\/\-](\d{1,2})$/);
    if (m) return `${new Date().getFullYear()}-${pad(+m[1])}-${pad(+m[2])}`;
    return '';
  };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dateBoxHtml = ({ name = '', id = '', value = '', placeholder = 'YYYY/MM/DD', ghost = false, attrs = '', required = false } = {}) => `
    <span class="fi-date-box${ghost ? ' ghost' : ''}">
      <input type="text" class="fi-date-txt" ${id ? `id="${esc(id)}"` : ''} ${name ? `name="${esc(name)}"` : ''} value="${esc(fmtSlashDate(value))}" placeholder="${esc(placeholder)}" maxlength="10" inputmode="numeric" autocomplete="off" ${required ? 'required' : ''} ${attrs}>
      <button type="button" class="fi-date-btn" data-datepicker="1" tabindex="-1" title="選擇日期">${ic('cal', 'ic-sm')}</button>
      <input type="date" class="fi-date-native" value="${esc(value || '')}" tabindex="-1" aria-hidden="true">
    </span>
  `;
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
    bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    hourglass: '<path d="M5 2h14M5 22h14M7 2v5l5 5 5-5V2M7 22v-5l5-5 5 5v5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'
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
    飲料咖啡: { limit: 1500, color: '#facc15' },
    交通: { limit: 1800, color: '#38bdf8' },
    日用品: { limit: 2000, color: '#2dd4bf' },
    購物: { limit: 4000, color: '#a78bfa' },
    娛樂: { limit: 2500, color: '#f472b6' },
    學習: { limit: 2200, color: '#34d399' },
    房租帳單: { limit: 10000, color: '#60a5fa' },
    其他: { limit: 1500, color: '#94a3b8' }
  };
  const PAY_METHODS = ['現金', '信用卡', 'LINE Pay', 'Apple Pay', '轉帳'];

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
  // Ensure homepage bento widget fields exist for upgraded users
  if (!DB.top3) DB.top3 = {};
  if (!DB.move) DB.move = {};
  if (!DB.reading) DB.reading = { book: 'Atomic Habits', goal: 20, logs: {} };
  if (!DB.checkin) DB.checkin = {};
  if (!DB.streaks) DB.streaks = [
    { id: 's1', name: '睡前不滑手機', since: addDays(T0, -6), goal: 7, best: 9 },
    { id: 's2', name: '平日不喝含糖飲料', since: addDays(T0, -13), goal: 14, best: 14 }
  ];
  if (!DB.yearGoal) DB.yearGoal = { word: 'STEADY', sub: '穩定累積每一天', milestone: '完成年度核心目標', done: false };
  if (typeof DB.brainDump !== 'string') DB.brainDump = '';
  if (!Array.isArray(DB.navOrder)) DB.navOrder = [];
  const saveDB = () => jset('fi_dash_v2', DB);

  /* ---------- Shared State with Dynamic Island (Pomodoro, Tasks, Google) ---------- */
  let P = Object.assign({ mode: 'focus', running: false, endAt: 0, startAt: 0, remMs: 25 * 60e3, cycles: 0, todoId: '', todoTitle: '' }, jget('fi_pomo', {}));
  let pomoLogs = jget('fi_pomo_logs', []);
  let pomoLogPath = '';
  let localTodos = jget('fi_todos', [
    { id: 't1', text: '整理本週 Google Calendar 行程', due: T0, dueTime: '18:00', done: false },
    { id: 't2', text: '檢視本月分類預算與固定帳單', due: T0, dueTime: '', done: false },
    { id: 't3', text: '完成專題簡報大綱', due: addDays(T0, 2), dueTime: '14:00', done: false }
  ]);
  const savePomo = () => jset('fi_pomo', P);
  const savePomoLogs = () => {
    jset('fi_pomo_logs', pomoLogs);
    invoke('save_pomo_logs', { data: JSON.stringify(pomoLogs, null, 2) }).then(p => { if (p) pomoLogPath = p; }).catch(() => {});
  };
  const saveLocalTodos = () => jset('fi_todos', localTodos);

  invoke('get_pomo_logs_path').then(p => { if (p) { pomoLogPath = p; if (UI.view === 'focus') render(); } }).catch(() => {});
  invoke('load_pomo_logs').then(raw => {
    try {
      const arr = JSON.parse(raw || '[]');
      if (Array.isArray(arr) && arr.length) {
        pomoLogs = arr;
        jset('fi_pomo_logs', pomoLogs);
        if (UI.view === 'focus' || UI.view === 'today') render();
      } else if (pomoLogs.length) {
        invoke('save_pomo_logs', { data: JSON.stringify(pomoLogs, null, 2) }).catch(() => {});
      }
    } catch (_) {}
  }).catch(() => {});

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
  let stickySyncTimer = 0;
  let stickyComposing = false;
  function saveStickies(immediate = false) {
    jset('fi_stickies', stickies);
    clearTimeout(stickySyncTimer);
    if (immediate) {
      invoke('sticky_sync', { source: 'dashboard' }).catch(() => {});
    } else {
      stickySyncTimer = setTimeout(() => {
        invoke('sticky_sync', { source: 'dashboard' }).catch(() => {});
      }, 260);
    }
  }

  let localTaskLists = jget('fi_local_tasklists', [
    { id: 'misc', title: '雜事' },
    { id: 'study', title: '學習' },
    { id: 'want', title: '想做的事' }
  ]);
  const saveLocalTaskLists = () => jset('fi_local_tasklists', localTaskLists);
  if (!DB.taskMeta || typeof DB.taskMeta !== 'object') DB.taskMeta = {};
  if (!Array.isArray(DB.moneyTypes) || !DB.moneyTypes.length) {
    DB.moneyTypes = [
      { id: 'expense', label: '支出', color: '#fb923c' },
      { id: 'income', label: '收入', color: '#34d399' }
    ];
  }
  if (!Array.isArray(DB.moneyPays) || !DB.moneyPays.length) {
    DB.moneyPays = ['現金', '信用卡', 'LINE Pay', 'Apple Pay', '轉帳'];
  }
  if (!Array.isArray(DB.habitGroups) || !DB.habitGroups.length) {
    DB.habitGroups = ['早上', '下午', '晚上', '其他'];
  }
  if (!Array.isArray(DB.countdowns)) DB.countdowns = [];
  if (!Array.isArray(DB.countdownCats) || !DB.countdownCats.length) {
    DB.countdownCats = ['考試', '旅行', '生日', '紀念日', '工作', '其他'];
  }
  const CUSTOM_PALETTE = ['#a78bfa', '#60a5fa', '#34d399', '#fb923c', '#f472b6', '#facc15', '#38bdf8'];
  const getMoneyTypes = () => DB.moneyTypes;
  const findMoneyType = id => DB.moneyTypes.find(t => t.id === id || t.label === id) || DB.moneyTypes[0];
  const getMoneyPays = () => DB.moneyPays;
  const getHabitGroups = () => DB.habitGroups;
  const getCountdownCats = () => DB.countdownCats;
  const getTaskTypeLists = () => (G.connected ? G.taskLists : localTaskLists);
  function addCustomCountdownCat(name) {
    const clean = String(name || '').trim();
    if (!clean) return '';
    if (!DB.countdownCats.includes(clean)) {
      DB.countdownCats.push(clean);
      saveDB();
    }
    return clean;
  }
  function addCustomMoneyCat(name) {
    const clean = String(name || '').trim();
    if (!clean) return '';
    if (!DB.budgets[clean]) {
      const color = CUSTOM_PALETTE[Object.keys(DB.budgets).length % CUSTOM_PALETTE.length];
      DB.budgets[clean] = { limit: 2000, color };
      saveDB();
    }
    return clean;
  }
  function addCustomMoneyPay(name) {
    const clean = String(name || '').trim();
    if (!clean) return '';
    if (!DB.moneyPays.includes(clean)) {
      DB.moneyPays.push(clean);
      saveDB();
    }
    return clean;
  }
  function addCustomMoneyType(name) {
    const clean = String(name || '').trim();
    if (!clean) return null;
    let found = DB.moneyTypes.find(t => t.label === clean || t.id === clean);
    if (!found) {
      found = { id: 'custom_' + uid(), label: clean, color: CUSTOM_PALETTE[DB.moneyTypes.length % CUSTOM_PALETTE.length] };
      DB.moneyTypes.push(found);
      saveDB();
    }
    return found;
  }
  function addCustomHabitGroup(name) {
    const clean = String(name || '').trim();
    if (!clean) return '';
    if (!DB.habitGroups.includes(clean)) {
      DB.habitGroups.push(clean);
      saveDB();
    }
    return clean;
  }
  async function createTaskTypeList(title) {
    const clean = String(title || '').trim();
    if (!clean) return null;
    if (G.connected) {
      const existing = G.taskLists.find(l => l.title === clean);
      if (existing) return existing;
      const created = await invoke('google_create_task_list', { title: clean });
      if (created && created.id) {
        G.taskLists.push(created);
        return created;
      }
      return null;
    } else {
      const existing = localTaskLists.find(l => l.title === clean);
      if (existing) return existing;
      const nl = { id: uid(), title: clean };
      localTaskLists.push(nl);
      saveLocalTaskLists();
      return nl;
    }
  }

  /* ---------- UI View State ---------- */
  const UI = {
    view: 'today',
    day: T0,
    habitView: 'list', // 'list' (TickTick) | 'heatmap' (FocusHero)
    habitSel: '',
    taskView: 'table', // 'table' (Notion Spreadsheet default) | 'list' (Grouped list)
    taskList: 'all', // 'all' | listId (unified Google Tasks list = 任務類型)
    taskTime: 'all', // 'all' | 'today' | 'week7' | 'done'
    taskPrio: 'all', // 'all' | 'high' | 'med' | 'low'
    taskSort: 'due', // 'due' | 'status' | 'prio' | 'title'
    taskLateOnly: false,
    taskSel: '',
    taskDoneOpen: true,
    cdFilter: 'all', // 'all' | 'upcoming' | 'past'
    cdCat: 'all',
    calMode: 'month', // 'month' | 'week' | 'day'
    calFilterOpen: true,
    calMonth: T0.slice(0, 7),
    calSel: T0,
    moneyTab: 'sheet', // 'sheet' (試算表優先) | 'charts' (多圖表分析)
    moneyMonth: T0.slice(0, 7),
    moneyDay: T0,
    moneyCat: '',
    moneyQuery: '',
    setTab: 'dash', // 'dash' | 'island' | 'sync' | 'google' | 'pomo' | 'about'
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

  function parseTaskTime(notes) {
    if (!notes) return '';
    const m = notes.match(/\[([01]?\d|2[0-3]):([0-5]\d)\]/);
    return m ? `${m[1].padStart(2, '0')}:${m[2]}` : '';
  }
  function taskDeadlineMs(due, dueTime) {
    if (!due) return null;
    const iso = dueTime ? `${due}T${dueTime}:00` : `${due}T23:59:59.999`;
    const t = new Date(iso).getTime();
    return Number.isFinite(t) ? t : null;
  }
  function fmtMsLeft(ms) {
    const neg = ms < 0;
    ms = Math.abs(ms);
    const d = Math.floor(ms / 864e5);
    const h = Math.floor(ms / 36e5) % 24;
    const m = Math.floor(ms / 6e4) % 60;
    const s = Math.floor(ms / 1e3) % 60;
    const x = Math.floor(ms % 1000);
    return (neg ? '已逾期 ' : '剩 ') + (d ? d + '天 ' : '') + `${pad(h)}:${pad(m)}:${pad(s)}.${String(x).padStart(3, '0')}`;
  }
  const cdLevel = ms => ms < 0 ? 'over' : ms < 36e5 ? 'urgent' : ms < 864e5 ? 'soon' : 'ok';

  let taskCdRaf = 0;
  function tickTaskCd() {
    taskCdRaf = 0;
    if (UI.view !== 'tasks') return;
    const now = Date.now();
    const els = document.querySelectorAll('.tk-cdn[data-dl]');
    if (!els.length) return;
    for (const el of els) {
      const dl = Number(el.dataset.dl);
      if (!Number.isFinite(dl)) continue;
      const diff = dl - now;
      el.textContent = fmtMsLeft(diff);
      const cls = 'tk-cdn ' + cdLevel(diff);
      if (el.className !== cls) el.className = cls;
    }
    taskCdRaf = requestAnimationFrame(tickTaskCd);
  }
  function startTaskCd() {
    if (taskCdRaf) cancelAnimationFrame(taskCdRaf);
    if (UI.view === 'tasks') taskCdRaf = requestAnimationFrame(tickTaskCd);
  }

  function getAllTasks() {
    if (G.connected) {
      return G.tasks.map(t => {
        const due = t.due || '';
        const notes = t.notes || '';
        const dueTime = parseTaskTime(notes);
        return {
          id: t.id, listId: t.list_id, listTitle: t.list_title || '', text: t.title, due, dueTime, notes,
          dl: taskDeadlineMs(due, dueTime),
          done: !!t.done, isGoogle: true
        };
      });
    }
    return localTodos.map(t => {
      const due = t.due || '';
      const notes = t.notes || '';
      const dueTime = t.dueTime || parseTaskTime(notes);
      return {
        id: t.id, listId: t.listId || 'inbox', listTitle: t.listTitle || '收集箱', text: t.text, due, dueTime, notes,
        dl: taskDeadlineMs(due, dueTime),
        done: !!t.done, isGoogle: false
      };
    });
  }

  function getEventsForDate(dateStr) {
    if (G.connected) {
      const calColorMap = new Map(G.calendars.map(c => [c.id, c.color || '#60a5fa']));
      const calNameMap = new Map(G.calendars.map(c => [c.id, c.name || '']));
      return G.events
        .filter(ev => {
          const ed = ev.end_date || ev.date;
          return ev.date <= dateStr && ed >= dateStr;
        })
        .map(ev => {
          const ed = ev.end_date || ev.date;
          const isMulti = !!ev.multi_day || ed > ev.date;
          return {
            start: ev.all_day ? '全天' : (ev.date === dateStr ? (ev.start || '09:00') : '續'),
            end: ev.end || '',
            title: ev.title,
            location: ev.location || '',
            calName: calNameMap.get(ev.cal_id) || '',
            meet_url: ev.meet_url || '',
            color: calColorMap.get(ev.cal_id) || '#60a5fa',
            all_day: !!ev.all_day,
            multi_day: isMulti,
            isStart: ev.date === dateStr,
            isEnd: ed === dateStr
          };
        })
        .sort((a, b) => {
          const sa = (a.multi_day || a.all_day) ? 0 : 1;
          const sb = (b.multi_day || b.all_day) ? 0 : 1;
          if (sa !== sb) return sa - sb;
          return (a.start || '').localeCompare(b.start || '');
        });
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
  function togglePomo(taskTitle = '', source = '') {
    if (taskTitle) {
      P.todoTitle = taskTitle;
      if (source) P.source = source;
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
      const ms = P.remMs > 1000 ? P.remMs : (P.mode === 'short' ? 5 : P.mode === 'long' ? 15 : 25) * 60e3;
      if (!P.startAt) P.startAt = Date.now();
      P.running = true;
      P.endAt = Date.now() + ms;
    }
    savePomo();
    renderSidebarPomo();
    if (UI.view === 'today' || UI.view === 'focus') render();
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
    $('#appShell')?.classList.toggle('sb-mini', !!DB.sidebarCollapsed);
    if ($('#btnTheme')) $('#btnTheme').innerHTML = ic(DB.theme === 'light' ? 'moon' : 'sun');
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
    ['countdown', 'hourglass', '倒數日'],
    ['focus', 'clock', '番茄鐘'],
    ['notes', 'notes', '便利貼'],
    ['projects', 'projects', '專案甘特圖'],
    ['money', 'money', '記帳與預算'],
    ['life', 'life', '人生平衡與目標']
  ];

  function getOrderedNavItems() {
    const byKey = new Map(NAV_ITEMS.map(it => [it[0], it]));
    const order = Array.isArray(DB.navOrder) ? DB.navOrder.filter(k => byKey.has(k)) : [];
    const seen = new Set(order);
    const full = [...order, ...NAV_ITEMS.map(it => it[0]).filter(k => !seen.has(k))];
    return full.map(k => byKey.get(k));
  }

  function renderNav() {
    const openTasks = getAllTasks().filter(x => !x.done).length;
    $('#sbNav').innerHTML = getOrderedNavItems().map(([k, icon, label]) => `
      <button class="sb-item${UI.view === k ? ' on' : ''}" draggable="true" data-navkey="${k}" data-act="view" data-id="${k}" title="${label}（可拖曳調整順序）">
        ${ic(icon)}<span>${label}</span>
        ${k === 'tasks' && openTasks ? `<span class="sb-badge num">${openTasks}</span>` : ''}
      </button>
    `).join('');
    $('#btnSettingsNav')?.classList.toggle('on', UI.view === 'settings');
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

  /* ---------- View 1: 1:1 Not Another Planner Bento Homepage ---------- */
  function viewToday() {
    const d = UI.day, t = todayStr();
    const dt = parseDate(d);
    const monthsEn = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const nextYear = dt.getFullYear() + 1;
    const yearEnd = new Date(dt.getFullYear(), 11, 31);
    const daysToNextYear = Math.max(0, Math.ceil((yearEnd - dt) / 86400000));
    const yearPct = Math.round(((365 - daysToNextYear) / 365) * 100);

    const tasks = getAllTasks();
    const openTasks = tasks.filter(x => !x.done);
    const evs = getEventsForDate(d);
    const nextEv = evs[0] || null;

    // Top 3 Priorities
    if (!DB.top3[d]) DB.top3[d] = [{ text: '', done: false }, { text: '', done: false }, { text: '', done: false }];
    const top3 = DB.top3[d];

    // Overall Today % Ring (habits + top3)
    const habPct = habRate(d);
    const top3Filled = top3.filter(x => x.text.trim());
    const top3Pct = top3Filled.length ? top3Filled.filter(x => x.done).length / top3Filled.length : habPct;
    const todayScore = Math.round(((habPct + top3Pct) / 2) * 100);
    const R = 34, C = 2 * Math.PI * R;

    // Split events into Morning / Afternoon / Evening
    const evGroups = { MORNING: [], AFTERNOON: [], EVENING: [] };
    for (const e of evs) {
      const hr = parseInt((e.start || '09').slice(0, 2), 10);
      if (isNaN(hr) || hr < 12) evGroups.MORNING.push(e);
      else if (hr < 18) evGroups.AFTERNOON.push(e);
      else evGroups.EVENING.push(e);
    }

    // Water (synced with Dynamic Island Water page & settings)
    const isSet = jget('fi_set', {});
    const waterLogs = jget('fi_water_logs', {});
    const waterGoal = Math.max(1, Number(isSet.waterGoal) || 2000);
    const waterStep = Math.max(1, Number(isSet.waterStep) || 250);
    const waterUnit = isSet.waterUnit || 'ml';
    const waterNow = typeof waterLogs[d] === 'number' ? waterLogs[d] : (DB.habitLogs[d]?.water || 0);
    const waterDotCount = Math.max(1, Math.min(10, Math.ceil(waterGoal / waterStep)));
    const waterDotsDone = Math.round((waterNow / waterGoal) * waterDotCount);

    // Sleep 7-day bars
    const sleepVal = DB.sleep[d] ?? 7.5;
    const last7 = Array.from({ length: 7 }, (_, i) => addDays(d, -(6 - i)));
    const sleep7 = last7.map(ds => DB.sleep[ds] ?? 7);
    const sleepAvg = (sleep7.reduce((s, v) => s + v, 0) / 7).toFixed(1);

    // Move minutes
    const moveMin = DB.move[d] || 0;
    const moveGoal = 30;
    const moveR = 24, moveC = 2 * Math.PI * moveR;
    const movePct = Math.min(1, moveMin / moveGoal);

    // Reading
    const readToday = DB.reading.logs[d] || 0;
    const readGoal = DB.reading.goal || 20;
    const readWeek = last7.reduce((s, ds) => s + (DB.reading.logs[ds] || 0), 0);

    // Check-in (Mood & Energy)
    const ci = DB.checkin[d] || { mood: -1, energy: -1 };
    const moods = ['低落', '略差', '普通', '不錯', '超棒'];
    const energies = ['沒電', '偏低', '穩定', '充沛', '滿格'];

    // One Line A Day history
    const journalVal = DB.journal[d] ?? '';
    const recentJournals = Object.entries(DB.journal)
      .filter(([ds, txt]) => ds !== d && txt && txt.trim())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 3);

    // Pomodoro today stats
    const todayPomoMin = pomoLogs.filter(x => x.date === t).reduce((s, x) => s + (x.min || 0), 0);

    const greeting = new Date().getHours() < 12 ? '早安' : new Date().getHours() < 18 ? '午安' : '晚安';
    const last5 = Array.from({ length: 5 }, (_, i) => addDays(d, -(4 - i)));

    return `
      <!-- Top Bento Row (4 Cards) -->
      <div class="nap-top">
        <section class="nap-card">
          <div class="xs dim">星期${WD[dt.getDay()]}</div>
          <div class="nap-date-big num">${monthsEn[dt.getMonth()]} ${pad(dt.getDate())}</div>
          <div class="xs" style="font-weight:700">${greeting}</div>
          <div class="xs dim ell">${nextEv ? `下一個行程：${esc(nextEv.start)} ${esc(nextEv.title)}` : '今天接下來沒有行程'}</div>
          <div style="margin-top:auto">
            <div class="row xs dim num" style="margin-bottom:4px"><span>距離 ${nextYear} 還有 ${daysToNextYear} 天</span><span class="sp"></span><span>${yearPct}%</span></div>
            <div class="bar"><i style="width:${yearPct}%"></i></div>
          </div>
        </section>

        <section class="nap-card" style="align-items:center;justify-content:center;text-align:center">
          <div class="nap-ring-box">
            <svg viewBox="0 0 84 84" width="84" height="84">
              <circle cx="42" cy="42" r="${R}" fill="none" stroke="var(--panel-2)" stroke-width="7"/>
              <circle cx="42" cy="42" r="${R}" fill="none" stroke="var(--accent)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(todayScore / 100) * C} ${C}" transform="rotate(-90 42 42)"/>
            </svg>
            <span class="num">${todayScore}%</span>
          </div>
          <div class="xs dim num">${dt.getFullYear()} 年 ${dt.getMonth() + 1} 月</div>
        </section>

        <section class="nap-card">
          <div class="nap-lbl"><span>CLEAR YOUR HEAD</span><span class="xs muted">清空腦袋</span></div>
          <textarea class="nap-textarea" id="brainDumpIn" placeholder="把腦中雜念寫下來，每行一件事…">${esc(DB.brainDump)}</textarea>
          <div class="row">
            <span class="xs muted">自動暫存</span>
            <span class="sp"></span>
            <button class="nap-step-btn" data-act="dumpToTasks">全部轉為待辦</button>
          </div>
        </section>

        <section class="nap-card">
          <div class="nap-lbl"><span>TOP 3</span><span class="num">${top3.filter(x => x.done).length}/3</span></div>
          <div class="grid" style="gap:7px">
            ${top3.map((it, idx) => `
              <div class="row" style="gap:7px">
                <button class="chk-btn${it.done ? ' done' : ''}" style="width:19px;height:19px" data-act="top3Toggle" data-id="${idx}">${it.done ? ic('check', 'ic-sm') : ''}</button>
                <input class="sheet-in${it.done ? ' done-txt' : ''}" style="height:28px;border:0;background:var(--panel-2)" data-top3in="${idx}" value="${esc(it.text)}" placeholder="${['今日第一要事', '第二件事', '第三件事'][idx]}">
              </div>
            `).join('')}
          </div>
        </section>
      </div>

      <!-- Main 2-Column Bento Body -->
      <div class="nap-body">
        <!-- Left Column: TODAY'S PLAN + THE LIST -->
        <div class="nap-col">
          <section class="nap-card" style="min-height:320px">
            <div class="nap-lbl"><span>TODAY'S PLAN</span><span class="num">${evs.length} 項行程</span></div>
            <div style="flex:1">
              ${['MORNING', 'AFTERNOON', 'EVENING'].map(sec => {
                const list = evGroups[sec];
                if (!list.length) return '';
                const zh = sec === 'MORNING' ? '早上' : sec === 'AFTERNOON' ? '下午' : '晚上';
                return `<div class="nap-plan-sec">${sec}・${zh}</div>` + list.map(e => `
                  <div class="nap-plan-row">
                    <span class="xs dim num" style="width:46px;flex:none">${esc(e.start)}</span>
                    <span class="nap-dot" style="background:${e.color}"></span>
                    <div class="sp ell">
                      <div class="sm ell" style="font-weight:700">${esc(e.title)}</div>
                      ${e.end ? `<div class="xs dim num">到 ${esc(e.end)}</div>` : ''}
                    </div>
                    <button class="btn-sec" style="height:24px;padding:0 7px" data-act="focusCal" data-id="${esc(e.title)}" title="用番茄鐘專注此行程">${ic('clock', 'ic-sm')}</button>
                  </div>
                `).join('');
              }).join('') || '<div class="dim sm" style="padding:24px 0">今天沒有 Google Calendar 行程</div>'}
            </div>
            <form id="napPlanForm" class="row" style="margin-top:8px">
              <input id="napPlanIn" class="sheet-in" placeholder="新增今天待辦：例如 15:00 開會…">
              <button type="submit" class="btn-pri sm">＋</button>
            </form>
          </section>

          <section class="nap-card">
            <div class="nap-lbl"><span>THE LIST</span><span class="num">${openTasks.length} open</span></div>
            <form id="napListForm" class="row">
              <input id="napListIn" class="sheet-in" placeholder="新增一項不限時間的待辦…">
              <button type="submit" class="btn-sec" style="height:32px">新增</button>
            </form>
            <ul>
              ${openTasks.slice(0, 7).map(x => `
                <li class="nap-plan-row">
                  <button class="chk-btn" style="width:19px;height:19px" data-act="todo" data-id="${esc(x.id)}" data-lid="${esc(x.listId || '')}"></button>
                  <span class="sm sp ell" style="font-weight:600">${esc(x.text)}</span>
                  <button class="btn-sec" style="height:24px;padding:0 7px" data-act="focusTask" data-id="${esc(x.text)}" title="用番茄鐘專注">${ic('clock', 'ic-sm')}</button>
                </li>
              `).join('') || '<li class="dim xs" style="padding:10px 0">目前沒有待辦</li>'}
            </ul>
          </section>
        </div>

        <!-- Right Column: 3 Rows of Bento Micro-Widgets -->
        <div class="nap-col">
          <!-- Row 1: WATER + SLEEP + MOVE -->
          <div class="nap-row-3">
            <section class="nap-card">
              <div class="nap-lbl"><span>WATER</span><span class="xs dim">喝水（${esc(waterUnit)}）</span></div>
              <div class="row" style="margin-top:2px">
                <div class="water-cup"><i style="height:${Math.min(100, Math.round((waterNow / waterGoal) * 100))}%"></i></div>
                <div class="sp">
                  <div class="num" style="font-size:22px;font-weight:900;line-height:1.05">${waterNow}<span class="xs dim">/${waterGoal}</span></div>
                  <div class="nap-water-dots">${Array.from({ length: waterDotCount }, (_, i) => `<i class="${i < waterDotsDone ? 'on' : ''}"></i>`).join('')}</div>
                  <div class="row" style="gap:6px">
                    <button class="nap-step-btn" data-act="water" data-id="${-waterStep}">−${waterStep}</button>
                    <button class="nap-step-btn pri" data-act="water" data-id="${waterStep}">＋${waterStep}</button>
                  </div>
                </div>
              </div>
            </section>

            <section class="nap-card">
              <div class="nap-lbl"><span>SLEEP</span><span class="xs dim num">7日均 ${sleepAvg}h</span></div>
              <div class="row">
                <div class="num" style="font-size:26px;font-weight:900;line-height:1">${sleepVal}<span class="sm dim">h</span></div>
                <span class="sp"></span>
                <button class="nap-step-btn" data-act="sleepStep" data-id="-0.5">−</button>
                <button class="nap-step-btn pri" data-act="sleepStep" data-id="0.5">＋</button>
              </div>
              <div class="nap-sleep-bars">
                ${last7.map((ds, idx) => {
                  const v = sleep7[idx];
                  const hPct = Math.max(12, Math.min(100, Math.round((v / 10) * 100)));
                  return `<div class="nap-sleep-col${ds === d ? ' now' : ''}" title="${ds}：${v}h"><i style="height:${hPct}%"></i><span>${WD[parseDate(ds).getDay()]}</span></div>`;
                }).join('')}
              </div>
            </section>

            <section class="nap-card">
              <div class="nap-lbl"><span>MOVE</span><span class="xs dim">目標 ${moveGoal}m</span></div>
              <div class="row" style="margin-top:2px">
                <div style="position:relative;width:58px;height:58px;flex:none">
                  <svg viewBox="0 0 58 58" width="58" height="58">
                    <circle cx="29" cy="29" r="${moveR}" fill="none" stroke="var(--panel-2)" stroke-width="6"/>
                    <circle cx="29" cy="29" r="${moveR}" fill="none" stroke="var(--accent)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${movePct * moveC} ${moveC}" transform="rotate(-90 29 29)"/>
                  </svg>
                  <span class="num" style="position:absolute;inset:0;display:grid;place-items:center;font-size:15px;font-weight:800">${moveMin}</span>
                </div>
                <div class="grid" style="gap:5px;flex:1">
                  <button class="nap-step-btn pri" data-act="moveStep" data-id="10">+10 分</button>
                  <div class="row" style="gap:5px">
                    <button class="nap-step-btn sp" data-act="moveStep" data-id="5">+5</button>
                    <button class="nap-step-btn sp" data-act="moveStep" data-id="-5">-5</button>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <!-- Row 2: HABITS + READING + CHECK-IN -->
          <div class="nap-row-mid">
            <section class="nap-card">
              <div class="nap-lbl"><span>HABITS</span><span class="num">${habDoneCount(d)}/${DB.habits.length} today</span></div>
              <div>
                ${DB.habits.slice(0, 5).map(h => {
                  const done = habVal(d, h) >= h.goal;
                  return `<div class="nap-plan-row" style="padding:6px 0">
                    <button class="chk-btn${done ? ' done' : ''}" style="width:18px;height:18px" data-act="habDay" data-id="${h.id}|${d}">${done ? ic('check', 'ic-sm') : ''}</button>
                    <span class="xs sp ell${done ? ' done-txt' : ''}" style="font-weight:600">${esc(h.name)}</span>
                    <div class="nap-mini-dots">${last5.map(ds => `<i class="${habVal(ds, h) >= h.goal ? 'on' : ''}"></i>`).join('')}</div>
                  </div>`;
                }).join('')}
              </div>
            </section>

            <section class="nap-card">
              <div class="nap-lbl"><span>READING</span><span class="xs dim">閱讀</span></div>
              <input class="sheet-in" style="height:26px;font-size:12px;border:0;background:transparent;padding:0;font-weight:700" id="readBookIn" value="${esc(DB.reading.book)}" placeholder="書名…">
              <div class="num" style="font-size:24px;font-weight:900;line-height:1">${readToday} <span class="xs dim">/ ${readGoal} 頁</span></div>
              <div class="bar"><i style="width:${Math.min(100, Math.round((readToday / readGoal) * 100))}%"></i></div>
              <div class="xs dim num">本週共 ${readWeek} 頁</div>
              <div class="row" style="gap:4px;margin-top:auto">
                <button class="nap-step-btn sp" data-act="readStep" data-id="-5">-5</button>
                <button class="nap-step-btn sp" data-act="readStep" data-id="-1">-1</button>
                <button class="nap-step-btn pri sp" data-act="readStep" data-id="1">+1</button>
                <button class="nap-step-btn pri sp" data-act="readStep" data-id="5">+5</button>
              </div>
            </section>

            <section class="nap-card">
              <div class="nap-lbl"><span>CHECK-IN</span><span class="xs dim">狀態</span></div>
              <div>
                <div class="xs dim">Mood 心情</div>
                <div class="nap-checkin-row">
                  ${moods.map((m, i) => `<button class="nap-ci-btn${ci.mood === i ? ' on' : ''}" data-act="ciMood" data-id="${i}">${m}</button>`).join('')}
                </div>
              </div>
              <div style="margin-top:4px">
                <div class="xs dim">Energy 能量</div>
                <div class="nap-checkin-row">
                  ${energies.map((en, i) => `<button class="nap-ci-btn${ci.energy === i ? ' on' : ''}" data-act="ciEnergy" data-id="${i}">${en}</button>`).join('')}
                </div>
              </div>
            </section>
          </div>

          <!-- Row 3: STREAKS + ONE LINE A DAY + POMODORO / YEAR FOCUS -->
          <div class="nap-row-bot">
            <section class="nap-card">
              <div class="nap-lbl"><span>STREAKS</span><button class="xs" style="color:var(--accent);font-weight:700" data-act="modal" data-id="streak">＋新增</button></div>
              <div>
                ${DB.streaks.map(st => {
                  const daysSince = Math.max(0, Math.floor((parseDate(t) - parseDate(st.since)) / 86400000));
                  const pct = Math.min(100, Math.round((daysSince / Math.max(1, st.goal)) * 100));
                  return `<div class="nap-streak-row">
                    <div class="nap-streak-num num">${daysSince}</div>
                    <div class="sp ell">
                      <div class="xs ell" style="font-weight:700">${esc(st.name)}</div>
                      <div class="bar" style="margin-top:4px"><i style="width:${pct}%"></i></div>
                    </div>
                    <button class="nap-step-btn" style="height:22px;font-size:10.5px;padding:0 7px" data-act="slipStreak" data-id="${st.id}" title="重設連續天數">重設</button>
                  </div>`;
                }).join('')}
              </div>
            </section>

            <section class="nap-card">
              <div class="nap-lbl"><span>ONE LINE A DAY</span><span class="xs dim">每日一句</span></div>
              <input class="journal-in" id="journalIn" value="${esc(journalVal)}" placeholder="今天有什麼值得記住的事？">
              <div class="grid" style="gap:5px;margin-top:2px">
                ${recentJournals.map(([ds, txt]) => `<div class="xs dim ell"><b class="num">${ds.slice(5)}</b> ${esc(txt)}</div>`).join('') || '<div class="xs muted">寫下每天的一句話，累積成專屬日記</div>'}
              </div>
            </section>

            <section class="nap-card" style="justify-content:space-between">
              <div class="nap-lbl"><span>${nextYear} FOCUS</span><span class="xs dim">專注</span></div>
              <div>
                <div style="font-size:22px;font-weight:900;letter-spacing:-0.02em;color:var(--accent)">${esc(DB.yearGoal.word)}</div>
                <div class="xs dim" style="margin-top:2px">今日番茄鐘 <b class="num" style="color:var(--ink)">${todayPomoMin} 分</b></div>
              </div>
              <button class="btn-pri sm" data-act="view" data-id="focus" style="width:100%">開啟番茄鐘專區 →</button>
            </section>
          </div>
        </div>
      </div>
    `;
  }

  /* ---------- View: Dedicated Pomodoro Focus Dashboard (Tasks + Calendar Selector & Analytics) ---------- */
  function viewFocus() {
    const t = todayStr();
    const openTks = getAllTasks().filter(x => !x.done);
    const todayEvs = getEventsForDate(t);
    const curTargetKey = P.targetKey || (P.todoId ? `task:${P.todoId}` : '');

    const todayLogs = pomoLogs.filter(x => x.date === t);
    const todayMin = todayLogs.reduce((s, x) => s + (x.min || 0), 0);
    const last14 = Array.from({ length: 14 }, (_, i) => addDays(t, -(13 - i)));
    const dayMins = d => pomoLogs.filter(x => x.date === d).reduce((s, x) => s + (x.min || 0), 0);
    const max14 = Math.max(25, ...last14.map(dayMins));
    const weekMin = last14.slice(7).reduce((s, d) => s + dayMins(d), 0);

    // Aggregate minutes by Task/Event title
    const byWork = new Map();
    for (const l of pomoLogs) {
      const k = l.title || '自由專注';
      byWork.set(k, (byWork.get(k) || 0) + (l.min || 0));
    }
    const workRank = [...byWork.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    const maxWork = Math.max(1, workRank[0]?.[1] || 1);

    const fmtTs = ms => {
      if (!ms) return '';
      const d = new Date(ms);
      return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    return `
      <div class="page-head">
        <div>
          <h1>番茄鐘專注中心</h1>
          <p>專注紀錄自動獨立儲存於本機檔案 ${pomoLogPath ? `<code>${esc(pomoLogPath)}</code>` : '<code>pomodoro_logs.json</code>'}（不寫入 Google 日曆）</p>
        </div>
        <div class="row">
          <button class="btn-sec" data-act="exportPomoJson">匯出 pomodoro_logs.json</button>
        </div>
      </div>

      <div class="grid g-main-side" style="margin-bottom:16px">
        <section class="card pomo-hero">
          <div class="seg">
            <button class="${P.mode === 'focus' ? 'on' : ''}" data-act="pomoMode" data-id="focus">專注 25 分</button>
            <button class="${P.mode === 'short' ? 'on' : ''}" data-act="pomoMode" data-id="short">短休 5 分</button>
            <button class="${P.mode === 'long' ? 'on' : ''}" data-act="pomoMode" data-id="long">長休 15 分</button>
          </div>

          <div class="pomo-clock-lg num">${fmtMMSS(pLeftMs())}</div>

          <div style="width:100%;max-width:400px">
            <label class="xs dim" style="display:block;text-align:left;margin-bottom:5px">目前專注的工作（可選待辦或今日行程）</label>
            <select id="dashPomoTarget" class="sheet-in" style="height:38px;font-size:13px">
              <option value="">自由專注（不指定工作）</option>
              ${openTks.length ? `<optgroup label="📋 待辦清單 (Tasks)">${openTks.map(x => `<option value="task:${esc(x.id)}" data-title="${esc(x.text)}" ${curTargetKey === 'task:' + x.id ? 'selected' : ''}>${esc(x.text)}</option>`).join('')}</optgroup>` : ''}
              ${todayEvs.length ? `<optgroup label="📅 今日行程 (Calendar)">${todayEvs.map((ev, i) => `<option value="cal:${esc(ev.title + '|' + i)}" data-title="${esc(ev.title)}" ${curTargetKey === 'cal:' + ev.title + '|' + i || (P.source === 'cal' && P.todoTitle === ev.title) ? 'selected' : ''}>${esc(ev.start)} ${esc(ev.title)}</option>`).join('')}</optgroup>` : ''}
            </select>
          </div>

          <div class="row" style="gap:10px;margin-top:4px">
            <button class="btn-pri" style="min-width:130px" data-act="pomo">${ic(P.running ? 'pause' : 'play', 'ic-sm')}<span>${P.running ? '暫停專注' : '開始專注'}</span></button>
            <button class="btn-sec" data-act="pomoFinishNow">結束並記錄</button>
            <button class="btn-sec" data-act="pomoReset">重設</button>
          </div>
        </section>

        <div class="grid">
          <div class="grid g-2">
            <section class="card">
              <div class="xs dim">今日專注</div>
              <div class="kpi-val num" style="margin-top:6px">${todayMin}<span class="sm dim"> 分鐘</span></div>
              <div class="xs dim num" style="margin-top:4px">${todayLogs.length} 段專注</div>
            </section>
            <section class="card">
              <div class="xs dim">近 7 天總計</div>
              <div class="kpi-val num" style="margin-top:6px">${(weekMin / 60).toFixed(1)}<span class="sm dim"> 小時</span></div>
              <div class="xs dim num" style="margin-top:4px">${weekMin} 分鐘</div>
            </section>
          </div>

          <section class="card">
            <div class="card-head"><h2>近 14 天專注時長</h2></div>
            <div class="bars-chart" style="height:130px">
              ${last14.map(ds => `<button class="${ds === t ? 'on' : ''}" title="${ds}：${dayMins(ds)} 分鐘"><i style="height:${Math.max(4, (dayMins(ds) / max14) * 100)}%"></i></button>`).join('')}
            </div>
          </section>
        </div>
      </div>

      <div class="grid g-2">
        <section class="card">
          <div class="card-head"><h2>各工作／行程累計專注時間</h2></div>
          <div class="grid" style="gap:10px">
            ${workRank.map(([name, mins]) => `
              <div>
                <div class="row xs" style="margin-bottom:4px"><b class="ell">${esc(name)}</b><span class="sp"></span><b class="num">${mins} 分鐘</b></div>
                <div class="bar"><i style="width:${Math.round((mins / maxWork) * 100)}%"></i></div>
              </div>
            `).join('') || '<div class="dim sm">尚未有專注紀錄，開始第一段番茄鐘吧！</div>'}
          </div>
        </section>

        <section class="card">
          <div class="card-head"><h2>專注歷史紀錄</h2><span class="xs dim num">共 ${pomoLogs.length} 筆</span></div>
          <ul style="max-height:280px;overflow-y:auto">
            ${pomoLogs.slice().reverse().slice(0, 30).map(l => `
              <li class="list-row">
                <span class="cat-tag" style="--c:${l.source === 'cal' ? '#60a5fa' : l.source === 'task' ? '#34d399' : '#94a3b8'}">${l.source === 'cal' ? '行程' : l.source === 'task' ? '待辦' : '自由'}</span>
                <div class="sp ell">
                  <div class="sm ell" style="font-weight:600">${esc(l.title || '自由專注')}</div>
                  <div class="xs dim num">${esc(l.date)}${l.startAt ? ` ・ ${fmtTs(l.startAt)} - ${fmtTs(l.at)}` : ''}</div>
                </div>
                <b class="num">${l.min} 分</b>
                <button class="btn-sec" style="height:24px;padding:0 6px" data-act="delPomoLog" data-id="${l.id}" title="刪除">${ic('trash', 'ic-sm')}</button>
              </li>
            `).join('') || '<li class="dim sm">尚無專注紀錄</li>'}
          </ul>
        </section>
      </div>
    `;
  }

  /* ---------- View: Notion Spreadsheet Tasks + Image 2 Top Filter Bar ---------- */
  function getTaskMeta(id) {
    return (DB.taskMeta && DB.taskMeta[id]) || {};
  }
  function setTaskMeta(id, patch) {
    if (!DB.taskMeta) DB.taskMeta = {};
    DB.taskMeta[id] = Object.assign({}, DB.taskMeta[id] || {}, patch);
    saveDB();
  }
  function taskTypeColorClass(listIdOrTitle) {
    if (!listIdOrTitle) return '';
    const lists = getTaskTypeLists();
    const idx = lists.findIndex(l => l.id === listIdOrTitle || l.title === listIdOrTitle);
    if (idx >= 0) return `t-${idx % 6}`;
    let h = 0;
    const s = String(listIdOrTitle);
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return `t-${Math.abs(h) % 6}`;
  }

  function viewTasks() {
    const t = todayStr();
    const tmr = addDays(t, 1);
    const w7 = addDays(t, 7);
    const lists = getTaskTypeLists();
    const listNameMap = new Map(lists.map(l => [l.id, l.title]));
    const all = getAllTasks().map(x => {
      const m = getTaskMeta(x.id);
      const status = x.done ? 'done' : (m.status === 'doing' ? 'doing' : 'todo');
      return {
        ...x,
        status,
        priority: m.priority || '',
        listTitle: x.listTitle || listNameMap.get(x.listId) || '',
        tag: m.tag || ''
      };
    });
    if (['today', 'week7', 'done'].includes(UI.taskList)) UI.taskList = 'all';

    // Collect previously used tags for quick autocomplete suggestions
    const usedTags = [...new Set(all.map(x => x.tag).filter(Boolean))];

    // Summary stats across all tasks (Image 2 subtitle style)
    const openAll = all.filter(x => !x.done);
    const lateAll = openAll.filter(x => x.due && x.due < t);
    const todayAll = openAll.filter(x => x.due === t);

    // Scope by selected Task Type (Google Tasks list)
    const listScoped = UI.taskList === 'all' ? all : all.filter(x => x.listId === UI.taskList);
    const openScoped = listScoped.filter(x => !x.done);
    const doneScoped = listScoped.filter(x => x.done);

    const cntAll = listScoped.length;
    const cntToday = openScoped.filter(x => x.due && x.due <= t).length;
    const cntWeek7 = openScoped.filter(x => x.due && x.due <= w7).length;
    const cntDone = doneScoped.length;
    const cntLate = openScoped.filter(x => x.due && x.due < t).length;

    // Apply time filter (default = 'all')
    let rows = listScoped;
    if (UI.taskLateOnly) {
      rows = openScoped.filter(x => x.due && x.due < t);
    } else if (UI.taskTime === 'today') {
      rows = openScoped.filter(x => x.due && x.due <= t);
    } else if (UI.taskTime === 'week7') {
      rows = openScoped.filter(x => x.due && x.due <= w7);
    } else if (UI.taskTime === 'done') {
      rows = doneScoped;
    }

    // Apply priority filter
    if (UI.taskPrio !== 'all') rows = rows.filter(x => x.priority === UI.taskPrio);

    // Sort rows
    const prioRank = { high: 0, med: 1, low: 2, '': 3 };
    const statusRank = { doing: 0, todo: 1, done: 2 };
    rows = rows.slice().sort((a, b) => {
      if (UI.taskSort === 'status') {
        const d = statusRank[a.status] - statusRank[b.status];
        if (d) return d;
      } else if (UI.taskSort === 'prio') {
        const d = prioRank[a.priority] - prioRank[b.priority];
        if (d) return d;
      } else if (UI.taskSort === 'title') {
        return a.text.localeCompare(b.text, 'zh-Hant');
      }
      if (a.done !== b.done) return a.done ? 1 : -1;
      const ad = a.due || '9999-99-99', bd = b.due || '9999-99-99';
      if (ad !== bd) return ad.localeCompare(bd);
      return prioRank[a.priority] - prioRank[b.priority];
    });

    const prioLabel = { high: '高', med: '中', low: '低', '': '' };
    const defaultNewListId = UI.taskList !== 'all' ? UI.taskList : (G.connected ? G.defaultListId : (lists[0]?.id || ''));

    const tableHtml = `
      <datalist id="ntTagDatalist">
        ${usedTags.map(tg => `<option value="${esc(tg)}"></option>`).join('')}
      </datalist>
      <div class="nt-sheet-wrap">
        <div class="nt-sheet-scroll">
          <table class="nt-sheet">
            <colgroup>
              <col style="width:104px">
              <col style="width:24%">
              <col style="width:152px">
              <col style="width:86px">
              <col style="width:124px">
              <col style="width:120px">
              <col>
            </colgroup>
            <thead>
              <tr>
                <th>狀態</th>
                <th>任務名稱</th>
                <th>到期日</th>
                <th>優先順序</th>
                <th>任務類型</th>
                <th>選取</th>
                <th>說明</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(x => {
                const cdHtml = !x.done && x.dl
                  ? `<span class="tk-cdn ${cdLevel(x.dl - Date.now())}" data-dl="${x.dl}">${fmtMsLeft(x.dl - Date.now())}</span>`
                  : '';
                const lid = esc(x.listId || '');
                const tid = esc(x.id);
                return `
                  <tr class="${x.done ? 'is-done' : ''}" data-tkrow="${tid}">
                    <td>
                      <select class="nt-st-sel ${x.status}" data-tkfield="status" data-id="${tid}" data-lid="${lid}">
                        <option value="todo" ${x.status === 'todo' ? 'selected' : ''}>● 未開始</option>
                        <option value="doing" ${x.status === 'doing' ? 'selected' : ''}>● 進行中</option>
                        <option value="done" ${x.status === 'done' ? 'selected' : ''}>● 已完成</option>
                      </select>
                    </td>
                    <td>
                      <div class="nt-title-wrap">
                        <input class="nt-cell-in nt-title-in" value="${esc(x.text)}" data-tkfield="title" data-id="${tid}" data-lid="${lid}" placeholder="任務名稱…">
                        <span class="nt-row-acts">
                          ${!x.done ? `<button type="button" class="nt-ic-btn" data-act="focusTask" data-id="${esc(x.text)}" title="用番茄鐘專注">${ic('clock', 'ic-sm')}</button>` : ''}
                          <button type="button" class="nt-ic-btn del" data-act="delTask" data-id="${tid}" data-lid="${lid}" title="刪除任務">${ic('trash', 'ic-sm')}</button>
                        </span>
                      </div>
                    </td>
                    <td>
                      <div class="nt-due-cell">
                        ${dateBoxHtml({ value: x.due, ghost: true, placeholder: 'YYYY/MM/DD', attrs: `data-tkfield="due" data-id="${tid}" data-lid="${lid}"` })}
                        ${cdHtml}
                      </div>
                    </td>
                    <td>
                      <select class="nt-pill-sel ${x.priority ? 'p-' + x.priority : ''}" data-tkfield="priority" data-id="${tid}" data-lid="${lid}">
                        <option value="" ${!x.priority ? 'selected' : ''}>—</option>
                        <option value="high" ${x.priority === 'high' ? 'selected' : ''}>高</option>
                        <option value="med" ${x.priority === 'med' ? 'selected' : ''}>中</option>
                        <option value="low" ${x.priority === 'low' ? 'selected' : ''}>低</option>
                      </select>
                    </td>
                    <td>
                      <select class="nt-pill-sel ${taskTypeColorClass(x.listId || x.listTitle)}" data-tkfield="listId" data-id="${tid}" data-lid="${lid}">
                        ${!x.listId ? '<option value="" selected>—</option>' : ''}
                        ${lists.map(l => `<option value="${esc(l.id)}" ${x.listId === l.id ? 'selected' : ''}>${esc(l.title)}</option>`).join('')}
                        <option value="__new__">＋ 自訂類型…</option>
                      </select>
                    </td>
                    <td>
                      <input class="nt-tag-in${x.tag ? ' has-val' : ''}" list="ntTagDatalist" value="${esc(x.tag)}" data-tkfield="tag" data-id="${tid}" data-lid="${lid}" placeholder="選填標籤…">
                    </td>
                    <td>
                      <input class="nt-cell-in" value="${esc(x.notes || '')}" data-tkfield="notes" data-id="${tid}" data-lid="${lid}" placeholder="選填說明…">
                    </td>
                  </tr>
                `;
              }).join('') || `<tr><td colspan="7" class="dim sm" style="padding:24px;text-align:center">目前沒有符合篩選條件的任務，直接在下方列輸入即可新增</td></tr>`}

              <!-- Notion 底部快速新增列（每格皆可選填） -->
              <tr class="nt-add-row" id="ntInlineAddRow">
                <td>
                  <select id="ntNewStatus" class="nt-st-sel todo">
                    <option value="todo">● 未開始</option>
                    <option value="doing">● 進行中</option>
                  </select>
                </td>
                <td>
                  <div class="nt-title-wrap">
                    <input id="ntNewTitle" class="nt-cell-in" placeholder="＋ 全新任務（Enter 新增）" autocomplete="off">
                    <button type="button" class="nt-ic-btn" data-act="tkAddInline" title="新增任務">${ic('plus', 'ic-sm')}</button>
                  </div>
                </td>
                <td>${dateBoxHtml({ id: 'ntNewDue', value: UI.taskTime === 'today' ? t : '', ghost: true, placeholder: 'YYYY/MM/DD' })}</td>
                <td>
                  <select id="ntNewPrio" class="nt-pill-sel">
                    <option value="">—</option>
                    <option value="high">高</option>
                    <option value="med">中</option>
                    <option value="low">低</option>
                  </select>
                </td>
                <td>
                  <select id="ntNewList" class="nt-pill-sel ${taskTypeColorClass(defaultNewListId)}" data-customopt="taskList">
                    ${lists.map(l => `<option value="${esc(l.id)}" ${defaultNewListId === l.id ? 'selected' : ''}>${esc(l.title)}</option>`).join('')}
                    <option value="__new__">＋ 自訂類型…</option>
                  </select>
                </td>
                <td><input id="ntNewTag" class="nt-tag-in" list="ntTagDatalist" placeholder="選填…"></td>
                <td><input id="ntNewNotes" class="nt-cell-in" placeholder="選填說明…"></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Image 2 Grouped List View
    const groups = [
      { key: 'late', label: '已逾期', items: rows.filter(x => !x.done && x.due && x.due < t) },
      { key: 'today', label: '今天', items: rows.filter(x => !x.done && x.due === t) },
      { key: 'tmr', label: '明天', items: rows.filter(x => !x.done && x.due === tmr) },
      { key: 'w7', label: '未來 7 天', items: rows.filter(x => !x.done && x.due && x.due > tmr && x.due <= w7) },
      { key: 'other', label: '稍後 / 無期限', items: rows.filter(x => !x.done && (!x.due || x.due > w7)) },
      { key: 'done', label: '已完成', items: rows.filter(x => x.done) }
    ].filter(g => g.items.length);

    const listHtml = `
      <div class="tk-grp-card">
        ${groups.map(g => `
          <div class="tk-grp-sec">
            <div class="tk-grp-head"><span>${g.label}</span><span class="num">${g.items.length}</span></div>
            ${g.items.map(x => {
              const cdHtml = !x.done && x.dl ? `<span class="tk-cdn ${cdLevel(x.dl - Date.now())}" data-dl="${x.dl}">${fmtMsLeft(x.dl - Date.now())}</span>` : '';
              return `
                <div class="tk-grp-row" style="${x.done ? 'opacity:.65' : ''}">
                  <button class="tt-sq-chk${x.done ? ' done' : ''}" data-act="todo" data-id="${esc(x.id)}" data-lid="${esc(x.listId || '')}" title="${x.done ? '取消完成' : '完成'}">${x.done ? ic('check', 'ic-sm') : ''}</button>
                  <div class="sp ell">
                    <div style="font-weight:700" class="ell${x.done ? ' done-txt' : ''}">${esc(x.text)}</div>
                    <div class="xs dim ell">
                      ${[x.listTitle, x.priority ? `優先：${prioLabel[x.priority]}` : '', x.tag, x.notes].filter(Boolean).map(esc).join(' · ')}
                    </div>
                  </div>
                  ${cdHtml}
                  ${x.due ? `<span class="xs num ${!x.done && x.due < t ? 'bad' : 'dim'}">${esc(fmtSlashDate(x.due))}</span>` : ''}
                  ${!x.done ? `<button class="btn-sec" style="height:26px;padding:0 8px" data-act="focusTask" data-id="${esc(x.text)}" title="用番茄鐘專注">${ic('clock', 'ic-sm')}</button>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        `).join('') || '<div class="dim sm" style="padding:28px;text-align:center">目前沒有符合條件的待辦任務</div>'}
      </div>
    `;

    return `
      <div class="page-head">
        <div>
          <h1>待辦任務</h1>
          <p>${lateAll.length ? `已逾期 ${lateAll.length} 項、` : ''}今日到期 ${todayAll.length} 項・共 ${openAll.length} 項進行中${G.connected ? '（已同步 Google Tasks 清單）' : ''}</p>
        </div>
        <div class="row">
          <button class="btn-sec" data-act="modal" data-id="tasklist">${ic('plus', 'ic-sm')}新增類型 / 清單</button>
          <button class="btn-pri" data-act="modal" data-id="task">${ic('plus', 'ic-sm')}新增任務</button>
        </div>
      </div>

      <!-- Image 2 風格頂部膠囊分類與篩選列（Google Tasks 清單已整合為任務類型） -->
      <div class="tk-top-bar">
        <div class="tk-view-seg">
          <button class="${UI.taskView === 'table' ? 'on' : ''}" data-act="taskView" data-id="table">表格</button>
          <button class="${UI.taskView === 'list' ? 'on' : ''}" data-act="taskView" data-id="list">清單</button>
        </div>

        <div class="tk-pill-bar" style="margin-bottom:0">
          <button class="tk-pill-chip${!UI.taskLateOnly && UI.taskTime === 'all' ? ' on' : ''}" data-act="taskTime" data-id="all">全部 <span class="num">${cntAll}</span></button>
          <button class="tk-pill-chip${!UI.taskLateOnly && UI.taskTime === 'today' ? ' on' : ''}" data-act="taskTime" data-id="today">今天 <span class="num">${cntToday}</span></button>
          <button class="tk-pill-chip${!UI.taskLateOnly && UI.taskTime === 'week7' ? ' on' : ''}" data-act="taskTime" data-id="week7">未來 7 天 <span class="num">${cntWeek7}</span></button>
          <button class="tk-pill-chip${!UI.taskLateOnly && UI.taskTime === 'done' ? ' on' : ''}" data-act="taskTime" data-id="done">已完成 <span class="num">${cntDone}</span></button>
        </div>

        <select class="tk-pill-sel" data-tkfilter="list" title="篩選任務類型（Google Tasks 清單）">
          <option value="all" ${UI.taskList === 'all' ? 'selected' : ''}>全部類型 (${lists.length})</option>
          ${lists.map(l => `<option value="${esc(l.id)}" ${UI.taskList === l.id ? 'selected' : ''}>${esc(l.title)}</option>`).join('')}
          <option value="__new__">＋ 自訂類型…</option>
        </select>

        <select class="tk-pill-sel" data-tkfilter="prio" title="篩選優先順序">
          <option value="all" ${UI.taskPrio === 'all' ? 'selected' : ''}>全部優先</option>
          <option value="high" ${UI.taskPrio === 'high' ? 'selected' : ''}>優先：高</option>
          <option value="med" ${UI.taskPrio === 'med' ? 'selected' : ''}>優先：中</option>
          <option value="low" ${UI.taskPrio === 'low' ? 'selected' : ''}>優先：低</option>
        </select>

        <select class="tk-pill-sel" data-tkfilter="sort" title="排序方式">
          <option value="due" ${UI.taskSort === 'due' ? 'selected' : ''}>依到期日</option>
          <option value="status" ${UI.taskSort === 'status' ? 'selected' : ''}>依狀態</option>
          <option value="prio" ${UI.taskSort === 'prio' ? 'selected' : ''}>依優先順序</option>
          <option value="title" ${UI.taskSort === 'title' ? 'selected' : ''}>依名稱</option>
        </select>

        <button class="tk-late-btn${UI.taskLateOnly ? ' on' : ''}" data-act="taskLate">僅看逾期${cntLate ? ` (${cntLate})` : ''}</button>
      </div>

      ${UI.taskView === 'list' ? listHtml : tableHtml}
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
    const groups = [...new Set([...getHabitGroups(), ...DB.habits.map(h => h.group).filter(Boolean)])];
    const activeHabits = DB.habits.filter(h => !h.archived);
    const selHabit = activeHabits.find(h => h.id === UI.habitSel) || activeHabits[0] || null;

    const groupsHtml = groups.map(grp => {
      const items = activeHabits.filter(h => (h.group || '其他') === grp);
      if (!items.length) return '';
      return `
        <div class="tt-group-head"><span>▾</span><span>${grp}</span><span class="num">${items.length}</span></div>
        ${items.map(h => {
          const totalD = habTotalDays(h);
          const streakD = habStreak(h);
          return `<div class="tt-hab-row${selHabit && selHabit.id === h.id ? ' sel' : ''}" data-act="habitSel" data-id="${h.id}" data-habctx="${h.id}" title="右鍵開啟選單（編輯 / 開始專注 / 存檔 / 刪除）">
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

    // Clean TickTick-style right detail panel (Edit opens dedicated modal matching TickTick screenshots)
    let detailHtml = '<div class="dim sm" style="padding:40px 10px;text-align:center">點選左側習慣檢視紀錄，右鍵可編輯或刪除</div>';
    if (selHabit) {
      const last28 = Array.from({ length: 28 }, (_, i) => addDays(t, -(27 - i)));
      const remSummary = selHabit.remMode === 'interval'
        ? `每 ${selHabit.remEveryMin || 30} 分鐘提醒（${selHabit.remStart || '09:00'}–${selHabit.remEnd || '22:00'}）`
        : selHabit.remMode === 'fixed' && selHabit.remTimes?.length
          ? `固定提醒 ${selHabit.remTimes.join('、')}`
          : '未設定提醒';
      const goalSummary = (selHabit.goalMode === 'amount' || selHabit.goal > 1)
        ? `每天 ${selHabit.goal} ${esc(selHabit.unit || '次')}（每次 +${selHabit.step || 1}）`
        : '當天完成打卡';
      detailHtml = `
        <div class="row" style="margin-bottom:14px">
          <span class="tt-hab-avatar" style="background:${selHabit.color}">${ic(selHabit.icon || 'check', 'ic-sm')}</span>
          <div class="sp ell">
            <div style="font-size:16px;font-weight:800" class="ell">${esc(selHabit.name)}</div>
            <div class="xs dim">${esc(selHabit.group || '其他')}・${goalSummary}</div>
          </div>
          <button class="btn-sec" style="height:28px;padding:0 10px;font-size:12px" data-act="editHabit" data-id="${selHabit.id}">編輯</button>
        </div>

        <div class="xs dim" style="padding:9px 11px;border-radius:10px;background:var(--panel-2);margin-bottom:14px">
          <div>提醒：${esc(remSummary)}</div>
          <div style="margin-top:4px">開始日期：${esc(selHabit.startDate || t)}・目標天數：${selHabit.targetDays && selHabit.targetDays !== 'forever' ? selHabit.targetDays + ' 天' : '永遠'}</div>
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
          <p>對習慣按右鍵可開啟選單（編輯 / 開始專注 / 存檔 / 刪除），點擊圓點快速打卡</p>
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
      const calColorMap = new Map(G.calendars.map(c => [c.id, c.color || '#60a5fa']));
      const dowHeaders = `<div class="sam-dow-row"><div></div>` + ['週日', '週一', '週二', '週三', '週四', '週五', '週六']
        .map((label, idx) => `<div class="sam-dow${idx === 0 ? ' sun' : idx === 6 ? ' sat' : ''}">${label}</div>`).join('') + `</div>`;
      let weeksHtml = '';
      for (let r = 0; r < rows; r++) {
        const rowStart = addDays(startGrid, r * 7);
        const weekDays = Array.from({ length: 7 }, (_, c) => addDays(rowStart, c));
        const wkStart = weekDays[0], wkEnd = weekDays[6];

        // 1. Collect multi-day & all-day events intersecting this week and assign aligned horizontal lanes
        const spanRaw = (G.connected ? G.events : [])
          .filter(ev => {
            const ed = ev.end_date || ev.date;
            const isSolid = !!ev.multi_day || ed > ev.date || !!ev.all_day;
            return isSolid && ev.date <= wkEnd && ed >= wkStart;
          })
          .map(ev => {
            const ed = ev.end_date || ev.date;
            const sCol = ev.date <= wkStart ? 0 : weekDays.indexOf(ev.date);
            const eCol = ed >= wkEnd ? 6 : weekDays.indexOf(ed);
            return {
              ev,
              sCol: Math.max(0, sCol),
              eCol: Math.min(6, eCol < 0 ? 6 : eCol),
              contL: ev.date < wkStart,
              contR: ed > wkEnd,
              color: calColorMap.get(ev.cal_id) || '#60a5fa'
            };
          })
          .sort((a, b) => a.sCol - b.sCol || (b.eCol - b.sCol) - (a.eCol - a.sCol));

        const laneEnds = [];
        const placedSpans = [];
        for (const item of spanRaw) {
          let lane = laneEnds.findIndex(endCol => endCol < item.sCol);
          if (lane === -1) { lane = laneEnds.length; laneEnds.push(item.eCol); }
          else laneEnds[lane] = item.eCol;
          if (lane < 4) placedSpans.push({ ...item, lane });
        }

        const bgCells = weekDays.map((ds, c) => {
          const dow = parseDate(ds).getDay();
          return `<button class="sam-day-bg${ds.startsWith(ym) ? '' : ' out'}${ds === t ? ' now' : ''}${ds === sel ? ' sel' : ''}" style="grid-column:${c + 2}" data-act="calSel" data-id="${ds}">
            <div class="sam-day-top num"><b class="${dow === 0 ? 'sun' : dow === 6 ? 'sat' : ''}">${+ds.slice(8, 10)}</b></div>
          </button>`;
        }).join('');

        const spanLayer = placedSpans.length ? `<div class="sam-span-layer" style="margin-top:26px">${placedSpans.map(sp => {
          const cls = `sam-span-bar${sp.contL ? ' cont-l' : ''}${sp.contR ? ' cont-r' : ''}`;
          return `<div class="${cls}" style="grid-column:${sp.sCol + 1} / ${sp.eCol + 2};grid-row:${sp.lane + 1};--c:${sp.color}" data-act="calSel" data-id="${weekDays[sp.sCol]}" title="${esc(sp.ev.title)}">${esc(sp.ev.title)}</div>`;
        }).join('')}</div>` : `<div style="grid-column:2/9;grid-row:2;height:26px;pointer-events:none"></div>`;

        const singleCells = weekDays.map((ds, c) => {
          const singles = getEventsForDate(ds).filter(e => !e.multi_day && !e.all_day);
          const vis = singles.slice(0, 3);
          const extra = singles.length - vis.length;
          return `<div class="sam-single-cell" style="grid-column:${c + 2}">
            ${vis.map(e => `<div class="sam-ev-chip single" style="--c:${e.color}" data-act="calSel" data-id="${ds}" title="${esc(e.start)} ${esc(e.title)}">${esc(e.title)}</div>`).join('')}
            ${extra > 0 ? `<div class="xs dim num" style="padding-left:4px">+${extra}</div>` : ''}
          </div>`;
        }).join('');

        weeksHtml += `<div class="sam-wk-row">
          <div class="sam-wk-num num">${isoWeekNumber(rowStart)}</div>
          ${bgCells}
          ${spanLayer}
          ${singleCells}
        </div>`;
      }
      centerHtml = `<section class="card" style="padding:12px"><div class="sam-month-table">${dowHeaders}${weeksHtml}</div></section>`;
    } else if (UI.calMode === 'week') {
      // Scrollable Hourly Week View (06:00 - 23:00)
      const sun = addDays(sel, -parseDate(sel).getDay());
      const days = Array.from({ length: 7 }, (_, i) => addDays(sun, i));
      const hours = Array.from({ length: 18 }, (_, i) => i + 6);
      centerHtml = `
        <div class="sam-week-scroll-wrap">
          <div class="week-timeline">
            <div class="wt-head">時間</div>
            ${days.map(ds => {
              const dow = parseDate(ds).getDay();
              return `<div class="wt-head${ds === t ? ' now' : ''}" data-act="calSel" data-id="${ds}" style="cursor:pointer">週${WD[dow]} ${+ds.slice(8, 10)}</div>`;
            }).join('')}
            ${hours.map(hr => {
              const hh = pad(hr);
              return `<div class="wt-hour num">${hh}:00</div>` + days.map(ds => {
                const hit = getEventsForDate(ds).filter(e => e.start.startsWith(hh + ':'));
                return `<div class="wt-slot">${hit.map(e => `<div class="wt-ev" style="--c:${e.color};top:2px;min-height:36px" title="${esc(e.start)} ${esc(e.title)}">${esc(e.start)} ${esc(e.title)}</div>`).join('')}</div>`;
              }).join('');
            }).join('')}
          </div>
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
          <p>三星日曆三欄桌面版・左側勾選 Google 日曆分類，右側檢視當日行程</p>
        </div>
        <div class="row">
          <button class="btn-sec${UI.calFilterOpen ? ' on' : ''}" data-act="toggleCalFilter">${UI.calFilterOpen ? '收合日曆篩選' : '展開日曆篩選'}</button>
          <button class="btn-sec" data-act="calMon" data-id="-1">${ic('left', 'ic-sm')}</button>
          <button class="btn-sec" data-act="calMon" data-id="0">今天</button>
          <button class="btn-sec" data-act="calMon" data-id="1">${ic('right', 'ic-sm')}</button>
        </div>
      </div>

      <div class="sam-cal-layout${UI.calFilterOpen ? '' : ' no-filter'}">
        ${UI.calFilterOpen ? `
        <!-- 左欄：三星日曆風格檢視切換 + Google 多日曆勾選清單 -->
        <aside class="card" style="padding:12px">
          <div class="tt-list-nav" style="margin-bottom:10px">
            <button class="tt-list-item${UI.calMode === 'month' ? ' on' : ''}" data-act="calMode" data-id="month">${ic('cal', 'ic-sm')}<span>月</span></button>
            <button class="tt-list-item${UI.calMode === 'week' ? ' on' : ''}" data-act="calMode" data-id="week">${ic('habits', 'ic-sm')}<span>週</span></button>
            <button class="tt-list-item${UI.calMode === 'day' ? ' on' : ''}" data-act="calMode" data-id="day">${ic('today', 'ic-sm')}<span>日</span></button>
          </div>
          <div class="tt-list-sec" style="border-top:1px solid var(--line);padding-top:10px">Google 日曆（${G.calendars.length}）</div>
          ${G.connected && G.calendars.length ? G.calendars.map(c => {
            const on = selectedCalIds ? selectedCalIds.includes(c.id) : c.primary;
            return `<button class="sam-cal-check" data-act="toggleGCal" data-id="${esc(c.id)}">
              <span class="sam-chk-dot${on ? ' on' : ''}" style="--c:${c.color || '#60a5fa'}">${on ? ic('check', 'ic-sm') : ''}</span>
              <span class="ell">${esc(c.name)}</span>
            </button>`;
          }).join('') : '<div class="xs dim" style="padding:8px">尚未連接 Google 帳號，請於動態島設定登入以勾選日曆分類</div>'}
        </aside>` : ''}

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

  /* ---------- View: Countdown (倒數日 & 紀念日) ---------- */
  function countdownTargetMs(item) {
    const tm = item.time && /^\d{1,2}:\d{2}$/.test(item.time) ? item.time : '00:00';
    const [h, m] = tm.split(':').map(Number);
    const dt = parseDate(item.date || todayStr());
    dt.setHours(h || 0, m || 0, 0, 0);
    return dt.getTime();
  }
  function countdownDayDiff(dateStr) {
    const a = parseDate(todayStr()).getTime();
    const b = parseDate(dateStr || todayStr()).getTime();
    return Math.round((b - a) / 864e5);
  }
  function countdownProgress(item) {
    if (!item.startDate || !item.date) return null;
    const s = parseDate(item.startDate).getTime();
    const e = parseDate(item.date).getTime();
    const now = parseDate(todayStr()).getTime();
    if (e <= s) return null;
    const pct = Math.max(0, Math.min(100, Math.round(((now - s) / (e - s)) * 100)));
    return pct;
  }

  function viewCountdown() {
    const now = Date.now();
    const cats = [...new Set([...getCountdownCats(), ...DB.countdowns.map(x => x.cat).filter(Boolean)])];
    const items = DB.countdowns.map(x => {
      const days = countdownDayDiff(x.date);
      const tgtMs = countdownTargetMs(x);
      const wd = WD[parseDate(x.date || todayStr()).getDay()];
      return { ...x, days, tgtMs, wd, prog: countdownProgress(x) };
    });

    const upcoming = items.filter(x => x.days >= 0);
    const past = items.filter(x => x.days < 0);

    // Hero featured countdown: pinned first, else nearest upcoming, else most recent past
    const featured =
      items.find(x => x.pinned) ||
      upcoming.slice().sort((a, b) => a.days - b.days)[0] ||
      past.slice().sort((a, b) => b.days - a.days)[0] ||
      null;

    // Filter list
    let list = items;
    if (UI.cdFilter === 'upcoming') list = upcoming;
    else if (UI.cdFilter === 'past') list = past;
    if (UI.cdCat !== 'all') list = list.filter(x => x.cat === UI.cdCat);

    // Sort: pinned first, then upcoming (nearest first), then past (most recent first)
    list = list.slice().sort((a, b) => {
      if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
      const aUp = a.days >= 0, bUp = b.days >= 0;
      if (aUp !== bUp) return aUp ? -1 : 1;
      if (aUp) return a.days - b.days;
      return b.days - a.days;
    });

    const heroHtml = featured ? (() => {
      const col = featured.color || 'var(--accent)';
      const dirLabel = featured.days === 0 ? '就是今天！' : featured.days > 0 ? '距離目標還有' : '距離那天已過';
      const absD = Math.abs(featured.days);
      return `
        <section class="cd-hero" style="--c:${col}">
          <div>
            <div class="row" style="gap:8px">
              ${featured.pinned ? `<span class="cd-cat-pill">📌 釘選倒數</span>` : ''}
              <span class="cd-cat-pill">${esc(featured.cat || '其他')}</span>
              <span class="xs dim">${dirLabel}</span>
            </div>
            <div class="cd-hero-title">${esc(featured.title)}</div>
            <div class="sm dim num">目標日期：${esc(fmtSlashDate(featured.date))}（週${featured.wd}）${featured.time ? ' ' + esc(featured.time) : ''}</div>
            ${featured.note ? `<div class="sm dim" style="margin-top:6px">${esc(featured.note)}</div>` : ''}
            ${featured.prog !== null ? `
              <div style="margin-top:12px;max-width:420px">
                <div class="row xs dim" style="margin-bottom:4px"><span>起始 ${esc(fmtSlashDate(featured.startDate))}</span><span class="sp"></span><span class="num">${featured.prog}%</span></div>
                <div class="cd-prog"><i style="width:${featured.prog}%"></i></div>
              </div>
            ` : ''}
          </div>
          <div class="cd-hero-right">
            <div class="cd-hero-days num">${featured.days === 0 ? 'TODAY' : `${absD}<small>天</small>`}</div>
            <div class="cd-live-pill" data-cdtarget="${featured.tgtMs}">${fmtCdLive(featured.tgtMs - now)}</div>
            <div class="row" style="margin-top:4px">
              <button class="btn-sec" style="height:28px;padding:0 10px;font-size:12px" data-act="cdEdit" data-id="${esc(featured.id)}">編輯</button>
            </div>
          </div>
        </section>
      `;
    })() : '';

    return `
      <div class="page-head">
        <div>
          <h1>倒數日</h1>
          <p>${upcoming.length} 個即將到來・${past.length} 個紀念日／已過日期</p>
        </div>
        <button class="btn-pri" data-act="modal" data-id="countdown">${ic('plus', 'ic-sm')}新增倒數日</button>
      </div>

      ${heroHtml}

      <div class="tk-top-bar">
        <div class="tk-pill-bar" style="margin-bottom:0">
          <button class="tk-pill-chip${UI.cdFilter === 'all' ? ' on' : ''}" data-act="cdFilter" data-id="all">全部 <span class="num">${items.length}</span></button>
          <button class="tk-pill-chip${UI.cdFilter === 'upcoming' ? ' on' : ''}" data-act="cdFilter" data-id="upcoming">即將到來 <span class="num">${upcoming.length}</span></button>
          <button class="tk-pill-chip${UI.cdFilter === 'past' ? ' on' : ''}" data-act="cdFilter" data-id="past">紀念日 / 已過 <span class="num">${past.length}</span></button>
        </div>
        <select class="tk-pill-sel" id="cdCatFilter" title="篩選分類">
          <option value="all" ${UI.cdCat === 'all' ? 'selected' : ''}>全部分類 (${cats.length})</option>
          ${cats.map(c => `<option value="${esc(c)}" ${UI.cdCat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          <option value="__new__">＋ 自訂分類…</option>
        </select>
      </div>

      ${list.length ? `
        <div class="cd-grid">
          ${list.map(x => {
            const col = x.color || '#7c6df7';
            const absD = Math.abs(x.days);
            const dirTag = x.days === 0
              ? '<span class="cd-dir-tag today">就是今天</span>'
              : x.days > 0
                ? '<span class="cd-dir-tag">倒數</span>'
                : '<span class="cd-dir-tag">已經過</span>';
            return `
              <article class="cd-card${x.pinned ? ' pinned' : ''}" style="--c:${col}">
                <div class="row">
                  <span class="cd-cat-pill">${esc(x.cat || '其他')}</span>
                  <span class="sp"></span>
                  <span class="cd-card-acts">
                    <button class="nt-ic-btn cd-pin-btn${x.pinned ? ' on' : ''}" data-act="cdPin" data-id="${esc(x.id)}" title="${x.pinned ? '取消釘選' : '釘選到精選卡片'}">${ic('pin', 'ic-sm')}</button>
                    <button class="nt-ic-btn" data-act="cdEdit" data-id="${esc(x.id)}" title="編輯">${ic('pen', 'ic-sm')}</button>
                    <button class="nt-ic-btn del" data-act="cdDel" data-id="${esc(x.id)}" title="刪除">${ic('trash', 'ic-sm')}</button>
                  </span>
                </div>
                <div style="font-size:16px;font-weight:800" class="ell">${esc(x.title)}</div>
                <div class="cd-days-row">
                  <span class="cd-days-num num">${x.days === 0 ? '0' : absD}</span>
                  <span class="sm dim" style="font-weight:700">天</span>
                  ${dirTag}
                </div>
                <div class="xs dim num">${esc(fmtSlashDate(x.date))}（週${x.wd}）${x.time ? ' ' + esc(x.time) : ''}</div>
                <div class="cd-live-pill" style="align-self:flex-start;font-size:11px;padding:3px 8px" data-cdtarget="${x.tgtMs}">${fmtCdLive(x.tgtMs - now)}</div>
                ${x.prog !== null ? `
                  <div>
                    <div class="row xs dim" style="margin-bottom:3px"><span>進度</span><span class="sp"></span><span class="num">${x.prog}%</span></div>
                    <div class="cd-prog"><i style="width:${x.prog}%"></i></div>
                  </div>
                ` : ''}
                ${x.note ? `<div class="xs dim ell">${esc(x.note)}</div>` : ''}
              </article>
            `;
          }).join('')}
        </div>
      ` : `
        <section class="card" style="padding:46px 20px;text-align:center">
          <div style="font-size:16px;font-weight:700;margin-bottom:6px">還沒有任何倒數日</div>
          <div class="sm dim" style="margin-bottom:16px">記錄重要考試、出國旅行、生日或紀念日，系統會即時顯示剩餘天數與毫秒倒數</div>
          <button class="btn-pri" data-act="modal" data-id="countdown">${ic('plus', 'ic-sm')}建立第一個倒數日</button>
        </section>
      `}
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

  /* ---------- View 5: Spreadsheet-First Finance + Auto Multi-Chart Dashboard ---------- */
  function viewMoney() {
    const t = todayStr();
    const ym = UI.moneyMonth || t.slice(0, 7);
    const cats = Object.keys(DB.budgets);
    const mTypes = getMoneyTypes();
    const mPays = getMoneyPays();
    const monthRows = DB.expenses.filter(x => x.date.startsWith(ym));
    const expenseRows = monthRows.filter(x => (x.type || 'expense') !== 'income');
    const incomeRows = monthRows.filter(x => x.type === 'income');
    const monthOut = expenseRows.reduce((s, x) => s + x.amt, 0);
    const monthIn = incomeRows.reduce((s, x) => s + x.amt, 0);
    const net = monthIn - monthOut;
    const totalBudget = Object.values(DB.budgets).reduce((s, b) => s + b.limit, 0);
    const budgetRem = totalBudget - monthOut;

    const headHtml = `
      <div class="page-head">
        <div>
          <h1>記帳與預算</h1>
          <p>先在試算表直接輸入收支，系統會自動讀取資料生成多張視覺化圖表</p>
        </div>
        <div class="row">
          <div class="seg">
            <button class="${UI.moneyTab === 'sheet' ? 'on' : ''}" data-act="moneyTab" data-id="sheet">記帳試算表</button>
            <button class="${UI.moneyTab === 'charts' ? 'on' : ''}" data-act="moneyTab" data-id="charts">圖表分析（6 組）</button>
          </div>
          <input type="month" id="moneyMonthPick" class="btn-sec" value="${ym}" style="height:36px">
          <button class="btn-sec" data-act="modal" data-id="category">${ic('plus', 'ic-sm')}新增分類</button>
        </div>
      </div>
    `;

    // ---- Tab 1 (Default): Notion-Style Spreadsheet Table ----
    if (UI.moneyTab === 'sheet') {
      const q = (UI.moneyQuery || '').trim().toLowerCase();
      const visibleRows = monthRows
        .filter(x => (!UI.moneyCat || x.cat === UI.moneyCat) && (!q || `${x.note} ${x.cat} ${x.pay || ''} ${x.memo || ''}`.toLowerCase().includes(q)))
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date));

      return `
        ${headHtml}
        <div class="sheet-summary">
          <div class="sheet-stat"><div class="xs dim">本月支出</div><div class="v num">${moneyFmt(monthOut)}</div></div>
          <div class="sheet-stat"><div class="xs dim">本月收入</div><div class="v num good">${moneyFmt(monthIn)}</div></div>
          <div class="sheet-stat"><div class="xs dim">本月結餘</div><div class="v num ${net < 0 ? 'bad' : 'good'}">${net < 0 ? '-' : ''}${moneyFmt(Math.abs(net))}</div></div>
          <div class="sheet-stat"><div class="xs dim">預算剩餘</div><div class="v num ${budgetRem < 0 ? 'bad' : ''}">${budgetRem < 0 ? '-' : ''}${moneyFmt(Math.abs(budgetRem))}</div></div>
        </div>

        <div class="row" style="margin-bottom:10px;flex-wrap:wrap">
          <input id="moneySearchIn" class="sheet-in" style="max-width:240px" value="${esc(UI.moneyQuery)}" placeholder="搜尋項目、分類或備註…">
          <select id="moneyCatFilter" class="btn-sec">
            <option value="">全部分類（${monthRows.length} 筆）</option>
            ${cats.map(c => `<option value="${esc(c)}" ${UI.moneyCat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            <option value="__new__">＋ 自訂分類…</option>
          </select>
          <span class="sp"></span>
          <button class="btn-sec" data-act="exportMonthJson">匯出 ${ym}.json</button>
          <button class="btn-pri sm" data-act="moneyTab" data-id="charts">前往圖表分析 →</button>
        </div>

        <form id="sheetAddForm" class="sheet-wrap">
          <table class="sheet-table">
            <thead>
              <tr>
                <th style="width:128px">日期</th>
                <th style="width:94px">類型</th>
                <th>項目名稱</th>
                <th style="width:124px">分類</th>
                <th style="width:118px">付款方式</th>
                <th style="width:105px">金額</th>
                <th style="width:150px">備註</th>
                <th style="width:60px"></th>
              </tr>
            </thead>
            <tbody>
              <tr class="sheet-add-row">
                <td>${dateBoxHtml({ name: 'date', value: t })}</td>
                <td>
                  <select class="sheet-in" name="type" data-customopt="moneyType">
                    ${mTypes.map(mt => `<option value="${esc(mt.id)}">${esc(mt.label)}</option>`).join('')}
                    <option value="__new__">＋ 自訂類型…</option>
                  </select>
                </td>
                <td><input class="sheet-in" name="note" required placeholder="輸入項目後按 Enter…" autocomplete="off"></td>
                <td>
                  <select class="sheet-in" name="cat" data-customopt="moneyCat">
                    ${cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
                    <option value="__new__">＋ 自訂分類…</option>
                  </select>
                </td>
                <td>
                  <select class="sheet-in" name="pay" data-customopt="moneyPay">
                    ${mPays.map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('')}
                    <option value="__new__">＋ 自訂付款方式…</option>
                  </select>
                </td>
                <td><input class="sheet-in num" name="amt" type="number" min="1" required placeholder="0"></td>
                <td><input class="sheet-in" name="memo" placeholder="選填"></td>
                <td><button type="submit" class="btn-pri sm" style="width:100%">＋</button></td>
              </tr>
              ${visibleRows.map(x => {
                const mtObj = findMoneyType(x.type || 'expense');
                const isInc = mtObj.id === 'income';
                const col = DB.budgets[x.cat]?.color || '#94a3b8';
                return `<tr>
                  <td class="num xs dim">${esc(fmtSlashDate(x.date))}</td>
                  <td>
                    <select class="sheet-in" style="height:26px;font-size:12px;color:${mtObj.color};font-weight:700" data-edittype="${x.id}">
                      ${mTypes.map(mt => `<option value="${esc(mt.id)}" ${mtObj.id === mt.id ? 'selected' : ''}>${esc(mt.label)}</option>`).join('')}
                      <option value="__new__">＋ 自訂類型…</option>
                    </select>
                  </td>
                  <td style="font-weight:600">${esc(x.note)}</td>
                  <td>
                    <select class="sheet-in" style="height:26px;font-size:12px" data-editcat="${x.id}">
                      ${cats.map(c => `<option value="${esc(c)}" ${x.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
                      <option value="__new__">＋ 自訂分類…</option>
                    </select>
                  </td>
                  <td>
                    <select class="sheet-in" style="height:26px;font-size:12px" data-editpay="${x.id}">
                      ${mPays.map(p => `<option value="${esc(p)}" ${(x.pay || '現金') === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
                      <option value="__new__">＋ 自訂付款方式…</option>
                    </select>
                  </td>
                  <td class="num" style="font-weight:800;color:${isInc ? 'var(--good)' : col}">${isInc ? '+' : '-'}${moneyFmt(x.amt)}</td>
                  <td class="xs dim ell">${esc(x.memo || '')}</td>
                  <td><button type="button" class="btn-sec" style="height:26px;padding:0 8px" data-act="delExp" data-id="${x.id}" title="刪除">${ic('trash', 'ic-sm')}</button></td>
                </tr>`;
              }).join('') || `<tr><td colspan="8" style="text-align:center;padding:28px" class="dim sm">這個月還沒有記帳資料，直接在上方第一列輸入即可開始！</td></tr>`}
            </tbody>
          </table>
        </form>
      `;
    }

    // ---- Tab 2: Auto-Generated Multi-Chart Dashboard (6 Visual Charts) ----
    const sf = safeToSpendInfo();
    const dim = daysInMonth(ym);
    const days = Array.from({ length: dim }, (_, i) => `${ym}-${pad(i + 1)}`);
    const dayExpense = d => DB.expenses.filter(x => x.date === d && (x.type || 'expense') !== 'income').reduce((s, x) => s + x.amt, 0);
    const maxDay = Math.max(1, ...days.map(dayExpense));
    const selDay = UI.moneyDay.startsWith(ym) ? UI.moneyDay : t;

    // 1. Donut Chart by Category
    const catEntries = Object.entries(DB.budgets).map(([cat, cfg]) => ({
      cat, color: cfg.color, limit: cfg.limit,
      amt: expenseRows.filter(x => x.cat === cat).reduce((s, x) => s + x.amt, 0)
    }));
    const totalOutSafe = Math.max(1, monthOut);
    const C = 2 * Math.PI * 58;
    let acc = 0;
    const donutSvg = `<svg class="donut-svg" viewBox="0 0 156 156">
      <circle cx="78" cy="78" r="58" fill="none" stroke="var(--panel-2)" stroke-width="18"/>
      ${catEntries.map(x => {
        const len = (x.amt / totalOutSafe) * C;
        const dashOffset = -acc;
        acc += len;
        return len > 0.5 ? `<circle cx="78" cy="78" r="58" fill="none" stroke="${x.color}" stroke-width="18" stroke-dasharray="${len} ${C}" stroke-dashoffset="${dashOffset}" transform="rotate(-90 78 78)"/>` : '';
      }).join('')}
      <text x="78" y="74" text-anchor="middle" fill="var(--dim)" font-size="11">${ym} 支出</text>
      <text x="78" y="94" text-anchor="middle" fill="var(--ink)" font-size="17" font-weight="800">${moneyFmt(monthOut)}</text>
    </svg>`;

    // 2. 6-Month Income vs Expense Comparison
    const last6 = Array.from({ length: 6 }, (_, i) => {
      const dt = parseDate(ym + '-01');
      dt.setMonth(dt.getMonth() - (5 - i));
      const mKey = ymd(dt).slice(0, 7);
      const outV = DB.expenses.filter(x => x.date.startsWith(mKey) && (x.type || 'expense') !== 'income').reduce((s, x) => s + x.amt, 0);
      const inV = DB.expenses.filter(x => x.date.startsWith(mKey) && x.type === 'income').reduce((s, x) => s + x.amt, 0);
      return { mKey, label: `${+mKey.slice(5, 7)}月`, outV, inV };
    });
    const max6 = Math.max(1, ...last6.flatMap(x => [x.outV, x.inV]));

    // 3. Payment Method Breakdown
    const payStats = mPays.map(p => ({
      name: p,
      amt: expenseRows.filter(x => (x.pay || '現金') === p).reduce((s, x) => s + x.amt, 0)
    })).filter(x => x.amt > 0);

    return `
      ${headHtml}
      <div class="grid g-3" style="margin-bottom:14px">
        <section class="card kpi-card hero-grad">
          <div class="xs dim">Safe to Spend（今日可花額度）</div>
          <div class="kpi-val num" style="margin:6px 0">${sf.safeToday < 0 ? '-' : ''}${moneyFmt(Math.abs(sf.safeToday))}</div>
          <div class="xs dim num">本月預算 ${moneyFmt(totalBudget)}・已用 ${Math.round((monthOut / Math.max(1, totalBudget)) * 100)}%</div>
        </section>
        <section class="card kpi-card">
          <div class="xs dim">${ym} 支出 vs 收入</div>
          <div class="kpi-val num" style="margin:6px 0">${moneyFmt(monthOut)}</div>
          <div class="xs good num">收入 ${moneyFmt(monthIn)} ・ 結餘 ${net >= 0 ? '+' : '-'}${moneyFmt(Math.abs(net))}</div>
        </section>
        <section class="card kpi-card">
          <div class="xs dim">付款方式分佈</div>
          <div class="grid" style="gap:6px;margin-top:8px">
            ${payStats.slice(0, 3).map(p => `<div class="row xs"><span>${p.name}</span><span class="sp"></span><b class="num">${moneyFmt(p.amt)}</b></div>`).join('') || '<div class="xs dim">尚無支出資料</div>'}
          </div>
        </section>
      </div>

      <div class="grid g-2" style="margin-bottom:14px">
        <section class="card">
          <div class="card-head"><h2>1. 分類支出佔比（甜甜圈圖）</h2></div>
          <div class="donut-wrap">
            ${donutSvg}
            <div class="donut-legend">
              ${catEntries.filter(x => x.amt > 0).map(x => `<div class="leg-btn">
                <span class="leg-dot" style="background:${x.color}"></span>
                <span class="sp">${x.cat}</span>
                <span class="xs dim num">${Math.round((x.amt / totalOutSafe) * 100)}%</span>
                <b class="num">${moneyFmt(x.amt)}</b>
              </div>`).join('') || '<div class="xs dim">在試算表輸入支出後自動生成</div>'}
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-head"><h2>2. 近 6 個月收支對比</h2><span class="xs dim">綠＝收入 / 橘＝支出</span></div>
          <div class="bars-chart" style="gap:14px;padding:8px 8px 0">
            ${last6.map(m => `
              <div style="flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px">
                <div style="display:flex;align-items:flex-end;gap:4px;height:100%;width:100%;justify-content:center">
                  <span style="width:14px;border-radius:4px 4px 0 0;background:var(--good);height:${Math.max(3, (m.inV / max6) * 100)}%" title="${m.mKey} 收入 ${moneyFmt(m.inV)}"></span>
                  <span style="width:14px;border-radius:4px 4px 0 0;background:#fb923c;height:${Math.max(3, (m.outV / max6) * 100)}%" title="${m.mKey} 支出 ${moneyFmt(m.outV)}"></span>
                </div>
              </div>
            `).join('')}
          </div>
          <div class="row xs dim num" style="margin-top:6px;justify-content:space-around">${last6.map(m => `<span>${m.label}</span>`).join('')}</div>
        </section>
      </div>

      <div class="grid g-2" style="margin-bottom:14px">
        <section class="card">
          <div class="card-head">
            <h2>3. 每日花費長條圖</h2>
            <span class="xs dim num">${md(selDay)}：${moneyFmt(dayExpense(selDay))}</span>
          </div>
          <div class="bars-chart">
            ${days.map(ds => `<button class="${ds === selDay ? 'on' : ''}${ds > t ? ' fut' : ''}" data-act="moneyDay" data-id="${ds}" ${ds > t ? 'disabled' : ''} title="${md(ds)} ${moneyFmt(dayExpense(ds))}"><i style="height:${ds > t ? 3 : Math.max(4, (dayExpense(ds) / maxDay) * 100)}%"></i></button>`).join('')}
          </div>
          <div class="row xs dim num" style="margin-top:6px"><span>1 日</span><span class="sp"></span><span>${Math.ceil(dim / 2)} 日</span><span class="sp"></span><span>${dim} 日</span></div>
        </section>

        <section class="card">
          <div class="card-head"><h2>4. 分類預算進度</h2></div>
          <div class="grid" style="gap:9px;max-height:200px;overflow-y:auto">
            ${catEntries.map(x => {
              const over = x.amt > x.limit;
              return `<div>
                <div class="row xs" style="margin-bottom:3px"><b>${x.cat}</b><span class="sp"></span><span class="num ${over ? 'bad' : 'dim'}">${moneyFmt(x.amt)} / ${moneyFmt(x.limit)}</span></div>
                <div class="bar" style="--c:${over ? 'var(--bad)' : x.color}"><i style="width:${Math.min(100, (x.amt / Math.max(1, x.limit)) * 100)}%"></i></div>
              </div>`;
            }).join('')}
          </div>
        </section>
      </div>

      <div class="grid g-2">
        <section class="card">
          <div class="card-head">
            <h2>5. 固定帳單</h2>
            <button class="btn-sec" style="height:26px;font-size:11.5px" data-act="modal" data-id="bill">${ic('plus', 'ic-sm')}新增帳單</button>
          </div>
          <ul>
            ${DB.bills.map(b => `<li class="list-row">
              <button class="chk-btn${b.paid ? ' done' : ''}" data-act="bill" data-id="${b.id}">${b.paid ? ic('check', 'ic-sm') : ''}</button>
              <div class="sp"><div class="${b.paid ? 'done-txt' : ''}" style="font-weight:600">${esc(b.name)}</div><div class="xs dim">每月 ${b.dueDay} 日</div></div>
              <b class="num">${moneyFmt(b.amt)}</b>
              <button class="btn-sec" style="height:26px;padding:0 7px" data-act="delBill" data-id="${b.id}" title="刪除">${ic('trash', 'ic-sm')}</button>
            </li>`).join('') || '<li class="dim sm">尚未新增固定帳單</li>'}
          </ul>
        </section>

        <section class="card">
          <div class="card-head">
            <h2>6. 存錢目標加速模擬</h2>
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
          ` : '<div class="dim sm">尚未新增存錢目標</div>'}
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

  /* ---------- View 7: Unified Grouped Settings Center ---------- */
  function viewSettings() {
    const isSet = Object.assign({
      size: '100', style: 'classic', open: 'hover', glass: false,
      autoMinimize: true, minimizeSec: 10, autoHideFullscreen: true, screen: 'primary',
      focusMin: 25, shortMin: 5, longMin: 15, sound: true
    }, jget('fi_set', {}));

    let body = '';
    if (UI.setTab === 'dash') {
      body = `
        <section class="card">
          <div class="card-head"><h2>儀表板外觀與版面</h2></div>
          <div class="set-row">
            <div><div style="font-weight:600">深色 ／ 淺色模式</div><div class="xs dim">切換主視窗明暗風格</div></div>
            <div class="seg">
              <button class="${DB.theme !== 'light' ? 'on' : ''}" data-act="setTheme" data-id="dark">深色</button>
              <button class="${DB.theme === 'light' ? 'on' : ''}" data-act="setTheme" data-id="light">淺色</button>
            </div>
          </div>
          <div class="set-row">
            <div><div style="font-weight:600">主題強調色（同步套用至獨立提醒視窗）</div><div class="xs dim">黑底白字搭配你選擇的主題強調色</div></div>
            <div class="row">${ACCENTS.map(([k, hex]) => `<button class="acc-dot${DB.accent === k ? ' on' : ''}" data-act="accent" data-id="${k}" style="background:${hex}"></button>`).join('')}</div>
          </div>
          <div class="set-row">
            <div><div style="font-weight:600">收合主側邊欄為純線框圖示列</div><div class="xs dim">只留無色圖示，讓月曆與試算表更寬敞</div></div>
            <label class="set-sw"><input type="checkbox" data-dashchk="sidebarCollapsed" ${DB.sidebarCollapsed ? 'checked' : ''}><i></i></label>
          </div>
        </section>
        <section class="card" style="margin-top:14px">
          <div class="card-head">
            <h2>自訂左側側邊欄順序</h2>
            <button class="btn-sec" style="height:26px;font-size:11.5px" data-act="navReset">恢復預設</button>
          </div>
          <div class="xs dim" style="margin-bottom:10px">除了可以直接在左側拖曳調整外，也能在這裡用上下鍵精準排序（「設定」固定於最底部）</div>
          <div class="grid" style="gap:6px">
            ${getOrderedNavItems().map(([k, icon, label], idx, arr) => `
              <div class="row" style="padding:7px 10px;border-radius:10px;background:var(--panel-2)">
                ${ic(icon, 'ic-sm')}
                <span class="sm" style="font-weight:600">${label}</span>
                <span class="sp"></span>
                <button class="btn-sec" style="height:24px;padding:0 8px" data-act="navMove" data-id="${k}|-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
                <button class="btn-sec" style="height:24px;padding:0 8px" data-act="navMove" data-id="${k}|1" ${idx === arr.length - 1 ? 'disabled' : ''}>↓</button>
              </div>
            `).join('')}
          </div>
        </section>
      `;
    } else if (UI.setTab === 'island') {
      body = `
        <section class="card">
          <div class="card-head"><h2>動態島行為與樣式（與動態島共用設定）</h2></div>
          <div class="set-row">
            <div><div style="font-weight:600">顯示樣式</div><div class="xs dim">貼齊上緣（瀏海耳朵）或懸浮膠囊</div></div>
            <div class="seg">
              <button class="${isSet.style === 'classic' ? 'on' : ''}" data-act="isSetSeg" data-id="style|classic">貼齊上緣</button>
              <button class="${isSet.style === 'floating' ? 'on' : ''}" data-act="isSetSeg" data-id="style|floating">懸浮膠囊</button>
            </div>
          </div>
          <div class="set-row">
            <div><div style="font-weight:600">閒置自動縮成極細橫黑線</div><div class="xs dim">Nusa 風格，避免擋住視窗標題列</div></div>
            <label class="set-sw"><input type="checkbox" data-ischk="autoMinimize" ${isSet.autoMinimize ? 'checked' : ''}><i></i></label>
          </div>
          <div class="set-row">
            <div><div style="font-weight:600">閒置幾秒後縮小</div><div class="xs dim">預設 10 秒</div></div>
            <input type="number" min="3" max="300" class="sheet-in num" style="width:76px;text-align:right" value="${isSet.minimizeSec}" data-isnum="minimizeSec">
          </div>
          <div class="set-row">
            <div><div style="font-weight:600">全螢幕自動隱藏</div><div class="xs dim">看影片或玩遊戲時自動收起</div></div>
            <label class="set-sw"><input type="checkbox" data-ischk="autoHideFullscreen" ${isSet.autoHideFullscreen ? 'checked' : ''}><i></i></label>
          </div>
          <div class="set-row">
            <div><div style="font-weight:600">收到 Windows 通知時自動展開動態島</div><div class="xs dim">整合顯示於動態島「通知」分頁</div></div>
            <label class="set-sw"><input type="checkbox" data-ischk="winNotifPopup" ${isSet.winNotifPopup !== false ? 'checked' : ''}><i></i></label>
          </div>
          <div class="set-row">
            <div><div style="font-weight:600">每日喝水目標（${esc(isSet.waterUnit || 'ml')}）</div><div class="xs dim">同步套用於動態島喝水分頁與首頁水杯</div></div>
            <input type="number" min="1" max="20000" class="sheet-in num" style="width:88px;text-align:right" value="${isSet.waterGoal || 2000}" data-isnum="waterGoal">
          </div>
          <div class="set-row">
            <div><div style="font-weight:600">每次喝水增加量（${esc(isSet.waterUnit || 'ml')}）</div><div class="xs dim">按一次「＋喝水」增加的水量</div></div>
            <input type="number" min="1" max="5000" class="sheet-in num" style="width:88px;text-align:right" value="${isSet.waterStep || 250}" data-isnum="waterStep">
          </div>
        </section>
      `;
    } else if (UI.setTab === 'sync') {
      const approxKb = Math.max(1, Math.round(JSON.stringify(DB).length / 1024));
      body = `
        <section class="card">
          <div class="card-head"><h2>Firebase 即時同步 ＋ Google Drive 按月歸檔</h2></div>
          <div class="set-row">
            <div><div style="font-weight:600">本機資料量</div><div class="xs dim">目前所有習慣、記帳、便利貼、專案共約 ${approxKb} KB（遠低於 Firebase 1 GB 免費額度）</div></div>
            <button class="btn-sec" data-act="exportMonthJson">匯出本月歸檔 JSON</button>
          </div>
          <div class="set-row">
            <div><div style="font-weight:600">雲端同步架構（規劃就緒）</div><div class="xs dim">熱資料走 Firebase Firestore（筆電／桌機／手機即時同步），舊月份打包為 YYYY-MM.json 歸檔至 Google Drive</div></div>
            <span class="g-badge">待綁定 Firebase 專案</span>
          </div>
        </section>
      `;
    } else if (UI.setTab === 'google') {
      body = `
        <section class="card">
          <div class="card-head"><h2>Google Calendar & Tasks</h2></div>
          <div class="set-row">
            <div><div style="font-weight:600">${G.connected ? `已連線：${esc(G.email || 'Google 帳號')}` : '尚未連線'}</div><div class="xs dim">${G.connected ? `已載入 ${G.calendars.length} 個日曆與 ${G.taskLists.length} 個 Tasks 清單` : '請切回動態島 → 設定 → Google 日曆完成 OAuth 登入'}</div></div>
            <button class="btn-pri sm" data-act="syncNow">立即同步</button>
          </div>
        </section>
      `;
    } else if (UI.setTab === 'pomo') {
      body = `
        <section class="card">
          <div class="card-head"><h2>番茄鐘與獨立提醒視窗</h2></div>
          <div class="set-row">
            <div><div style="font-weight:600">獨立提醒視窗預覽</div><div class="xs dim">黑底白字＋目前主題色，附帶多時段稍後提醒選單</div></div>
            <button class="btn-pri sm" data-act="testNotify">測試提醒視窗</button>
          </div>
          <div class="set-row">
            <div><div style="font-weight:600">專注時間（分鐘）</div></div>
            <input type="number" min="1" max="120" class="sheet-in num" style="width:76px;text-align:right" value="${isSet.focusMin}" data-isnum="focusMin">
          </div>
          <div class="set-row">
            <div><div style="font-weight:600">短休息（分鐘）</div></div>
            <input type="number" min="1" max="60" class="sheet-in num" style="width:76px;text-align:right" value="${isSet.shortMin}" data-isnum="shortMin">
          </div>
          <div class="set-row">
            <div><div style="font-weight:600">全域快捷鍵</div><div class="xs dim">切換主視窗／動態島：Alt+Shift+D ・ 番茄鐘：Alt+Shift+P</div></div>
          </div>
        </section>
      `;
    } else {
      body = `
        <section class="card">
          <div class="card-head"><h2>關於 Focus Island</h2></div>
          <div class="set-row">
            <div><div style="font-weight:600">Focus Island v0.6.2</div><div class="xs dim">自動從 GitHub Releases 檢查並安裝新版</div></div>
            <button class="btn-sec" data-act="checkUpd">檢查更新</button>
          </div>
          <div class="set-row">
            <div><div style="font-weight:600">完全終止 Focus Island</div><div class="xs dim">關閉主視窗、動態島與背景常駐程式</div></div>
            <button class="btn-sec" style="color:var(--bad);border-color:rgba(255,107,114,.4)" data-act="quitApp">結束程式</button>
          </div>
        </section>
      `;
    }

    return `
      <div class="page-head">
        <div>
          <h1>設定中心（整合版）</h1>
          <p>統一管理儀表板、動態島與雲端同步設定</p>
        </div>
      </div>

      <div class="set-layout">
        <aside class="card" style="padding:10px">
          <div class="set-group-label">儀表板</div>
          <button class="tt-list-item${UI.setTab === 'dash' ? ' on' : ''}" data-act="setTab" data-id="dash">外觀與版面</button>
          <div class="set-group-label">動態島</div>
          <button class="tt-list-item${UI.setTab === 'island' ? ' on' : ''}" data-act="setTab" data-id="island">動態島行為與樣式</button>
          <div class="set-group-label">共用與雲端</div>
          <button class="tt-list-item${UI.setTab === 'sync' ? ' on' : ''}" data-act="setTab" data-id="sync">雲端同步與歸檔</button>
          <button class="tt-list-item${UI.setTab === 'google' ? ' on' : ''}" data-act="setTab" data-id="google">Google 日曆與待辦</button>
          <button class="tt-list-item${UI.setTab === 'pomo' ? ' on' : ''}" data-act="setTab" data-id="pomo">番茄鐘與提醒</button>
          <button class="tt-list-item${UI.setTab === 'about' ? ' on' : ''}" data-act="setTab" data-id="about">關於與結束程式</button>
        </aside>
        <div>${body}</div>
      </div>
    `;
  }

  /* ---------- Modals ---------- */
  let habitModalState = null;
  function renderHabitModal() {
    const s = habitModalState;
    if (!s) return;
    const card = $('#modalCard');
    const colorOpts = [
      ['#60a5fa', '天空藍'], ['#34d399', '翠綠'], ['#fb923c', '活力橘'],
      ['#facc15', '暖陽黃'], ['#a78bfa', '靛紫'], ['#f472b6', '玫瑰粉']
    ];
    card.innerHTML = `
      <h2 style="font-size:17px;margin-bottom:4px">${s.id ? '編輯習慣' : '添加習慣'}</h2>
      <form id="habitModalForm" class="grid" style="gap:11px">
        <div class="row" style="gap:10px">
          <span class="tt-hab-avatar" id="hmAvatar" style="background:${s.color};width:38px;height:38px;flex:none">${ic('check', 'ic-sm')}</span>
          <input class="sheet-in" style="height:36px;font-size:14px;font-weight:700" name="name" value="${esc(s.name)}" required placeholder="習慣名稱，例如：喝水 / 吃高血壓藥">
        </div>

        <div class="tt-hm-row">
          <span class="tt-hm-lbl">頻率</span>
          <select class="sheet-in" name="freq">
            <option value="daily" ${s.freq === 'daily' ? 'selected' : ''}>每天</option>
            <option value="weekdays" ${s.freq === 'weekdays' ? 'selected' : ''}>平日（週一至週五）</option>
            <option value="weekly" ${s.freq === 'weekly' ? 'selected' : ''}>每週固定</option>
          </select>
        </div>

        <div class="tt-hm-row" style="align-items:start">
          <span class="tt-hm-lbl" style="padding-top:6px">目標</span>
          <div class="grid" style="gap:7px">
            <div class="seg" style="width:max-content">
              <button type="button" class="${s.goalMode === 'check' ? 'on' : ''}" data-hm="goalMode" data-val="check">當天完成打卡</button>
              <button type="button" class="${s.goalMode === 'amount' ? 'on' : ''}" data-hm="goalMode" data-val="amount">當天完成一定量</button>
            </div>
            ${s.goalMode === 'amount' ? `
              <div class="grid g-3" style="gap:6px;padding:9px;border-radius:10px;background:var(--panel-2)">
                <label class="field">每天目標<input name="goal" type="number" min="1" value="${s.goal}" required></label>
                <label class="field">單位<input name="unit" value="${esc(s.unit)}" placeholder="ML / 頁 / 分"></label>
                <label class="field">每次記錄<input name="step" type="number" min="1" value="${s.step}" required></label>
              </div>
            ` : ''}
          </div>
        </div>

        <div class="tt-hm-row">
          <span class="tt-hm-lbl">開始日期</span>
          ${dateBoxHtml({ name: 'startDate', value: s.startDate })}
        </div>

        <div class="tt-hm-row">
          <span class="tt-hm-lbl">目標天數</span>
          <select class="sheet-in" name="targetDays">
            ${[['forever', '永遠'], ['7', '7 天'], ['21', '21 天'], ['30', '30 天'], ['100', '100 天'], ['365', '365 天']].map(([v, l]) =>
              `<option value="${v}" ${String(s.targetDays) === v ? 'selected' : ''}>${l}</option>`
            ).join('')}
          </select>
        </div>

        <div class="tt-hm-row">
          <span class="tt-hm-lbl">分類時段</span>
          <div class="grid g-2" style="gap:8px">
            <select class="sheet-in" name="group" data-customopt="habitGroup">
              ${getHabitGroups().map(g => `<option value="${esc(g)}" ${s.group === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}
              <option value="__new__">＋ 自訂分類…</option>
            </select>
            <select class="sheet-in" name="color">
              ${colorOpts.map(([hex, lbl]) => `<option value="${hex}" ${s.color === hex ? 'selected' : ''}>${lbl}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="tt-hm-row" style="align-items:start">
          <span class="tt-hm-lbl" style="padding-top:6px">提醒</span>
          <div class="grid" style="gap:7px">
            <div class="seg" style="width:max-content">
              <button type="button" class="${s.remMode === 'none' ? 'on' : ''}" data-hm="remMode" data-val="none">不提醒</button>
              <button type="button" class="${s.remMode === 'fixed' ? 'on' : ''}" data-hm="remMode" data-val="fixed">固定時間</button>
              <button type="button" class="${s.remMode === 'interval' ? 'on' : ''}" data-hm="remMode" data-val="interval">定時間隔</button>
            </div>
            ${s.remMode === 'fixed' ? `
              <div style="padding:9px;border-radius:10px;background:var(--panel-2)">
                <div class="row" style="gap:6px">
                  <input type="time" id="hmAddTimeIn" class="sheet-in" value="09:00" style="width:120px">
                  <button type="button" class="btn-sec" style="height:32px" data-hm="addTime">＋ 新增時間</button>
                </div>
                <div class="tt-rem-chips">
                  ${s.remTimes.map((tm, i) => `<span class="tt-rem-chip num">${esc(tm)} <button type="button" style="color:var(--bad)" data-hm="delTime" data-val="${i}">✕</button></span>`).join('') || '<span class="xs dim">尚未加入提醒時間</span>'}
                </div>
              </div>
            ` : s.remMode === 'interval' ? `
              <div class="grid g-3" style="gap:6px;padding:9px;border-radius:10px;background:var(--panel-2)">
                <label class="field">每隔（分鐘）<input name="remEveryMin" type="number" min="5" max="480" value="${s.remEveryMin}"></label>
                <label class="field">開始時段<input name="remStart" type="time" value="${esc(s.remStart)}"></label>
                <label class="field">結束時段<input name="remEnd" type="time" value="${esc(s.remEnd)}"></label>
              </div>
            ` : ''}
          </div>
        </div>

        <label class="row xs dim" style="gap:8px;cursor:pointer;margin-top:2px">
          <input type="checkbox" name="autoLog" ${s.autoLog ? 'checked' : ''}>
          <span>自動顯示打卡日誌</span>
        </label>

        <div class="row" style="margin-top:6px">
          ${s.id ? `<button type="button" class="btn-sec" style="color:var(--bad)" data-act="delHabit" data-id="${s.id}">刪除</button>` : ''}
          <span class="sp"></span>
          <button type="button" class="btn-sec" data-act="closeModal">取消</button>
          <button type="submit" class="btn-pri">保存</button>
        </div>
      </form>
    `;
  }

  function openHabitModal(habit = null) {
    habitModalState = habit ? {
      id: habit.id,
      name: habit.name || '',
      freq: habit.freq || 'daily',
      goalMode: habit.goalMode || ((habit.goal || 1) > 1 ? 'amount' : 'check'),
      goal: habit.goal || 1,
      unit: habit.unit || '',
      step: habit.step || 1,
      startDate: habit.startDate || todayStr(),
      targetDays: habit.targetDays || 'forever',
      group: habit.group || '其他',
      color: habit.color || '#60a5fa',
      remMode: habit.remMode || 'none',
      remTimes: Array.isArray(habit.remTimes) ? [...habit.remTimes] : ['09:00'],
      remEveryMin: habit.remEveryMin || 30,
      remStart: habit.remStart || '09:00',
      remEnd: habit.remEnd || '22:00',
      autoLog: !!habit.autoLog
    } : {
      id: '',
      name: '',
      freq: 'daily',
      goalMode: 'check',
      goal: 3000,
      unit: 'ML',
      step: 300,
      startDate: todayStr(),
      targetDays: 'forever',
      group: '其他',
      color: '#60a5fa',
      remMode: 'none',
      remTimes: ['09:00'],
      remEveryMin: 30,
      remStart: '09:00',
      remEnd: '22:00',
      autoLog: false
    };
    renderHabitModal();
    $('#modalBackdrop').hidden = false;
    $('#modalCard input[name="name"]')?.focus();
  }

  let customPromptCb = null;
  function askCustomOption({ title, placeholder, hint = '', onSave }) {
    const bd = $('#modalBackdrop'), card = $('#modalCard');
    // If another modal is already open, fall back cleanly to prompt so the form isn't wiped
    if (!bd.hidden) {
      const val = window.prompt(title, '');
      const clean = String(val || '').trim();
      if (clean) onSave(clean);
      return;
    }
    customPromptCb = onSave;
    card.innerHTML = `
      <h2 style="font-size:17px">${esc(title)}</h2>
      <form id="customPromptForm" class="grid">
        <label class="field">名稱<input name="val" required placeholder="${esc(placeholder || '請輸入名稱…')}" autocomplete="off"></label>
        ${hint ? `<div class="xs dim">${esc(hint)}</div>` : ''}
        <div class="row" style="margin-top:6px"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">新增並套用</button></div>
      </form>
    `;
    bd.hidden = false;
    card.querySelector('input')?.focus();
  }

  function openModal(type) {
    const bd = $('#modalBackdrop'), card = $('#modalCard');
    if (type === 'habit') {
      openHabitModal(null);
      return;
    } else if (type === 'expense') {
      card.innerHTML = `
        <h2 style="font-size:17px">記一筆收支</h2>
        <form id="modalForm" data-mtype="expense" class="grid">
          <label class="field">項目名稱<input name="note" required placeholder="例如：午餐牛肉麵"></label>
          <div class="grid g-2">
            <label class="field">類型<select name="type" data-customopt="moneyType">${getMoneyTypes().map(mt => `<option value="${esc(mt.id)}">${esc(mt.label)}</option>`).join('')}<option value="__new__">＋ 自訂類型…</option></select></label>
            <label class="field">金額<input name="amt" type="number" min="1" required placeholder="150"></label>
          </div>
          <div class="grid g-2">
            <label class="field">分類<select name="cat" data-customopt="moneyCat">${Object.keys(DB.budgets).map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}<option value="__new__">＋ 自訂分類…</option></select></label>
            <label class="field">付款方式<select name="pay" data-customopt="moneyPay">${getMoneyPays().map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('')}<option value="__new__">＋ 自訂付款方式…</option></select></label>
          </div>
          <label class="field">日期${dateBoxHtml({ name: 'date', value: UI.moneyDay || todayStr() })}</label>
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
    } else if (type === 'category') {
      card.innerHTML = `
        <h2 style="font-size:17px">新增記帳分類</h2>
        <form id="modalForm" data-mtype="category" class="grid">
          <label class="field">分類名稱<input name="name" required placeholder="例如：寵物 / 健身 / 醫療"></label>
          <div class="grid g-2">
            <label class="field">每月預算<input name="limit" type="number" min="100" value="2000" required></label>
            <label class="field">代表色<select name="color">
              <option value="#fb923c">活力橘</option><option value="#60a5fa">天空藍</option>
              <option value="#34d399">翠綠</option><option value="#a78bfa">靛紫</option>
              <option value="#f472b6">玫瑰粉</option><option value="#facc15">暖陽黃</option>
            </select></label>
          </div>
          <div class="row" style="margin-top:6px"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">新增分類</button></div>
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
    } else if (type === 'streak') {
      card.innerHTML = `
        <h2 style="font-size:17px">新增連續紀錄 (Streak)</h2>
        <form id="modalForm" data-mtype="streak" class="grid">
          <label class="field">項目名稱<input name="name" required placeholder="例如：不喝含糖飲料 / 早睡不熬夜"></label>
          <div class="grid g-2">
            <label class="field">開始日期${dateBoxHtml({ name: 'since', value: todayStr(), required: true })}</label>
            <label class="field">目標天數<input name="goal" type="number" min="1" value="30" required></label>
          </div>
          <div class="row" style="margin-top:6px"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">新增紀錄</button></div>
        </form>
      `;
    } else if (type === 'tasklist') {
      card.innerHTML = `
        <h2 style="font-size:17px">新增任務類型（Google Tasks 清單）</h2>
        <form id="modalForm" data-mtype="tasklist" class="grid">
          <label class="field">類型 / 清單名稱<input name="title" required placeholder="例如：雜事 / 學習 / 想做的事"></label>
          <div class="xs dim">${G.connected ? '將同步建立為你的 Google Tasks 清單並顯示在任務類型欄' : '將於本機建立新的任務類型清單'}</div>
          <div class="row" style="margin-top:6px"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">建立類型</button></div>
        </form>
      `;
    } else if (type === 'task') {
      const lists = getTaskTypeLists();
      const defLid = UI.taskList !== 'all' ? UI.taskList : (G.connected ? G.defaultListId : (lists[0]?.id || ''));
      card.innerHTML = `
        <h2 style="font-size:17px">新增待辦任務</h2>
        <form id="modalForm" data-mtype="task" class="grid">
          <label class="field">任務名稱<input name="title" required placeholder="例如：工作紀錄 / 準備面試"></label>
          <div class="grid g-2">
            <label class="field">狀態<select name="status"><option value="todo">● 未開始</option><option value="doing">● 進行中</option></select></label>
            <label class="field">到期日（可留空）${dateBoxHtml({ name: 'due', value: UI.taskTime === 'today' ? todayStr() : '' })}</label>
          </div>
          <div class="grid g-2">
            <label class="field">優先順序（選填）<select name="priority"><option value="">—</option><option value="high">高</option><option value="med">中</option><option value="low">低</option></select></label>
            <label class="field">任務類型（清單）<select name="listId" data-customopt="taskList">${lists.map(l => `<option value="${esc(l.id)}" ${defLid === l.id ? 'selected' : ''}>${esc(l.title)}</option>`).join('')}<option value="__new__">＋ 自訂類型…</option></select></label>
          </div>
          <label class="field">選取標籤（選填）<input name="tag" placeholder="例如：雜事 / 學業 / 師訓"></label>
          <label class="field">說明（選填）<input name="notes" placeholder="補充細節或 [HH:MM] 時間標記…"></label>
          <div class="row" style="margin-top:6px"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">建立任務</button></div>
        </form>
      `;
    } else if (type === 'countdown') {
      openCountdownModal(null);
      return;
    }
    bd.hidden = false;
    card.querySelector('input')?.focus();
  }
  function openCountdownModal(item = null) {
    const bd = $('#modalBackdrop'), card = $('#modalCard');
    const cats = [...new Set([...getCountdownCats(), ...(item?.cat ? [item.cat] : [])])];
    const colorOpts = [
      ['#7c6df7', '靛紫'], ['#60a5fa', '天空藍'], ['#34d399', '翠綠'],
      ['#fb923c', '活力橘'], ['#f43f5e', '玫瑰紅'], ['#facc15', '暖陽黃']
    ];
    const cur = item || { id: '', title: '', date: addDays(todayStr(), 14), time: '', startDate: '', cat: cats[0] || '考試', color: '#7c6df7', note: '', pinned: DB.countdowns.length === 0 };
    card.innerHTML = `
      <h2 style="font-size:17px">${cur.id ? '編輯倒數日' : '新增倒數日'}</h2>
      <form id="modalForm" data-mtype="countdown" data-cdid="${esc(cur.id)}" class="grid">
        <label class="field">標題<input name="title" required value="${esc(cur.title)}" placeholder="例如：期末考 / 日本旅行 / 生日"></label>
        <div class="grid g-2">
          <label class="field">目標日期<div style="margin-top:2px">${dateBoxHtml({ name: 'date', value: cur.date, required: true })}</div></label>
          <label class="field">目標時間（選填）<input name="time" type="time" value="${esc(cur.time || '')}"></label>
        </div>
        <div class="grid g-2">
          <label class="field">分類<select name="cat" data-customopt="countdownCat">${cats.map(c => `<option value="${esc(c)}" ${cur.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}<option value="__new__">＋ 自訂分類…</option></select></label>
          <label class="field">代表色<select name="color">${colorOpts.map(([hex, lbl]) => `<option value="${hex}" ${cur.color === hex ? 'selected' : ''}>${lbl}</option>`).join('')}</select></label>
        </div>
        <label class="field">起始日期（選填，用於計算進度條）${dateBoxHtml({ name: 'startDate', value: cur.startDate || '' })}</label>
        <label class="field">備註（選填）<input name="note" value="${esc(cur.note || '')}" placeholder="寫一段激勵自己的話或準備清單…"></label>
        <label class="row xs dim" style="gap:8px;cursor:pointer">
          <input type="checkbox" name="pinned" ${cur.pinned ? 'checked' : ''}>
          <span>釘選到「倒數日」最上方精選卡片</span>
        </label>
        <div class="row" style="margin-top:6px">
          ${cur.id ? `<button type="button" class="btn-sec" style="color:var(--bad)" data-act="cdDel" data-id="${esc(cur.id)}">刪除</button>` : ''}
          <span class="sp"></span>
          <button type="button" class="btn-sec" data-act="closeModal">取消</button>
          <button type="submit" class="btn-pri">${cur.id ? '儲存變更' : '建立倒數日'}</button>
        </div>
      </form>
    `;
    bd.hidden = false;
    card.querySelector('input')?.focus();
  }
  function closeModal() {
    customPromptCb = null;
    $('#modalBackdrop').hidden = true;
  }

  /* ---------- Main Render ---------- */
  function render() {
    applyTheme();
    renderNav();
    renderSidebarPomo();
    updateTopStatus();
    const views = { today: viewToday, focus: viewFocus, tasks: viewTasks, habits: viewHabits, cal: viewCal, countdown: viewCountdown, notes: viewNotes, projects: viewProjects, money: viewMoney, life: viewLife, settings: viewSettings };
    $('#viewport').innerHTML = (views[UI.view] || viewToday)();
    startTaskCd();
  }

  function syncHabitModalDraft() {
    const f = $('#habitModalForm');
    if (!f || !habitModalState) return;
    const fd = new FormData(f);
    habitModalState.name = String(fd.get('name') ?? habitModalState.name);
    habitModalState.freq = String(fd.get('freq') ?? habitModalState.freq);
    if (fd.has('goal')) habitModalState.goal = Math.max(1, +fd.get('goal') || 1);
    if (fd.has('unit')) habitModalState.unit = String(fd.get('unit') || '');
    if (fd.has('step')) habitModalState.step = Math.max(1, +fd.get('step') || 1);
    habitModalState.startDate = parseSlashDate(fd.get('startDate')) || habitModalState.startDate;
    habitModalState.targetDays = String(fd.get('targetDays') ?? habitModalState.targetDays);
    habitModalState.group = String(fd.get('group') ?? habitModalState.group);
    habitModalState.color = String(fd.get('color') ?? habitModalState.color);
    if (fd.has('remEveryMin')) habitModalState.remEveryMin = Math.max(5, parseInt(fd.get('remEveryMin'), 10) || 30);
    if (fd.has('remStart')) habitModalState.remStart = String(fd.get('remStart') || '09:00');
    if (fd.has('remEnd')) habitModalState.remEnd = String(fd.get('remEnd') || '22:00');
    habitModalState.autoLog = f.querySelector('input[name="autoLog"]')?.checked || false;
  }

  /* ---------- Event Delegation ---------- */
  document.addEventListener('click', async e => {
    const dpBtn = e.target.closest('[data-datepicker]');
    if (dpBtn) {
      const box = dpBtn.closest('.fi-date-box');
      const nat = box?.querySelector('.fi-date-native');
      const txt = box?.querySelector('.fi-date-txt');
      if (nat) {
        const parsed = parseSlashDate(txt?.value);
        if (parsed) nat.value = parsed;
        try { nat.showPicker(); } catch { nat.click(); }
      }
      return;
    }

    const ctx = $('#habCtxMenu');
    if (ctx && !ctx.hidden && !e.target.closest('#habCtxMenu')) ctx.hidden = true;

    const hmBtn = e.target.closest('[data-hm]');
    if (hmBtn && habitModalState) {
      syncHabitModalDraft();
      const k = hmBtn.dataset.hm, v = hmBtn.dataset.val;
      if (k === 'goalMode') habitModalState.goalMode = v;
      else if (k === 'remMode') habitModalState.remMode = v;
      else if (k === 'addTime') {
        const tm = $('#hmAddTimeIn')?.value || '09:00';
        if (tm && !habitModalState.remTimes.includes(tm)) {
          habitModalState.remTimes.push(tm);
          habitModalState.remTimes.sort();
        }
      } else if (k === 'delTime') {
        habitModalState.remTimes.splice(parseInt(v, 10), 1);
      }
      renderHabitModal();
      return;
    }

    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act, id = el.dataset.id;
    if (ctx) ctx.hidden = true;

    switch (act) {
      case 'view': UI.view = id; $('#viewport').scrollTop = 0; render(); break;
      case 'day': UI.day = id; render(); break;
      case 'accent': DB.accent = id; saveDB(); applyTheme(); break;
      case 'editHabit': {
        const h = DB.habits.find(x => x.id === id);
        if (h) openHabitModal(h);
        break;
      }
      case 'archiveHabit': {
        const h = DB.habits.find(x => x.id === id);
        if (h) {
          h.archived = true;
          saveDB();
          showToast(`已存檔習慣「${h.name}」`, () => { h.archived = false; saveDB(); });
          render();
        }
        break;
      }
      case 'pomo': togglePomo(); break;
      case 'focusTask': togglePomo(id, 'task'); showToast(`開始專注待辦：${id}`); break;
      case 'focusCal': togglePomo(id, 'cal'); showToast(`開始專注行程：${id}`); break;
      case 'pomoMode': {
        const mins = id === 'short' ? 5 : id === 'long' ? 15 : 25;
        P.mode = id;
        P.running = false;
        P.endAt = 0;
        P.startAt = 0;
        P.remMs = mins * 60e3;
        savePomo();
        renderSidebarPomo();
        render();
        break;
      }
      case 'pomoReset': {
        const mins = P.mode === 'short' ? 5 : P.mode === 'long' ? 15 : 25;
        P.running = false;
        P.endAt = 0;
        P.startAt = 0;
        P.remMs = mins * 60e3;
        savePomo();
        renderSidebarPomo();
        render();
        break;
      }
      case 'pomoFinishNow': {
        const mins = P.mode === 'short' ? 5 : P.mode === 'long' ? 15 : 25;
        const totalMs = mins * 60e3;
        const elapsedMs = Math.max(0, totalMs - pLeftMs());
        const loggedMin = Math.max(1, Math.round(elapsedMs / 60000));
        const now = Date.now();
        pomoLogs.push({
          id: uid(),
          date: todayStr(),
          min: loggedMin,
          title: P.todoTitle || '',
          source: P.source || (P.todoTitle ? 'task' : 'free'),
          startAt: P.startAt || (now - elapsedMs),
          at: now
        });
        P.running = false;
        P.endAt = 0;
        P.startAt = 0;
        P.remMs = totalMs;
        savePomo();
        savePomoLogs();
        showToast(`已記錄 ${loggedMin} 分鐘專注${P.todoTitle ? `（${P.todoTitle}）` : ''}`);
        render();
        break;
      }
      case 'delPomoLog': {
        pomoLogs = pomoLogs.filter(x => x.id !== id);
        savePomoLogs();
        showToast('已刪除專注紀錄');
        render();
        break;
      }
      case 'exportPomoJson': {
        const blob = new Blob([JSON.stringify(pomoLogs, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'pomodoro_logs.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('已匯出 pomodoro_logs.json');
        break;
      }
      case 'saveTaskNotes': {
        const area = $('#taskNotesIn');
        if (!area) break;
        const notes = area.value;
        const lid = el.dataset.lid || area.dataset.lid || '';
        if (G.connected) {
          const t = G.tasks.find(x => x.id === id);
          if (t) {
            t.notes = notes;
            try {
              await invoke('google_update_task_notes', { listId: lid || t.list_id, taskId: t.id, notes });
              showToast('已儲存備註並同步至 Google Tasks');
            } catch (err) {
              showToast('備註同步失敗：' + err);
            }
          }
        } else {
          const t = localTodos.find(x => x.id === id);
          if (t) {
            t.notes = notes;
            saveLocalTodos();
            showToast('已儲存待辦備註');
          }
        }
        break;
      }
      case 'navMove': {
        const [k, dirStr] = id.split('|');
        const dir = parseInt(dirStr, 10);
        const order = getOrderedNavItems().map(it => it[0]);
        const idx = order.indexOf(k);
        const nextIdx = idx + dir;
        if (idx >= 0 && nextIdx >= 0 && nextIdx < order.length) {
          [order[idx], order[nextIdx]] = [order[nextIdx], order[idx]];
          DB.navOrder = order;
          saveDB();
          render();
        }
        break;
      }
      case 'navReset': {
        DB.navOrder = [];
        saveDB();
        showToast('已恢復預設側邊欄順序');
        render();
        break;
      }
      case 'dumpToTasks': {
        const lines = String(DB.brainDump || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        if (!lines.length) { showToast('清空腦袋目前是空的'); break; }
        for (const text of lines) {
          if (G.connected) {
            try {
              const created = await invoke('google_add_task', { listId: G.defaultListId, title: text, dueDate: UI.day, notes: null });
              if (created) G.tasks.unshift(created);
            } catch (_) {}
          } else {
            localTodos.unshift({ id: uid(), listId: 'inbox', text, due: UI.day, dueTime: '', done: false });
          }
        }
        if (!G.connected) saveLocalTodos();
        DB.brainDump = '';
        saveDB();
        showToast(`已將 ${lines.length} 項想法轉為待辦`);
        render();
        break;
      }
      case 'top3Toggle': {
        const idx = parseInt(id, 10);
        const d = UI.day;
        if (!DB.top3[d]) DB.top3[d] = [{ text: '', done: false }, { text: '', done: false }, { text: '', done: false }];
        if (DB.top3[d][idx]) {
          DB.top3[d][idx].done = !DB.top3[d][idx].done;
          saveDB();
          render();
        }
        break;
      }
      case 'sleepStep': {
        const d = UI.day;
        const cur = DB.sleep[d] ?? 7.5;
        DB.sleep[d] = Math.max(0, Math.min(16, Math.round((cur + parseFloat(id)) * 2) / 2));
        saveDB();
        render();
        break;
      }
      case 'moveStep': {
        const d = UI.day;
        DB.move[d] = Math.max(0, (DB.move[d] || 0) + parseInt(id, 10));
        saveDB();
        render();
        break;
      }
      case 'readStep': {
        const d = UI.day;
        DB.reading.logs[d] = Math.max(0, (DB.reading.logs[d] || 0) + parseInt(id, 10));
        saveDB();
        render();
        break;
      }
      case 'ciMood': {
        const d = UI.day;
        DB.checkin[d] = DB.checkin[d] || { mood: -1, energy: -1 };
        DB.checkin[d].mood = parseInt(id, 10);
        saveDB();
        render();
        break;
      }
      case 'ciEnergy': {
        const d = UI.day;
        DB.checkin[d] = DB.checkin[d] || { mood: -1, energy: -1 };
        DB.checkin[d].energy = parseInt(id, 10);
        saveDB();
        render();
        break;
      }
      case 'slipStreak': {
        const st = DB.streaks.find(x => x.id === id);
        if (st) {
          st.since = todayStr();
          saveDB();
          showToast(`已重設「${st.name}」的連續紀錄`);
          render();
        }
        break;
      }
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
        const d = UI.day;
        const wLogs = jget('fi_water_logs', {});
        const cur = typeof wLogs[d] === 'number' ? wLogs[d] : (DB.habitLogs[d]?.water || 0);
        const next = Math.max(0, cur + Number(id));
        wLogs[d] = next;
        jset('fi_water_logs', wLogs);
        DB.habitLogs[d] = DB.habitLogs[d] || {};
        DB.habitLogs[d].water = next;
        saveDB();
        render();
        break;
      }
      case 'delHabit': {
        DB.habits = DB.habits.filter(x => x.id !== id);
        saveDB();
        closeModal();
        showToast('已刪除習慣');
        render();
        break;
      }
      case 'taskView': UI.taskView = id || 'table'; render(); break;
      case 'taskTime': UI.taskTime = id || 'all'; UI.taskLateOnly = false; render(); break;
      case 'taskLate': UI.taskLateOnly = !UI.taskLateOnly; render(); break;
      case 'cdFilter': UI.cdFilter = id || 'all'; render(); break;
      case 'cdPin': {
        const target = DB.countdowns.find(x => x.id === id);
        if (target) {
          const next = !target.pinned;
          DB.countdowns.forEach(x => { x.pinned = false; });
          target.pinned = next;
          saveDB();
          showToast(next ? `已釘選「${target.title}」` : '已取消釘選');
          render();
        }
        break;
      }
      case 'cdEdit': {
        const item = DB.countdowns.find(x => x.id === id);
        if (item) openCountdownModal(item);
        break;
      }
      case 'cdDel': {
        DB.countdowns = DB.countdowns.filter(x => x.id !== id);
        saveDB();
        closeModal();
        showToast('已刪除倒數日');
        render();
        break;
      }
      case 'taskList': UI.taskList = id; UI.taskSel = ''; render(); break;
      case 'taskSel': UI.taskSel = id; render(); break;
      case 'toggleTaskDone': UI.taskDoneOpen = !UI.taskDoneOpen; render(); break;
      case 'tkAddInline': {
        await addInlineTaskRow();
        break;
      }
      case 'delTask': {
        const lid = el.dataset.lid || '';
        if (G.connected) {
          const t = G.tasks.find(x => x.id === id);
          if (t) {
            G.tasks = G.tasks.filter(x => x.id !== id);
            render();
            invoke('google_delete_task', { listId: lid || t.list_id, taskId: t.id })
              .then(() => showToast('已刪除任務'))
              .catch(err => { G.tasks.unshift(t); showToast('刪除失敗：' + err); render(); });
          }
        } else {
          localTodos = localTodos.filter(x => x.id !== id);
          saveLocalTodos();
          showToast('已刪除任務');
          render();
        }
        break;
      }
      case 'todo': {
        const lid = el.dataset.lid || '';
        if (G.connected) {
          const t = G.tasks.find(x => x.id === id);
          if (t) {
            t.done = !t.done;
            setTaskMeta(t.id, { status: t.done ? 'done' : 'todo' });
            render();
            invoke('google_toggle_task', { listId: lid || t.list_id, taskId: t.id, done: t.done }).catch(() => { t.done = !t.done; render(); });
          }
        } else {
          const t = localTodos.find(x => x.id === id);
          if (t) {
            t.done = !t.done;
            setTaskMeta(t.id, { status: t.done ? 'done' : 'todo' });
            saveLocalTodos();
            render();
          }
        }
        break;
      }
      case 'calMode': UI.calMode = id; render(); break;
      case 'toggleCalFilter': UI.calFilterOpen = !UI.calFilterOpen; render(); break;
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
        saveStickies(true);
        render();
        break;
      }
      case 'stickyColor': {
        const [nid, ck] = id.split('|');
        const n = stickies.find(x => x.id === nid);
        if (n) { n.color = ck; saveStickies(true); render(); }
        break;
      }
      case 'delSticky': {
        stickies = stickies.filter(x => x.id !== id);
        if (!stickies.length) stickies.push({ id: uid(), title: '隨手記', content: '', color: 'yellow', updatedAt: Date.now() });
        saveStickies(true);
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
      case 'moneyTab': UI.moneyTab = id; render(); break;
      case 'moneyDay': UI.moneyDay = id; UI.moneyCat = ''; render(); break;
      case 'moneyCat': UI.moneyCat = id; render(); break;
      case 'exportMonthJson': {
        const ym = UI.moneyMonth || todayStr().slice(0, 7);
        const payload = {
          month: ym,
          exportedAt: new Date().toISOString(),
          expenses: DB.expenses.filter(x => x.date.startsWith(ym)),
          habitLogs: Object.fromEntries(Object.entries(DB.habitLogs).filter(([d]) => d.startsWith(ym))),
          pomoLogs: pomoLogs.filter(x => x.date && x.date.startsWith(ym))
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${ym}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(`已匯出 ${ym}.json 歸檔檔案`);
        break;
      }
      case 'setTab': UI.setTab = id; render(); break;
      case 'setTheme': DB.theme = id; saveDB(); applyTheme(); render(); break;
      case 'isSetSeg': {
        const [k, v] = id.split('|');
        const s = jget('fi_set', {});
        s[k] = v;
        jset('fi_set', s);
        render();
        showToast('已更新動態島設定（切回動態島時生效）');
        break;
      }
      case 'syncNow': syncGoogle(true); break;
      case 'testNotify': {
        invoke('show_notification', {
          payload: {
            id: uid(),
            title: '測試獨立提醒視窗',
            body: '黑底白字＋主題強調色，點「稍後提醒」可選擇延後時段',
            time_label: '',
            kind: 'task',
            task_id: null,
            list_id: null
          }
        }).catch(() => {});
        break;
      }
      case 'checkUpd': {
        showToast('正在檢查更新…');
        invoke('check_update').then(info => {
          if (info && info.version) showToast(`發現新版本 v${info.version}，可於動態島「設定 → 關於」安裝`);
          else showToast('目前已是最新版本');
        }).catch(e => showToast('檢查更新失敗：' + e));
        break;
      }
      case 'quitApp': invoke('quit_app').catch(() => {}); break;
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

  document.addEventListener('change', e => {
    if (e.target.id === 'dashPomoTarget') {
      const val = e.target.value;
      const opt = e.target.selectedOptions?.[0];
      const title = opt?.dataset?.title || '';
      P.targetKey = val;
      if (val.startsWith('task:')) {
        P.todoId = val.slice(5);
        P.todoTitle = title;
        P.source = 'task';
      } else if (val.startsWith('cal:')) {
        P.todoId = '';
        P.todoTitle = title;
        P.source = 'cal';
      } else {
        P.todoId = '';
        P.todoTitle = '';
        P.source = 'free';
      }
      savePomo();
      renderSidebarPomo();
      showToast(title ? `已指定專注項目：${title}` : '已切換為自由專注');
      return;
    }
    if (e.target.id === 'moneyMonthPick') {
      UI.moneyMonth = e.target.value || todayStr().slice(0, 7);
      render();
      return;
    }
    if (e.target.id === 'moneyCatFilter') {
      if (e.target.value === '__new__') {
        askCustomOption({
          title: '自訂記帳分類',
          placeholder: '例如：寵物 / 醫療 / 投資',
          onSave: name => {
            const c = addCustomMoneyCat(name);
            if (c) { UI.moneyCat = c; showToast(`已新增分類「${c}」`); }
            render();
          }
        });
        e.target.value = UI.moneyCat || '';
        return;
      }
      UI.moneyCat = e.target.value;
      render();
      return;
    }
    if (e.target.dataset.edittype) {
      const row = DB.expenses.find(x => x.id === e.target.dataset.edittype);
      if (!row) return;
      if (e.target.value === '__new__') {
        const prev = row.type || 'expense';
        e.target.value = prev;
        askCustomOption({
          title: '自訂記帳類型',
          placeholder: '例如：轉帳 / 投資 / 退款',
          onSave: name => {
            const mt = addCustomMoneyType(name);
            if (mt) { row.type = mt.id; saveDB(); showToast(`已新增類型「${mt.label}」`); }
            render();
          }
        });
        return;
      }
      row.type = e.target.value;
      saveDB();
      render();
      return;
    }
    if (e.target.dataset.editcat) {
      const row = DB.expenses.find(x => x.id === e.target.dataset.editcat);
      if (!row) return;
      if (e.target.value === '__new__') {
        const prev = row.cat || '其他';
        e.target.value = prev;
        askCustomOption({
          title: '自訂記帳分類',
          placeholder: '例如：寵物 / 醫療 / 健身',
          onSave: name => {
            const c = addCustomMoneyCat(name);
            if (c) { row.cat = c; saveDB(); showToast(`已新增分類「${c}」`); }
            render();
          }
        });
        return;
      }
      row.cat = e.target.value;
      saveDB();
      render();
      return;
    }
    if (e.target.dataset.editpay) {
      const row = DB.expenses.find(x => x.id === e.target.dataset.editpay);
      if (!row) return;
      if (e.target.value === '__new__') {
        const prev = row.pay || '現金';
        e.target.value = prev;
        askCustomOption({
          title: '自訂付款方式',
          placeholder: '例如：悠遊卡 / 街口支付 / 金融卡',
          onSave: name => {
            const p = addCustomMoneyPay(name);
            if (p) { row.pay = p; saveDB(); showToast(`已新增付款方式「${p}」`); }
            render();
          }
        });
        return;
      }
      row.pay = e.target.value;
      saveDB();
      return;
    }

    // Generic "+ 自訂..." option handler for form selects (keeps form draft intact!)
    if (e.target.dataset.customopt && e.target.value === '__new__') {
      const sel = e.target;
      const kind = sel.dataset.customopt;
      const fallbackVal = sel.options[0]?.value || '';
      sel.value = fallbackVal;
      const injectOption = (val, label) => {
        const newOpt = sel.querySelector('option[value="__new__"]');
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = label;
        if (newOpt) sel.insertBefore(opt, newOpt);
        else sel.appendChild(opt);
        sel.value = val;
      };
      if (kind === 'moneyType') {
        askCustomOption({
          title: '自訂記帳類型',
          placeholder: '例如：轉帳 / 投資 / 退款',
          onSave: name => {
            const mt = addCustomMoneyType(name);
            if (mt) { injectOption(mt.id, mt.label); showToast(`已新增類型「${mt.label}」`); }
          }
        });
      } else if (kind === 'moneyCat') {
        askCustomOption({
          title: '自訂記帳分類',
          placeholder: '例如：寵物 / 醫療 / 健身',
          onSave: name => {
            const c = addCustomMoneyCat(name);
            if (c) { injectOption(c, c); showToast(`已新增分類「${c}」`); }
          }
        });
      } else if (kind === 'moneyPay') {
        askCustomOption({
          title: '自訂付款方式',
          placeholder: '例如：悠遊卡 / 街口支付 / 金融卡',
          onSave: name => {
            const p = addCustomMoneyPay(name);
            if (p) { injectOption(p, p); showToast(`已新增付款方式「${p}」`); }
          }
        });
      } else if (kind === 'habitGroup') {
        askCustomOption({
          title: '自訂習慣分類',
          placeholder: '例如：睡前 / 運動 / 工作',
          onSave: name => {
            const g = addCustomHabitGroup(name);
            if (g) {
              injectOption(g, g);
              if (habitModalState) habitModalState.group = g;
              showToast(`已新增分類「${g}」`);
            }
          }
        });
      } else if (kind === 'countdownCat') {
        askCustomOption({
          title: '自訂倒數日分類',
          placeholder: '例如：演唱會 / 比賽 / 出國',
          onSave: name => {
            const c = addCustomCountdownCat(name);
            if (c) { injectOption(c, c); showToast(`已新增分類「${c}」`); }
          }
        });
      } else if (kind === 'taskList') {
        askCustomOption({
          title: '自訂任務類型（新增清單）',
          placeholder: '例如：雜事 / 學習 / 想做的事',
          hint: G.connected ? '將同步建立至你的 Google Tasks 清單' : '將於本機建立新的任務類型',
          onSave: async name => {
            try {
              const created = await createTaskTypeList(name);
              if (created) {
                injectOption(created.id, created.title);
                showToast(`已新增類型「${created.title}」`);
              }
            } catch (err) {
              showToast('建立失敗：' + err);
            }
          }
        });
      }
      return;
    }

    if (e.target.id === 'cdCatFilter') {
      if (e.target.value === '__new__') {
        e.target.value = UI.cdCat || 'all';
        askCustomOption({
          title: '自訂倒數日分類',
          placeholder: '例如：演唱會 / 比賽 / 出國',
          onSave: name => {
            const c = addCustomCountdownCat(name);
            if (c) { UI.cdCat = c; showToast(`已新增分類「${c}」`); render(); }
          }
        });
        return;
      }
      UI.cdCat = e.target.value;
      render();
      return;
    }

    if (e.target.dataset.dashchk) {
      DB[e.target.dataset.dashchk] = e.target.checked;
      saveDB();
      applyTheme();
      return;
    }
    if (e.target.dataset.ischk) {
      const s = jget('fi_set', {});
      s[e.target.dataset.ischk] = e.target.checked;
      jset('fi_set', s);
      showToast('已儲存動態島設定');
      return;
    }
    if (e.target.dataset.isnum) {
      const s = jget('fi_set', {});
      const k = e.target.dataset.isnum;
      s[k] = Math.max(1, parseInt(e.target.value, 10) || 10);
      jset('fi_set', s);
      showToast('已儲存設定');
      return;
    }

    // Sync hidden native <input type="date"> into visible YYYY/MM/DD text box
    if (e.target.classList.contains('fi-date-native')) {
      const box = e.target.closest('.fi-date-box');
      const txt = box?.querySelector('.fi-date-txt');
      if (txt) {
        txt.value = fmtSlashDate(e.target.value);
        txt.dispatchEvent(new Event('change', { bubbles: true }));
      }
      return;
    }

    // Top bar filter dropdowns (Image 2 style)
    if (e.target.dataset.tkfilter) {
      const f = e.target.dataset.tkfilter;
      const v = e.target.value;
      if (f === 'list') {
        if (v === '__new__') {
          e.target.value = UI.taskList || 'all';
          askCustomOption({
            title: '自訂任務類型（新增清單）',
            placeholder: '例如：雜事 / 學習 / 想做的事',
            hint: G.connected ? '將同步建立至你的 Google Tasks 清單' : '將於本機建立新的任務類型',
            onSave: async name => {
              try {
                const created = await createTaskTypeList(name);
                if (created) {
                  UI.taskList = created.id;
                  showToast(`已建立任務類型「${created.title}」`);
                  render();
                }
              } catch (err) {
                showToast('建立失敗：' + err);
              }
            }
          });
          return;
        }
        UI.taskList = v;
      } else if (f === 'prio') UI.taskPrio = v;
      else if (f === 'sort') UI.taskSort = v;
      render();
      return;
    }

    // Notion Spreadsheet inline cell editing (every column optional!)
    if (e.target.dataset.tkfield) {
      const field = e.target.dataset.tkfield;
      const tid = e.target.dataset.id;
      const lid = e.target.dataset.lid || '';
      const val = e.target.value;

      if (field === 'status') {
        const isDone = val === 'done';
        setTaskMeta(tid, { status: val });
        if (G.connected) {
          const t = G.tasks.find(x => x.id === tid);
          if (t && t.done !== isDone) {
            t.done = isDone;
            invoke('google_toggle_task', { listId: lid || t.list_id, taskId: t.id, done: isDone }).catch(() => {});
          }
        } else {
          const t = localTodos.find(x => x.id === tid);
          if (t && t.done !== isDone) { t.done = isDone; saveLocalTodos(); }
        }
        render();
        return;
      }

      if (field === 'priority') {
        setTaskMeta(tid, { priority: val });
        render();
        return;
      }

      if (field === 'listId') {
        if (val === '__new__') {
          e.target.value = lid;
          askCustomOption({
            title: '自訂任務類型（新增清單）',
            placeholder: '例如：雜事 / 學習 / 想做的事',
            hint: G.connected ? '將同步建立為 Google Tasks 清單並移動此任務' : '將建立新類型並移動此任務',
            onSave: async name => {
              try {
                const created = await createTaskTypeList(name);
                if (created) await moveTaskToList(tid, lid, created.id);
              } catch (err) {
                showToast('建立失敗：' + err);
              }
            }
          });
          return;
        }
        if (val && val !== lid) {
          moveTaskToList(tid, lid, val);
        }
        return;
      }

      if (field === 'tag') {
        setTaskMeta(tid, { tag: val.trim() });
        e.target.classList.toggle('has-val', !!val.trim());
        return;
      }

      if (field === 'title') {
        const clean = val.trim();
        if (!clean) return;
        if (G.connected) {
          const t = G.tasks.find(x => x.id === tid);
          if (t) {
            t.title = clean;
            invoke('google_update_task', { listId: lid || t.list_id, taskId: tid, title: clean }).catch(err => showToast('更新標題失敗：' + err));
          }
        } else {
          const t = localTodos.find(x => x.id === tid);
          if (t) { t.text = clean; saveLocalTodos(); }
        }
        return;
      }

      if (field === 'due') {
        const trimmed = val.trim();
        const parsed = trimmed ? parseSlashDate(trimmed) : '';
        if (trimmed && !parsed) {
          showToast('日期格式請輸入 YYYY/MM/DD（例如 2026/05/09）');
          return;
        }
        e.target.value = fmtSlashDate(parsed);
        const nat = e.target.closest('.fi-date-box')?.querySelector('.fi-date-native');
        if (nat) nat.value = parsed;
        if (G.connected) {
          const t = G.tasks.find(x => x.id === tid);
          if (t) {
            t.due = parsed;
            invoke('google_update_task', {
              listId: lid || t.list_id,
              taskId: tid,
              dueDate: parsed || null,
              clearDue: !parsed
            }).catch(err => showToast('更新到期日失敗：' + err));
          }
        } else {
          const t = localTodos.find(x => x.id === tid);
          if (t) { t.due = parsed; saveLocalTodos(); }
        }
        render();
        return;
      }

      if (field === 'notes') {
        if (G.connected) {
          const t = G.tasks.find(x => x.id === tid);
          if (t) {
            t.notes = val;
            invoke('google_update_task_notes', { listId: lid || t.list_id, taskId: tid, notes: val }).catch(err => showToast('更新說明失敗：' + err));
          }
        } else {
          const t = localTodos.find(x => x.id === tid);
          if (t) { t.notes = val; saveLocalTodos(); }
        }
        return;
      }
    }
  });

  async function moveTaskToList(tid, fromLid, toLid) {
    if (!toLid || fromLid === toLid) return;
    if (G.connected) {
      const idx = G.tasks.findIndex(x => x.id === tid);
      if (idx < 0) return;
      const t = G.tasks[idx];
      const targetListObj = G.taskLists.find(l => l.id === toLid);
      try {
        const moved = await invoke('google_move_task_to_list', {
          fromListId: fromLid || t.list_id,
          toListId: toLid,
          taskId: t.id,
          title: t.title,
          dueDate: t.due || null,
          notes: t.notes || null,
          done: !!t.done
        });
        if (moved && moved.id) {
          moved.list_title = targetListObj?.title || '';
          G.tasks[idx] = moved;
          if (DB.taskMeta?.[tid]) {
            DB.taskMeta[moved.id] = { ...DB.taskMeta[tid] };
            delete DB.taskMeta[tid];
            saveDB();
          }
          showToast(`已移至「${moved.list_title || '新清單'}」`);
        }
      } catch (err) {
        showToast('移動清單失敗：' + err);
      }
      render();
    } else {
      const t = localTodos.find(x => x.id === tid);
      const lObj = localTaskLists.find(l => l.id === toLid);
      if (t) {
        t.listId = toLid;
        t.listTitle = lObj?.title || '';
        saveLocalTodos();
        showToast(`已切換類型為「${t.listTitle}」`);
        render();
      }
    }
  }

  async function createTaskFromFields({ title, status = 'todo', due = '', priority = '', tag = '', notes = '', listId = '' }) {
    const text = String(title || '').trim();
    if (!text) return false;
    const dueNorm = parseSlashDate(due) || '';
    const isCustomList = listId && listId !== 'all' && listId !== '__new__';
    const metaPatch = { status, priority, tag: String(tag || '').trim() };

    if (G.connected) {
      const targetList = isCustomList ? listId : (UI.taskList !== 'all' ? UI.taskList : G.defaultListId);
      try {
        const created = await invoke('google_add_task', {
          listId: targetList,
          title: text,
          dueDate: dueNorm || null,
          notes: notes ? String(notes).trim() : null
        });
        if (created) {
          const lObj = G.taskLists.find(l => l.id === targetList);
          if (lObj) created.list_title = lObj.title;
          G.tasks.unshift(created);
          setTaskMeta(created.id, metaPatch);
        }
        showToast(`已新增任務：${text}`);
      } catch (err) {
        showToast('新增失敗：' + err);
        return false;
      }
    } else {
      const lid = isCustomList ? listId : (UI.taskList !== 'all' ? UI.taskList : (localTaskLists[0]?.id || 'misc'));
      const lObj = localTaskLists.find(l => l.id === lid);
      const id = uid();
      localTodos.unshift({ id, listId: lid, listTitle: lObj?.title || '雜事', text, due: dueNorm, dueTime: '', notes: String(notes || '').trim(), done: false });
      saveLocalTodos();
      setTaskMeta(id, metaPatch);
      showToast(`已新增任務：${text}`);
    }
    render();
    return true;
  }

  async function addInlineTaskRow() {
    const titleEl = $('#ntNewTitle');
    const title = titleEl?.value.trim();
    if (!title) { titleEl?.focus(); return; }
    const ok = await createTaskFromFields({
      title,
      status: $('#ntNewStatus')?.value || 'todo',
      due: $('#ntNewDue')?.value || '',
      priority: $('#ntNewPrio')?.value || '',
      listId: $('#ntNewList')?.value || '',
      tag: $('#ntNewTag')?.value || '',
      notes: $('#ntNewNotes')?.value || ''
    });
    if (ok) $('#ntNewTitle')?.focus();
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing && e.target.closest('#ntInlineAddRow')) {
      e.preventDefault();
      addInlineTaskRow();
    }
  });

  document.addEventListener('blur', e => {
    if (e.target.classList?.contains('fi-date-txt') && !e.target.dataset.tkfield) {
      const parsed = parseSlashDate(e.target.value);
      if (parsed) {
        e.target.value = fmtSlashDate(parsed);
        const nat = e.target.closest('.fi-date-box')?.querySelector('.fi-date-native');
        if (nat) nat.value = parsed;
      }
    }
  }, true);

  document.addEventListener('compositionstart', e => {
    if (e.target?.dataset?.stitle || e.target?.dataset?.sbody) stickyComposing = true;
  });
  document.addEventListener('compositionend', e => {
    if (e.target?.dataset?.stitle) {
      stickyComposing = false;
      const n = stickies.find(x => x.id === e.target.dataset.stitle);
      if (n) { n.title = e.target.value; n.updatedAt = Date.now(); saveStickies(false); }
    } else if (e.target?.dataset?.sbody) {
      stickyComposing = false;
      const n = stickies.find(x => x.id === e.target.dataset.sbody);
      if (n) { n.content = e.target.value; n.updatedAt = Date.now(); saveStickies(false); }
    }
  });

  document.addEventListener('input', e => {
    if (e.target.id === 'brainDumpIn') {
      DB.brainDump = e.target.value;
      saveDB();
      return;
    }
    if (e.target.dataset.top3in !== undefined) {
      const idx = parseInt(e.target.dataset.top3in, 10);
      const d = UI.day;
      if (!DB.top3[d]) DB.top3[d] = [{ text: '', done: false }, { text: '', done: false }, { text: '', done: false }];
      if (DB.top3[d][idx]) { DB.top3[d][idx].text = e.target.value; saveDB(); }
      return;
    }
    if (e.target.id === 'readBookIn') {
      DB.reading.book = e.target.value;
      saveDB();
      return;
    }
    if (e.target.id === 'moneySearchIn') {
      UI.moneyQuery = e.target.value;
      render();
      const el = $('#moneySearchIn');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      return;
    }
    if (e.target.id === 'journalIn') {
      DB.journal[UI.day] = e.target.value;
      saveDB();
      return;
    }
    if (e.target.dataset.stitle) {
      if (stickyComposing || e.isComposing) return;
      const n = stickies.find(x => x.id === e.target.dataset.stitle);
      if (n) { n.title = e.target.value; n.updatedAt = Date.now(); saveStickies(false); }
      return;
    }
    if (e.target.dataset.sbody) {
      if (stickyComposing || e.isComposing) return;
      const n = stickies.find(x => x.id === e.target.dataset.sbody);
      if (n) { n.content = e.target.value; n.updatedAt = Date.now(); saveStickies(false); }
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
    if (e.target.id === 'customPromptForm') {
      e.preventDefault();
      const val = String(new FormData(e.target).get('val') || '').trim();
      const cb = customPromptCb;
      closeModal();
      if (val && typeof cb === 'function') await cb(val);
      return;
    }
    if (e.target.id === 'habitModalForm' && habitModalState) {
      e.preventDefault();
      syncHabitModalDraft();
      const s = habitModalState;
      const name = (s.name || '').trim();
      if (!name) return;
      const payload = {
        name,
        freq: s.freq || 'daily',
        goalMode: s.goalMode || 'check',
        goal: s.goalMode === 'amount' ? Math.max(1, s.goal || 1) : 1,
        unit: s.goalMode === 'amount' ? (s.unit || '').trim() : '',
        step: s.goalMode === 'amount' ? Math.max(1, s.step || 1) : 1,
        startDate: s.startDate || todayStr(),
        targetDays: s.targetDays || 'forever',
        group: s.group || '其他',
        color: s.color || '#60a5fa',
        icon: 'check',
        remMode: s.remMode || 'none',
        remTimes: s.remMode === 'fixed' ? [...s.remTimes] : [],
        remEveryMin: s.remMode === 'interval' ? Math.max(5, s.remEveryMin || 30) : 30,
        remStart: s.remStart || '09:00',
        remEnd: s.remEnd || '22:00',
        autoLog: !!s.autoLog,
        archived: false
      };
      if (s.id) {
        const h = DB.habits.find(x => x.id === s.id);
        if (h) Object.assign(h, payload);
        showToast(`已更新習慣「${name}」`);
      } else {
        const nh = { id: uid(), ...payload };
        DB.habits.push(nh);
        UI.habitSel = nh.id;
        showToast(`已新增習慣「${name}」`);
      }
      saveDB();
      closeModal();
      render();
      return;
    }

    if (e.target.id === 'editHabitForm') {
      e.preventDefault();
      const hid = e.target.dataset.hid;
      const h = DB.habits.find(x => x.id === hid);
      if (!h) return;
      const fd = new FormData(e.target);
      const name = String(fd.get('name') || '').trim();
      if (!name) return;
      h.name = name;
      h.group = String(fd.get('group') || '其他');
      h.color = String(fd.get('color') || h.color || '#60a5fa');
      h.goal = Math.max(1, +fd.get('goal') || 1);
      h.unit = String(fd.get('unit') || '').trim();
      saveDB();
      showToast(`已更新習慣「${h.name}」`);
      render();
      return;
    }

    if (e.target.id === 'napPlanForm') {
      e.preventDefault();
      const inp = $('#napPlanIn');
      const raw = (inp?.value || '').trim();
      if (!raw) return;
      inp.value = '';
      const tm = raw.match(/([01]?\d|2[0-3]):[0-5]\d/)?.[0] || '';
      const text = raw.replace(tm, '').replace(/\s+/g, ' ').trim() || raw;
      if (G.connected) {
        try {
          const created = await invoke('google_add_task', { listId: G.defaultListId, title: text, dueDate: UI.day, notes: tm ? `[${tm}]` : null });
          if (created) G.tasks.unshift(created);
          showToast(`已加入今日計畫：${text}`);
        } catch (err) {
          showToast('新增失敗：' + err);
        }
      } else {
        localTodos.unshift({ id: uid(), listId: 'inbox', text, due: UI.day, dueTime: tm, done: false });
        saveLocalTodos();
        showToast(`已加入今日計畫：${text}`);
      }
      render();
      return;
    }

    if (e.target.id === 'napListForm') {
      e.preventDefault();
      const inp = $('#napListIn');
      const text = (inp?.value || '').trim();
      if (!text) return;
      inp.value = '';
      if (G.connected) {
        try {
          const created = await invoke('google_add_task', { listId: G.defaultListId, title: text, dueDate: null, notes: null });
          if (created) G.tasks.unshift(created);
          showToast(`已新增待辦：${text}`);
        } catch (err) {
          showToast('新增失敗：' + err);
        }
      } else {
        localTodos.unshift({ id: uid(), listId: 'inbox', text, due: '', dueTime: '', done: false });
        saveLocalTodos();
        showToast(`已新增待辦：${text}`);
      }
      render();
      return;
    }

    if (e.target.id === 'sheetAddForm') {
      e.preventDefault();
      const fd = new FormData(e.target);
      const note = String(fd.get('note') || '').trim();
      const amt = Math.max(1, +fd.get('amt') || 0);
      if (!note || !amt) return;
      const date = parseSlashDate(fd.get('date')) || todayStr();
      const rawType = String(fd.get('type') || 'expense');
      const type = rawType === '__new__' ? 'expense' : rawType;
      const rawCat = String(fd.get('cat') || '其他');
      const cat = rawCat === '__new__' ? '其他' : rawCat;
      const rawPay = String(fd.get('pay') || '現金');
      const pay = rawPay === '__new__' ? '現金' : rawPay;
      const memo = String(fd.get('memo') || '').trim();
      const item = { id: uid(), date, type, note, cat, pay, amt, memo };
      DB.expenses.push(item);
      UI.moneyMonth = date.slice(0, 7);
      saveDB();
      showToast(`已新增${findMoneyType(type).label}：${note} ${moneyFmt(amt)}`, () => {
        DB.expenses = DB.expenses.filter(x => x.id !== item.id);
        saveDB();
      });
      render();
      $('#sheetAddForm input[name="note"]')?.focus();
      return;
    }

    if (e.target.id === 'ttTaskAddForm') {
      e.preventDefault();
      const inp = $('#ttTaskIn');
      const text = (inp?.value || '').trim();
      const due = $('#ttTaskDate')?.value || (UI.taskTime === 'today' ? todayStr() : '');
      if (!text) return;
      inp.value = '';
      const isCustomList = UI.taskList !== 'all' && !['today', 'week7', 'done'].includes(UI.taskList);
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
        const lid = isCustomList ? UI.taskList : (localTaskLists[0]?.id || 'inbox');
        const lObj = localTaskLists.find(l => l.id === lid);
        localTodos.unshift({ id: uid(), listId: lid, listTitle: lObj?.title || '收集箱', text, due, dueTime: '', done: false });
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
        const mType = String(fd.get('type') || 'expense');
        DB.expenses.push({
          id: uid(),
          type: mType === '__new__' ? 'expense' : mType,
          note: String(fd.get('note')).trim(),
          amt: Math.max(1, +fd.get('amt') || 0),
          cat: String(fd.get('cat') || '其他'),
          pay: String(fd.get('pay') || '現金'),
          date: parseSlashDate(fd.get('date')) || todayStr()
        });
        saveDB();
        showToast('已記錄收支');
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
      } else if (type === 'category') {
        const name = String(fd.get('name') || '').trim();
        if (name) {
          DB.budgets[name] = {
            limit: Math.max(100, +fd.get('limit') || 2000),
            color: String(fd.get('color') || '#60a5fa')
          };
          saveDB();
          showToast(`已新增分類「${name}」`);
        }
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
      } else if (type === 'streak') {
        const name = String(fd.get('name') || '').trim();
        if (name) {
          DB.streaks.push({
            id: uid(),
            name,
            since: parseSlashDate(fd.get('since')) || todayStr(),
            goal: Math.max(1, parseInt(fd.get('goal'), 10) || 30)
          });
          saveDB();
          showToast(`已新增連續紀錄「${name}」`);
        }
      } else if (type === 'tasklist') {
        const title = String(fd.get('title') || '').trim();
        if (title) {
          try {
            const created = await createTaskTypeList(title);
            if (created) {
              UI.taskList = created.id;
              showToast(`已建立任務類型「${created.title}」`);
            }
          } catch (err) {
            showToast('建立類型失敗：' + err);
          }
        }
      } else if (type === 'task') {
        await createTaskFromFields({
          title: fd.get('title'),
          status: String(fd.get('status') || 'todo'),
          due: String(fd.get('due') || ''),
          priority: String(fd.get('priority') || ''),
          tag: String(fd.get('tag') || ''),
          notes: String(fd.get('notes') || ''),
          listId: String(fd.get('listId') || '')
        });
      } else if (type === 'countdown') {
        const title = String(fd.get('title') || '').trim();
        const date = parseSlashDate(fd.get('date')) || todayStr();
        const startDate = parseSlashDate(fd.get('startDate')) || '';
        const time = String(fd.get('time') || '').trim();
        const rawCat = String(fd.get('cat') || '其他');
        const cat = rawCat === '__new__' ? '其他' : rawCat;
        const color = String(fd.get('color') || '#7c6df7');
        const note = String(fd.get('note') || '').trim();
        const pinned = !!e.target.querySelector('input[name="pinned"]')?.checked;
        const cdId = e.target.dataset.cdid || '';
        if (title) {
          if (pinned) DB.countdowns.forEach(x => { x.pinned = false; });
          const existing = cdId ? DB.countdowns.find(x => x.id === cdId) : null;
          if (existing) {
            Object.assign(existing, { title, date, time, startDate, cat, color, note, pinned });
            showToast(`已更新倒數日「${title}」`);
          } else {
            DB.countdowns.push({ id: uid(), title, date, time, startDate, cat, color, note, pinned });
            showToast(`已新增倒數日「${title}」`);
          }
          saveDB();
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
  $('#btnCollapseSb').addEventListener('click', () => { DB.sidebarCollapsed = !DB.sidebarCollapsed; saveDB(); applyTheme(); });
  $('#btnToIsland').addEventListener('click', () => invoke('open_island').catch(() => {}));
  $('#btnTheme')?.addEventListener('click', () => { DB.theme = DB.theme === 'dark' ? 'light' : 'dark'; saveDB(); applyTheme(); });
  $('#btnSync')?.addEventListener('click', () => syncGoogle(true));
  $('#btnQuit')?.addEventListener('click', () => invoke('quit_app').catch(() => {}));

  // Drag-and-drop sidebar reordering
  let dragNavKey = '';
  const sbNavEl = $('#sbNav');
  sbNavEl.addEventListener('dragstart', e => {
    const item = e.target.closest('[data-navkey]');
    if (!item) return;
    dragNavKey = item.dataset.navkey;
    item.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', dragNavKey);
  });
  sbNavEl.addEventListener('dragover', e => {
    if (!dragNavKey) return;
    const item = e.target.closest('[data-navkey]');
    if (!item || item.dataset.navkey === dragNavKey) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    sbNavEl.querySelectorAll('.drag-over').forEach(x => x.classList.remove('drag-over'));
    item.classList.add('drag-over');
  });
  sbNavEl.addEventListener('dragleave', e => {
    e.target.closest('[data-navkey]')?.classList.remove('drag-over');
  });
  sbNavEl.addEventListener('drop', e => {
    const item = e.target.closest('[data-navkey]');
    sbNavEl.querySelectorAll('.drag-over').forEach(x => x.classList.remove('drag-over'));
    if (!item || !dragNavKey || item.dataset.navkey === dragNavKey) return;
    e.preventDefault();
    const order = getOrderedNavItems().map(it => it[0]);
    const fromIdx = order.indexOf(dragNavKey);
    const toIdx = order.indexOf(item.dataset.navkey);
    if (fromIdx >= 0 && toIdx >= 0) {
      const [moved] = order.splice(fromIdx, 1);
      order.splice(toIdx, 0, moved);
      DB.navOrder = order;
      saveDB();
      renderNav();
      if (UI.view === 'settings' && UI.setTab === 'dash') render();
    }
  });
  sbNavEl.addEventListener('dragend', () => {
    dragNavKey = '';
    sbNavEl.querySelectorAll('.dragging, .drag-over').forEach(x => x.classList.remove('dragging', 'drag-over'));
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      $('#quickInput')?.focus();
    } else if (e.key === 'Escape' && !$('#modalBackdrop').hidden) {
      closeModal();
    }
  });

  /* ---------- TickTick Habit Right-Click Context Menu ---------- */
  document.addEventListener('contextmenu', e => {
    const row = e.target.closest('[data-habctx]');
    if (!row) return;
    e.preventDefault();
    const hid = row.dataset.habctx;
    const h = DB.habits.find(x => x.id === hid);
    const menu = $('#habCtxMenu');
    if (!h || !menu) return;
    menu.innerHTML = `
      <button class="ctx-item" data-act="editHabit" data-id="${h.id}">編輯</button>
      <button class="ctx-item" data-act="focusTask" data-id="${esc(h.name)}">開始專注</button>
      <button class="ctx-item" data-act="archiveHabit" data-id="${h.id}">存檔</button>
      <button class="ctx-item danger" data-act="delHabit" data-id="${h.id}">刪除</button>
    `;
    menu.hidden = false;
    const x = Math.min(e.clientX, window.innerWidth - 170);
    const y = Math.min(e.clientY, window.innerHeight - 160);
    menu.style.left = `${Math.max(8, x)}px`;
    menu.style.top = `${Math.max(8, y)}px`;
  });

  /* ---------- Dashboard Top-Center Dynamic Island Notification Banner ---------- */
  let dashNotifs = [];
  let dashSnzOpen = false;
  function computeDashSnoozeMs(opt) {
    const now = new Date();
    if (opt.endsWith('m')) return parseInt(opt, 10) * 60e3;
    if (opt.endsWith('h')) return parseInt(opt, 10) * 3600e3;
    if (opt === 'afternoon') {
      const t = new Date(now);
      t.setHours(14, 0, 0, 0);
      if (t.getTime() <= now.getTime() + 60e3) t.setDate(t.getDate() + 1);
      return t.getTime() - now.getTime();
    }
    if (opt === 'tomorrow') {
      const t = new Date(now);
      t.setDate(t.getDate() + 1);
      t.setHours(9, 0, 0, 0);
      return t.getTime() - now.getTime();
    }
    return 10 * 60e3;
  }
  function renderDashNotify() {
    const box = $('#dashNotify');
    if (!box) return;
    if (!dashNotifs.length) { box.hidden = true; return; }
    const n = dashNotifs[0];
    const kindMap = { cal: '行程提醒', task: '待辦提醒', habit: '習慣提醒', pomo: '番茄鐘' };
    const showDone = !!(n.task_id || n.kind === 'task' || n.kind === 'habit');
    box.hidden = false;
    box.innerHTML = `
      <div class="dn-top">
        <span class="dn-dot"></span>
        <span class="dn-kind">${esc(kindMap[n.kind] || '通知提醒')}${n.time_label ? ' · ' + esc(n.time_label) : ''}</span>
        ${dashNotifs.length > 1 ? `<span class="xs dim" style="margin-left:auto">1 / ${dashNotifs.length}</span>` : ''}
      </div>
      <div class="dn-title">${esc(n.title)}</div>
      ${n.body ? `<div class="dn-body">${esc(n.body)}</div>` : ''}
      <div class="dn-acts">
        ${showDone ? `<button class="btn-pri sm" data-dn="done">${n.kind === 'habit' ? '完成打卡' : '標記完成'}</button>` : `<button class="btn-pri sm" data-dn="dismiss">知道了</button>`}
        <button class="btn-sec" style="height:30px" data-dn="snzToggle">稍後提醒 ${dashSnzOpen ? '▴' : '▾'}</button>
        ${showDone ? `<button class="btn-sec" style="height:30px;margin-left:auto" data-dn="dismiss">關閉</button>` : ''}
      </div>
      ${dashSnzOpen ? `
        <div class="dn-snz-grid">
          <button class="dn-snz-opt" data-dn="snz" data-opt="5m">5 分鐘後</button>
          <button class="dn-snz-opt" data-dn="snz" data-opt="15m">15 分鐘後</button>
          <button class="dn-snz-opt" data-dn="snz" data-opt="30m">30 分鐘後</button>
          <button class="dn-snz-opt" data-dn="snz" data-opt="1h">1 小時後</button>
          <button class="dn-snz-opt" data-dn="snz" data-opt="3h">3 小時後</button>
          <button class="dn-snz-opt" data-dn="snz" data-opt="afternoon">今天下午</button>
          <button class="dn-snz-opt" data-dn="snz" data-opt="tomorrow">明天早上</button>
        </div>
      ` : ''}
    `;
  }
  $('#dashNotify')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-dn]');
    if (!btn || !dashNotifs.length) return;
    const act = btn.dataset.dn, cur = dashNotifs[0];
    if (act === 'snzToggle') { dashSnzOpen = !dashSnzOpen; renderDashNotify(); return; }
    if (act === 'snz') {
      const ms = computeDashSnoozeMs(btn.dataset.opt || '10m');
      const copy = Object.assign({}, cur, { id: uid() });
      dashNotifs.shift();
      dashSnzOpen = false;
      renderDashNotify();
      setTimeout(() => invoke('show_notification', { payload: copy }).catch(() => {}), ms);
      return;
    }
    if (act === 'done') {
      if (cur.kind === 'habit' && cur.task_id) {
        const h = DB.habits.find(x => x.id === cur.task_id);
        if (h) {
          const d = todayStr();
          DB.habitLogs[d] = DB.habitLogs[d] || {};
          DB.habitLogs[d][h.id] = Math.min(h.goal || 1, (DB.habitLogs[d][h.id] || 0) + (h.step || 1));
          saveDB();
          render();
        }
      } else if (cur.task_id) {
        if (G.connected) {
          const t = G.tasks.find(x => x.id === cur.task_id);
          if (t) {
            t.done = true;
            invoke('google_toggle_task', { listId: cur.list_id || t.list_id, taskId: t.id, done: true }).catch(() => {});
            render();
          }
        } else {
          const t = localTodos.find(x => x.id === cur.task_id);
          if (t) { t.done = true; saveLocalTodos(); render(); }
        }
      }
      dashNotifs.shift();
      dashSnzOpen = false;
      renderDashNotify();
      return;
    }
    if (act === 'dismiss') {
      dashNotifs.shift();
      dashSnzOpen = false;
      renderDashNotify();
    }
  });

  listen('dash-notify', ev => {
    const p = ev.payload;
    if (p && p.title && !dashNotifs.some(x => x.id === p.id)) {
      dashNotifs.push(p);
      renderDashNotify();
    }
  });
  listen('island-notify-clear', () => { dashNotifs = []; dashSnzOpen = false; renderDashNotify(); });

  listen('sticky-updated', ev => {
    if (ev.payload === 'dashboard') return;
    stickies = loadStickies();
    if (UI.view !== 'notes') return;
    const ae = document.activeElement;
    const editingSticky = stickyComposing || !!(ae && (ae.dataset?.stitle || ae.dataset?.sbody));
    if (editingSticky) {
      // Update only non-focused sticky inputs in place without destroying cursor/IME
      for (const n of stickies) {
        const tEl = document.querySelector(`[data-stitle="${CSS.escape(n.id)}"]`);
        const bEl = document.querySelector(`[data-sbody="${CSS.escape(n.id)}"]`);
        if (tEl && tEl !== ae) tEl.value = n.title || '';
        if (bEl && bEl !== ae) bEl.value = n.content || '';
      }
      return;
    }
    render();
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

  window.addEventListener('storage', ev => {
    if (!ev.key) return;
    if (ev.key === 'fi_pomo') {
      P = Object.assign(P, jget('fi_pomo', {}));
      renderSidebarPomo();
      if (UI.view === 'focus') render();
    } else if (ev.key === 'fi_pomo_logs') {
      pomoLogs = jget('fi_pomo_logs', []);
      if (UI.view === 'focus' || UI.view === 'today') render();
    } else if (ev.key === 'fi_water_logs') {
      const ae = document.activeElement;
      if (UI.view === 'today' && !(ae && /INPUT|TEXTAREA/.test(ae.tagName))) render();
    } else if (ev.key === 'fi_todos') {
      localTodos = jget('fi_todos', localTodos);
      const ae = document.activeElement;
      if ((UI.view === 'tasks' || UI.view === 'today') && !(ae && /INPUT|TEXTAREA/.test(ae.tagName))) render();
    }
  });

  /* ---------- Init ---------- */
  render();
  syncGoogle(false);
  setInterval(() => {
    if (P.running && pLeftMs() <= 0) {
      const mins = P.mode === 'short' ? 5 : P.mode === 'long' ? 15 : 25;
      const now = Date.now();
      P.running = false;
      P.endAt = 0;
      P.remMs = mins * 60e3;
      if (P.mode === 'focus') {
        pomoLogs.push({
          id: uid(),
          date: todayStr(),
          min: mins,
          title: P.todoTitle || '',
          source: P.source || (P.todoTitle ? 'task' : 'free'),
          startAt: P.startAt || (now - mins * 60e3),
          at: now
        });
        savePomoLogs();
      }
      P.startAt = 0;
      savePomo();
      showToast(P.mode === 'focus' ? `專注時間到！已記錄 ${mins} 分鐘` : '休息結束，準備開始下一輪專注！');
      invoke('show_notification', {
        payload: {
          id: uid(),
          title: P.todoTitle ? `專注完成：${P.todoTitle}` : '專注時間到',
          body: P.mode === 'focus' ? `已完成 ${mins} 分鐘專注，起來休息一下吧` : '休息結束，準備開始下一輪專注',
          time_label: '',
          kind: 'pomo',
          task_id: null,
          list_id: null
        }
      }).catch(() => {});
      if (UI.view === 'focus' || UI.view === 'today') render();
    }
    if (UI.view === 'focus') {
      const clk = $('.pomo-clock-lg');
      if (clk) clk.textContent = fmtMMSS(pLeftMs());
    }
    renderSidebarPomo();
    updateTopStatus();
  }, 1000);
})();
