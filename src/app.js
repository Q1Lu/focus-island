/* Focus Island — Dynamic Island Frontend (Phase 3+: Multi-Calendar & Tasks Tab) */
const T = window.__TAURI__;
const invoke = (cmd, args) => T?.core?.invoke ? T.core.invoke(cmd, args) : Promise.resolve(null);
const listen = (ev, cb) => T?.event?.listen ? T.event.listen(ev, cb) : Promise.resolve(() => {});

const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const WD = ['日', '一', '二', '三', '四', '五', '六'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const fmtSlashDate = ymd => (ymd ? String(ymd).replace(/-/g, '/') : '');
const parseSlashDate = raw => {
  const s = String(raw || '').trim();
  if (!s) return '';
  let m = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (m) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  m = s.match(/^(\d{1,2})[\/\-](\d{1,2})$/);
  if (m) return `${new Date().getFullYear()}-${pad(+m[1])}-${pad(+m[2])}`;
  return '';
};
const jget = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } };
const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/* ---------- 極簡單色線框 SVG 圖示庫（只留線條邊緣，無填色） ---------- */
const SVG_PATHS = {
  today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
  tasks: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4" cy="6" r="1.2"/><circle cx="4" cy="12" r="1.2"/><circle cx="4" cy="18" r="1.2"/>',
  focus: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6M12 2v3"/>',
  habit: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  play: '<polygon points="6 4 20 12 6 20 6 4"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  refresh: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
  ext: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
  video: '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
  battery: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2"/>',
  charging: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M11 9l-2 3h3l-2 3"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  keyboard: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M8 13h8"/>',
  appearance: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/>',
  info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  gemini: '<path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2z"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  close: '<path d="M18 6L6 18M6 6l12 12"/>',
  power: '<path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/>',
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  droplet: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  sticky: '<path d="M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3z"/><polyline points="14 3 14 9 20 9"/><line x1="8" y1="13" x2="14" y2="13"/><line x1="11" y1="10" x2="11" y2="16"/>'
};
const ic = (name, cls = '') => `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${SVG_PATHS[name] || ''}</svg>`;

/* ---------- 設定 ---------- */
const SET = Object.assign({
  size: '100',
  style: 'classic',
  open: 'hover',
  glass: false,
  tint: 92,
  autoMinimize: true,
  minimizeSec: 10,
  autoHideFullscreen: true,
  screen: 'primary',
  focusMin: 25,
  shortMin: 5,
  longMin: 15,
  every: 4,
  sound: true,
  waterGoal: 2000,
  waterStep: 250,
  waterUnit: 'ml',
  waterRemOn: false,
  waterRemEvery: 60,
  waterRemStart: '09:00',
  waterRemEnd: '22:00',
  winNotifPopup: true,
  calIds: null,          // null = 尚未自訂（首次自動全選非提醒日曆）
  taskListIds: null,     // null = 全部清單
  activeTaskList: 'all', // Tasks 分頁目前檢視的分類（'all' 或 listId）
  autostart: false
}, jget('fi_set', {}));
const saveSet = () => jset('fi_set', SET);

/* ---------- Google Calendar & Tasks 狀態 ---------- */
const G = {
  connected: false,
  has_creds: false,
  client_id: '',
  has_secret: false,
  email: '',
  busy: false,
  syncing: false,
  err: '',
  lastSync: 0,
  calendars: [],
  events: [],
  taskLists: [],
  tasks: [],
  defaultListId: '@default'
};
const _rawRemEvs = jget('fi_rem_evs', {});
const remindedEvents = (_rawRemEvs && typeof _rawRemEvs === 'object' && !Array.isArray(_rawRemEvs)) ? _rawRemEvs : {};
let lastRemEvCleanDay = '';
let cachedTmrStr = '';

/* ---------- 本機備援待辦（未連 Google 時使用） ---------- */
let localTodos = jget('fi_todos', []);
const saveLocalTodos = () => jset('fi_todos', localTodos);
let lastDone = null;

function selectedTaskListIds() {
  if (!Array.isArray(SET.taskListIds) || !SET.taskListIds.length) return null;
  const valid = SET.taskListIds.filter(id => G.taskLists.some(l => l.id === id));
  return valid.length ? valid : null;
}

function parseTaskTime(notes) {
  if (!notes) return '';
  const m = notes.match(/\[(\d{1,2}):(\d{2})\]/) || notes.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (!m) return '';
  const h = +m[1], min = +m[2];
  if (h > 23 || min > 59) return '';
  return `${pad(h)}:${pad(min)}`;
}

function resolveTaskTime(title, due, notes) {
  const fromNotes = parseTaskTime(notes);
  if (fromNotes) return fromNotes;
  if (due && G.events.length) {
    const clean = title.trim();
    const hit = G.events.find(ev => !ev.all_day && ev.date === due && ev.start && ev.title.trim() === clean);
    if (hit) return hit.start;
  }
  return '';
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

function activeTasks() {
  if (!G.connected) {
    return localTodos.map(t => {
      const due = t.due || '';
      const notes = t.notes || '';
      const dueTime = t.dueTime || parseTaskTime(notes);
      return {
        id: t.id, listId: '', listTitle: '', text: t.text, notes, due, dueTime,
        dl: taskDeadlineMs(due, dueTime),
        done: !!t.done, completedAt: t.doneAt ? new Date(t.doneAt).toISOString() : '', isGoogle: false
      };
    });
  }
  const allow = selectedTaskListIds();
  return G.tasks
    .filter(t => !allow || allow.includes(t.list_id))
    .map(t => {
      const notes = t.notes || '';
      const dueTime = resolveTaskTime(t.title, t.due, notes);
      return {
        id: t.id, listId: t.list_id, listTitle: t.list_title, text: t.title, notes, due: t.due, dueTime,
        dl: taskDeadlineMs(t.due, dueTime),
        done: t.done, completedAt: t.completed_at, isGoogle: true
      };
    });
}

async function refreshGoogleStatus() {
  const st = await invoke('google_status');
  if (st) Object.assign(G, st);
  if (G.connected) syncGoogle(false);
}

async function syncGoogle(manual = false) {
  if (!G.connected || G.syncing) return;
  G.syncing = true;
  if (manual) G.err = '';
  render();
  try {
    const cals = await invoke('google_list_calendars');
    if (Array.isArray(cals)) {
      G.calendars = cals;
      if (!Array.isArray(SET.calIds)) {
        // 首次自動勾選所有一般日曆（排除舊版生活手帳提醒日曆）
        SET.calIds = cals.filter(c => !c.name.startsWith('生活手帳・')).map(c => c.id);
        if (!SET.calIds.length && cals.length) SET.calIds = [cals[0].id];
        saveSet();
      }
    }
    const calIds = Array.isArray(SET.calIds) && SET.calIds.length ? SET.calIds : ['primary'];
    const [evs, tp] = await Promise.all([
      invoke('google_get_events', { calendarIds: calIds }),
      invoke('google_get_tasks')
    ]);
    if (Array.isArray(evs)) G.events = evs;
    if (tp && Array.isArray(tp.tasks)) {
      G.tasks = tp.tasks;
      G.taskLists = Array.isArray(tp.lists) ? tp.lists : [];
      G.defaultListId = tp.default_list_id || '@default';
      if (!Array.isArray(SET.taskListIds) && G.taskLists.length) {
        SET.taskListIds = G.taskLists.map(l => l.id);
        saveSet();
      }
    }
    G.lastSync = Date.now();
    G.err = '';
    if (manual) flash('Google 已同步', 2200);
  } catch (e) {
    G.err = String(e || '同步失敗');
    if (manual) flash('同步失敗，請檢查設定', 3500);
  }
  G.syncing = false;
  render();
  if (isSetting && (setSec === 'gcal' || setSec === 'gtasks')) renderSettings();
}

function nextUpcomingEvent() {
  const ds = todayStr(), now = Date.now();
  return G.events.find(ev => !ev.all_day && ev.date === ds && ev.start_ms && ev.start_ms + 15 * 60e3 > now) || null;
}

function cleanRemindedEvents(ds) {
  if (lastRemEvCleanDay === ds) return;
  lastRemEvCleanDay = ds;
  const base = new Date(`${ds}T00:00:00`);
  if (!Number.isFinite(base.getTime())) return;
  const tmr = new Date(base.getTime());
  tmr.setDate(tmr.getDate() + 1);
  cachedTmrStr = `${tmr.getFullYear()}-${pad(tmr.getMonth() + 1)}-${pad(tmr.getDate())}`;
  const cutoff = new Date(base.getTime());
  cutoff.setDate(cutoff.getDate() - 1);
  const cutoffMs = cutoff.getTime();
  let changed = false;
  for (const [k, v] of Object.entries(remindedEvents)) {
    const ts = typeof v === 'number' && Number.isFinite(v) ? v : 0;
    if (ts < cutoffMs) {
      delete remindedEvents[k];
      changed = true;
    }
  }
  if (changed) jset('fi_rem_evs', remindedEvents);
}

function formatEventReminderBody(ev, mins) {
  if (mins === 0) return '行程現在開始';
  const prefix = ev.all_day ? '全天' : (ev.start || '');
  const head = prefix ? `${prefix} 行程將在 ` : '行程將在 ';
  if (mins < 60) return `${head}${mins} 分鐘後開始`;
  const dur = mins >= 1440 && mins % 1440 === 0
    ? `${mins / 1440} 天`
    : (mins % 60 === 0 ? `${mins / 60} 小時` : `${mins} 分鐘`);
  return `${head}${dur}後開始`;
}

function checkEventReminders() {
  if (!G.connected) return;
  const now = Date.now(), ds = todayStr();
  cleanRemindedEvents(ds);
  let dirty = false;

  for (const ev of G.events) {
    if (!Array.isArray(ev.reminder_mins) || ev.reminder_mins.length === 0) continue;
    const eventStartMs = !ev.all_day && typeof ev.start_ms === 'number' && Number.isFinite(ev.start_ms)
      ? ev.start_ms
      : (ev.all_day && ev.date ? new Date(`${ev.date}T00:00:00`).getTime() : NaN);
    if (!Number.isFinite(eventStartMs)) continue;

    for (const mins of ev.reminder_mins) {
      if (typeof mins !== 'number' || !Number.isFinite(mins) || mins < 0) continue;
      const triggerMs = eventStartMs - mins * 60e3;
      if (now < triggerMs || now > triggerMs + 5 * 60e3) continue;
      if (mins > 0 && now >= eventStartMs + 60e3) continue;

      const key = `${ev.id}|${eventStartMs}|${mins}`;
      if (Object.prototype.hasOwnProperty.call(remindedEvents, key)) continue;

      remindedEvents[key] = Math.max(now, eventStartMs);
      dirty = true;
      const dayLabel = ev.date === ds ? '今天' : ev.date === cachedTmrStr ? '明天' : fmtSlashDate(ev.date || ds);
      const timePart = ev.all_day ? '全天' : (ev.start || '');
      sysNotify(ev.title, formatEventReminderBody(ev, mins), {
        kind: 'cal',
        timeLabel: timePart ? `${dayLabel}, ${timePart}` : dayLabel
      });
    }
  }
  if (dirty) jset('fi_rem_evs', remindedEvents);
}

const remindedTasks = new Set();
function checkTaskReminders() {
  const now = Date.now();
  for (const t of activeTasks()) {
    if (t.done || !t.dueTime || !t.dl) continue;
    const diff = t.dl - now;
    const key = `${t.id}|${t.dl}`;
    if (diff <= 0 && diff > -60e3 && !remindedTasks.has(key)) {
      remindedTasks.add(key);
      sysNotify(t.text, `預定時間 ${t.dueTime}`, {
        kind: 'task',
        timeLabel: `今天, ${t.dueTime}`,
        taskId: t.id,
        listId: t.listId || ''
      });
    }
  }
}

/* ---------- 番茄鐘 ---------- */
const PLABEL = { focus: '專注', countup: '正向', short: '短休息', long: '長休息' };
const P = Object.assign({
  mode: 'focus',
  running: false,
  endAt: 0,
  startAt: 0,
  remMs: 25 * 60e3,
  elapsedMs: 0,
  resumedAt: 0,
  cycles: 0,
  todoId: '',
  todoTitle: ''
}, jget('fi_pomo', {}));
if (!PLABEL[P.mode]) P.mode = 'focus';
let pomoLogs = jget('fi_pomo_logs', []);
const savePomo = () => jset('fi_pomo', P);
const savePomoLogs = () => {
  jset('fi_pomo_logs', pomoLogs);
  invoke('save_pomo_logs', { data: JSON.stringify(pomoLogs, null, 2) }).catch(() => {});
};
invoke('load_pomo_logs').then(raw => {
  try {
    const arr = JSON.parse(raw || '[]');
    if (Array.isArray(arr) && arr.length) {
      pomoLogs = arr;
      jset('fi_pomo_logs', pomoLogs);
    } else if (pomoLogs.length) {
      invoke('save_pomo_logs', { data: JSON.stringify(pomoLogs, null, 2) }).catch(() => {});
    }
  } catch (_) {}
}).catch(() => {});

let pomoEditing = false;
const isCountup = () => P.mode === 'countup';
const pDur = m => (m === 'focus' ? SET.focusMin : m === 'short' ? SET.shortMin : m === 'long' ? SET.longMin : SET.focusMin) * 60e3;
const curModeMin = () => (P.mode === 'focus' ? SET.focusMin : P.mode === 'short' ? SET.shortMin : SET.longMin);
function setModeMinutes(mins) {
  if (isCountup()) return;
  const v = Math.max(1, Math.min(180, Math.round(mins)));
  if (P.mode === 'focus') SET.focusMin = v;
  else if (P.mode === 'short') SET.shortMin = v;
  else SET.longMin = v;
  saveSet();
  if (!P.running) {
    P.remMs = v * 60e3;
    P.startAt = 0;
    savePomo();
  }
  render();
}
const pLeft = () => isCountup() ? Infinity : (P.running ? Math.max(0, P.endAt - Date.now()) : P.remMs);
const pElapsed = () => {
  if (isCountup()) {
    return (P.elapsedMs || 0) + (P.running && P.resumedAt ? Math.max(0, Date.now() - P.resumedAt) : 0);
  }
  return Math.max(0, pDur(P.mode) - pLeft());
};
const pDisplayMs = () => (isCountup() ? pElapsed() : pLeft());
const pStarted = () => isCountup()
  ? (P.running || (P.elapsedMs || 0) >= 500)
  : (P.running || P.remMs < pDur(P.mode) - 500);
const fmtClock = (ms, isUp = false) => {
  const s = isUp ? Math.floor(Math.max(0, ms) / 1000) : Math.ceil(Math.max(0, ms) / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
};
const taskTitle = id => activeTasks().find(x => x.id === id)?.text || P.todoTitle || '';

function beep() {
  if (!SET.sound) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [880, 1174.66].forEach((freq, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.16);
      g.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + i * 0.16 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.16 + 0.35);
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.16);
      o.stop(ctx.currentTime + i * 0.16 + 0.36);
    });
  } catch {}
}

