/* Focus Island — Dynamic Island Frontend (Phase 1 + Phase 2) */
const T = window.__TAURI__;
const invoke = (cmd, args) => T?.core?.invoke ? T.core.invoke(cmd, args) : Promise.resolve(null);
const listen = (ev, cb) => T?.event?.listen ? T.event.listen(ev, cb) : Promise.resolve(() => {});

const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const WD = ['日', '一', '二', '三', '四', '五', '六'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const jget = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } };
const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/* ---------- 極簡單色線框 SVG 圖示庫（只留線條邊緣，無填色） ---------- */
const SVG_PATHS = {
  today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
  focus: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6M12 2v3"/>',
  habit: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  play: '<polygon points="6 4 20 12 6 20 6 4"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  battery: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2"/>',
  charging: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M11 9l-2 3h3l-2 3"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  keyboard: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M8 13h8"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  close: '<path d="M18 6L6 18M6 6l12 12"/>'
};
const ic = (name, cls = '') => `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${SVG_PATHS[name] || ''}</svg>`;

/* ---------- 設定 ---------- */
const SET = Object.assign({
  size: '100',
  style: 'classic',      // classic（貼齊上緣＋倒圓角）| floating（懸浮膠囊）
  open: 'hover',         // hover | click
  glass: false,          // 預設純黑與 Nusa 一致
  tint: 92,
  autoHideFullscreen: true,
  screen: 'primary',     // primary | cursor
  focusMin: 25,
  shortMin: 5,
  longMin: 15,
  every: 4,
  sound: true,
  autostart: false
}, jget('fi_set', {}));
const saveSet = () => jset('fi_set', SET);

/* ---------- 本機快速待辦（Phase 3 將與 Google Tasks 雙向同步） ---------- */
let todos = jget('fi_todos', []);
const saveTodos = () => jset('fi_todos', todos);
let lastDone = null;

/* ---------- 番茄鐘 ---------- */
const PLABEL = { focus: '專注', short: '短休息', long: '長休息' };
const P = Object.assign({
  mode: 'focus',
  running: false,
  endAt: 0,
  remMs: 25 * 60e3,
  cycles: 0,
  todoId: ''
}, jget('fi_pomo', {}));
let pomoLogs = jget('fi_pomo_logs', []);
const savePomo = () => jset('fi_pomo', P);
const savePomoLogs = () => jset('fi_pomo_logs', pomoLogs);

const pDur = m => (m === 'focus' ? SET.focusMin : m === 'short' ? SET.shortMin : SET.longMin) * 60e3;
const pLeft = () => P.running ? Math.max(0, P.endAt - Date.now()) : P.remMs;
const pStarted = () => P.running || P.remMs < pDur(P.mode) - 500;
const fmtClock = ms => {
  const s = Math.ceil(Math.max(0, ms) / 1000);
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
};
const taskTitle = id => todos.find(x => x.id === id)?.text || '';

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

async function sysNotify(title, body) {
  flash(`${title} ${body}`);
  beep();
  try {
    const N = T?.notification;
    if (N) {
      let granted = await N.isPermissionGranted();
      if (!granted) granted = (await N.requestPermission()) === 'granted';
      if (granted) N.sendNotification({ title, body });
    }
  } catch {}
}

function pSetMode(m) {
  P.mode = m;
  P.running = false;
  P.remMs = pDur(m);
  P.endAt = 0;
  savePomo();
}

function pStartPause() {
  if (P.running) {
    P.remMs = pLeft();
    P.running = false;
    P.endAt = 0;
    flash('番茄鐘已暫停');
  } else {
    const ms = P.remMs > 1000 ? P.remMs : pDur(P.mode);
    P.running = true;
    P.endAt = Date.now() + ms;
    flash(P.mode === 'focus' ? '開始專注' : '開始休息');
  }
  savePomo();
  render();
}

function pFinish(auto = false) {
  if (P.mode === 'focus') {
    const spentMs = pDur('focus') - pLeft();
    const min = Math.max(1, Math.round(spentMs / 60e3));
    if (spentMs >= 60e3 || auto) {
      pomoLogs.push({ id: uid(), date: todayStr(), min, todoId: P.todoId, at: Date.now() });
      savePomoLogs();
    }
    P.cycles += 1;
    const next = P.cycles % SET.every === 0 ? 'long' : 'short';
    pSetMode(next);
    if (auto) sysNotify('專注時間到', `已完成 ${min} 分鐘，起來休息一下吧`);
    else flash(`已記錄 ${min} 分鐘專注`);
  } else {
    pSetMode('focus');
    if (auto) sysNotify('休息結束', '準備好進入下一輪專注了嗎？');
  }
  render();
}

