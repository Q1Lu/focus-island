/* Focus Island — Persistent Bottom-Right Reminder Window */
(() => {
  const T = window.__TAURI__;
  const invoke = (cmd, args) => (T?.core?.invoke ? T.core.invoke(cmd, args) : Promise.resolve(null));
  const listen = (ev, cb) => (T?.event?.listen ? T.event.listen(ev, cb) : Promise.resolve(() => {}));

  const $ = id => document.getElementById(id);
  const KIND_ICONS = {
    task: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 10l2.5 2.5L16 7.5"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    pomo: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6"/>'
  };

  const queue = [];

  function formatNowLabel() {
    const d = new Date();
    const h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const period = h < 12 ? '上午' : '下午';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `今天, ${period} ${h12}:${m}`;
  }

  function renderCurrent() {
    if (!queue.length) {
      invoke('hide_notification').catch(() => {});
      return;
    }
    const item = queue[0];
    $('nfTime').textContent = item.time_label || formatNowLabel();
    $('nfTitle').textContent = item.title || '提醒';
    $('nfSub').textContent = item.body || '';
    $('nfKindIcon').innerHTML = `<svg class="nf-ic" viewBox="0 0 24 24">${KIND_ICONS[item.kind] || KIND_ICONS.task}</svg>`;
    $('btnDone').textContent = item.kind === 'task' ? '完成' : '我知道了';

    const qEl = $('nfQueue');
    if (queue.length > 1) {
      qEl.textContent = `1 / ${queue.length}`;
      qEl.hidden = false;
    } else {
      qEl.hidden = true;
    }
  }

  function dismissCurrent() {
    queue.shift();
    renderCurrent();
  }

  $('btnClose').addEventListener('click', () => dismissCurrent());

  $('btnDone').addEventListener('click', async () => {
    const item = queue[0];
    if (item && item.kind === 'task' && item.task_id) {
      try {
        await invoke('notify_done_event', {
          taskId: item.task_id,
          listId: item.list_id || ''
        });
      } catch {}
    }
    dismissCurrent();
  });

  $('btnSnooze').addEventListener('click', () => {
    const item = queue[0];
    dismissCurrent();
    if (!item) return;
    const snoozed = Object.assign({}, item, {
      id: `${item.id}-snz-${Date.now()}`,
      time_label: '稍後提醒（5 分鐘後）'
    });
    setTimeout(() => {
      invoke('show_notification', {
        payload: {
          id: snoozed.id,
          title: snoozed.title,
          body: snoozed.body,
          time_label: formatNowLabel(),
          kind: snoozed.kind,
          task_id: snoozed.task_id || null,
          list_id: snoozed.list_id || null
        }
      }).catch(() => {});
    }, 5 * 60 * 1000);
  });

  listen('notify-push', ev => {
    const p = ev.payload;
    if (!p) return;
    if (!queue.some(x => x.id === p.id)) {
      queue.push(p);
    }
    renderCurrent();
  });
})();