/* ---------- 番茄鐘持續鬧鈴（響到手動按掉為止） ---------- */
let pomoAlarmTimer = 0;
let pomoAlarmStopTimer = 0;
let pomoAlarmCtx = null;
const isPomoAlarmRinging = () => !!pomoAlarmTimer;

function playAlarmChime() {
  if (!SET.sound) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!pomoAlarmCtx || pomoAlarmCtx.state === 'closed') pomoAlarmCtx = new AC();
    if (pomoAlarmCtx.state === 'suspended') pomoAlarmCtx.resume().catch(() => {});
    const t0 = pomoAlarmCtx.currentTime + 0.02;
    const notes = [
      { f: 880, at: 0.00, d: 0.18 },
      { f: 1174.66, at: 0.19, d: 0.18 },
      { f: 1318.51, at: 0.38, d: 0.28 },
      { f: 880, at: 0.78, d: 0.18 },
      { f: 1174.66, at: 0.97, d: 0.18 },
      { f: 1318.51, at: 1.16, d: 0.32 }
    ];
    for (const n of notes) {
      const o = pomoAlarmCtx.createOscillator();
      const g = pomoAlarmCtx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(n.f, t0 + n.at);
      g.gain.setValueAtTime(0.001, t0 + n.at);
      g.gain.exponentialRampToValueAtTime(0.24, t0 + n.at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + n.at + n.d);
      o.connect(g);
      g.connect(pomoAlarmCtx.destination);
      o.start(t0 + n.at);
      o.stop(t0 + n.at + n.d + 0.02);
    }
  } catch {}
}

function startPomoAlarmSound() {
  stopPomoAlarmSound();
  playAlarmChime();
  pomoAlarmTimer = setInterval(playAlarmChime, 2200);
  // 安全上限 5 分鐘自動停，避免人離開電腦無限響鈴
  pomoAlarmStopTimer = setTimeout(() => stopPomoAlarm(), 5 * 60e3);
}

function stopPomoAlarmSound() {
  if (pomoAlarmTimer) { clearInterval(pomoAlarmTimer); pomoAlarmTimer = 0; }
  if (pomoAlarmStopTimer) { clearTimeout(pomoAlarmStopTimer); pomoAlarmStopTimer = 0; }
  if (pomoAlarmCtx) {
    try { pomoAlarmCtx.close(); } catch {}
    pomoAlarmCtx = null;
  }
}

function triggerPomoAlarm(title, body) {
  const id = uid();
  const payload = {
    id,
    title,
    body,
    time_label: formatNotifyTime(),
    kind: 'pomo_alarm',
    task_id: null,
    list_id: null
  };
  jset('fi_pomo_alarm', { id, title, body, startedAt: Date.now() });
  startPomoAlarmSound();
  invoke('show_notification', { payload }).catch(() => pushIslandNotif(payload));
  if (isSetting && setSec === 'pomo') renderSettings();
}

function stopPomoAlarm() {
  stopPomoAlarmSound();
  jset('fi_pomo_alarm', null);
  islandNotifs = islandNotifs.filter(x => x.kind !== 'pomo_alarm');
  islandSnzOpenId = '';
  if (isSetting && setSec === 'pomo') renderSettings();
  render();
  fitBounds(true);
}

function formatNotifyTime() {
  const d = new Date();
  const h = d.getHours();
  const period = h < 12 ? '上午' : '下午';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `今天, ${period} ${h12}:${pad(d.getMinutes())}`;
}

async function sysNotify(title, body, opts = {}) {
  flash(`${title} ${body}`);
  beep();
  try {
    await invoke('show_notification', {
      payload: {
        id: uid(),
        title,
        body,
        time_label: opts.timeLabel || formatNotifyTime(),
        kind: opts.kind || 'task',
        task_id: opts.taskId || null,
        list_id: opts.listId || null
      }
    });
  } catch {}
}

function pSetMode(m) {
  P.mode = PLABEL[m] ? m : 'focus';
  P.running = false;
  P.remMs = P.mode === 'countup' ? 0 : pDur(P.mode);
  P.elapsedMs = 0;
  P.resumedAt = 0;
  P.endAt = 0;
  P.startAt = 0;
  savePomo();
}

function pStartPause() {
  if (isPomoAlarmRinging()) stopPomoAlarm();
  if (isCountup()) {
    if (P.running) {
      P.elapsedMs = pElapsed();
      P.resumedAt = 0;
      P.running = false;
      flash('正向計時已暫停');
    } else {
      const now = Date.now();
      if (!P.startAt) P.startAt = now;
      P.resumedAt = now;
      P.running = true;
      flash('開始正向計時');
    }
  } else if (P.running) {
    P.remMs = pLeft();
    P.running = false;
    P.endAt = 0;
    flash('番茄鐘已暫停');
  } else {
    const ms = P.remMs > 1000 ? P.remMs : pDur(P.mode);
    if (!P.startAt) P.startAt = Date.now();
    P.running = true;
    P.endAt = Date.now() + ms;
    flash(P.mode === 'focus' ? '開始專注' : '開始休息');
  }
  savePomo();
  render();
}

function pFinish(auto = false) {
  if (isCountup()) {
    const spentMs = pElapsed();
    if (spentMs < 5000) {
      pSetMode('countup');
      flash('計時未滿 5 秒，已重設');
      render();
      return;
    }
    const min = Math.max(1, Math.round(spentMs / 60e3));
    const endMs = Date.now();
    const startMs = P.startAt || (endMs - spentMs);
    const title = taskTitle(P.todoId);
    pomoLogs.push({ id: uid(), date: todayStr(), min, mode: 'countup', todoId: P.todoId, source: P.source || (P.todoId ? 'task' : 'free'), title, startAt: startMs, at: endMs });
    savePomoLogs();
    pSetMode('countup');
    flash(`已記錄 ${min} 分鐘正向專注`);
    render();
    return;
  }
  if (P.mode === 'focus') {
    const spentMs = pDur('focus') - pLeft();
    const min = Math.max(1, Math.round(spentMs / 60e3));
    const endMs = Date.now();
    const startMs = P.startAt || (endMs - min * 60e3);
    const title = taskTitle(P.todoId);
    if (spentMs >= 60e3 || auto) {
      pomoLogs.push({ id: uid(), date: todayStr(), min, mode: 'focus', todoId: P.todoId, source: P.source || (P.todoId ? 'task' : 'free'), title, startAt: startMs, at: endMs });
      savePomoLogs();
    }
    P.cycles += 1;
    const next = P.cycles % SET.every === 0 ? 'long' : 'short';
    pSetMode(next);
    if (auto) triggerPomoAlarm(title ? `專注時間到：${title}` : '專注時間到！', `已完成 ${min} 分鐘，起來休息一下吧`);
    else flash(`已記錄 ${min} 分鐘專注`);
  } else {
    pSetMode('focus');
    if (auto) triggerPomoAlarm('休息結束！', '準備好進入下一輪專注了嗎？');
  }
  render();
}

/* ---------- 畫面與分頁狀態 ---------- */
const PAGES = [
  ['today', 'today', '今天'],
  ['tasks', 'tasks', '待辦'],
  ['focus', 'focus', '專注'],
  ['water', 'droplet', '喝水'],
  ['cal', 'cal', '行程'],
  ['gemini', 'gemini', 'Gemini']
];
let curTab = jget('fi_tab', 'today');
if (!PAGES.some(x => x[0] === curTab)) curTab = 'today';
let isOpen = false;
let isMini = false;
let lastActiveAt = Date.now();
let isSetting = false;
let setSec = 'general';
let msgTxt = '', msgUntil = 0;
let BAT = null;
navigator.getBattery?.().then(b => { BAT = b; }).catch(() => {});

/* ---------- 喝水共享資料（與儀表板首頁雙向同步） ---------- */
function getTodayWater() {
  const d = todayStr();
  const logs = jget('fi_water_logs', {});
  if (typeof logs[d] === 'number') return logs[d];
  const db = jget('fi_dash_v2', null);
  return Number(db?.habitLogs?.[d]?.water || 0);
}
function syncWaterGoalToDash(syncRem = false) {
  const db = jget('fi_dash_v2', null);
  if (!db || !Array.isArray(db.habits)) return;
  const wh = db.habits.find(h => h.id === 'water');
  if (wh) {
    wh.goal = Math.max(1, Number(SET.waterGoal) || 2000);
    wh.step = Math.max(1, Number(SET.waterStep) || 250);
    wh.unit = SET.waterUnit || 'ml';
    if (syncRem) {
      if (SET.waterRemOn) {
        wh.remMode = 'interval';
        wh.remEveryMin = Math.max(5, Number(SET.waterRemEvery) || 60);
        wh.remStart = SET.waterRemStart || '09:00';
        wh.remEnd = SET.waterRemEnd || '22:00';
      } else if (wh.remMode === 'interval') {
        wh.remMode = 'none';
      }
    }
    jset('fi_dash_v2', db);
  }
}
function addWater(delta) {
  const d = todayStr();
  const logs = jget('fi_water_logs', {});
  const next = Math.max(0, getTodayWater() + delta);
  logs[d] = next;
  jset('fi_water_logs', logs);
  const db = jget('fi_dash_v2', null);
  if (db) {
    db.habitLogs = db.habitLogs || {};
    db.habitLogs[d] = db.habitLogs[d] || {};
    db.habitLogs[d].water = next;
    jset('fi_dash_v2', db);
  }
  const goal = Math.max(1, Number(SET.waterGoal) || 2000);
  if (delta > 0 && next >= goal && next - delta < goal) {
    flash(`喝水達標 ${next}/${goal} ${SET.waterUnit || 'ml'}！`, 3500);
  }
  render();
}

/* ---------- 動態島精簡通知橫幅（Nusa 風格：App 提醒 + Windows 系統通知） ---------- */
let islandNotifs = [];
let islandSnzOpenId = '';
let winToast = null;
let winToastTimer = 0;
let winNotif = { supported: true, access: 'unspecified', items: [], error: '' };
const isToasting = () => islandNotifs.length > 0 || !!winToast;

function touchActivity() {
  lastActiveAt = Date.now();
}

function wakeFromMini() {
  lastActiveAt = Date.now();
  if (isMini) {
    isMini = false;
    render();
  }
}

function checkAutoMinimize() {
  if (isSetting || isOpen || hiddenByFullscreen || isToasting()) return;
  if (!SET.autoMinimize) {
    if (isMini) isMini = false;
    return;
  }
  const now = Date.now();
  if (lastDone && now < lastDone.until) return;
  if (msgTxt && now < msgUntil) return;
  const sec = Math.max(3, Math.min(300, Number(SET.minimizeSec) || 10));
  if (!isMini && now - lastActiveAt >= sec * 1000) {
    isMini = true;
  }
}

function renderMiniBar() {
  const prog = $('isMiniProg');
  if (!prog) return;
  if (P.running) {
    const frac = isCountup()
      ? ((pElapsed() % (60 * 60e3)) / (60 * 60e3))
      : (1 - pLeft() / pDur(P.mode));
    prog.style.width = `${Math.round(Math.max(0.06, Math.min(1, frac)) * 100)}%`;
  } else {
    prog.style.width = '0';
  }
}

function flash(text, ms = 4000) {
  msgTxt = text;
  msgUntil = Date.now() + ms;
  lastActiveAt = Date.now();
  isMini = false;
  render();
}