/* ---------- 畫面與分頁狀態 ---------- */
const PAGES = [
  ['today', 'today', '今天'],
  ['focus', 'focus', '專注'],
  ['habit', 'habit', '習慣'],
  ['cal', 'cal', '行程']
];
let curTab = jget('fi_tab', 'today');
let isOpen = false;
let isSetting = false;
let setSec = 'general';
let msgTxt = '', msgUntil = 0;
let BAT = null;
navigator.getBattery?.().then(b => { BAT = b; }).catch(() => {});

function flash(text, ms = 4000) {
  msgTxt = text;
  msgUntil = Date.now() + ms;
  render();
}

function applyLook() {
  const r = document.documentElement;
  r.style.setProperty('--isz', ({ '100': 1, '115': 1.15, '130': 1.3 }[SET.size] || 1));
  r.style.setProperty('--ga', (Math.min(100, Math.max(60, SET.tint)) / 100).toFixed(2));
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
  const list = todos.filter(x => !x.done || (x.doneAt && new Date(x.doneAt).toISOString().slice(0, 10) === ds));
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
  let mid = '';
  if (lastDone && Date.now() < lastDone.until) {
    mid = `${ic('check', 'ic-sm')}<span class="is-txt">已完成「${esc(lastDone.text)}」</span><button class="is-undo-pill" data-is="undo">復原</button>`;
  } else if (msgTxt && Date.now() < msgUntil) {
    mid = `<span class="is-txt">${esc(msgTxt)}</span>`;
  } else if (pStarted()) {
    const col = P.mode === 'focus' ? '#f5f5f7' : '#a1a1aa';
    const label = P.mode === 'focus' ? (taskTitle(P.todoId) || '專注中') : PLABEL[P.mode];
    mid = `<span class="is-dot" style="background:${col}"></span><b class="is-num">${fmtClock(pLeft())}</b>${P.running ? '' : '<span class="is-dim">暫停</span>'}<span class="is-txt is-dim">${esc(label)}</span>`;
  } else {
    mid = `<span class="is-txt is-dim">${d.getMonth() + 1}/${d.getDate()}（${WD[d.getDay()]}）</span>`;
  }
  isH('isPill', clk + mid + ringHtml() + batHtml());
}

function renderCard() {
  const p = PAGES.find(x => x[0] === curTab) || PAGES[0];
  const d = new Date();
  isH('isTitle', `${ic(p[1], 'ic-sm')}<span>${p[2]}</span>`);
  isH('isHeadR', `<span class="is-dim">週${WD[d.getDay()]} ${d.getMonth() + 1}/${d.getDate()}</span><b>${clockStr()}</b>${batHtml()}`);
  isH('isDock', PAGES.map(([k, icon, n]) =>
    `<button data-is="tab" data-id="${k}" class="is-dk${k === curTab ? ' on' : ''}" title="${n}">${ic(icon)}</button>`
  ).join('') + `<span class="is-dk-sep"></span><button data-is="set" class="is-dk" title="設定">${ic('settings')}</button>`);

  document.querySelectorAll('#isCard .is-pane').forEach(el => el.classList.toggle('on', el.dataset.pane === curTab));
  if (curTab === 'today') pgToday();
  else if (curTab === 'focus') pgFocus();
  else if (curTab === 'habit') pgHabit();
  else if (curTab === 'cal') pgCal();
}

function pgToday() {
  const c = todayCounts();
  const undoHtml = lastDone && Date.now() < lastDone.until
    ? `<div class="is-undo-bar"><span class="grow is-ell">已完成「${esc(lastDone.text)}」</span><button class="is-undo-pill" data-is="undo">復原</button></div>`
    : '';
  isH('isTdL', `
    <div class="is-big">${c.done}<span class="is-unit">/${c.total}</span></div>
    <div class="is-dim is-s">今日待辦完成</div>
    <div class="is-s is-dim" style="margin-top:6px;display:flex;align-items:center;gap:5px">${ic('cal', 'ic-sm')}<span>Google 日曆（Phase 3）</span></div>
    ${undoHtml}
  `);
  const open = todos.filter(x => !x.done).slice(0, 12);
  isH('isTodo', open.map(x => `
    <li>
      <button data-is="tg" data-id="${x.id}" class="is-chk" title="完成"></button>
      <span class="grow is-ell">${esc(x.text)}</span>
      <button data-is="pomo" data-id="${x.id}" class="is-mini" title="用番茄鐘做這項">${ic('focus', 'ic-sm')}</button>
    </li>
  `).join('') || '<li class="is-empty">目前沒有待辦</li>');
}

