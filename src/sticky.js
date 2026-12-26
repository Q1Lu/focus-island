/* Focus Island — Desktop Pinnable Sticky Notes */
(() => {
  const T = window.__TAURI__;
  const invoke = (cmd, args) => (T?.core?.invoke ? T.core.invoke(cmd, args) : Promise.resolve(null));
  const listen = (ev, cb) => (T?.event?.listen ? T.event.listen(ev, cb) : Promise.resolve(() => {}));

  const $ = id => document.getElementById(id);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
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
  const saveNotes = arr => {
    try { localStorage.setItem('fi_stickies', JSON.stringify(arr)); } catch {}
    invoke('sticky_sync').catch(() => {});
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
    $('noteSelect').innerHTML = notes.map(x =>
      `<option value="${x.id}" ${x.id === activeId ? 'selected' : ''}>${(x.title || x.content.slice(0, 12) || '未命名便利貼').replace(/</g, '&lt;')}</option>`
    ).join('');
    if (document.activeElement !== $('noteTitle')) $('noteTitle').value = n.title || '';
    if (document.activeElement !== $('noteBody')) $('noteBody').value = n.content || '';
    document.querySelectorAll('.sk-dot').forEach(el => el.classList.toggle('on', el.dataset.c === (n.color || 'yellow')));
    $('btnPin').classList.toggle('on', pinned);
  }

  $('noteSelect').addEventListener('change', e => {
    activeId = e.target.value;
    render();
  });

  $('noteTitle').addEventListener('input', e => {
    const n = currentNote();
    if (!n) return;
    n.title = e.target.value;
    n.updatedAt = Date.now();
    saveNotes(notes);
  });

  $('noteBody').addEventListener('input', e => {
    const n = currentNote();
    if (!n) return;
    n.content = e.target.value;
    n.updatedAt = Date.now();
    saveNotes(notes);
  });

  $('colorBar').addEventListener('click', e => {
    const d = e.target.closest('[data-c]');
    if (!d) return;
    const n = currentNote();
    if (!n) return;
    n.color = d.dataset.c;
    n.updatedAt = Date.now();
    saveNotes(notes);
    render();
  });

  $('btnNew').addEventListener('click', () => {
    const created = { id: uid(), title: '', content: '', color: 'yellow', updatedAt: Date.now() };
    notes.unshift(created);
    activeId = created.id;
    saveNotes(notes);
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

  listen('sticky-open', ev => {
    notes = loadNotes();
    if (ev.payload && notes.some(n => n.id === ev.payload)) activeId = ev.payload;
    render();
  });

  listen('sticky-updated', () => {
    notes = loadNotes();
    if (!notes.some(n => n.id === activeId) && notes.length) activeId = notes[0].id;
    render();
  });

  render();
})();