function applyLook() {
  const r = document.documentElement;
  const db = jget('fi_dash_v2', {});
  const acc = ISLAND_ACCENTS[db.accent] ? db.accent : 'blue';
  r.dataset.accent = acc;
  r.style.setProperty('--isz', ({ '100': 1, '115': 1.15, '130': 1.3 }[SET.size] || 1));
  r.style.setProperty('--ga', (Math.min(100, Math.max(60, SET.tint)) / 100).toFixed(2));
  r.style.setProperty('--is-accent', ISLAND_ACCENTS[acc]);
  r.classList.toggle('is-float', SET.style === 'floating');
  r.classList.toggle('is-glass', !!SET.glass);
  r.classList.toggle('is-setting', isSetting);
}

const isH = (id, h) => { const el = $(id); if (el && el._h !== h) { el._h = h; el.innerHTML = h; } };
const clockStr = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
function batHtml() {
  if (!BAT || (BAT.charging && BAT.level >= 1 && BAT.chargingTime === 0)) return '';
  const p = Math.round(BAT.level * 100);
  return `<span class="is-bat${!BAT.charging && p <= 20 ? ' low' : ''}">${ic(BAT.charging ? 'charging' : 'battery', 'ic-sm')}${p}%</span>`;
}
function todayCounts() {
  const ds = todayStr();
  const list = activeTasks().filter(x => !x.done || (x.completedAt && x.completedAt.slice(0, 10) === ds));
  const done = list.filter(x => x.done).length;
  return { done, total: list.length };
}
function ringHtml() {
  const c = todayCounts();
  if (!c.total) return '';
  return `<span class="is-ring">${c.done}/${c.total}</span>`;
}

function renderPill() {
  const d = new Date(), clk = `<b class="is-clock">${clockStr()}</b>`;
  const ne = nextUpcomingEvent();
  let mid = '';
  if (lastDone && Date.now() < lastDone.until) {
    mid = `${ic('check', 'ic-sm')}<span class="is-txt">已完成「${esc(lastDone.text)}」</span><button class="is-undo-pill" data-is="undo">復原</button>`;
  } else if (msgTxt && Date.now() < msgUntil) {
    mid = `<span class="is-txt">${esc(msgTxt)}</span>`;
  } else if (pStarted()) {
    const up = isCountup();
    const col = up ? '#34d399' : (P.mode === 'focus' ? '#f5f5f7' : '#a1a1aa');
    const label = (P.mode === 'focus' || up)
      ? (taskTitle(P.todoId) || (up ? '正向計時' : '專注中'))
      : PLABEL[P.mode];
    mid = `<span class="is-dot" style="background:${col}"></span><b class="is-num">${fmtClock(pDisplayMs(), up)}</b>${P.running ? '' : '<span class="is-dim">暫停</span>'}<span class="is-txt is-dim">${esc(label)}</span>`;
  } else if (ne && ne.start_ms - Date.now() <= 60 * 60e3) {
    mid = `${ic('cal', 'ic-sm')}<b class="is-num">${esc(ne.start)}</b><span class="is-txt">${esc(ne.title)}</span>`;
  } else {
    mid = `<span class="is-txt is-dim">${d.getMonth() + 1}/${d.getDate()}（${WD[d.getDay()]}）</span>`;
  }
  isH('isPill', clk + mid + ringHtml() + batHtml());
}

function renderCard() {
  const p = PAGES.find(x => x[0] === curTab) || PAGES[0];
  const d = new Date();
  isH('isTitle', `${ic(p[1], 'ic-sm')}<span>${p[2]}</span>`);
  isH('isHeadR', `${G.connected ? `<button data-is="gsync" class="is-mini" title="立即同步 Google">${ic('refresh', 'ic-sm')}</button>` : ''}<span class="is-dim">週${WD[d.getDay()]} ${d.getMonth() + 1}/${d.getDate()}</span><b>${clockStr()}</b>${batHtml()}`);
  isH('isDock', PAGES.map(([k, icon, n]) =>
    `<button data-is="tab" data-id="${k}" class="is-dk${k === curTab ? ' on' : ''}" title="${n}">${ic(icon)}</button>`
  ).join('') + `<span class="is-dk-sep"></span><button data-is="newSticky" class="is-dk" title="新增桌面便利貼">${ic('sticky')}</button><button data-is="dash" class="is-dk" title="開啟主視窗 (Alt+Shift+D)">${ic('dashboard')}</button><button data-is="set" class="is-dk" title="設定">${ic('settings')}</button>`);

  document.querySelectorAll('#isCard .is-pane').forEach(el => el.classList.toggle('on', el.dataset.pane === curTab));
  if (curTab === 'today') pgToday();
  else if (curTab === 'tasks') pgTasks();
  else if (curTab === 'focus') pgFocus();
  else if (curTab === 'water') pgWater();
  else if (curTab === 'cal') pgCal();
  else if (curTab === 'gemini') pgGemini();

  if (curTab === 'tasks') cdStart();
}

let cdRaf = 0;
function cdUpdateNow() {
  const now = Date.now();
  const els = document.querySelectorAll('#isTkList .tk-cdn[data-dl]');
  if (!els.length) return false;
  for (const el of els) {
    const dl = Number(el.dataset.dl);
    if (!Number.isFinite(dl)) continue;
    const diff = dl - now;
    el.textContent = fmtMsLeft(diff);
    const cls = 'tk-cdn ' + cdLevel(diff);
    if (el.className !== cls) el.className = cls;
  }
  return true;
}
function cdTick() {
  cdRaf = 0;
  if (!isOpen || isSetting || curTab !== 'tasks') return;
  if (!cdUpdateNow()) return;
  cdRaf = requestAnimationFrame(cdTick);
}
function cdStart() {
  if (!isOpen || isSetting || curTab !== 'tasks') return;
  cdUpdateNow();
  if (!cdRaf) cdRaf = requestAnimationFrame(cdTick);
}

function taskRowHtml(x, ds, showListTag = false, showCountdown = false) {
  if (showCountdown) {
    const hasMeta = x.dl != null || x.notes;
    const cdnHtml = x.dl != null
      ? `<span class="tk-cdn" data-dl="${x.dl}"></span>`
      : '';
    const noteHtml = x.notes ? `<span class="tk-note" title="${esc(x.notes)}">${esc(x.notes)}</span>` : '';
    return `<li>
      <button data-is="tg" data-id="${esc(x.id)}" data-lid="${esc(x.listId)}" class="is-chk" title="完成"></button>
      <div class="tk-item">
        <span class="is-ell" title="${esc(x.text)}">${esc(x.text)}</span>
        ${hasMeta ? `<div class="tk-meta">${cdnHtml}${noteHtml}</div>` : ''}
      </div>
      ${showListTag && x.listTitle ? `<span class="cal-tag">${esc(x.listTitle)}</span>` : ''}
      <button data-is="pomo" data-id="${esc(x.id)}" data-title="${esc(x.text)}" class="is-mini" title="用番茄鐘做這項">${ic('focus', 'ic-sm')}</button>
    </li>`;
  }
  return `<li>
    <button data-is="tg" data-id="${esc(x.id)}" data-lid="${esc(x.listId)}" class="is-chk" title="完成"></button>
    <span class="grow is-ell" title="${esc(x.text)}">${esc(x.text)}</span>
    ${showListTag && x.listTitle ? `<span class="cal-tag">${esc(x.listTitle)}</span>` : ''}
    ${x.due && x.due < ds ? '<span class="is-red">逾期</span>' : x.due === ds ? `<span class="is-dim is-s">${x.dueTime || '今天'}</span>` : x.due ? `<span class="is-dim is-s">${esc(fmtSlashDate(x.due))}${x.dueTime ? ' ' + esc(x.dueTime) : ''}</span>` : ''}
    <button data-is="pomo" data-id="${esc(x.id)}" data-title="${esc(x.text)}" class="is-mini" title="用番茄鐘做這項">${ic('focus', 'ic-sm')}</button>
  </li>`;
}

function pgToday() {
  const ds = todayStr();
  const c = todayCounts();
  const ne = nextUpcomingEvent();
  const undoHtml = lastDone && Date.now() < lastDone.until
    ? `<div class="is-undo-bar"><span class="grow is-ell">已完成「${esc(lastDone.text)}」</span><button class="is-undo-pill" data-is="undo">復原</button></div>`
    : '';
  const evBlock = !G.connected
    ? `<button class="is-ev-btn" data-is="set" data-sec="gcal">${ic('cal', 'ic-sm')}<span>連接 Google 日曆</span></button>`
    : ne
      ? `<div class="is-s is-ell" style="margin-top:6px;display:flex;align-items:center;gap:5px">${ic('cal', 'ic-sm')}<b>${esc(ne.start)}</b><span class="is-ell">${esc(ne.title)}</span></div>` +
        (ne.meet_url ? `<button class="is-ev-btn" data-is="openurl" data-url="${esc(ne.meet_url)}">${ic('video', 'ic-sm')}<span>加入會議</span></button>` : '')
      : `<div class="is-s is-dim" style="margin-top:6px;display:flex;align-items:center;gap:5px">${ic('cal', 'ic-sm')}<span>今日接下來無行程</span></div>`;

  isH('isTdL', `
    <div class="is-big">${c.done}<span class="is-unit">/${c.total}</span></div>
    <div class="is-dim is-s">${G.connected ? 'Google Tasks 進度' : '今日待辦完成'}</div>
    ${evBlock}
    ${undoHtml}
  `);

  const open = activeTasks().filter(x => !x.done);
  const due = open.filter(x => x.due && x.due <= ds);
  const rest = open.filter(x => !(x.due && x.due <= ds));
  const list = [...due, ...rest].slice(0, 12);
  isH('isTodo', list.map(x => taskRowHtml(x, ds, false, false)).join('') || '<li class="is-empty">目前沒有待辦</li>');

  const input = $('isAddText');
  if (input) input.placeholder = G.connected ? '＋ 新增 Google Task（Enter）' : '＋ 新增今天待辦（Enter）';
}

function pgTasks() {
  const ds = todayStr();
  if (!G.connected) {
    isH('isTkBar', '<span class="is-dim is-s">本機待辦（連接 Google 可同步所有 Tasks 分類）</span>');
    const open = activeTasks().filter(x => !x.done).sort((a, b) => (a.dl ?? Infinity) - (b.dl ?? Infinity));
    isH('isTkList', open.map(x => taskRowHtml(x, ds, false, true)).join('') || '<li class="is-empty">目前沒有待辦</li>');
    return;
  }
  const allow = selectedTaskListIds();
  const visibleLists = G.taskLists.filter(l => !allow || allow.includes(l.id));
  if (SET.activeTaskList !== 'all' && !visibleLists.some(l => l.id === SET.activeTaskList)) {
    SET.activeTaskList = 'all';
    saveSet();
  }
  const chips = [
    `<button data-is="tkcat" data-id="all" class="tk-chip${SET.activeTaskList === 'all' ? ' on' : ''}">全部</button>`,
    ...visibleLists.map(l => `<button data-is="tkcat" data-id="${esc(l.id)}" class="tk-chip${SET.activeTaskList === l.id ? ' on' : ''}">${esc(l.title)}</button>`)
  ].join('');
  isH('isTkBar', chips);

  const list = activeTasks()
    .filter(x => !x.done && (SET.activeTaskList === 'all' || x.listId === SET.activeTaskList))
    .sort((a, b) => (a.dl ?? Infinity) - (b.dl ?? Infinity));
  isH('isTkList', list.map(x => taskRowHtml(x, ds, SET.activeTaskList === 'all' && visibleLists.length > 1, true)).join('') || '<li class="is-empty">這個分類目前沒有待辦</li>');

  const curName = visibleLists.find(l => l.id === SET.activeTaskList)?.title;
  const input = $('isTkAddText');
  if (input) input.placeholder = curName ? `新增到「${curName}」…` : '新增待辦…';
}

