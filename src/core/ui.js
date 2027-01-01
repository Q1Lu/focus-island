/* Focus Island — Core UI Primitives, View Registry, Modals, Option B Chip Manager & Live Ticker */
(() => {
  const FI = window.FI;
  const {
    $, pad, WD, esc, ic, fmtSlashDate, fmtMsLeft, cdLevel, fmtCdLive, fmtMMSS,
    DB, P, G, UI, ACCENTS, NAV_ITEMS,
    getAllTasks, pLeftMs,
    addCustomMoneyType, addCustomMoneyCat, addCustomMoneyPay,
    addCustomHabitGroup, addCustomCountdownCat, createTaskTypeList
  } = FI;

  /* ---------- View & Modal Registry ---------- */
  const views = {};
  const modals = {};

  function registerView(name, mod) {
    views[name] = mod;
    if (mod && mod.modals) {
      for (const [k, fn] of Object.entries(mod.modals)) {
        modals[k] = fn;
      }
    }
  }

  /* ---------- Universal YYYY/MM/DD Date Box ---------- */
  const dateBoxHtml = ({ name = '', id = '', value = '', placeholder = 'YYYY/MM/DD', ghost = false, attrs = '', required = false } = {}) => `
    <span class="fi-date-box${ghost ? ' ghost' : ''}">
      <input type="text" class="fi-date-txt" ${id ? `id="${esc(id)}"` : ''} ${name ? `name="${esc(name)}"` : ''} value="${esc(fmtSlashDate(value))}" placeholder="${esc(placeholder)}" maxlength="10" inputmode="numeric" autocomplete="off" ${required ? 'required' : ''} ${attrs}>
      <button type="button" class="fi-date-btn" data-datepicker="1" tabindex="-1" title="選擇日期">${ic('cal', 'ic-sm')}</button>
      <input type="date" class="fi-date-native" value="${esc(value || '')}" tabindex="-1" aria-hidden="true">
    </span>
  `;

  /* ---------- Theme, Sidebar & Topbar ---------- */
  function applyTheme() {
    document.documentElement.dataset.theme = DB.theme || 'dark';
    document.documentElement.dataset.accent = DB.accent || 'indigo';
    $('#appShell')?.classList.toggle('sb-mini', !!DB.sidebarCollapsed);
    const row = $('#accentRow');
    if (row) {
      row.innerHTML = ACCENTS.map(([k, hex]) =>
        `<button class="acc-dot${DB.accent === k ? ' on' : ''}" data-act="accent" data-id="${k}" style="background:${hex}" title="${k}"></button>`
      ).join('');
    }
  }

  function getOrderedNavItems() {
    const byKey = new Map(NAV_ITEMS.map(it => [it[0], it]));
    const order = Array.isArray(DB.navOrder) ? DB.navOrder.filter(k => byKey.has(k)) : [];
    const seen = new Set(order);
    const full = [...order, ...NAV_ITEMS.map(it => it[0]).filter(k => !seen.has(k))];
    return full.map(k => byKey.get(k));
  }

  const CAL_SUB_KEYS = new Set(['tasks', 'countdown']);

  function renderNav() {
    const openTasks = getAllTasks().filter(x => !x.done).length;
    const cdCount = (DB.countdowns || []).length;
    const folderOpen = DB.calFolderOpen !== false;
    const items = getOrderedNavItems();
    const byKey = new Map(items.map(it => [it[0], it]));

    const renderSubItem = k => {
      const it = byKey.get(k);
      if (!it) return '';
      const [, icon, label] = it;
      const badge = k === 'tasks' && openTasks
        ? `<span class="sb-badge num">${openTasks}</span>`
        : k === 'countdown' && cdCount
          ? `<span class="sb-badge num">${cdCount}</span>`
          : '';
      return `
        <button class="sb-item sb-sub-item${UI.view === k ? ' on' : ''}" data-act="view" data-id="${k}" title="${label}">
          ${ic(icon)}<span>${label}</span>${badge}
        </button>
      `;
    };

    $('#sbNav').innerHTML = items.map(([k, icon, label]) => {
      if (CAL_SUB_KEYS.has(k)) return '';
      if (k === 'cal') {
        const calActive = UI.view === 'cal';
        const childActive = CAL_SUB_KEYS.has(UI.view);
        return `
          <div class="sb-folder${folderOpen ? ' open' : ''}">
            <div class="sb-folder-row">
              <button class="sb-item sb-folder-head${calActive ? ' on' : childActive ? ' child-on' : ''}" draggable="true" data-navkey="cal" data-act="view" data-id="cal" title="行事曆（整合行程・待辦・倒數日，可拖曳排序）">
                ${ic(icon)}<span>行事曆</span>
              </button>
              <button class="sb-folder-chev${folderOpen ? '' : ' closed'}" data-act="toggleCalFolder" title="${folderOpen ? '收合待辦與倒數日' : '展開待辦與倒數日'}" aria-label="展開或收合行事曆資料夾">▾</button>
            </div>
            <div class="sb-sub-wrap"${folderOpen ? '' : ' hidden'}>
              ${renderSubItem('tasks')}
              ${renderSubItem('countdown')}
            </div>
          </div>
        `;
      }
      return `
        <button class="sb-item${UI.view === k ? ' on' : ''}" draggable="true" data-navkey="${k}" data-act="view" data-id="${k}" title="${label}（可拖曳調整順序）">
          ${ic(icon)}<span>${label}</span>
        </button>
      `;
    }).join('');
    $('#btnSettingsNav')?.classList.toggle('on', UI.view === 'settings');
  }

  function renderSidebarPomo() {
    const up = FI.isCountup?.();
    const disp = FI.pDisplayMs ? FI.pDisplayMs() : pLeftMs();
    const total = FI.pModeDurMs ? FI.pModeDurMs(P.mode) : (P.mode === 'short' ? 5 : P.mode === 'long' ? 15 : 25) * 60e3;
    const pct = up
      ? (P.running || disp >= 500 ? Math.max(8, Math.round(((disp % (60 * 60e3)) / (60 * 60e3)) * 100)) : 0)
      : Math.round(Math.max(0, Math.min(1, 1 - disp / total)) * 100);
    const label = up
      ? (P.running ? '正向計時中' : '正向計時')
      : (P.running ? (P.mode === 'focus' ? '專注進行中' : '休息中') : '番茄鐘');
    const clockTxt = FI.fmtPomoClock ? FI.fmtPomoClock(disp, up) : fmtMMSS(disp);
    $('#sbPomo').innerHTML = `
      <div class="row">
        <span class="xs dim">${label}</span>
        <span class="sp"></span>
        <button class="btn-sec xs" data-act="pomo">
          ${ic(P.running ? 'pause' : 'play', 'ic-sm')}<span>${P.running ? '暫停' : '開始'}</span>
        </button>
      </div>
      <div class="sb-pomo-time num">${clockTxt}</div>
      <div class="xs dim ell">${esc(P.todoTitle || '點待辦旁的時鐘開始專注')}</div>
      <div class="sb-pomo-bar"><i style="width:${pct}%"></i></div>
    `;
  }

  function updateTopStatus() {
    const b = $('#gStatusBadge');
    if (b) {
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
    }
    const d = new Date();
    const clk = $('#topClock');
    if (clk) clk.textContent = `${d.getMonth() + 1}/${d.getDate()} 週${WD[d.getDay()]} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  /* ---------- Toast ---------- */
  let undoFn = null;
  let toastTimer = 0;
  function showToast(msg, onUndo = null) {
    undoFn = onUndo;
    const el = $('#toast');
    if (!el) return;
    el.innerHTML = `<span>${esc(msg)}</span>${onUndo ? '<button data-act="undo">復原</button>' : ''}`;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), 4800);
  }
  function triggerUndo() {
    if (typeof undoFn === 'function') undoFn();
    undoFn = null;
    $('#toast')?.classList.remove('on');
    render();
  }

  /* ---------- Modals & Option B Tag-Chip Options Manager ---------- */
  let customPromptCb = null;
  let optMgrState = null;

  function closeModal() {
    customPromptCb = null;
    optMgrState = null;
    const bd = $('#modalBackdrop');
    if (bd) bd.hidden = true;
  }

  function openModal(type, arg = null) {
    const fn = modals[type];
    if (typeof fn === 'function') {
      fn(arg);
      return;
    }
  }

  function askCustomOption({ title, placeholder, hint = '', onSave }) {
    const bd = $('#modalBackdrop'), card = $('#modalCard');
    if (!bd || !card) return;
    // If another modal is already open, fall back cleanly to prompt so the form isn't wiped
    if (!bd.hidden) {
      const val = window.prompt(title, '');
      const clean = String(val || '').trim();
      if (clean) onSave(clean);
      return;
    }
    customPromptCb = onSave;
    card.innerHTML = `
      <h2>${esc(title)}</h2>
      <form id="customPromptForm" class="grid">
        <label class="field">名稱<input name="val" required placeholder="${esc(placeholder || '請輸入名稱…')}" autocomplete="off"></label>
        ${hint ? `<div class="xs dim">${esc(hint)}</div>` : ''}
        <div class="row" style="margin-top:6px"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">新增並套用</button></div>
      </form>
    `;
    bd.hidden = false;
    card.querySelector('input')?.focus();
  }

  async function handleCustomPromptSubmit(form) {
    const val = String(new FormData(form).get('val') || '').trim();
    const cb = customPromptCb;
    closeModal();
    if (val && typeof cb === 'function') await cb(val);
  }

  function renderOptionsManager() {
    const st = optMgrState;
    const bd = $('#modalBackdrop'), card = $('#modalCard');
    if (!st || !bd || !card) return;
    card.innerHTML = `
      <div class="row">
        <div>
          <h2>${esc(st.title || '管理自訂選項')}</h2>
          ${st.subtitle ? `<div class="xs dim" style="margin-top:2px">${esc(st.subtitle)}</div>` : ''}
        </div>
        <span class="sp"></span>
        <button type="button" class="icon-btn" data-act="closeModal" title="關閉">${ic('x', 'ic-sm')}</button>
      </div>
      <div class="grid" style="gap:10px">
        ${st.sections.map((sec, sIdx) => {
          const items = typeof sec.getItems === 'function' ? sec.getItems() : (sec.items || []);
          return `
            <div class="opt-mgr-sec">
              <div class="opt-mgr-head">
                <span class="opt-mgr-title">${esc(sec.label)}</span>
                <span class="xs dim num">${items.length} 項</span>
              </div>
              ${sec.hint ? `<div class="xs dim">${esc(sec.hint)}</div>` : ''}
              <div class="opt-mgr-chips">
                ${items.map(it => {
                  const hasCol = !!it.color;
                  return `<span class="opt-chip${hasCol ? ' has-col' : ''}"${hasCol ? ` style="--c:${esc(it.color)}"` : ''}>
                    ${hasCol ? '<span class="opt-chip-dot"></span>' : ''}
                    <span>${esc(it.label)}</span>
                    ${typeof it.count === 'number' && it.count > 0 ? `<span class="opt-chip-cnt">${it.count}</span>` : ''}
                    ${it.locked
                      ? `<span class="opt-chip-lock" title="${esc(it.lockTip || '內建項目不可刪除')}">${ic('lock', 'ic-xs')}</span>`
                      : `<button type="button" class="opt-chip-del" data-optdel="${sIdx}|${esc(it.value)}" title="刪除「${esc(it.label)}」">✕</button>`}
                  </span>`;
                }).join('') || '<span class="xs muted">目前沒有選項</span>'}
              </div>
              ${sec.onAdd ? `
                <form class="opt-mgr-add" data-optadd="${sIdx}">
                  <input name="val" placeholder="${esc(sec.placeholder || '輸入新選項名稱…')}" autocomplete="off" required>
                  <button type="submit" class="btn-pri sm">${ic('plus', 'ic-xs')}新增</button>
                </form>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
      <div class="row" style="margin-top:4px">
        <span class="sp"></span>
        <button type="button" class="btn-sec" data-act="closeModal">完成</button>
      </div>
    `;
    bd.hidden = false;
  }

  function openOptionsManager({ title, subtitle = '點標籤旁的 ✕ 可移除選項，既有紀錄將自動安全轉移', sections = [] }) {
    optMgrState = { title, subtitle, sections };
    renderOptionsManager();
  }

  async function handleOptMgrClick(e) {
    const delBtn = e.target.closest('[data-optdel]');
    if (!delBtn || !optMgrState) return false;
    const raw = delBtn.dataset.optdel || '';
    const sep = raw.indexOf('|');
    if (sep < 0) return false;
    const sIdx = parseInt(raw.slice(0, sep), 10);
    const val = raw.slice(sep + 1);
    const sec = optMgrState.sections[sIdx];
    if (!sec || typeof sec.onDelete !== 'function') return true;
    const res = await sec.onDelete(val);
    if (res && res.ok === false) {
      showToast(res.reason || '無法刪除此選項');
    } else {
      showToast((res && res.msg) || '已刪除選項');
      renderOptionsManager();
      render();
    }
    return true;
  }

  async function handleOptMgrSubmit(e) {
    const form = e.target;
    if (!form?.dataset?.optadd || !optMgrState) return false;
    e.preventDefault();
    const sIdx = parseInt(form.dataset.optadd, 10);
    const sec = optMgrState.sections[sIdx];
    const inp = form.querySelector('input[name="val"]');
    const val = String(inp?.value || '').trim();
    if (!sec || !val || typeof sec.onAdd !== 'function') return true;
    const res = await sec.onAdd(val);
    if (res !== false) {
      renderOptionsManager();
      render();
      const nextInp = document.querySelector(`form[data-optadd="${sIdx}"] input[name="val"]`);
      nextInp?.focus();
    }
    return true;
  }

  /* ---------- Generic "+ 自訂..." Select Option Handler ---------- */
  function handleCustomOptSelect(sel) {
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
            views.habits?.onCustomGroupAdded?.(g);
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
  }

  /* ---------- Live rAF Millisecond Ticker (Tasks [data-dl] & Countdown [data-cdtarget]) ---------- */
  let taskCdRaf = 0;
  function tickTaskCd() {
    taskCdRaf = 0;
    const now = Date.now();
    if (UI.view === 'tasks') {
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
    } else if (UI.view === 'countdown') {
      const els = document.querySelectorAll('.cd-live-pill[data-cdtarget]');
      if (!els.length) return;
      for (const el of els) {
        const tgt = Number(el.dataset.cdtarget);
        if (!Number.isFinite(tgt)) continue;
        el.textContent = fmtCdLive(tgt - now);
      }
      taskCdRaf = requestAnimationFrame(tickTaskCd);
    }
  }
  function startTaskCd() {
    if (taskCdRaf) cancelAnimationFrame(taskCdRaf);
    taskCdRaf = 0;
    if (UI.view === 'tasks' || UI.view === 'countdown') {
      taskCdRaf = requestAnimationFrame(tickTaskCd);
    }
  }

  /* ---------- Main Render ---------- */
  function render() {
    applyTheme();
    renderNav();
    renderSidebarPomo();
    updateTopStatus();
    const mod = views[UI.view] || views.today;
    const vp = $('#viewport');
    if (vp && mod && typeof mod.render === 'function') {
      vp.innerHTML = mod.render();
    }
    startTaskCd();
    mod?.onMount?.();
  }

  Object.assign(FI, {
    views, modals, registerView,
    dateBoxHtml, applyTheme, getOrderedNavItems, renderNav, renderSidebarPomo, updateTopStatus,
    showToast, triggerUndo,
    openModal, closeModal, askCustomOption, handleCustomPromptSubmit,
    openOptionsManager, renderOptionsManager, handleOptMgrClick, handleOptMgrSubmit,
    handleCustomOptSelect,
    tickTaskCd, startTaskCd, render
  });
})();