function pgFocus() {
  const st = pStarted(), focus = P.mode === 'focus';
  const round = (P.cycles % SET.every) + (focus ? 1 : 0) || SET.every;
  const frac = 1 - pLeft() / pDur(P.mode);
  isH('isFcL', `
    <div class="is-dim is-s">${PLABEL[P.mode]}・第 ${Math.min(round, SET.every)}/${SET.every} 輪</div>
    <div class="is-big">${fmtClock(pLeft())}</div>
    <div class="is-s is-dim">${P.running ? '進行中' : st ? '已暫停' : '準備好'}</div>
    <div class="is-bar"><i style="width:${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%"></i></div>
  `);
  const ds = todayStr(), logs = pomoLogs.filter(x => x.date === ds);
  const mins = logs.reduce((s, x) => s + (x.min || 0), 0);
  isH('isFcR', `
    <div class="is-btns">
      <button data-is="go" class="is-btn is-pri" title="${P.running ? '暫停' : '開始'}">${ic(P.running ? 'pause' : 'play')}</button>
      ${focus && st ? `<button data-is="fin" class="is-btn" title="提早結束並記錄">${ic('stop')}</button>` : ''}
      <button data-is="preset" class="is-btn" title="重設">${ic('reset')}</button>
    </div>
    <div class="is-seg">
      ${Object.keys(PLABEL).map(m => `<button data-is="pmode" data-id="${m}" class="${P.mode === m ? 'on' : ''}">${PLABEL[m].replace('休息', '休')}</button>`).join('')}
    </div>
    <div class="is-dots">${Array.from({ length: SET.every }, (_, i) => `<i class="${i < P.cycles % SET.every ? 'on' : ''}"></i>`).join('')}</div>
    <div class="is-dim is-s is-ell">今天專注 ${mins} 分・${logs.length} 段${focus && P.todoId ? `・${esc(taskTitle(P.todoId))}` : ''}</div>
  `);
}

function pgHabit() {
  isH('isHab', `
    <div class="is-connect-box">
      ${ic('habit', 'ic-lg')}
      <b>Habitify 習慣串接</b>
      <div class="is-dim is-s">Phase 4 串接 Habitify API v2 後，這裡會顯示今日習慣並支援一鍵打卡與數值加減。</div>
      <button data-is="set" data-sec="integrations" class="is-pill-btn pri">前往整合設定</button>
    </div>
  `);
}

function pgCal() {
  isH('isCal', `
    <div class="is-connect-box">
      ${ic('cal', 'ic-lg')}
      <b>Google Calendar & Tasks</b>
      <div class="is-dim is-s">Phase 3 串接 Google OAuth（永久 Refresh Token）後，這裡會自動同步你的今日行程與待辦。</div>
      <button data-is="set" data-sec="integrations" class="is-pill-btn pri">前往整合設定</button>
    </div>
  `);
}

/* ---------- 設定面板 ---------- */
let monitors = [];
async function openSettings(sec = 'general') {
  isSetting = true;
  setSec = sec;
  applyLook();
  monitors = (await invoke('get_monitors')) || [];
  try { SET.autostart = !!(await invoke('get_autostart')); } catch {}
  const m = pickMonitor();
  const w = 560, h = 420;
  if (m) await invoke('set_island_bounds', { x: m.x + (m.width - w) / 2, y: m.y + (m.height - h) / 2, width: w, height: h });
  renderSettings();
}

function closeSettings() {
  isSetting = false;
  applyLook();
  render();
  fitBounds(true);
}