function pgFocus() {
  const st = pStarted(), up = isCountup(), focus = P.mode === 'focus';
  const round = (P.cycles % SET.every) + (focus ? 1 : 0) || SET.every;
  const frac = up
    ? (st ? Math.max(0.08, (pElapsed() % (60 * 60e3)) / (60 * 60e3)) : 0)
    : (1 - pLeft() / pDur(P.mode));
  const canAdjust = !P.running && !up;
  const clockHtml = pomoEditing && canAdjust
    ? `<input id="pomoEditIn" class="pomo-edit" type="number" min="1" max="180" value="${curModeMin()}" />`
    : `<div id="pomoClock" class="is-big${canAdjust ? ' pickable' : ''}"${canAdjust ? ' data-is="pedit" title="點一下輸入分鐘數，或滾動滑鼠滾輪調整（Shift ±1 分）"' : ''}>${fmtClock(pDisplayMs(), up)}</div>`;
  const presetsHtml = canAdjust && focus
    ? `<div class="pomo-presets">${[15, 25, 45, 60].map(m => `<button data-is="ppreset" data-min="${m}" class="${SET.focusMin === m ? 'on' : ''}">${m}分</button>`).join('')}</div>`
    : '';
  const subLabel = up
    ? '正向計時・不限時長'
    : `${PLABEL[P.mode]}・第 ${Math.min(round, SET.every)}/${SET.every} 輪`;
  const stateLabel = up
    ? (P.running ? '持續計時中（手動結束）' : st ? '已暫停' : '按開始即可一直計時')
    : (P.running ? '進行中' : st ? '已暫停' : '滾輪或點擊調時間');
  isH('isFcL', `
    <div class="is-dim is-s">${subLabel}</div>
    ${clockHtml}
    <div class="is-s is-dim">${stateLabel}</div>
    <div class="is-bar"><i style="width:${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%"></i></div>
    ${presetsHtml}
  `);
  const ds = todayStr(), logs = pomoLogs.filter(x => x.date === ds);
  const mins = logs.reduce((s, x) => s + (x.min || 0), 0);
  const openTks = activeTasks().filter(x => !x.done).slice(0, 20);
  const dashDb = jget('fi_dash_v2', null);
  const todayMs = new Date(ds + 'T00:00:00').getTime();
  const cdItems = (Array.isArray(dashDb?.countdowns) ? dashDb.countdowns : []).map(c => {
    const dtMs = new Date((c.date || ds) + 'T00:00:00').getTime();
    const days = Math.round((dtMs - todayMs) / 864e5);
    const lbl = days > 0 ? `剩 ${days} 天` : days === 0 ? '今天' : `已過 ${Math.abs(days)} 天`;
    return { ...c, days, lbl };
  }).sort((a, b) => {
    const au = a.days >= 0 ? 0 : 1, bu = b.days >= 0 ? 0 : 1;
    if (au !== bu) return au - bu;
    return au === 0 ? a.days - b.days : b.days - a.days;
  }).slice(0, 15);
  const curTargetVal = P.targetKey || (P.todoId ? `task:${P.todoId}` : '');
  const curFocusLabel = P.todoTitle || taskTitle(P.todoId) || '';
  const targetSelHtml = `
    <select id="pomoTargetSel" class="is-in" style="margin-top:0;margin-bottom:5px;padding:3px 6px;font-size:11px;background:rgba(255,255,255,.08)" title="指定正在專注的待辦或倒數日">
      <option value="">自由專注（不指定）</option>
      ${openTks.length ? `<optgroup label="待辦清單 (Tasks)">${openTks.map(t => `<option value="task:${esc(t.id)}" data-title="${esc(t.text)}" ${curTargetVal === 'task:' + t.id ? 'selected' : ''}>${esc(t.text)}</option>`).join('')}</optgroup>` : ''}
      ${cdItems.length ? `<optgroup label="倒數日 (Countdown)">${cdItems.map(c => `<option value="cd:${esc(c.id)}" data-title="${esc(c.title)}" ${curTargetVal === 'cd:' + c.id || (P.source === 'countdown' && P.todoTitle === c.title) ? 'selected' : ''}>${esc(c.title)}（${esc(c.lbl)}）</option>`).join('')}</optgroup>` : ''}
    </select>
  `;
  isH('isFcR', `
    ${targetSelHtml}
    <div class="is-btns">
      <button data-is="go" class="is-btn is-pri" title="${P.running ? '暫停' : '開始'}">${ic(P.running ? 'pause' : 'play')}</button>
      ${(focus || up) && st ? `<button data-is="fin" class="is-btn" title="${up ? '結束並記錄時長' : '提早結束並記錄'}">${ic('stop')}</button>` : ''}
      <button data-is="preset" class="is-btn" title="重設">${ic('reset')}</button>
    </div>
    <div class="is-seg">
      ${Object.keys(PLABEL).map(m => `<button data-is="pmode" data-id="${m}" class="${P.mode === m ? 'on' : ''}">${PLABEL[m].replace('休息', '休')}</button>`).join('')}
    </div>
    <div class="is-dots">${Array.from({ length: SET.every }, (_, i) => `<i class="${i < P.cycles % SET.every ? 'on' : ''}"></i>`).join('')}</div>
    <div class="is-dim is-s is-ell">今天專注 ${mins} 分・${logs.length} 段${(focus || up) && curFocusLabel ? `・${esc(curFocusLabel)}` : ''}</div>
  `);
}

function pgWater() {
  const cur = getTodayWater();
  const goal = Math.max(1, Number(SET.waterGoal) || 2000);
  const step = Math.max(1, Number(SET.waterStep) || 250);
  const unit = SET.waterUnit || 'ml';
  const pct = Math.min(100, Math.round((cur / goal) * 100));
  const rem = Math.max(0, goal - cur);
  const db = jget('fi_dash_v2', null);
  const wh = db?.habits?.find(h => h.id === 'water');
  const remBadge = wh && wh.remMode && wh.remMode !== 'none'
    ? (wh.remMode === 'interval' ? `每 ${wh.remEveryMin || 60} 分鐘提醒` : `定點提醒已開`)
    : (SET.waterRemOn ? `每 ${SET.waterRemEvery || 60} 分鐘提醒` : '未開啟定時提醒');

  isH('isWtL', `
    <div class="wt-wrap">
      <div class="wt-cup"><i style="height:${pct}%"></i></div>
      <div class="grow">
        <div class="is-dim is-s">今日喝水進度・${esc(remBadge)}</div>
        <div class="wt-big">${cur}<span class="wt-unit">/${goal} ${esc(unit)}</span></div>
        <div class="is-s is-dim" style="margin-top:4px">${rem > 0 ? `還差 ${rem} ${esc(unit)}（${pct}%）` : '今日喝水目標已達成！'}</div>
        <div class="is-bar" style="margin-top:6px"><i style="width:${pct}%;background:var(--is-accent)"></i></div>
      </div>
    </div>
  `);

  const quickA = unit === '杯' ? 2 : 100;
  const quickB = unit === '杯' ? 3 : 500;
  isH('isWtR', `
    <div class="wt-acts">
      <button class="wt-pri-btn" data-is="waterAdd" data-delta="${step}">＋ 喝水 (+${step} ${esc(unit)})</button>
      <div class="wt-sub-row">
        <button class="wt-sm-btn" data-is="waterAdd" data-delta="-${step}">−${step}</button>
        <button class="wt-sm-btn" data-is="waterAdd" data-delta="${quickA}">+${quickA}</button>
        <button class="wt-sm-btn" data-is="waterAdd" data-delta="${quickB}">+${quickB}</button>
      </div>
      <button class="wt-cfg-btn" data-is="set" data-sec="water">${ic('settings', 'ic-sm')}<span>設定目標與喝水提醒</span></button>
    </div>
  `);
}

