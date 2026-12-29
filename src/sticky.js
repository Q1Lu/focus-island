/* Focus Island — Desktop Pinnable Sticky Notes */
(() => {
  const T = window.__TAURI__;
  const invoke = (cmd, args) => (T?.core?.invoke ? T.core.invoke(cmd, args) : Promise.resolve(null));
  const listen = (ev, cb) => (T?.event?.listen ? T.event.listen(ev, cb) : Promise.resolve(() => {}));

  const $ = id => document.getElementById(id);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  function syncTheme() {
    try {
      const db = JSON.parse(localStorage.getItem('fi_dash_v2') || '{}');
      document.documentElement.dataset.theme = db.theme === 'light' ? 'light' : 'dark';
      document.documentElement.dataset.accent = db.accent || 'indigo';
    } catch {
      document.documentElement.dataset.theme = 'dark';
      document.documentElement.dataset.accent = 'indigo';
    }
  }
  syncTheme();

  const loadNotes = () => {
    try {
      const v = localStorage.getItem('fi_stickies');
      const arr = v ? JSON.parse(v) : null;
      if (Array.isArray(arr) && arr.length) return arr;
    } catch {}
    const init = [{ id: uid(), title: '隨手記', content: '', color: 'yellow', updatedAt: Date.now() }];
    localStorage.setItem('fi_stickies', JSON.stringify(init));
    return init;
  };
  let syncTimer = 0;
  let isComposing = false;
  let lastSelectHtml = '';

  const saveNotes = (arr, immediate = false) => {
    try { localStorage.setItem('fi_stickies', JSON.stringify(arr)); } catch {}
    clearTimeout(syncTimer);
    if (immediate) {
      invoke('sticky_sync', { source: 'sticky' }).catch(() => {});
    } else {
      syncTimer = setTimeout(() => {
        invoke('sticky_sync', { source: 'sticky' }).catch(() => {});
      }, 260);
    }
  };

  let notes = loadNotes();
  let activeId = notes[0].id;
  let pinned = true;

  function currentNote() {
    return notes.find(n => n.id === activeId) || notes[0];
  }

  function render() {
    const n = currentNote();
    if (!n) return;
    activeId = n.id;
    $('skWin').dataset.color = n.color || 'yellow';
    const selHtml = notes.map(x =>
      `<option value="${x.id}" ${x.id === activeId ? 'selected' : ''}>${(x.title || x.content.slice(0, 12) || '未命名便利貼').replace(/</g, '&lt;')}</option>`
    ).join('');
    if (selHtml !== lastSelectHtml && document.activeElement !== $('noteSelect')) {
      lastSelectHtml = selHtml;
      $('noteSelect').innerHTML = selHtml;
    }
    if (!isComposing && document.activeElement !== $('noteTitle')) $('noteTitle').value = n.title || '';
    if (!isComposing && document.activeElement !== $('noteBody')) $('noteBody').value = n.content || '';
    document.querySelectorAll('.sk-dot').forEach(el => el.classList.toggle('on', el.dataset.c === (n.color || 'yellow')));
    $('btnPin').classList.toggle('on', pinned);
  }

  $('noteSelect').addEventListener('change', e => {
    activeId = e.target.value;
    lastSelectHtml = '';
    render();
  });

  function commitTitle(el, immediate = false) {
    const n = currentNote();
    if (!n) return;
    n.title = el.value;
    n.updatedAt = Date.now();
    saveNotes(notes, immediate);
  }

  function commitBody(el, immediate = false) {
    const n = currentNote();
    if (!n) return;
    n.content = el.value;
    n.updatedAt = Date.now();
    saveNotes(notes, immediate);
  }

  $('noteTitle').addEventListener('compositionstart', () => { isComposing = true; });
  $('noteTitle').addEventListener('compositionend', e => { isComposing = false; commitTitle(e.target, false); });
  $('noteTitle').addEventListener('input', e => {
    if (isComposing || e.isComposing) return;
    commitTitle(e.target, false);
  });

  $('noteBody').addEventListener('compositionstart', () => { isComposing = true; });
  $('noteBody').addEventListener('compositionend', e => { isComposing = false; commitBody(e.target, false); });
  $('noteBody').addEventListener('input', e => {
    if (isComposing || e.isComposing) return;
    commitBody(e.target, false);
  });

  $('colorBar').addEventListener('click', e => {
    const d = e.target.closest('[data-c]');
    if (!d) return;
    const n = currentNote();
    if (!n) return;
    n.color = d.dataset.c;
    n.updatedAt = Date.now();
    saveNotes(notes, true);
    render();
  });

  $('btnNew').addEventListener('click', () => {
    const created = { id: uid(), title: '', content: '', color: 'yellow', updatedAt: Date.now() };
    notes.unshift(created);
    activeId = created.id;
    lastSelectHtml = '';
    saveNotes(notes, true);
    render();
    $('noteTitle').focus();
  });

  $('btnPin').addEventListener('click', () => {
    pinned = !pinned;
    invoke('set_sticky_topmost', { enabled: pinned }).catch(() => {});
    render();
  });

  $('btnClose').addEventListener('click', () => {
    invoke('hide_sticky').catch(() => {});
  });

  window.addEventListener('storage', ev => {
    if (ev.key === 'fi_dash_v2') syncTheme();
  });

  listen('sticky-open', ev => {
    syncTheme();
    notes = loadNotes();
    if (ev.payload && notes.some(n => n.id === ev.payload)) activeId = ev.payload;
    lastSelectHtml = '';
    render();
    const cur = currentNote();
    if (cur && !cur.title && !cur.content) {
      setTimeout(() => $('noteTitle')?.focus(), 50);
    }
  });

  listen('sticky-updated', ev => {
    if (ev.payload === 'sticky' || isComposing) return;
    notes = loadNotes();
    if (!notes.some(n => n.id === activeId) && notes.length) activeId = notes[0].id;
    render();
  });

  render();
})();