function renderSettings() {
  const navs = [
    ['general', 'settings', '一般與外觀'],
    ['pomo', 'focus', '番茄鐘'],
    ['integrations', 'link', '帳號與整合'],
    ['about', 'keyboard', '快捷鍵與關於']
  ];
  $('isSetNav').innerHTML = navs.map(([k, icon, l]) =>
    `<button class="st-nav${k === setSec ? ' on' : ''}" data-snav="${k}">${ic(icon)}<span>${l}</span></button>`
  ).join('');

  let html = `<button class="st-close" id="stClose" title="關閉 (Esc)">${ic('close', 'ic-sm')}</button>`;
  if (setSec === 'general') {
    html += `<h2>一般與外觀</h2>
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
      <div class="st-h">系統行為</div>
      <div class="st-grp">
        <div class="st-row"><div class="grow">全螢幕自動隱藏<div class="st-sub">看影片、簡報或玩遊戲時自動收起</div></div><label class="st-sw"><input type="checkbox" data-chk="autoHideFullscreen" ${SET.autoHideFullscreen ? 'checked' : ''}><i></i></label></div>
        <div class="st-row"><div class="grow">Windows 開機自動啟動</div><label class="st-sw"><input type="checkbox" data-chk="autostart" ${SET.autostart ? 'checked' : ''}><i></i></label></div>
        <div class="st-row"><div class="grow">顯示螢幕</div><div class="st-seg">
          <button data-s="screen" data-v="primary" class="${SET.screen === 'primary' ? 'on' : ''}">主螢幕</button>
          <button data-s="screen" data-v="cursor" class="${SET.screen === 'cursor' ? 'on' : ''}">跟隨滑鼠</button>
        </div></div>
      </div>`;
  } else if (setSec === 'pomo') {
    html += `<h2>番茄鐘設定</h2>
      <div class="st-grp">
        <div class="st-row"><div class="grow">專注時間（分鐘）</div><span class="st-num"><input type="number" min="1" max="120" data-num="focusMin" value="${SET.focusMin}"></span></div>
        <div class="st-row"><div class="grow">短休息（分鐘）</div><span class="st-num"><input type="number" min="1" max="60" data-num="shortMin" value="${SET.shortMin}"></span></div>
        <div class="st-row"><div class="grow">長休息（分鐘）</div><span class="st-num"><input type="number" min="1" max="60" data-num="longMin" value="${SET.longMin}"></span></div>
        <div class="st-row"><div class="grow">每幾輪一次長休息</div><span class="st-num"><input type="number" min="2" max="10" data-num="every" value="${SET.every}"></span></div>
        <div class="st-row"><div class="grow">時間到播放提示音</div><label class="st-sw"><input type="checkbox" data-chk="sound" ${SET.sound ? 'checked' : ''}><i></i></label></div>
      </div>`;
  } else if (setSec === 'integrations') {
    html += `<h2>帳號與整合</h2>
      <div class="st-h">Google Calendar & Tasks（Phase 3）</div>
      <div class="st-grp">
        <div class="st-row"><div class="grow">Google 帳號<div class="st-sub">將透過本機 OAuth 取得永久 Refresh Token</div></div><span class="is-dim">即將推出</span></div>
      </div>
      <div class="st-h">Habitify（Phase 4）</div>
      <div class="st-grp">
        <div class="st-row"><div class="grow">Habitify API Key<div class="st-sub">在 Habitify App → Settings → AI & MCP → API 產生</div></div><span class="is-dim">即將推出</span></div>
      </div>`;
  } else {
    html += `<h2>快捷鍵與關於</h2>
      <div class="st-grp">
        <div class="st-row"><div class="grow">開始／暫停番茄鐘</div><b>Alt + Shift + P</b></div>
        <div class="st-row"><div class="grow">展開／收合動態島</div><b>Alt + Shift + I</b></div>
        <div class="st-row"><div class="grow">收合動態島／關閉設定</div><b>Esc</b></div>
      </div>
      <div class="st-h">版本</div>
      <div class="st-grp"><div class="st-row"><div class="grow">Focus Island</div><span class="is-dim">v0.1.1 (Tauri v2)</span></div></div>`;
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

async function fitBounds(force = false, cursor = null) {
  if (isSetting) return;
  if (!monitors.length) monitors = (await invoke('get_monitors')) || [];
  const m = pickMonitor(cursor);
  if (!m) return;
  const el = isOpen ? $('isCard') : $('isPill');
  const z = ({ '100': 1, '115': 1.15, '130': 1.3 }[SET.size] || 1);
  const earPadX = SET.style === 'classic' ? 36 : 0; // 左右各預留 18px 給倒圓角耳朵
  const padY = SET.style === 'floating' ? 8 : 0;
  const w = Math.ceil((el.offsetWidth + earPadX) * z);
  const h = Math.ceil((el.offsetHeight + padY) * z);
  const b = { x: Math.round(m.x + (m.width - w) / 2), y: Math.round(m.y), width: w, height: h };
  if (!force && curBounds && ['x', 'y', 'width', 'height'].every(k => curBounds[k] === b[k])) return;
  curBounds = b;
  await invoke('set_island_bounds', b);
}

function setOpen(o) {
  if (o === isOpen) return;
  isOpen = o;
  leaveTicks = 0;
  render();
  fitBounds(true);
}

const isTyping = () => {
  const a = document.activeElement;
  return a && /INPUT|TEXTAREA/.test(a.tagName) && a.value.length > 0;
};

async function tickHover() {
  if (isSetting || hiddenByFullscreen) return;
  const c = await invoke('get_cursor_pos');
  if (!c || !curBounds) return;
  const r = curBounds, margin = isOpen ? 14 : 6;
  const inside = c.x >= r.x - margin && c.x <= r.x + r.width + margin && c.y >= r.y - 2 && c.y <= r.y + r.height + margin;
  if (!isOpen) {
    if (SET.open === 'hover' && inside) setOpen(true);
    else if (SET.screen === 'cursor') fitBounds(false, c);
  } else {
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
  $('island').classList.toggle('open', isOpen);
  renderPill();
  if (isOpen) renderCard();
  fitBounds(false);
}

/* ---------- 事件綁定 ---------- */
$('island').addEventListener('click', e => {
  const b = e.target.closest('[data-is]');
  if (!b) {
    if (!isOpen && e.target.closest('#isPill')) setOpen(true);
    return;
  }
  const act = b.dataset.is, id = b.dataset.id;
  switch (act) {
    case 'tab': curTab = id; jset('fi_tab', curTab); break;
    case 'prev': { const i = PAGES.findIndex(x => x[0] === curTab); curTab = PAGES[(i - 1 + PAGES.length) % PAGES.length][0]; jset('fi_tab', curTab); break; }
    case 'next': { const i = PAGES.findIndex(x => x[0] === curTab); curTab = PAGES[(i + 1) % PAGES.length][0]; jset('fi_tab', curTab); break; }
    case 'set': openSettings(b.dataset.sec || 'general'); return;
    case 'go': pStartPause(); return;
    case 'fin': pFinish(false); return;
    case 'preset': pSetMode(P.mode); break;
    case 'pmode': if (P.running) flash('先暫停再切換模式'); else pSetMode(id); break;
    case 'tg': {
      const t = todos.find(x => x.id === id);
      if (t) {
        t.done = true; t.doneAt = Date.now(); saveTodos();
        lastDone = { id: t.id, text: t.text, until: Date.now() + 5000 };
      }
      break;
    }
    case 'undo': {
      if (lastDone) {
        const t = todos.find(x => x.id === lastDone.id);
        if (t) { t.done = false; delete t.doneAt; saveTodos(); }
        lastDone = null;
        flash('已復原待辦', 2500);
      }
      return;
    }
    case 'pomo':
      P.todoId = id;
      if (!P.running && P.mode !== 'focus') pSetMode('focus');
      savePomo();
      if (!P.running) pStartPause();
      curTab = 'focus'; jset('fi_tab', curTab);
      break;
  }
  render();
});

$('isAdd').onsubmit = e => {
  e.preventDefault();
  const text = $('isAddText').value.trim();
  if (!text) return;
  todos.unshift({ id: uid(), text, done: false, created: Date.now() });
  saveTodos();
  $('isAddText').value = '';
  flash('已加入今日待辦', 2500);
  render();
};

$('isSet').addEventListener('click', async e => {
  if (e.target.closest('#stClose')) return closeSettings();
  const nav = e.target.closest('[data-snav]');
  if (nav) { setSec = nav.dataset.snav; return renderSettings(); }
  const seg = e.target.closest('[data-s]');
  if (seg) {
    SET[seg.dataset.s] = seg.dataset.v;
    saveSet(); applyLook(); renderSettings();
  }
});

$('isSet').addEventListener('change', async e => {
  const chk = e.target.dataset.chk;
  if (chk) {
    SET[chk] = e.target.checked;
    saveSet(); applyLook();
    if (chk === 'autostart') {
      try { await invoke('set_autostart', { enabled: SET.autostart }); } catch {}
    }
  }
  const num = e.target.dataset.num;
  if (num) {
    SET[num] = Math.max(1, +e.target.value || SET[num]);
    saveSet();
    if (!P.running) { P.remMs = pDur(P.mode); savePomo(); }
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (isSetting) closeSettings();
    else if (isOpen) setOpen(false);
  }
});

/* ---------- 系統列 & 全域快捷鍵事件 ---------- */
listen('tray-pomo-toggle', () => pStartPause());
listen('shortcut-pomo-toggle', () => pStartPause());
listen('tray-island-toggle', () => { if (isSetting) closeSettings(); else setOpen(!isOpen); });
listen('shortcut-island-toggle', () => { if (isSetting) closeSettings(); else setOpen(!isOpen); });
listen('tray-open-settings', () => openSettings('general'));

/* ---------- 啟動迴圈 ---------- */
applyLook();
render();
setTimeout(() => fitBounds(true), 120);

setInterval(() => {
  if (P.running && pLeft() <= 0) pFinish(true);
  if (lastDone && Date.now() >= lastDone.until) lastDone = null;
  render();
}, 1000);
setInterval(tickHover, 140);
setInterval(tickFullscreen, 1500);