function fmtNotifTime(ms) {
  if (!ms) return 'now';
  if (Math.abs(Date.now() - ms) < 65e3) return 'now';
  const d = new Date(ms);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const TOAST_PALETTE = ['#6366f1', '#0ea5e9', '#10b981', '#f97316', '#ec4899', '#8b5cf6', '#eab308'];
function toastAppColor(name) {
  const s = String(name || '');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return TOAST_PALETTE[Math.abs(h) % TOAST_PALETTE.length];
}

function renderToast() {
  const n = islandNotifs[0];
  if (n) {
    if (n.kind === 'pomo_alarm') {
      isH('isToast', `
        <div class="nt-nusa-row is-alarm" data-is="ntStopAlarm">
          <div class="nt-nusa-ic nt-alarm-ic">${ic('bell', 'ic-sm')}</div>
          <div class="nt-nusa-mid">
            <div class="nt-nusa-title">${esc(n.title)}</div>
            <div class="nt-nusa-body">${esc(n.body || '番茄鐘鬧鈴響鈴中，點擊停止')}</div>
          </div>
          <div class="nt-alarm-badge">響鈴中</div>
        </div>
        <div class="nt-acts">
          <button class="nt-btn alarm-stop" data-is="ntStopAlarm">停止鬧鈴</button>
          <button class="nt-btn" data-is="ntAlarmNext">停止並開始下一段</button>
          <span class="grow"></span>
        </div>
      `);
      return;
    }

    const kindIcon = { cal: 'cal', task: 'tasks', habit: 'habit', pomo: 'focus' }[n.kind] || 'bell';
    const kindLabel = { cal: '行程提醒', task: '待辦提醒', habit: '習慣提醒', pomo: '番茄鐘' }[n.kind] || '提醒';
    const showDone = !!(n.task_id || n.kind === 'task' || n.kind === 'habit');
    const snzOpen = islandSnzOpenId === n.id;
    const moreBadge = islandNotifs.length > 1 ? ` +${islandNotifs.length - 1}` : '';
    const timeTxt = (n.time_label ? n.time_label.replace(/^今天,\s*/, '') : 'now') + moreBadge;

    isH('isToast', `
      <div class="nt-nusa-row" data-is="ntSnzToggle" data-id="${esc(n.id)}">
        <div class="nt-nusa-ic" style="--nt-bg:${getDashAccentHex()}">${ic(kindIcon, 'ic-sm')}</div>
        <div class="nt-nusa-mid">
          <div class="nt-nusa-title">${esc(n.title)}</div>
          <div class="nt-nusa-body">${esc(n.body || kindLabel)}</div>
        </div>
        <div class="nt-nusa-time">${esc(timeTxt)}</div>
      </div>
      <div class="nt-acts">
        ${showDone
          ? `<button class="nt-btn pri" data-is="ntDone" data-id="${esc(n.id)}">${n.task_id === 'water' ? '＋喝水打卡' : n.kind === 'habit' ? '完成打卡' : '標記完成'}</button>`
          : `<button class="nt-btn pri" data-is="ntDismiss" data-id="${esc(n.id)}">知道了</button>`}
        <button class="nt-btn" data-is="ntSnzToggle" data-id="${esc(n.id)}">稍後提醒 ${snzOpen ? '▴' : '▾'}</button>
        <span class="grow"></span>
        <button class="is-mini" data-is="ntDismiss" data-id="${esc(n.id)}" title="關閉">${ic('close', 'ic-sm')}</button>
      </div>
      ${snzOpen ? `
        <div class="nt-snz-grid">
          <button class="nt-snz-opt" data-is="ntSnz" data-id="${esc(n.id)}" data-opt="5m">5分後</button>
          <button class="nt-snz-opt" data-is="ntSnz" data-id="${esc(n.id)}" data-opt="15m">15分後</button>
          <button class="nt-snz-opt" data-is="ntSnz" data-id="${esc(n.id)}" data-opt="30m">30分後</button>
          <button class="nt-snz-opt" data-is="ntSnz" data-id="${esc(n.id)}" data-opt="1h">1小時後</button>
          <button class="nt-snz-opt" data-is="ntSnz" data-id="${esc(n.id)}" data-opt="3h">3小時後</button>
          <button class="nt-snz-opt" data-is="ntSnz" data-id="${esc(n.id)}" data-opt="afternoon">今天下午</button>
          <button class="nt-snz-opt" data-is="ntSnz" data-id="${esc(n.id)}" data-opt="tomorrow">明天早上</button>
        </div>
      ` : ''}
    `);
    return;
  }

  if (winToast) {
    const app = String(winToast.app || 'Windows').trim();
    const title = String(winToast.title || app || '通知').trim();
    const body = String(winToast.body || (app && app !== title ? app : '')).trim();
    const initial = (app || title).replace(/^[^\p{L}\p{N}]+/u, '').slice(0, 1).toUpperCase();
    const bg = toastAppColor(app || title);
    isH('isToast', `
      <div class="nt-nusa-row" data-is="ntWinDismiss" title="點擊關閉">
        <div class="nt-nusa-ic" style="--nt-bg:${bg}">${initial ? esc(initial) : ic('bell', 'ic-sm')}</div>
        <div class="nt-nusa-mid">
          <div class="nt-nusa-title">${esc(title)}</div>
          ${body ? `<div class="nt-nusa-body">${esc(body)}</div>` : ''}
        </div>
        <div class="nt-nusa-time">${esc(fmtNotifTime(winToast.created_ms))}</div>
      </div>
    `);
  }
}

function showWinToast(item) {
  if (!item || isSetting) return;
  winToast = item;
  clearTimeout(winToastTimer);
  winToastTimer = setTimeout(() => dismissWinToast(), 6000);
  isMini = false;
  isOpen = false;
  lastActiveAt = Date.now();
  leaveTicks = 0;
  applyLook();
  render();
  fitBounds(true);
}

function dismissWinToast() {
  clearTimeout(winToastTimer);
  winToastTimer = 0;
  if (!winToast) return;
  winToast = null;
  lastActiveAt = Date.now();
  render();
  fitBounds(true);
}

function pgCal() {
  if (!G.connected) {
    isH('isCal', `
      <div class="is-connect-box">
        ${ic('cal', 'ic-lg')}
        <b>Google Calendar & Tasks</b>
        <div class="is-dim is-s">登入 Google 帳號後，自動同步今明兩天行程與 Google Tasks（登入一次永久有效）。</div>
        <button data-is="set" data-sec="gcal" class="is-pill-btn pri">連接 Google 帳號</button>
      </div>
    `);
    return;
  }
  const ds = todayStr();
  const rows = G.events.map(ev => {
    const isTmr = ev.date > ds;
    const t = ev.all_day ? '全天' : ev.start;
    return `<li>
      <span class="cal-time">${esc(t)}</span>
      ${isTmr ? '<span class="cal-tag">明天</span>' : ''}
      <span class="grow is-ell" title="${esc(ev.title)}">${esc(ev.title)}</span>
      ${ev.meet_url ? `<button data-is="openurl" data-url="${esc(ev.meet_url)}" class="is-mini" title="開啟會議連結">${ic('ext', 'ic-sm')}</button>` : ''}
    </li>`;
  }).join('') || '<li class="is-empty">今明兩天沒有行程（可到設定勾選要顯示的日曆）</li>';

  const calCnt = Array.isArray(SET.calIds) ? SET.calIds.length : 1;
  const statusTxt = G.syncing ? '同步中…' : G.err ? G.err : `已勾選 ${calCnt} 個日曆・今明共 ${G.events.length} 筆`;
  isH('isCal', `
    <div class="cal-top"><span class="grow is-ell">${esc(statusTxt)}</span><button data-is="set" data-sec="gcal" class="is-mini" title="選擇日曆">${ic('settings', 'ic-sm')}</button><button data-is="gsync" class="is-mini" title="重新整理">${ic('refresh', 'ic-sm')}</button></div>
    <ul class="cal-list">${rows}</ul>
  `);
}

const GEM_SYNC_PROMPT = '請檢查我的 Google Tasks，把備註裡有 [HH:MM] 標記的待辦，依照該時間設定成該待辦的到期時間，並保留原本標題與備註。';
const GEM_SCHED_PROMPT = '請幫我設定排程：每天 08:00、13:00、19:00 掃描我的 Google Tasks，只要備註裡有 [HH:MM]（例如 [16:00]），就把該待辦的到期時間設成那個時間，並保留原本內容。';

async function copyAndOpenGemini(promptText, toastText) {
  try { await navigator.clipboard.writeText(promptText); } catch {}
  invoke('open_external_url', { url: 'https://gemini.google.com/app' }).catch(() => {});
  flash(toastText || '已複製指令並開啟 Gemini（Ctrl+V 貼上）', 3200);
}

function pgGemini() {
  if (document.activeElement?.id === 'isGemIn') return;
  const tagged = activeTasks().filter(x => !x.done && parseTaskTime(x.notes));
  const statusTxt = tagged.length
    ? `目前有 ${tagged.length} 筆待辦備註含 [HH:MM] 時間標記`
    : '目前沒有含 [HH:MM] 標記的未完成待辦';
  isH('isGem', `
    <div class="gem-box">
      <div class="is-s is-dim">${esc(statusTxt)}</div>
      <div class="gem-row">
        <button data-is="gemsync" class="gem-btn">${ic('gemini', 'ic-sm')}<span>複製同步時間指令並開啟</span></button>
        <button data-is="gemsched" class="gem-btn">${ic('cal', 'ic-sm')}<span>複製每日排程指令</span></button>
      </div>
      <form id="isGemForm" class="gem-form">
        <input id="isGemIn" class="is-in" placeholder="輸入指令，Enter 複製並開啟 Gemini…" autocomplete="off" />
        <button type="submit" class="tk-sub" title="複製並開啟 Gemini">↗</button>
      </form>
    </div>
  `);
}

/* ---------- 設定面板 ---------- */
let monitors = [];
async function openSettings(sec = 'general') {
  isSetting = true;
  setSec = sec;
  applyLook();
  await invoke('set_always_on_top', { enabled: false }).catch(() => {});
  monitors = (await invoke('get_monitors')) || [];
  try { SET.autostart = !!(await invoke('get_autostart')); } catch {}
  try { const st = await invoke('google_status'); if (st) Object.assign(G, st); } catch {}
  if (G.connected && !G.calendars.length) syncGoogle(false);
  const m = pickMonitor();
  const w = 620, h = 480;
  if (m) await invoke('set_island_bounds', { x: m.x + (m.width - w) / 2, y: m.y + (m.height - h) / 2, width: w, height: h });
  renderSettings();
}

async function closeSettings() {
  isSetting = false;
  isMini = false;
  lastActiveAt = Date.now();
  applyLook();
  await invoke('set_always_on_top', { enabled: true }).catch(() => {});
  render();
  fitBounds(true);
}

function googleAuthCardHtml() {
  return `<div class="st-h">Google 帳號（Calendar 與 Tasks 共用）</div>
    <div class="st-grp">
      <div class="st-col">
        <div class="st-sub">在 Google Cloud Console 啟用 <b>Calendar API</b> 與 <b>Tasks API</b>，建立一組「<b>桌面應用程式</b>」OAuth 憑證後貼上：</div>
        <label class="is-s">Client ID<input id="gCid" class="st-in full" value="${esc(G.client_id)}" placeholder="xxxx.apps.googleusercontent.com"></label>
        <label class="is-s">Client Secret${G.has_secret ? ' <span class="st-ok">（已儲存，留空不變）</span>' : ''}<input id="gCsec" type="password" class="st-in full" placeholder="GOCSPX-..."></label>
        <div class="st-actions">
          <button type="button" class="st-btn" id="gLoginBtn" ${G.busy ? 'disabled' : ''}>${G.busy ? '等待瀏覽器授權…' : G.connected ? '重新登入 Google' : '儲存並登入 Google'}</button>
          ${G.connected ? '<button type="button" class="st-btn" id="gSyncBtn">立即同步</button><button type="button" class="st-btn danger" id="gLogoutBtn">中斷連線</button>' : ''}
        </div>
        ${G.connected ? `<div class="st-ok">已連線：${esc(G.email || 'Google 帳號')}（自動續期）</div>` : ''}
        ${G.err ? `<div class="st-err">${esc(G.err)}</div>` : ''}
      </div>
    </div>`;
}

function renderSettings() {
  const navs = [
    ['general', 'settings', '一般'],
    ['appearance', 'appearance', '外觀'],
    ['water', 'droplet', '喝水'],
    ['pomo', 'focus', '番茄鐘'],
    ['gcal', 'cal', 'Google 日曆'],
    ['gtasks', 'tasks', 'Google Tasks'],
    ['shortcuts', 'keyboard', '快捷鍵'],
    ['about', 'info', '關於']
  ];
  $('isSetNav').innerHTML = navs.map(([k, icon, l]) =>
    `<button class="st-nav${k === setSec ? ' on' : ''}" data-snav="${k}">${ic(icon)}<span>${l}</span></button>`
  ).join('') + `<div class="st-nav-foot"><button class="st-nav danger" data-quit="1">${ic('power')}<span>結束程式</span></button></div>`;

  let html = `<button class="st-close" id="stClose" title="關閉 (Esc)">${ic('close', 'ic-sm')}</button>`;
  if (setSec === 'general') {
    const winStatusTxt = !winNotif.supported
      ? '此平台不支援'
      : winNotif.access === 'allowed'
        ? '已授權讀取 Windows 通知'
        : winNotif.access === 'denied'
          ? '權限遭拒（請至 Windows 隱私權設定開啟）'
          : '尚未授權（點右側啟用）';
    html += `<h2>一般</h2>
      <div class="st-h">系統行為</div>
      <div class="st-grp">
        <div class="st-row"><div class="grow">全螢幕自動隱藏<div class="st-sub">看影片、簡報或玩遊戲時自動收起</div></div><label class="st-sw"><input type="checkbox" data-chk="autoHideFullscreen" ${SET.autoHideFullscreen ? 'checked' : ''}><i></i></label></div>
        <div class="st-row"><div class="grow">Windows 開機自動啟動</div><label class="st-sw"><input type="checkbox" data-chk="autostart" ${SET.autostart ? 'checked' : ''}><i></i></label></div>
        <div class="st-row"><div class="grow">顯示螢幕</div><div class="st-seg">
          <button data-s="screen" data-v="primary" class="${SET.screen === 'primary' ? 'on' : ''}">主螢幕</button>
          <button data-s="screen" data-v="cursor" class="${SET.screen === 'cursor' ? 'on' : ''}">跟隨滑鼠</button>
        </div></div>
      </div>
      <div class="st-h">動態島通知橫幅</div>
      <div class="st-grp">
        <div class="st-row"><div class="grow">收到 Windows 通知時以精簡橫幅彈出<div class="st-sub">${winStatusTxt}</div></div><label class="st-sw"><input type="checkbox" data-chk="winNotifPopup" ${SET.winNotifPopup ? 'checked' : ''}><i></i></label></div>
        <div class="st-row"><div class="grow">Windows 通知存取權限<div class="st-sub">授權後可將其他 App 通知以精簡黑膠囊顯示於螢幕頂部</div></div>
          <div style="display:flex;gap:6px">
            <button type="button" class="st-btn" id="reqWinNotifBtn">授權讀取</button>
            <button type="button" class="st-btn" id="testNotifyBtn">測試通知</button>
          </div>
        </div>
        <div class="st-row"><div class="grow">終止 Focus Island<div class="st-sub">完全關閉動態島與背景常駐程式</div></div><button type="button" class="st-btn danger" data-quit="1">結束程式</button></div>
      </div>`;
  } else if (setSec === 'appearance') {
    html += `<h2>外觀</h2>
      <div class="st-h">動態島樣式</div>
      <div class="st-grp">
        <div class="st-row"><div class="grow">顯示位置樣式</div><div class="st-seg">
          <button data-s="style" data-v="classic" class="${SET.style === 'classic' ? 'on' : ''}">貼齊上緣</button>
          <button data-s="style" data-v="floating" class="${SET.style === 'floating' ? 'on' : ''}">懸浮膠囊</button>
        </div></div>
        <div class="st-row"><div class="grow">展開方式</div><div class="st-seg">
          <button data-s="open" data-v="hover" class="${SET.open === 'hover' ? 'on' : ''}">滑鼠移入</button>
          <button data-s="open" data-v="click" class="${SET.open === 'click' ? 'on' : ''}">點擊展開</button>
        </div></div>
        <div class="st-row"><div class="grow">縮放大小</div><div class="st-seg">
          ${['100', '115', '130'].map(z => `<button data-s="size" data-v="${z}" class="${SET.size === z ? 'on' : ''}">${z}%</button>`).join('')}
        </div></div>
        <div class="st-row"><div class="grow">微透背景</div><label class="st-sw"><input type="checkbox" data-chk="glass" ${SET.glass ? 'checked' : ''}><i></i></label></div>
      </div>
      <div class="st-h">閒置自動縮小</div>
      <div class="st-grp">
        <div class="st-row"><div class="grow">閒置時縮成極細橫黑線<div class="st-sub">未使用時貼齊最上方縮到最小，避免擋住視窗標題列</div></div><label class="st-sw"><input type="checkbox" data-chk="autoMinimize" ${SET.autoMinimize ? 'checked' : ''}><i></i></label></div>
        ${SET.autoMinimize ? `<div class="st-row"><div class="grow">閒置幾秒後縮小</div><span class="st-num"><input type="number" min="3" max="300" data-num="minimizeSec" value="${SET.minimizeSec}"></span></div>` : ''}
      </div>`;
  } else if (setSec === 'water') {
    html += `<h2>喝水</h2>
      <div class="st-h">每日喝水目標與增量（與儀表板首頁同步）</div>
      <div class="st-grp">
        <div class="st-row"><div class="grow">單位</div><div class="st-seg">
          <button data-s="waterUnit" data-v="ml" class="${(SET.waterUnit || 'ml') === 'ml' ? 'on' : ''}">ml（毫升）</button>
          <button data-s="waterUnit" data-v="杯" class="${SET.waterUnit === '杯' ? 'on' : ''}">杯</button>
        </div></div>
        <div class="st-row"><div class="grow">每日目標（${esc(SET.waterUnit || 'ml')}）<div class="st-sub">例如 2000 ml 或 3000 ml（或 8 杯）</div></div><span class="st-num"><input type="number" min="1" max="20000" data-num="waterGoal" value="${SET.waterGoal || 2000}"></span></div>
        <div class="st-row"><div class="grow">每次按「＋喝水」增加量（${esc(SET.waterUnit || 'ml')}）<div class="st-sub">例如每次 250 ml 或 300 ml（或 1 杯）</div></div><span class="st-num"><input type="number" min="1" max="5000" data-num="waterStep" value="${SET.waterStep || 250}"></span></div>
      </div>
      <div class="st-h">定時喝水提醒（未達目標時跳出動態島提醒）</div>
      <div class="st-grp">
        <div class="st-row"><div class="grow">開啟定時喝水提醒<div class="st-sub">與「習慣 → 喝水達標」同步，不重複提醒</div></div><label class="st-sw"><input type="checkbox" data-chk="waterRemOn" ${SET.waterRemOn ? 'checked' : ''}><i></i></label></div>
        ${SET.waterRemOn ? `
          <div class="st-row"><div class="grow">每隔幾分鐘提醒一次</div><span class="st-num"><input type="number" min="5" max="480" data-num="waterRemEvery" value="${SET.waterRemEvery || 60}"></span></div>
          <div class="st-row"><div class="grow">提醒時段</div><div style="display:flex;align-items:center;gap:6px"><input type="time" class="st-in" data-time="waterRemStart" value="${esc(SET.waterRemStart || '09:00')}"><span class="st-sub">至</span><input type="time" class="st-in" data-time="waterRemEnd" value="${esc(SET.waterRemEnd || '22:00')}"></div></div>
        ` : ''}
        <div class="st-row"><div class="grow">測試喝水提醒通知</div><button type="button" class="st-btn" id="testWaterRemBtn">立即測試</button></div>
      </div>`;
  } else if (setSec === 'pomo') {
    html += `<h2>番茄鐘</h2>
      <div class="st-grp">
        <div class="st-row"><div class="grow">專注時間（分鐘）</div><span class="st-num"><input type="number" min="1" max="120" data-num="focusMin" value="${SET.focusMin}"></span></div>
        <div class="st-row"><div class="grow">短休息（分鐘）</div><span class="st-num"><input type="number" min="1" max="60" data-num="shortMin" value="${SET.shortMin}"></span></div>
        <div class="st-row"><div class="grow">長休息（分鐘）</div><span class="st-num"><input type="number" min="1" max="60" data-num="longMin" value="${SET.longMin}"></span></div>
        <div class="st-row"><div class="grow">每幾輪一次長休息</div><span class="st-num"><input type="number" min="2" max="10" data-num="every" value="${SET.every}"></span></div>
        <div class="st-row"><div class="grow">時間到播放持續鬧鈴聲<div class="st-sub">倒數結束時持續響鈴並在動態島頂部顯示，直到手動按掉</div></div><label class="st-sw"><input type="checkbox" data-chk="sound" ${SET.sound ? 'checked' : ''}><i></i></label></div>
        <div class="st-row"><div class="grow">試聽鬧鈴聲</div><button type="button" class="st-btn" id="testAlarmBtn">${isPomoAlarmRinging() ? '停止鬧鈴' : '測試鬧鈴'}</button></div>
      </div>`;
  } else if (setSec === 'gcal') {
    const calRows = G.connected ? (G.calendars.length ? G.calendars.map(c => {
      const on = Array.isArray(SET.calIds) ? SET.calIds.includes(c.id) : c.primary;
      return `<div class="st-row"><div class="grow is-ell">${esc(c.name)}${c.primary ? ' <span class="st-sub">（主要）</span>' : ''}</div><label class="st-sw"><input type="checkbox" data-cal="${esc(c.id)}" ${on ? 'checked' : ''}><i></i></label></div>`;
    }).join('') : '<div class="st-row"><span class="st-sub">尚無日曆資料，請按上方「立即同步」</span></div>') : '';

    html += `<h2>Google 日曆</h2>
      ${googleAuthCardHtml()}
      ${G.connected ? `<div class="st-h">顯示的 Google 日曆（${G.calendars.length}）</div><div class="st-grp">${calRows}</div>` : ''}`;
  } else if (setSec === 'gtasks') {
    const tlRows = G.connected ? (G.taskLists.length ? G.taskLists.map(l => {
      const on = !Array.isArray(SET.taskListIds) || SET.taskListIds.includes(l.id);
      return `<div class="st-row"><div class="grow is-ell">${esc(l.title)}</div><label class="st-sw"><input type="checkbox" data-tlist="${esc(l.id)}" ${on ? 'checked' : ''}><i></i></label></div>`;
    }).join('') : '<div class="st-row"><span class="st-sub">尚無 Tasks 分類，請按「立即同步」</span></div>') : '';

    html += `<h2>Google Tasks</h2>
      ${!G.connected ? googleAuthCardHtml() : `
        <div class="st-h">同步狀態</div>
        <div class="st-grp">
          <div class="st-row">
            <div class="grow">已連線：${esc(G.email || 'Google 帳號')}</div>
            <button type="button" class="st-btn" id="gSyncBtn">立即同步</button>
          </div>
        </div>
        <div class="st-h">顯示的 Google Tasks 分類（${G.taskLists.length}）</div>
        <div class="st-grp">${tlRows}</div>
      `}`;
  } else if (setSec === 'shortcuts') {
    html += `<h2>快捷鍵</h2>
      <div class="st-h">全域快捷鍵</div>
      <div class="st-grp">
        <div class="st-row"><div class="grow">切換生活儀表板主視窗／動態島</div><b>Alt + Shift + D</b></div>
        <div class="st-row"><div class="grow">開始／暫停番茄鐘</div><b>Alt + Shift + P</b></div>
        <div class="st-row"><div class="grow">展開／收合動態島</div><b>Alt + Shift + I</b></div>
      </div>
      <div class="st-h">視窗內操作</div>
      <div class="st-grp">
        <div class="st-row"><div class="grow">收合動態島／關閉設定</div><b>Esc</b></div>
      </div>`;
  } else {
    html += `<h2>關於</h2>
      <div class="st-h">版本與自動更新</div>
      <div class="st-grp">
        <div class="st-col">
          <div style="display:flex;align-items:center;gap:10px">
            <div class="grow">Focus Island <span class="is-dim">v0.6.8</span></div>
            <button type="button" class="st-btn" id="updCheckBtn" ${UPD.busy ? 'disabled' : ''}>${UPD.busy ? '檢查中…' : '檢查更新'}</button>
            ${UPD.avail ? `<button type="button" class="st-btn" id="updInstallBtn" ${UPD.installing ? 'disabled' : ''}>${UPD.installing ? '下載更新中…' : `更新至 v${esc(UPD.avail.version)}`}</button>` : ''}
          </div>
          ${UPD.msg ? `<div class="${UPD.err ? 'st-err' : 'st-ok'}">${esc(UPD.msg)}</div>` : '<div class="st-sub">啟動時會自動在背景檢查 GitHub Releases 新版本。</div>'}
        </div>
      </div>`;
  }
  $('isSetMain').innerHTML = html;
}

/* ---------- 視窗大小、定位、懸停與全螢幕偵測 ---------- */
let curBounds = null;
let leaveTicks = 0;
let hiddenByFullscreen = false;

function pickMonitor(cursor) {
  if (!monitors.length) return null;
  if (SET.screen === 'cursor' && cursor) {
    const hit = monitors.find(m => cursor.x >= m.x && cursor.x <= m.x + m.width && cursor.y >= m.y && cursor.y <= m.y + m.height);
    if (hit) return hit;
  }
  return monitors.find(m => m.is_primary) || monitors[0];
}

const ISLAND_ACCENTS = {
  blue: '#0a84ff',
  silver: '#e4e6ec',
  sky: '#38bdf8',
  indigo: '#7c6df7',
  emerald: '#10b981',
  amber: '#e5a93c',
  orange: '#f97316',
  rose: '#f43f5e'
};
function getDashAccentHex() {
  const db = jget('fi_dash_v2', {});
  return ISLAND_ACCENTS[db.accent] || '#0a84ff';
}
function computeSnoozeMs(opt) {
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
function pushIslandNotif(payload) {
  if (!payload || !payload.title) return;
  if (islandNotifs.some(x => x.id === payload.id)) return;
  islandNotifs.unshift(payload);
  if (isSetting) return;
  isMini = false;
  isOpen = false;
  lastActiveAt = Date.now();
  leaveTicks = 0;
  applyLook();
  render();
  fitBounds(true);
}
async function refreshWinNotifs(requestAccess = false) {
  try {
    const snap = await invoke(requestAccess ? 'win_notif_request_access' : 'win_notif_list');
    if (snap) {
      winNotif = snap;
      if (isSetting && setSec === 'general') renderSettings();
    }
  } catch (_) {}
}

async function fitBounds(force = false, cursor = null) {
  if (isSetting) return;
  if (!monitors.length) monitors = (await invoke('get_monitors')) || [];
  const m = pickMonitor(cursor);
  if (!m) return;
  const toastActive = isToasting();
  const miniActive = !toastActive && !isOpen && isMini;
  const el = toastActive ? $('isToast') : isOpen ? $('isCard') : miniActive ? $('isMiniBar') : $('isPill');
  const z = ({ '100': 1, '115': 1.15, '130': 1.3 }[SET.size] || 1);
  const earPadX = !miniActive && SET.style === 'classic' ? (toastActive ? 32 : 36) : 0;
  const padY = !miniActive && SET.style === 'floating' ? 8 : 0;
  const rawW = el.offsetWidth || (toastActive ? 368 : miniActive ? 116 : isOpen ? 420 : 180);
  const rawH = el.offsetHeight || (toastActive ? 56 : miniActive ? 6 : isOpen ? 224 : 34);
  const w = Math.ceil((rawW + earPadX) * z);
  const h = Math.ceil((rawH + padY) * z);
  const b = { x: Math.round(m.x + (m.width - w) / 2), y: Math.round(m.y), width: w, height: h };
  if (!force && curBounds && ['x', 'y', 'width', 'height'].every(k => curBounds[k] === b[k])) return;
  curBounds = b;
  await invoke('set_island_bounds', b);
}

function setOpen(o) {
  if (o === isOpen) return;
  isOpen = o;
  isMini = false;
  lastActiveAt = Date.now();
  leaveTicks = 0;
  render();
  fitBounds(true);
}

const isTyping = () => {
  const a = document.activeElement;
  return !!(a && /INPUT|TEXTAREA/.test(a.tagName));
};

async function tickHover() {
  if (isSetting || hiddenByFullscreen || isToasting()) return;
  const c = await invoke('get_cursor_pos');
  if (!c || !curBounds) return;
  const r = curBounds;
  const marginX = isOpen ? 14 : 6;
  const marginY = isOpen ? 14 : isMini ? 4 : 6;
  const inside = c.x >= r.x - marginX && c.x <= r.x + r.width + marginX && c.y >= r.y - 2 && c.y <= r.y + r.height + marginY;
  if (!isOpen) {
    if (inside) {
      if (SET.open === 'hover') {
        setOpen(true);
      } else if (isMini) {
        wakeFromMini();
      } else {
        touchActivity();
      }
    } else if (SET.screen === 'cursor') {
      fitBounds(false, c);
    }
  } else {
    touchActivity();
    if (inside || isTyping()) leaveTicks = 0;
    else if (++leaveTicks >= 4) setOpen(false);
  }
}

async function tickFullscreen() {
  if (!SET.autoHideFullscreen || isSetting) {
    if (hiddenByFullscreen) { hiddenByFullscreen = false; await invoke('set_window_visible', { visible: true }); }
    return;
  }
  const fs = !!(await invoke('is_fullscreen_active'));
  if (fs !== hiddenByFullscreen) {
    hiddenByFullscreen = fs;
    if (fs && isOpen) setOpen(false);
    await invoke('set_window_visible', { visible: !fs });
  }
}

function render() {
  if (isSetting) return;
  const toastActive = isToasting();
  const miniActive = !toastActive && !isOpen && isMini;
  const root = $('island');
  root.classList.toggle('toasting', toastActive);
  root.classList.toggle('open', !toastActive && isOpen);
  root.classList.toggle('mini', miniActive);
  if (toastActive) renderToast();
  else if (miniActive) renderMiniBar();
  else renderPill();
  if (!toastActive && isOpen) renderCard();
  fitBounds(false);
}

async function addTaskWithText(text, listId, dueDate = null, notes = null, dueTime = '') {
  if (!text) return;
  const dateVal = dueDate || (dueTime ? todayStr() : null);
  const noteVal = notes || (dueTime ? `[${dueTime}]` : null);
  if (G.connected) {
    const targetList = listId && listId !== 'all' ? listId : (selectedTaskListIds()?.[0] || G.defaultListId);
    try {
      const created = await invoke('google_add_task', {
        listId: targetList,
        title: text,
        dueDate: dateVal || todayStr(),
        notes: noteVal
      });
      if (created) {
        const lObj = G.taskLists.find(l => l.id === targetList);
        if (lObj) created.list_title = lObj.title;
        G.tasks.unshift(created);
      }
      flash(noteVal ? `已新增待辦 ${noteVal}` : '已新增至 Google Tasks', 2500);
    } catch (err) {
      flash('新增失敗：' + err, 3500);
    }
  } else {
    localTodos.unshift({
      id: uid(),
      text,
      due: dateVal || todayStr(),
      dueTime: dueTime || '',
      notes: noteVal || '',
      done: false,
      created: Date.now()
    });
    saveLocalTodos();
    flash(noteVal ? `已加入待辦 ${noteVal}` : '已加入今日待辦', 2500);
  }
  render();
}

function commitPomoEdit(apply) {
  if (!pomoEditing) return;
  const inp = $('pomoEditIn');
  const val = inp ? parseInt(inp.value, 10) : NaN;
  pomoEditing = false;
  if (apply && Number.isFinite(val) && val >= 1) {
    setModeMinutes(val);
    return;
  }
  render();
}

/* ---------- 事件綁定 ---------- */
$('island').addEventListener('click', async e => {
  touchActivity();
  const b = e.target.closest('[data-is]');
  if (!b) {
    if (!isOpen && (e.target.closest('#isPill') || e.target.closest('#isMiniBar'))) setOpen(true);
    return;
  }
  const act = b.dataset.is, id = b.dataset.id;
  switch (act) {
    case 'tab': pomoEditing = false; curTab = id; jset('fi_tab', curTab); break;
    case 'prev': { pomoEditing = false; const i = PAGES.findIndex(x => x[0] === curTab); curTab = PAGES[(i - 1 + PAGES.length) % PAGES.length][0]; jset('fi_tab', curTab); break; }
    case 'next': { pomoEditing = false; const i = PAGES.findIndex(x => x[0] === curTab); curTab = PAGES[(i + 1) % PAGES.length][0]; jset('fi_tab', curTab); break; }
    case 'tkcat': SET.activeTaskList = id; saveSet(); break;
    case 'newSticky': {
      const list = jget('fi_stickies', []);
      const arr = Array.isArray(list) ? list : [];
      const created = { id: uid(), title: '', content: '', color: 'yellow', updatedAt: Date.now() };
      arr.unshift(created);
      jset('fi_stickies', arr);
      invoke('sticky_sync', { source: 'island' }).catch(() => {});
      invoke('open_sticky', { noteId: created.id }).catch(() => {});
      setOpen(false);
      return;
    }
    case 'dash': setOpen(false); invoke('open_dashboard').catch(() => {}); return;
    case 'set': openSettings(b.dataset.sec || 'general'); return;
    case 'gsync': syncGoogle(true); return;
    case 'openurl': if (b.dataset.url) invoke('open_external_url', { url: b.dataset.url }).catch(() => {}); return;
    case 'go': pomoEditing = false; pStartPause(); return;
    case 'fin': pFinish(false); return;
    case 'preset': pomoEditing = false; pSetMode(P.mode); break;
    case 'pmode': pomoEditing = false; if (P.running) flash('先暫停再切換模式'); else pSetMode(id); break;
    case 'pedit': {
      if (P.running) return;
      pomoEditing = true;
      render();
      const inp = $('pomoEditIn');
      if (inp) {
        inp.focus();
        inp.select();
        inp.onkeydown = ev => {
          if (ev.key === 'Enter') { ev.preventDefault(); commitPomoEdit(true); }
          else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); commitPomoEdit(false); }
        };
        inp.onblur = () => commitPomoEdit(true);
      }
      return;
    }
    case 'ppreset': {
      if (P.running) return;
      const m = parseInt(b.dataset.min, 10);
      if (Number.isFinite(m)) setModeMinutes(m);
      return;
    }
    case 'gemsync':
      copyAndOpenGemini(GEM_SYNC_PROMPT, '已複製同步時間指令並開啟 Gemini（Ctrl+V 貼上）');
      return;
    case 'gemsched':
      copyAndOpenGemini(GEM_SCHED_PROMPT, '已複製每日排程指令並開啟 Gemini（Ctrl+V 貼上）');
      return;
    case 'tg': {
      const lid = b.dataset.lid || '';
      if (G.connected) {
        const t = G.tasks.find(x => x.id === id);
        if (t) {
          t.done = true; t.completed_at = new Date().toISOString();
          lastDone = { id: t.id, listId: lid || t.list_id, text: t.title, isGoogle: true, until: Date.now() + 5000 };
          render();
          invoke('google_toggle_task', { listId: lid || t.list_id, taskId: t.id, done: true }).catch(err => {
            t.done = false; flash('同步失敗：' + err, 3500); render();
          });
        }
      } else {
        const t = localTodos.find(x => x.id === id);
        if (t) {
          t.done = true; t.doneAt = Date.now(); saveLocalTodos();
          lastDone = { id: t.id, listId: '', text: t.text, isGoogle: false, until: Date.now() + 5000 };
        }
      }
      break;
    }
    case 'undo': {
      if (lastDone) {
        const u = lastDone;
        lastDone = null;
        if (u.isGoogle) {
          const t = G.tasks.find(x => x.id === u.id);
          if (t) { t.done = false; t.completed_at = ''; }
          flash('已復原 Google Task', 2500);
          invoke('google_toggle_task', { listId: u.listId, taskId: u.id, done: false }).catch(err => flash('復原失敗：' + err, 3500));
        } else {
          const t = localTodos.find(x => x.id === u.id);
          if (t) { t.done = false; delete t.doneAt; saveLocalTodos(); }
          flash('已復原待辦', 2500);
        }
      }
      return;
    }
    case 'pomo':
      P.todoId = id;
      P.todoTitle = b.dataset.title || '';
      if (!P.running && P.mode !== 'focus') pSetMode('focus');
      savePomo();
      if (!P.running) pStartPause();
      curTab = 'focus'; jset('fi_tab', curTab);
      break;
    case 'waterAdd': {
      const delta = Number(b.dataset.delta || 0);
      if (delta) addWater(delta);
      return;
    }
    case 'ntWinDismiss':
      dismissWinToast();
      return;
    case 'ntSnzToggle':
      islandSnzOpenId = islandSnzOpenId === id ? '' : id;
      break;
    case 'ntSnz': {
      const cur = islandNotifs.find(x => x.id === id);
      if (cur) {
        const ms = computeSnoozeMs(b.dataset.opt || '10m');
        const copy = Object.assign({}, cur, { id: uid() });
        islandNotifs = islandNotifs.filter(x => x.id !== id);
        islandSnzOpenId = '';
        setTimeout(() => {
          invoke('show_notification', { payload: copy }).catch(() => pushIslandNotif(copy));
        }, ms);
      }
      break;
    }
    case 'ntStopAlarm':
      stopPomoAlarm();
      return;
    case 'ntAlarmNext':
      stopPomoAlarm();
      pStartPause();
      return;
    case 'ntDone': {
      const cur = islandNotifs.find(x => x.id === id);
      if (cur) {
        if (cur.kind === 'habit' && cur.task_id === 'water') {
          addWater(Math.max(1, Number(SET.waterStep) || 250));
        } else if (cur.kind === 'habit' && cur.task_id) {
          const db = jget('fi_dash_v2', null);
          if (db && Array.isArray(db.habits)) {
            const h = db.habits.find(x => x.id === cur.task_id);
            if (h) {
              const d = todayStr();
              db.habitLogs = db.habitLogs || {};
              db.habitLogs[d] = db.habitLogs[d] || {};
              db.habitLogs[d][h.id] = Math.min(h.goal || 1, (db.habitLogs[d][h.id] || 0) + (h.step || 1));
              jset('fi_dash_v2', db);
            }
          }
        } else if (cur.task_id) {
          if (G.connected) {
            const t = G.tasks.find(x => x.id === cur.task_id);
            if (t) {
              t.done = true;
              t.completed_at = new Date().toISOString();
              invoke('google_toggle_task', { listId: cur.list_id || t.list_id, taskId: t.id, done: true }).catch(() => {});
            }
          } else {
            const t = localTodos.find(x => x.id === cur.task_id);
            if (t) { t.done = true; t.doneAt = Date.now(); saveLocalTodos(); }
          }
        }
        islandNotifs = islandNotifs.filter(x => x.id !== id);
        islandSnzOpenId = '';
      }
      break;
    }
    case 'ntDismiss':
      if (islandNotifs.some(x => x.id === id && x.kind === 'pomo_alarm')) {
        stopPomoAlarm();
        return;
      }
      islandNotifs = islandNotifs.filter(x => x.id !== id);
      if (islandSnzOpenId === id) islandSnzOpenId = '';
      break;
  }
  render();
});

