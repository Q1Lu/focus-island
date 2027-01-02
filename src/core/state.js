/* Focus Island — Shared State, Persistence, Google Sync & Domain Helpers */
(() => {
  const FI = window.FI;
  const {
    invoke, pad, T0, todayStr, parseDate, addDays, daysInMonth, ymd,
    parseSlashDate, uid, jget, jset, rnd, parseTaskTime, taskDeadlineMs
  } = FI;

  /* ---------- Defaults & Seeds ---------- */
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
        else if (h.goal > 1 && r < dayEnergy + 0.2) {
          logs[d][h.id] = Math.max(h.step || 1, Math.round((h.goal * 0.5) / (h.step || 1)) * (h.step || 1));
        } else logs[d][h.id] = 0;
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

  const CUSTOM_PALETTE = ['#a78bfa', '#60a5fa', '#34d399', '#fb923c', '#f472b6', '#facc15', '#38bdf8'];
  const ACCENTS = [
    ['blue', '#0a84ff'],
    ['silver', '#e4e6ec'],
    ['sky', '#38bdf8'],
    ['indigo', '#7c6df7'],
    ['emerald', '#10b981'],
    ['amber', '#e5a93c']
  ];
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

  /* ---------- Persistent Dashboard DB ---------- */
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
  if (!DB.taskMeta || typeof DB.taskMeta !== 'object') DB.taskMeta = {};
  if (!Array.isArray(DB.moneyTypes) || !DB.moneyTypes.length) {
    DB.moneyTypes = [
      { id: 'expense', label: '支出', color: '#fb923c' },
      { id: 'income', label: '收入', color: '#34d399' }
    ];
  }
  if (!Array.isArray(DB.moneyPays) || !DB.moneyPays.length) {
    DB.moneyPays = [...PAY_METHODS];
  }
  if (!Array.isArray(DB.habitGroups) || !DB.habitGroups.length) {
    DB.habitGroups = ['早上', '下午', '晚上', '其他'];
  }
  if (!Array.isArray(DB.countdowns)) DB.countdowns = [];
  if (!Array.isArray(DB.countdownCats) || !DB.countdownCats.length) {
    DB.countdownCats = ['考試', '旅行', '生日', '紀念日', '工作', '其他'];
  }
  const saveDB = () => jset('fi_dash_v2', DB);

  /* ---------- Mutable Shared Store (Arrays/Primitives shared safely across modules) ---------- */
  // 同步 fi_set 的喝水目標與單位到 water 習慣，避免 ml 與「杯」單位不一致導致喝水提醒誤判已達標
  const _initSet = jget('fi_set', null);
  if (_initSet && Array.isArray(DB.habits)) {
    const _wh = DB.habits.find(h => h.id === 'water');
    if (_wh && Number(_initSet.waterGoal) > 0) {
      _wh.goal = Math.max(1, Number(_initSet.waterGoal));
      if (Number(_initSet.waterStep) > 0) _wh.step = Math.max(1, Number(_initSet.waterStep));
      if (_initSet.waterUnit) _wh.unit = _initSet.waterUnit;
    }
  }

  const P = Object.assign({
    mode: 'focus', running: false, endAt: 0, startAt: 0, remMs: 25 * 60e3, elapsedMs: 0, resumedAt: 0, cycles: 0, todoId: '', todoTitle: ''
  }, jget('fi_pomo', {}));

  const G = {
    connected: false, email: '', syncing: false,
    calendars: [], events: [], tasks: [], taskLists: [], defaultListId: '@default'
  };

  function loadStickies() {
    const arr = jget('fi_stickies', null);
    if (Array.isArray(arr) && arr.length) return arr;
    const init = [{ id: uid(), title: '隨手記', content: '', color: 'yellow', updatedAt: Date.now() }];
    jset('fi_stickies', init);
    return init;
  }

  const store = {
    pomoLogs: jget('fi_pomo_logs', []),
    pomoLogPath: '',
    localTodos: jget('fi_todos', [
      { id: 't1', text: '整理本週 Google Calendar 行程', due: T0, dueTime: '18:00', done: false },
      { id: 't2', text: '檢視本月分類預算與固定帳單', due: T0, dueTime: '', done: false },
      { id: 't3', text: '完成專題簡報大綱', due: addDays(T0, 2), dueTime: '14:00', done: false }
    ]),
    localTaskLists: jget('fi_local_tasklists', [
      { id: 'misc', title: '雜事' },
      { id: 'study', title: '學習' },
      { id: 'want', title: '想做的事' }
    ]),
    stickies: loadStickies(),
    stickyComposing: false
  };

  const UI = {
    view: 'today',
    day: T0,
    habitView: 'list',
    habitSel: '',
    taskView: 'table',
    taskList: 'all',
    taskTime: 'all',
    taskPrio: 'all',
    taskSort: 'due',
    taskLateOnly: false,
    taskSel: '',
    taskDoneOpen: true,
    cdFilter: 'all',
    cdCat: 'all',
    calMode: 'month',
    calFilterOpen: true,
    calLayers: { ev: true, tk: true, cd: true },
    calMonth: T0.slice(0, 7),
    calSel: T0,
    moneyTab: 'sheet',
    moneyMonth: T0.slice(0, 7),
    moneyDay: T0,
    moneyType: 'all',
    moneyCat: '',
    moneyQuery: '',
    pomoSrc: '',
    setTab: 'dash',
    goalExtra: 1000
  };

  const savePomo = () => jset('fi_pomo', P);
  const savePomoLogs = () => {
    jset('fi_pomo_logs', store.pomoLogs);
    invoke('save_pomo_logs', { data: JSON.stringify(store.pomoLogs, null, 2) })
      .then(p => { if (p) store.pomoLogPath = p; })
      .catch(() => {});
  };
  const saveLocalTodos = () => jset('fi_todos', store.localTodos);
  const saveLocalTaskLists = () => jset('fi_local_tasklists', store.localTaskLists);

  let stickySyncTimer = 0;
  function saveStickies(immediate = false) {
    jset('fi_stickies', store.stickies);
    clearTimeout(stickySyncTimer);
    if (immediate) {
      invoke('sticky_sync', { source: 'dashboard' }).catch(() => {});
    } else {
      stickySyncTimer = setTimeout(() => {
        invoke('sticky_sync', { source: 'dashboard' }).catch(() => {});
      }, 260);
    }
  }

  // Load persisted Pomodoro log file from disk on startup
  invoke('get_pomo_logs_path')
    .then(p => { if (p) { store.pomoLogPath = p; if (UI.view === 'focus') FI.render?.(); } })
    .catch(() => {});
  invoke('load_pomo_logs')
    .then(raw => {
      try {
        const arr = JSON.parse(raw || '[]');
        if (Array.isArray(arr) && arr.length) {
          store.pomoLogs = arr;
          jset('fi_pomo_logs', store.pomoLogs);
          if (UI.view === 'focus' || UI.view === 'today') FI.render?.();
        } else if (store.pomoLogs.length) {
          invoke('save_pomo_logs', { data: JSON.stringify(store.pomoLogs, null, 2) }).catch(() => {});
        }
      } catch (_) {}
    })
    .catch(() => {});

  /* ---------- Custom Options (Add + Safe Delete Helpers for Option B Manager) ---------- */
  const getMoneyTypes = () => DB.moneyTypes;
  const findMoneyType = id => DB.moneyTypes.find(t => t.id === id || t.label === id) || DB.moneyTypes[0];
  const getMoneyPays = () => DB.moneyPays;
  const getHabitGroups = () => DB.habitGroups;
  const getCountdownCats = () => DB.countdownCats;
  const getTaskTypeLists = () => (G.connected ? G.taskLists : store.localTaskLists);

  function addCustomCountdownCat(name) {
    const clean = String(name || '').trim();
    if (!clean) return '';
    if (!DB.countdownCats.includes(clean)) {
      DB.countdownCats.push(clean);
      saveDB();
    }
    return clean;
  }
  function deleteCustomCountdownCat(cat) {
    if (!DB.countdownCats.includes(cat)) return { ok: false, reason: '找不到此分類' };
    if (DB.countdownCats.length <= 1) return { ok: false, reason: '至少須保留一個倒數日分類' };
    DB.countdownCats = DB.countdownCats.filter(x => x !== cat);
    let reassigned = 0;
    const affected = DB.countdowns.filter(x => (x.cat || '其他') === cat);
    const fallback = cat !== '其他' ? '其他' : (DB.countdownCats[0] || '其他');
    if (affected.length) {
      if (!DB.countdownCats.includes(fallback)) DB.countdownCats.push(fallback);
      affected.forEach(x => { x.cat = fallback; reassigned++; });
    }
    if (UI.cdCat === cat) UI.cdCat = 'all';
    saveDB();
    return { ok: true, fallback, reassigned, msg: reassigned ? `已刪除「${cat}」，${reassigned} 筆改歸入「${fallback}」` : `已刪除分類「${cat}」` };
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
  function deleteCustomMoneyCat(cat) {
    const keys = Object.keys(DB.budgets);
    if (!DB.budgets[cat]) return { ok: false, reason: '找不到此分類' };
    if (keys.length <= 1) return { ok: false, reason: '至少須保留一個記帳分類' };
    delete DB.budgets[cat];
    let reassigned = 0;
    const affected = DB.expenses.filter(x => x.cat === cat);
    const fallback = cat !== '其他' ? '其他' : (Object.keys(DB.budgets)[0] || '其他');
    if (affected.length) {
      if (!DB.budgets[fallback]) DB.budgets[fallback] = { limit: 1500, color: '#94a3b8' };
      affected.forEach(x => { x.cat = fallback; reassigned++; });
    }
    if (UI.moneyCat === cat) UI.moneyCat = '';
    saveDB();
    return { ok: true, fallback, reassigned, msg: reassigned ? `已刪除分類「${cat}」，${reassigned} 筆紀錄已轉至「${fallback}」` : `已刪除分類「${cat}」` };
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
  function deleteCustomMoneyPay(pay) {
    if (!DB.moneyPays.includes(pay)) return { ok: false, reason: '找不到此付款方式' };
    if (DB.moneyPays.length <= 1) return { ok: false, reason: '至少須保留一種付款方式' };
    DB.moneyPays = DB.moneyPays.filter(x => x !== pay);
    const fallback = DB.moneyPays[0];
    let reassigned = 0;
    DB.expenses.forEach(x => {
      if ((x.pay || '') === pay) { x.pay = fallback; reassigned++; }
    });
    saveDB();
    return { ok: true, fallback, reassigned, msg: reassigned ? `已刪除「${pay}」，${reassigned} 筆紀錄改為「${fallback}」` : `已刪除付款方式「${pay}」` };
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
  function deleteCustomMoneyType(id) {
    if (id === 'expense' || id === 'income') {
      return { ok: false, reason: '內建「支出 / 收入」類型不可刪除' };
    }
    const target = DB.moneyTypes.find(t => t.id === id);
    if (!target) return { ok: false, reason: '找不到此類型' };
    DB.moneyTypes = DB.moneyTypes.filter(t => t.id !== id);
    let reassigned = 0;
    DB.expenses.forEach(x => {
      if (x.type === id) { x.type = 'expense'; reassigned++; }
    });
    saveDB();
    return { ok: true, reassigned, msg: reassigned ? `已刪除「${target.label}」，${reassigned} 筆改為「支出」` : `已刪除類型「${target.label}」` };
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
  function deleteCustomHabitGroup(group) {
    if (!DB.habitGroups.includes(group)) return { ok: false, reason: '找不到此習慣分類' };
    if (DB.habitGroups.length <= 1) return { ok: false, reason: '至少須保留一個習慣分類' };
    DB.habitGroups = DB.habitGroups.filter(x => x !== group);
    let reassigned = 0;
    const affected = DB.habits.filter(h => (h.group || '其他') === group);
    const fallback = group !== '其他' ? '其他' : (DB.habitGroups[0] || '其他');
    if (affected.length) {
      if (!DB.habitGroups.includes(fallback)) DB.habitGroups.push(fallback);
      affected.forEach(h => { h.group = fallback; reassigned++; });
    }
    saveDB();
    return { ok: true, fallback, reassigned, msg: reassigned ? `已刪除「${group}」，${reassigned} 個習慣改歸入「${fallback}」` : `已刪除分類「${group}」` };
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
    }
    const existing = store.localTaskLists.find(l => l.title === clean);
    if (existing) return existing;
    const nl = { id: uid(), title: clean };
    store.localTaskLists.push(nl);
    saveLocalTaskLists();
    return nl;
  }
  function deleteLocalTaskList(id) {
    if (G.connected) return { ok: false, reason: 'Google Tasks 雲端清單請於 Google Tasks 管理刪除' };
    const target = store.localTaskLists.find(l => l.id === id);
    if (!target) return { ok: false, reason: '找不到此類型清單' };
    if (store.localTaskLists.length <= 1) return { ok: false, reason: '至少須保留一個任務類型' };
    store.localTaskLists = store.localTaskLists.filter(l => l.id !== id);
    const fallback = store.localTaskLists[0];
    let reassigned = 0;
    store.localTodos.forEach(t => {
      if (t.listId === id) {
        t.listId = fallback.id;
        t.listTitle = fallback.title;
        reassigned++;
      }
    });
    if (UI.taskList === id) UI.taskList = 'all';
    saveLocalTaskLists();
    saveLocalTodos();
    return { ok: true, fallback: fallback.title, reassigned, msg: reassigned ? `已刪除「${target.title}」，${reassigned} 項任務已移至「${fallback.title}」` : `已刪除類型「${target.title}」` };
  }

  /* ---------- Google Sync ---------- */
  async function syncGoogle(manual = false) {
    if (G.syncing) return;
    G.syncing = true;
    FI.updateTopStatus?.();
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
        if (manual) FI.showToast?.('Google Calendar 與 Tasks 已同步');
      } else if (manual) {
        FI.showToast?.('尚未連接 Google 帳號（請在動態島 → 設定中登入）');
      }
    } catch (e) {
      if (manual) FI.showToast?.('同步失敗：' + e);
    }
    G.syncing = false;
    FI.updateTopStatus?.();
    FI.render?.();
  }

  /* ---------- Cross-View Domain Helpers ---------- */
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
    return store.localTodos.map(t => {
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
          FI.showToast?.(`已移至「${moved.list_title || '新清單'}」`);
        }
      } catch (err) {
        FI.showToast?.('移動清單失敗：' + err);
      }
      FI.render?.();
    } else {
      const t = store.localTodos.find(x => x.id === tid);
      const lObj = store.localTaskLists.find(l => l.id === toLid);
      if (t) {
        t.listId = toLid;
        t.listTitle = lObj?.title || '';
        saveLocalTodos();
        FI.showToast?.(`已切換類型為「${t.listTitle}」`);
        FI.render?.();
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
        FI.showToast?.(`已新增任務：${text}`);
      } catch (err) {
        FI.showToast?.('新增失敗：' + err);
        return false;
      }
    } else {
      const lid = isCustomList ? listId : (UI.taskList !== 'all' ? UI.taskList : (store.localTaskLists[0]?.id || 'misc'));
      const lObj = store.localTaskLists.find(l => l.id === lid);
      const id = uid();
      store.localTodos.unshift({
        id, listId: lid, listTitle: lObj?.title || '雜事', text,
        due: dueNorm, dueTime: '', notes: String(notes || '').trim(), done: false
      });
      saveLocalTodos();
      setTaskMeta(id, metaPatch);
      FI.showToast?.(`已新增任務：${text}`);
    }
    FI.render?.();
    return true;
  }

  function getEventsForDate(dateStr) {
    if (!G.connected) return [];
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

  /* ---------- Habit & Finance Calculations ---------- */
  const habVal = (d, h) => DB.habitLogs[d]?.[h.id] || 0;
  const habRate = (d, hId = '') => {
    const list = hId ? DB.habits.filter(h => h.id === hId) : DB.habits;
    if (!list.length) return 0;
    return list.reduce((s, h) => s + Math.min(1, habVal(d, h) / h.goal), 0) / list.length;
  };
  const habDoneCount = d => DB.habits.filter(h => habVal(d, h) >= h.goal).length;
  const habTotalDays = h => Object.keys(DB.habitLogs).filter(ds => (DB.habitLogs[ds]?.[h.id] || 0) >= h.goal).length;
  const habStreak = h => {
    let n = 0, cur = todayStr();
    if (habVal(cur, h) < h.goal) cur = addDays(cur, -1);
    while (habVal(cur, h) >= h.goal && n < 365) { n++; cur = addDays(cur, -1); }
    return n;
  };

  const spentOn = (prefix, cat = '') => DB.expenses
    .filter(x => x.date.startsWith(prefix) && (x.type || 'expense') !== 'income' && (!cat || x.cat === cat))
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
      totalBudget, monthSpent, todaySpent, daysLeft,
      remaining: totalBudget - monthSpent,
      safeToday: dailyPlan - todaySpent,
      dailyPlan
    };
  }

  /* ---------- Pomodoro Helpers ---------- */
  const isCountup = () => P.mode === 'countup';
  const pModeDurMs = mode => {
    const s = jget('fi_set', {});
    if (mode === 'short') return Math.max(1, Number(s.shortMin) || 5) * 60e3;
    if (mode === 'long') return Math.max(1, Number(s.longMin) || 15) * 60e3;
    return Math.max(1, Number(s.focusMin) || 25) * 60e3;
  };
  const pLeftMs = () => (isCountup() ? Infinity : (P.running ? Math.max(0, P.endAt - Date.now()) : P.remMs));
  const pElapsedMs = () => {
    if (isCountup()) {
      return (P.elapsedMs || 0) + (P.running && P.resumedAt ? Math.max(0, Date.now() - P.resumedAt) : 0);
    }
    return Math.max(0, pModeDurMs(P.mode) - pLeftMs());
  };
  const pDisplayMs = () => (isCountup() ? pElapsedMs() : pLeftMs());
  const fmtPomoClock = (ms, isUp = false) => {
    const s = isUp ? Math.floor(Math.max(0, ms) / 1000) : Math.ceil(Math.max(0, ms) / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
  };
  function stopPomoAlarmFromDash() {
    jset('fi_pomo_alarm', null);
  }
  function togglePomo(taskTitle = '', source = '') {
    if (jget('fi_pomo_alarm', null)) stopPomoAlarmFromDash();
    if (taskTitle) {
      P.todoTitle = taskTitle;
      if (source) P.source = source;
      if (!isCountup()) {
        P.mode = 'focus';
        P.remMs = pModeDurMs('focus');
        P.endAt = Date.now() + P.remMs;
      } else {
        P.elapsedMs = 0;
        P.resumedAt = Date.now();
        P.endAt = 0;
      }
      P.running = true;
      P.startAt = Date.now();
    } else if (isCountup()) {
      if (P.running) {
        P.elapsedMs = pElapsedMs();
        P.resumedAt = 0;
        P.running = false;
      } else {
        const now = Date.now();
        if (!P.startAt) P.startAt = now;
        P.resumedAt = now;
        P.running = true;
      }
    } else if (P.running) {
      P.remMs = pLeftMs();
      P.running = false;
      P.endAt = 0;
    } else {
      const ms = P.remMs > 1000 ? P.remMs : pModeDurMs(P.mode);
      if (!P.startAt) P.startAt = Date.now();
      P.running = true;
      P.endAt = Date.now() + ms;
    }
    savePomo();
    FI.renderSidebarPomo?.();
    if (UI.view === 'today' || UI.view === 'focus') FI.render?.();
  }

  Object.assign(FI, {
    DEFAULT_HABITS, DEFAULT_BUDGETS, PAY_METHODS, DEFAULT_PROJECTS,
    CUSTOM_PALETTE, ACCENTS, NAV_ITEMS,
    DB, P, G, UI, store,
    saveDB, savePomo, savePomoLogs, saveLocalTodos, saveLocalTaskLists,
    loadStickies, saveStickies,
    getMoneyTypes, findMoneyType, getMoneyPays, getHabitGroups, getCountdownCats, getTaskTypeLists,
    addCustomCountdownCat, deleteCustomCountdownCat,
    addCustomMoneyCat, deleteCustomMoneyCat,
    addCustomMoneyPay, deleteCustomMoneyPay,
    addCustomMoneyType, deleteCustomMoneyType,
    addCustomHabitGroup, deleteCustomHabitGroup,
    createTaskTypeList, deleteLocalTaskList,
    syncGoogle,
    getTaskMeta, setTaskMeta, taskTypeColorClass, getAllTasks, moveTaskToList, createTaskFromFields,
    getEventsForDate,
    habVal, habRate, habDoneCount, habTotalDays, habStreak,
    spentOn, safeToSpendInfo,
    isCountup, pModeDurMs, pLeftMs, pElapsedMs, pDisplayMs, fmtPomoClock, stopPomoAlarmFromDash, togglePomo
  });
})();
