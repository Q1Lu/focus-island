/* Focus Island — Dashboard Thin Shell (Event Routing, Quick Command, Notifications, Cross-Window Sync & Ticker) */
(() => {
  const FI = window.FI;
  const {
    $, invoke, listen, todayStr, addDays, esc, uid, jget,
    fmtSlashDate, parseSlashDate, moneyFmt,
    DB, P, G, UI, store, views,
    saveDB, savePomo, savePomoLogs, saveLocalTodos, syncGoogle,
    pLeftMs, togglePomo,
    applyTheme, getOrderedNavItems, renderNav, renderSidebarPomo, updateTopStatus,
    showToast, triggerUndo, openModal, closeModal,
    handleCustomPromptSubmit, handleOptMgrClick, handleOptMgrSubmit, handleCustomOptSelect,
    render
  } = FI;

  /* ---------- Helper: Dispatch to active view first, then fallback to any registered view ---------- */
  function orderedViews() {
    const active = views[UI.view];
    const rest = Object.values(views).filter(v => v && v !== active);
    return active ? [active, ...rest] : rest;
  }

  /* ---------- Global Shell Event Delegation ---------- */
  document.addEventListener('click', async e => {
    // 1. Universal YYYY/MM/DD date box picker trigger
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

    // 2. Dismiss context menu on outside click
    const ctx = $('#habCtxMenu');
    if (ctx && !ctx.hidden && !e.target.closest('#habCtxMenu')) ctx.hidden = true;

    // 3. Option B Chip Manager delete buttons
    if (await handleOptMgrClick(e)) return;

    // 4. Custom non-data-act view click hooks (e.g. habit modal segment controls)
    for (const v of orderedViews()) {
      if (v.onClick && (await v.onClick(e))) return;
    }

    // 5. Standard data-act routing
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act, id = el.dataset.id;
    if (ctx) ctx.hidden = true;

    switch (act) {
      case 'view':
        UI.view = id;
        if (id === 'tasks' || id === 'countdown') DB.calFolderOpen = true;
        $('#viewport').scrollTop = 0;
        render();
        return;
      case 'toggleCalFolder':
        DB.calFolderOpen = DB.calFolderOpen === false;
        saveDB();
        renderNav();
        return;
      case 'accent': DB.accent = id; saveDB(); applyTheme(); return;
      case 'pomo': togglePomo(); return;
      case 'focusTask': togglePomo(id, 'task'); showToast(`開始專注待辦：${id}`); return;
      case 'focusCal': togglePomo(id, 'cal'); showToast(`開始專注行程：${id}`); return;
      case 'openurl': invoke('open_external_url', { url: id }).catch(() => {}); return;
      case 'modal': openModal(id); return;
      case 'closeModal': closeModal(); return;
      case 'undo': triggerUndo(); return;
    }

    for (const v of orderedViews()) {
      if (v.actions && typeof v.actions[act] === 'function') {
        await v.actions[act](id, el, e);
        return;
      }
    }
  });

  document.addEventListener('change', e => {
    if (e.target.dataset.customopt && e.target.value === '__new__') {
      handleCustomOptSelect(e.target);
      return;
    }
    if (e.target.classList.contains('fi-date-native')) {
      const box = e.target.closest('.fi-date-box');
      const txt = box?.querySelector('.fi-date-txt');
      if (txt) {
        txt.value = fmtSlashDate(e.target.value);
        txt.dispatchEvent(new Event('change', { bubbles: true }));
      }
      return;
    }
    for (const v of orderedViews()) {
      if (v.onChange && v.onChange(e)) return;
    }
  });

  document.addEventListener('input', e => {
    for (const v of orderedViews()) {
      if (v.onInput && v.onInput(e)) return;
    }
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      $('#quickInput')?.focus();
      return;
    }
    if (e.key === 'Escape' && !$('#modalBackdrop').hidden) {
      closeModal();
      return;
    }
    for (const v of orderedViews()) {
      if (v.onKeydown && v.onKeydown(e)) return;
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
    views[UI.view]?.onCompositionStart?.(e);
  });
  document.addEventListener('compositionend', e => {
    views[UI.view]?.onCompositionEnd?.(e);
  });

  document.addEventListener('contextmenu', e => {
    for (const v of orderedViews()) {
      if (v.onContextMenu && v.onContextMenu(e)) return;
    }
  });

  document.addEventListener('submit', async e => {
    if (e.target.id === 'customPromptForm') {
      e.preventDefault();
      await handleCustomPromptSubmit(e.target);
      return;
    }
    if (await handleOptMgrSubmit(e)) return;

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
        const kw = {
          餐飲: /早|午|晚|餐|飯|麵|咖啡|飲料|茶|吃/,
          交通: /捷運|公車|高鐵|加油|停車|Uber|計程車/i,
          娛樂: /電影|遊戲|KTV|串流|Netflix/i,
          學習: /書|課|文具|考試/
        };
        const cat = Object.keys(kw).find(c => kw[c].test(note)) || '購物';
        const item = { id: uid(), date: todayStr(), cat, note, amt };
        DB.expenses.push(item);
        saveDB();
        showToast(`已記帳：${note} ${moneyFmt(amt)}（${cat}）`, () => {
          DB.expenses = DB.expenses.filter(x => x.id !== item.id);
          saveDB();
        });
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
          store.localTodos.unshift(item);
          saveLocalTodos();
          showToast(`已新增待辦：${text}`, () => {
            store.localTodos = store.localTodos.filter(x => x.id !== item.id);
            saveLocalTodos();
          });
        }
        render();
      }
      return;
    }

    for (const v of orderedViews()) {
      if (v.onSubmit && (await v.onSubmit(e))) return;
    }
  });

  /* ---------- Shell Controls & Drag-Drop Sidebar Reordering ---------- */
  $('#modalBackdrop')?.addEventListener('click', e => { if (e.target.id === 'modalBackdrop') closeModal(); });
  $('#btnCollapseSb')?.addEventListener('click', () => { DB.sidebarCollapsed = !DB.sidebarCollapsed; saveDB(); applyTheme(); });
  $('#btnToIsland')?.addEventListener('click', () => invoke('open_island').catch(() => {}));

  let dragNavKey = '';
  const sbNavEl = $('#sbNav');
  if (sbNavEl) {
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
  }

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
        <button class="btn-sec sm" data-dn="snzToggle">稍後提醒 ${dashSnzOpen ? '▴' : '▾'}</button>
        ${showDone ? `<button class="btn-sec sm" style="margin-left:auto" data-dn="dismiss">關閉</button>` : ''}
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
          const next = Math.min(h.goal || 1, (DB.habitLogs[d][h.id] || 0) + (h.step || 1));
          DB.habitLogs[d][h.id] = next;
          if (h.id === 'water') {
            const wLogs = jget('fi_water_logs', {});
            wLogs[d] = next;
            FI.jset('fi_water_logs', wLogs);
          }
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
          const t = store.localTodos.find(x => x.id === cur.task_id);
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

  /* ---------- Cross-Window Tauri & LocalStorage Listeners ---------- */
  listen('dash-notify', ev => {
    const p = ev.payload;
    if (p && p.title && !dashNotifs.some(x => x.id === p.id)) {
      dashNotifs.push(p);
      renderDashNotify();
    }
  });
  listen('island-notify-clear', () => { dashNotifs = []; dashSnzOpen = false; renderDashNotify(); });
  listen('sticky-updated', ev => { views.notes?.onStickyUpdated?.(ev.payload); });
  listen('mode-changed', ev => {
    if (ev.payload === 'dashboard') {
      Object.assign(P, jget('fi_pomo', {}));
      store.pomoLogs = jget('fi_pomo_logs', []);
      store.localTodos = jget('fi_todos', store.localTodos);
      syncGoogle(false);
      render();
    }
  });

  window.addEventListener('storage', ev => {
    if (!ev.key) return;
    if (ev.key === 'fi_pomo') {
      Object.assign(P, jget('fi_pomo', {}));
      renderSidebarPomo();
      if (UI.view === 'focus') render();
    } else if (ev.key === 'fi_pomo_logs') {
      store.pomoLogs = jget('fi_pomo_logs', []);
      if (UI.view === 'focus' || UI.view === 'today') render();
    } else if (ev.key === 'fi_pomo_alarm') {
      if (UI.view === 'focus') render();
    } else if (ev.key === 'fi_water_logs') {
      const ae = document.activeElement;
      if (UI.view === 'today' && !(ae && /INPUT|TEXTAREA/.test(ae.tagName))) render();
    } else if (ev.key === 'fi_todos') {
      store.localTodos = jget('fi_todos', store.localTodos);
      const ae = document.activeElement;
      if ((UI.view === 'tasks' || UI.view === 'today') && !(ae && /INPUT|TEXTAREA/.test(ae.tagName))) render();
    }
  });

  /* ---------- Init & 1s Shell Tick ---------- */
  render();
  syncGoogle(false);
  setInterval(() => {
    // 倒數結束由動態島主循環統一觸發鬧鈴與記錄；此處僅於動態島未接手超過 2 秒時做備援
    if (P.running && !FI.isCountup() && (P.endAt - Date.now()) <= -2000) {
      const mins = Math.round(FI.pModeDurMs(P.mode) / 60e3);
      const now = Date.now();
      const finishedMode = P.mode;
      const finishedTitle = P.todoTitle || '';
      P.running = false;
      P.endAt = 0;
      P.remMs = mins * 60e3;
      if (finishedMode === 'focus') {
        store.pomoLogs.push({
          id: uid(),
          date: todayStr(),
          min: mins,
          mode: 'focus',
          title: finishedTitle,
          source: P.source || (finishedTitle ? 'task' : 'free'),
          startAt: P.startAt || (now - mins * 60e3),
          at: now
        });
        savePomoLogs();
      }
      P.startAt = 0;
      savePomo();
      const alarmTitle = finishedMode === 'focus'
        ? (finishedTitle ? `專注時間到：${finishedTitle}` : '專注時間到！')
        : '休息結束！';
      const alarmBody = finishedMode === 'focus'
        ? `已完成 ${mins} 分鐘專注，起來休息一下吧`
        : '準備好進入下一輪專注了嗎？';
      FI.jset('fi_pomo_alarm', { id: uid(), title: alarmTitle, body: alarmBody, test: true, startedAt: now });
      showToast(alarmTitle);
      if (UI.view === 'focus' || UI.view === 'today') render();
    }
    views[UI.view]?.onTick?.();
    renderSidebarPomo();
    updateTopStatus();
  }, 1000);
})();