$('isFcL').addEventListener('wheel', e => {
  if (P.running || pomoEditing || curTab !== 'focus' || isCountup()) return;
  e.preventDefault();
  const step = e.shiftKey ? 1 : 5;
  const delta = e.deltaY < 0 ? step : -step;
  setModeMinutes(curModeMin() + delta);
}, { passive: false });

$('island').addEventListener('change', e => {
  if (e.target.id === 'pomoTargetSel') {
    const val = e.target.value || '';
    const opt = e.target.selectedOptions?.[0];
    P.targetKey = val;
    if (val.startsWith('task:')) {
      P.todoId = val.slice(5);
      P.todoTitle = opt?.dataset?.title || '';
      P.source = 'task';
    } else if (val.startsWith('cd:')) {
      P.todoId = '';
      P.todoTitle = opt?.dataset?.title || '';
      P.source = 'countdown';
    } else {
      P.todoId = '';
      P.todoTitle = '';
      P.source = 'free';
    }
    savePomo();
    render();
  }
});

$('isAdd').onsubmit = async e => {
  e.preventDefault();
  const text = $('isAddText').value.trim();
  $('isAddText').value = '';
  await addTaskWithText(text, null);
};

$('isTkDatePick')?.addEventListener('click', () => {
  const nat = $('isTkAddDate');
  if (!nat) return;
  const parsed = parseSlashDate($('isTkAddDateTxt')?.value);
  if (parsed) nat.value = parsed;
  try { nat.showPicker(); } catch { nat.click(); }
});
$('isTkAddDate')?.addEventListener('change', e => {
  if ($('isTkAddDateTxt')) $('isTkAddDateTxt').value = fmtSlashDate(e.target.value);
});
$('isTkAddDateTxt')?.addEventListener('blur', e => {
  const parsed = parseSlashDate(e.target.value);
  if (parsed) {
    e.target.value = fmtSlashDate(parsed);
    if ($('isTkAddDate')) $('isTkAddDate').value = parsed;
  } else if (!e.target.value.trim()) {
    if ($('isTkAddDate')) $('isTkAddDate').value = '';
  }
});

$('isTkAdd').onsubmit = async e => {
  e.preventDefault();
  const text = $('isTkAddText').value.trim();
  const dueDate = parseSlashDate($('isTkAddDateTxt')?.value) || $('isTkAddDate')?.value || '';
  const dueTime = $('isTkAddTime')?.value || '';
  if (!text) return;
  $('isTkAddText').value = '';
  if ($('isTkAddDateTxt')) $('isTkAddDateTxt').value = '';
  if ($('isTkAddDate')) $('isTkAddDate').value = '';
  if ($('isTkAddTime')) $('isTkAddTime').value = '';
  await addTaskWithText(text, SET.activeTaskList, dueDate || null, dueTime ? `[${dueTime}]` : null, dueTime);
};

$('isGem').addEventListener('submit', e => {
  if (e.target.id !== 'isGemForm') return;
  e.preventDefault();
  const inp = $('isGemIn');
  const q = (inp?.value || '').trim();
  if (!q) return;
  inp.value = '';
  inp.blur();
  copyAndOpenGemini(q, '已複製內容並開啟 Gemini（Ctrl+V 貼上）');
});

$('isSet').addEventListener('click', async e => {
  if (e.target.closest('#stClose')) return closeSettings();
  if (e.target.closest('[data-quit]')) {
    await invoke('quit_app');
    return;
  }
  const nav = e.target.closest('[data-snav]');
  if (nav) { setSec = nav.dataset.snav; return renderSettings(); }
  const seg = e.target.closest('[data-s]');
  if (seg) {
    SET[seg.dataset.s] = seg.dataset.v;
    if (seg.dataset.s === 'waterUnit') {
      if (SET.waterUnit === '杯' && SET.waterGoal > 100) { SET.waterGoal = 8; SET.waterStep = 1; }
      else if (SET.waterUnit === 'ml' && SET.waterGoal <= 50) { SET.waterGoal = 2000; SET.waterStep = 250; }
      syncWaterGoalToDash();
    }
    saveSet(); applyLook(); renderSettings();
    return;
  }
  if (e.target.id === 'gLoginBtn') {
    const cid = ($('gCid')?.value || '').trim();
    const csec = ($('gCsec')?.value || '').trim();
    if (!cid) { G.err = '請先填入 Client ID'; return renderSettings(); }
    G.busy = true; G.err = ''; renderSettings();
    try {
      const saved = await invoke('google_save_creds', { clientId: cid, clientSecret: csec });
      if (saved) Object.assign(G, saved);
      const st = await invoke('google_login');
      if (st) Object.assign(G, st);
      G.busy = false;
      renderSettings();
      syncGoogle(true);
    } catch (err) {
      G.busy = false;
      G.err = String(err || '登入失敗');
      renderSettings();
    }
    return;
  }
  if (e.target.id === 'gSyncBtn') { syncGoogle(true); return; }
  if (e.target.id === 'gLogoutBtn') {
    const st = await invoke('google_logout');
    if (st) Object.assign(G, st);
    G.calendars = []; G.events = []; G.taskLists = []; G.tasks = []; G.err = '';
    renderSettings();
    return;
  }
  if (e.target.id === 'reqWinNotifBtn') {
    await refreshWinNotifs(true);
    if (winNotif.access === 'denied') invoke('open_win_notif_settings').catch(() => {});
    return;
  }
  if (e.target.id === 'testNotifyBtn') {
    await closeSettings();
    sysNotify('測試動態島通知', '所有提醒與 Windows 通知皆會以精簡膠囊橫幅於頂部彈出！', { kind: 'task' });
    return;
  }
  if (e.target.id === 'testWaterRemBtn') {
    await closeSettings();
    const cur = getTodayWater();
    const goal = Math.max(1, Number(SET.waterGoal) || 2000);
    const unit = SET.waterUnit || 'ml';
    sysNotify('喝水提醒', `記得補充水分！目前進度 ${cur}/${goal} ${unit}`, { kind: 'habit', taskId: 'water' });
    return;
  }
  if (e.target.id === 'testAlarmBtn') {
    if (isPomoAlarmRinging()) {
      stopPomoAlarm();
    } else {
      await closeSettings();
      triggerPomoAlarm('番茄鐘鬧鈴測試', '倒數結束時會持續響鈴，點「停止鬧鈴」才會靜音');
    }
    return;
  }
  if (e.target.id === 'updCheckBtn') { checkUpdate(true); return; }
  if (e.target.id === 'updInstallBtn') { doInstallUpdate(); return; }
});

/* ---------- 自動更新 ---------- */
const UPD = { busy: false, installing: false, avail: null, msg: '', err: false };
async function checkUpdate(manual = false) {
  if (UPD.busy) return;
  UPD.busy = true; UPD.err = false;
  if (manual) UPD.msg = '正在檢查更新…';
  if (isSetting && setSec === 'about') renderSettings();
  try {
    const info = await invoke('check_update');
    if (info && info.version) {
      UPD.avail = info;
      UPD.msg = `發現新版本 v${info.version}，點右側按鈕即可自動下載並重啟更新`;
      flash(`有新版本 v${info.version}（到設定 → 關於更新）`, 6000);
    } else {
      UPD.avail = null;
      if (manual) UPD.msg = '目前已是最新版本';
    }
  } catch (e) {
    if (manual) { UPD.err = true; UPD.msg = '檢查更新失敗：' + e; }
  }
  UPD.busy = false;
  if (isSetting && setSec === 'about') renderSettings();
}

async function doInstallUpdate() {
  if (UPD.installing) return;
  UPD.installing = true; UPD.err = false; UPD.msg = '正在下載並安裝更新，完成後將自動重啟…';
  if (isSetting && setSec === 'about') renderSettings();
  try {
    await invoke('install_update');
  } catch (e) {
    UPD.installing = false; UPD.err = true; UPD.msg = '更新失敗：' + e;
    if (isSetting && setSec === 'about') renderSettings();
  }
}

$('isSet').addEventListener('change', async e => {
  const calId = e.target.dataset.cal;
  if (calId) {
    const set = new Set(Array.isArray(SET.calIds) ? SET.calIds : G.calendars.filter(c => c.primary).map(c => c.id));
    if (e.target.checked) set.add(calId); else set.delete(calId);
    SET.calIds = [...set];
    saveSet();
    syncGoogle(false);
    return;
  }
  const tlId = e.target.dataset.tlist;
  if (tlId) {
    const set = new Set(Array.isArray(SET.taskListIds) ? SET.taskListIds : G.taskLists.map(l => l.id));
    if (e.target.checked) set.add(tlId); else set.delete(tlId);
    SET.taskListIds = [...set];
    saveSet();
    render();
    return;
  }
  const chk = e.target.dataset.chk;
  if (chk) {
    SET[chk] = e.target.checked;
    saveSet(); applyLook();
    if (chk === 'autostart') {
      try { await invoke('set_autostart', { enabled: SET.autostart }); } catch {}
    }
    if (chk === 'autoMinimize') {
      isMini = false;
      lastActiveAt = Date.now();
      renderSettings();
    }
    if (chk === 'waterRemOn') {
      syncWaterGoalToDash(true);
      lastHabitRemCheck = 0;
      renderSettings();
    }
  }
  const num = e.target.dataset.num;
  if (num) {
    const minVal = num === 'minimizeSec' ? 3 : num === 'waterRemEvery' ? 5 : 1;
    const maxVal = num === 'waterGoal' ? 20000 : num === 'waterStep' ? 5000 : num === 'waterRemEvery' ? 480 : num === 'minimizeSec' ? 300 : 120;
    SET[num] = Math.max(minVal, Math.min(maxVal, +e.target.value || SET[num]));
    saveSet();
    if (num === 'waterGoal' || num === 'waterStep' || num === 'waterRemEvery') {
      syncWaterGoalToDash(num === 'waterRemEvery');
      lastHabitRemCheck = 0;
    } else if (num !== 'minimizeSec' && !P.running && !isCountup()) {
      P.remMs = pDur(P.mode); savePomo();
    }
  }
  const tmKey = e.target.dataset.time;
  if (tmKey && e.target.value) {
    SET[tmKey] = e.target.value;
    saveSet();
    if (tmKey === 'waterRemStart' || tmKey === 'waterRemEnd') {
      syncWaterGoalToDash(true);
      lastHabitRemCheck = 0;
    }
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (pomoEditing) commitPomoEdit(false);
    else if (isPomoAlarmRinging()) stopPomoAlarm();
    else if (isSetting) closeSettings();
    else if (islandSnzOpenId) { islandSnzOpenId = ''; render(); }
    else if (winToast) dismissWinToast();
    else if (isOpen) setOpen(false);
  }
});

/* ---------- 習慣與喝水提醒排程 ---------- */
let lastHabitRemCheck = 0;
function parseHmMin(s, fallbackMin = 540) {
  const parts = String(s || '').split(':').map(Number);
  if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return parts[0] * 60 + parts[1];
  }
  return fallbackMin;
}
function checkIntervalWindow(curMin, stM, enM, every) {
  if (enM >= stM) {
    if (curMin < stM || curMin > enM) return -1;
    return Math.floor((curMin - stM) / every);
  }
  // 跨午夜時段（例如 22:00 ~ 02:00）
  if (curMin >= stM) return Math.floor((curMin - stM) / every);
  if (curMin <= enM) return Math.floor((curMin + 1440 - stM) / every);
  return -1;
}

function checkHabitReminders() {
  const nowMs = Date.now();
  if (nowMs - lastHabitRemCheck < 15000) return;
  lastHabitRemCheck = nowMs;
  const db = jget('fi_dash_v2', null);
  const d = todayStr();
  const now = new Date();
  const curMin = now.getHours() * 60 + now.getMinutes();
  const hhmm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const sent = jget('fi_hab_rem_sent', {});
  let dirty = false;
  let waterHandledByHabit = false;

  if (db && Array.isArray(db.habits)) {
    for (const h of db.habits) {
      if (h.archived || !h.remMode || h.remMode === 'none') continue;
      const isWater = h.id === 'water';
      if (isWater) waterHandledByHabit = true;
      const goalVal = isWater ? Math.max(1, Number(SET.waterGoal) || Number(h.goal) || 2000) : Math.max(1, Number(h.goal) || 1);
      const unitStr = isWater ? (SET.waterUnit || h.unit || 'ml') : (h.unit || '');
      const curVal = isWater ? getTodayWater() : (Number(db.habitLogs?.[d]?.[h.id]) || 0);
      if (curVal >= goalVal) continue;

      if (h.remMode === 'fixed' && Array.isArray(h.remTimes)) {
        for (const tm of h.remTimes) {
          const targetMin = parseHmMin(tm, -999);
          if (targetMin >= 0 && curMin >= targetMin && curMin <= targetMin + 1) {
            const key = `${d}|${h.id}|fix|${tm}`;
            if (!sent[key]) {
              sent[key] = nowMs;
              dirty = true;
              sysNotify(
                isWater ? '喝水提醒' : `習慣提醒：${h.name}`,
                `目前進度 ${curVal}/${goalVal}${unitStr ? ' ' + unitStr : ''}`,
                { kind: 'habit', taskId: h.id, timeLabel: tm }
              );
            }
          }
        }
      } else if (h.remMode === 'interval') {
        const every = Math.max(5, parseInt(h.remEveryMin, 10) || 30);
        const stM = parseHmMin(h.remStart || '09:00', 540);
        const enM = parseHmMin(h.remEnd || '22:00', 1320);
        const slot = checkIntervalWindow(curMin, stM, enM, every);
        if (slot >= 0) {
          const key = `${d}|${h.id}|int|${every}|${stM}|${slot}`;
          if (!sent[key]) {
            sent[key] = nowMs;
            dirty = true;
            sysNotify(
              isWater ? '喝水定時提醒' : `習慣定時提醒：${h.name}`,
              `每 ${every} 分鐘提醒・目前 ${curVal}/${goalVal}${unitStr ? ' ' + unitStr : ''}`,
              { kind: 'habit', taskId: h.id, timeLabel: hhmm }
            );
          }
        }
      }
    }
  }

  // 內建喝水定時提醒（當動態島／設定中心開啟，且習慣頁未另設提醒時生效）
  if (!waterHandledByHabit && SET.waterRemOn) {
    const goalVal = Math.max(1, Number(SET.waterGoal) || 2000);
    const curVal = getTodayWater();
    if (curVal < goalVal) {
      const every = Math.max(5, parseInt(SET.waterRemEvery, 10) || 60);
      const stM = parseHmMin(SET.waterRemStart || '09:00', 540);
      const enM = parseHmMin(SET.waterRemEnd || '22:00', 1320);
      const slot = checkIntervalWindow(curMin, stM, enM, every);
      if (slot >= 0) {
        const key = `${d}|water_set|int|${every}|${stM}|${slot}`;
        if (!sent[key]) {
          sent[key] = nowMs;
          dirty = true;
          const unitStr = SET.waterUnit || 'ml';
          sysNotify(
            '喝水定時提醒',
            `每 ${every} 分鐘提醒・目前 ${curVal}/${goalVal} ${unitStr}`,
            { kind: 'habit', taskId: 'water', timeLabel: hhmm }
          );
        }
      }
    }
  }

  if (dirty) {
    for (const k of Object.keys(sent)) {
      if (!k.startsWith(d + '|')) delete sent[k];
    }
    jset('fi_hab_rem_sent', sent);
  }
}

/* ---------- 系統列 & 全域快捷鍵與 Windows 通知事件 ---------- */
listen('island-notify', ev => pushIslandNotif(ev.payload));
listen('island-notify-clear', () => { stopPomoAlarmSound(); jset('fi_pomo_alarm', null); islandNotifs = []; islandSnzOpenId = ''; dismissWinToast(); render(); fitBounds(true); });
listen('win-notif-sync', ev => {
  if (ev.payload) {
    winNotif = ev.payload;
    if (isSetting && setSec === 'general') renderSettings();
  }
});
listen('win-notif-new', ev => {
  const arr = Array.isArray(ev.payload) ? ev.payload : [];
  if (!arr.length) return;
  if (SET.winNotifPopup !== false) {
    showWinToast(arr[0]);
  }
});
listen('tray-pomo-toggle', () => pStartPause());
listen('shortcut-pomo-toggle', () => pStartPause());
listen('tray-island-toggle', () => { if (isSetting) closeSettings(); else { dismissWinToast(); setOpen(!isOpen); } });
listen('shortcut-island-toggle', () => { if (isSetting) closeSettings(); else { dismissWinToast(); setOpen(!isOpen); } });
listen('tray-open-settings', () => openSettings('general'));
listen('notify-task-done', ev => {
  const { taskId, listId } = ev.payload || {};
  if (!taskId) return;
  if (G.connected) {
    const t = G.tasks.find(x => x.id === taskId);
    if (t) {
      t.done = true;
      t.completed_at = new Date().toISOString();
      invoke('google_toggle_task', { listId: listId || t.list_id, taskId: t.id, done: true }).catch(() => {});
      render();
    }
  } else {
    const t = localTodos.find(x => x.id === taskId);
    if (t) {
      t.done = true;
      t.doneAt = Date.now();
      saveLocalTodos();
      render();
    }
  }
});
listen('mode-changed', () => {
  Object.assign(SET, jget('fi_set', {}));
  Object.assign(P, jget('fi_pomo', {}));
  pomoLogs = jget('fi_pomo_logs', []);
  localTodos = jget('fi_todos', []);
  applyLook();
  render();
  if (G.connected) syncGoogle(false);
});
window.addEventListener('storage', ev => {
  if (!ev.key) return;
  if (ev.key === 'fi_set') {
    Object.assign(SET, jget('fi_set', {}));
    lastHabitRemCheck = 0;
    applyLook();
  } else if (ev.key === 'fi_pomo') {
    Object.assign(P, jget('fi_pomo', {}));
  } else if (ev.key === 'fi_pomo_logs') {
    pomoLogs = jget('fi_pomo_logs', []);
  } else if (ev.key === 'fi_pomo_alarm') {
    const alarm = jget('fi_pomo_alarm', null);
    if (!alarm) {
      stopPomoAlarmSound();
      islandNotifs = islandNotifs.filter(x => x.kind !== 'pomo_alarm');
      islandSnzOpenId = '';
      fitBounds(true);
    } else if (alarm.test && !isPomoAlarmRinging()) {
      startPomoAlarmSound();
      pushIslandNotif({
        id: alarm.id || uid(),
        title: alarm.title || '番茄鐘鬧鈴測試',
        body: alarm.body || '點擊「停止鬧鈴」即可靜音',
        time_label: formatNotifyTime(),
        kind: 'pomo_alarm',
        task_id: null,
        list_id: null
      });
    }
  } else if (ev.key === 'fi_todos') {
    localTodos = jget('fi_todos', []);
  } else if (ev.key === 'fi_dash_v2') {
    lastHabitRemCheck = 0;
    applyLook();
  } else if (ev.key !== 'fi_water_logs') {
    return;
  }
  render();
});

/* ---------- 啟動迴圈 ---------- */
syncWaterGoalToDash(false);
applyLook();
render();
setTimeout(() => fitBounds(true), 120);
refreshGoogleStatus();
setTimeout(() => refreshWinNotifs(false), 1800);
setTimeout(() => checkUpdate(false), 8000);

setInterval(() => {
  if (P.running && !isCountup() && pLeft() <= 0) pFinish(true);
  if (lastDone && Date.now() >= lastDone.until) lastDone = null;
  checkEventReminders();
  checkTaskReminders();
  checkHabitReminders();
  checkAutoMinimize();
  render();
}, 1000);
setInterval(tickHover, 140);
setInterval(tickFullscreen, 1500);
setInterval(() => {
  if (G.connected) syncGoogle(false);
}, 3 * 60e3);
setInterval(() => checkUpdate(false), 6 * 60 * 60e3);
