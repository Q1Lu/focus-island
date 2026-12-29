/* Focus Island — View: Pinnable Sticky Notes Board (with IME Composition Guard) */
(() => {
  const FI = window.FI;
  const { invoke, pad, esc, ic, uid, UI, store, loadStickies, saveStickies, showToast, render } = FI;

  const STICKY_COLORS = [
    ['yellow', '暖黃'],
    ['blue', '天藍'],
    ['green', '薄荷綠'],
    ['pink', '櫻花粉'],
    ['purple', '薰衣草紫']
  ];

  function fmtStickyTime(ts) {
    if (!ts || !Number.isFinite(ts)) return '';
    const d = new Date(ts);
    const now = new Date();
    const hhmm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()) {
      return `今天 ${hhmm}`;
    }
    return `${d.getMonth() + 1}/${d.getDate()} ${hhmm}`;
  }

  function noteLenLabel(n) {
    const len = Array.from(String(n.content || '').trim()).length;
    return len ? `${len} 字` : '隨手記事';
  }

  function syncCardMeta(el, note) {
    const card = el?.closest?.('.sticky-card');
    if (!card || !note) return;
    const tEl = card.querySelector('[data-stime]');
    const lEl = card.querySelector('[data-slen]');
    if (tEl) tEl.textContent = fmtStickyTime(note.updatedAt);
    if (lEl) lEl.textContent = noteLenLabel(note);
  }

  function renderNotes() {
    store.stickies = loadStickies();
    const total = store.stickies.length;
    return `
      <div class="page-head">
        <div>
          <h1>便利貼</h1>
          <p>共 ${total} 張便利貼・隨手記下小事情，點「釘選桌面」即可浮動常駐在桌面上（切回動態島也不會消失）</p>
        </div>
        <div class="row">
          <button type="button" class="btn-sec" data-act="openSticky" data-id="${esc(store.stickies[0]?.id || '')}">${ic('pin', 'ic-sm')}開啟桌面便利貼</button>
          <button type="button" class="btn-pri" data-act="newSticky">${ic('plus', 'ic-sm')}新增便利貼</button>
        </div>
      </div>

      <div class="sticky-grid">
        ${store.stickies.map(n => {
          const color = n.color || 'yellow';
          const nid = esc(n.id);
          return `
            <article class="sticky-card" data-color="${esc(color)}">
              <div class="sticky-card-top">
                <div class="sticky-dots" role="group" aria-label="便利貼顏色">
                  ${STICKY_COLORS.map(([ck, label]) => `
                    <button type="button" class="sticky-dot-btn${color === ck ? ' on' : ''}" data-c="${ck}" data-act="stickyColor" data-id="${nid}|${ck}" title="${label}" aria-label="${label}"></button>
                  `).join('')}
                </div>
                <span class="sp"></span>
                <div class="sticky-card-acts">
                  <button type="button" class="btn-sec xs sticky-pin-btn" data-act="openSticky" data-id="${nid}" title="釘選浮動到桌面">${ic('pin', 'ic-sm')}<span>釘選桌面</span></button>
                  <button type="button" class="icon-btn del sticky-del-btn" data-act="delSticky" data-id="${nid}" title="刪除便利貼" aria-label="刪除便利貼">${ic('trash', 'ic-sm')}</button>
                </div>
              </div>
              <input class="sticky-title" data-stitle="${nid}" value="${esc(n.title || '')}" placeholder="標題…">
              <textarea class="sticky-body" data-sbody="${nid}" placeholder="寫點什麼…">${esc(n.content || '')}</textarea>
              <div class="sticky-card-foot">
                <span class="sticky-meta num" data-stime="${nid}">${esc(fmtStickyTime(n.updatedAt))}</span>
                <span class="sticky-meta num" data-slen="${nid}">${noteLenLabel(n)}</span>
              </div>
            </article>
          `;
        }).join('')}
        <button type="button" class="sticky-add-card" data-act="newSticky" title="新增一張便利貼">
          ${ic('plus', 'ic-lg')}
          <span>新增便利貼</span>
        </button>
      </div>
    `;
  }

  function onStickyUpdated(source) {
    if (source === 'dashboard') return;
    store.stickies = loadStickies();
    if (UI.view !== 'notes') return;
    const ae = document.activeElement;
    const editingSticky = store.stickyComposing || !!(ae && (ae.dataset?.stitle || ae.dataset?.sbody));
    if (editingSticky) {
      for (const n of store.stickies) {
        const tEl = document.querySelector(`[data-stitle="${CSS.escape(n.id)}"]`);
        const bEl = document.querySelector(`[data-sbody="${CSS.escape(n.id)}"]`);
        if (tEl && tEl !== ae) tEl.value = n.title || '';
        if (bEl && bEl !== ae) bEl.value = n.content || '';
        const card = (tEl || bEl)?.closest('.sticky-card');
        if (card) {
          const col = n.color || 'yellow';
          if (card.dataset.color !== col) {
            card.dataset.color = col;
            card.querySelectorAll('.sticky-dot-btn').forEach(dot => {
              dot.classList.toggle('on', dot.dataset.c === col);
            });
          }
          syncCardMeta(card, n);
        }
      }
      return;
    }
    render();
  }

  FI.registerView('notes', {
    render: renderNotes,
    onStickyUpdated,
    actions: {
      openSticky(id) {
        invoke('open_sticky', { noteId: id || null }).catch(() => {});
      },
      newSticky() {
        store.stickyComposing = false;
        const n = { id: uid(), title: '', content: '', color: 'yellow', updatedAt: Date.now() };
        store.stickies.unshift(n);
        saveStickies(true);
        render();
        document.querySelector(`[data-stitle="${CSS.escape(n.id)}"]`)?.focus();
      },
      stickyColor(id) {
        store.stickyComposing = false;
        const [nid, ck] = id.split('|');
        const n = store.stickies.find(x => x.id === nid);
        if (n) {
          n.color = ck;
          n.updatedAt = Date.now();
          saveStickies(true);
          render();
        }
      },
      delSticky(id) {
        store.stickyComposing = false;
        const prev = store.stickies.map(x => ({ ...x }));
        const target = store.stickies.find(x => x.id === id);
        store.stickies = store.stickies.filter(x => x.id !== id);
        if (!store.stickies.length) {
          store.stickies.push({ id: uid(), title: '隨手記', content: '', color: 'yellow', updatedAt: Date.now() });
        }
        saveStickies(true);
        if (target && showToast) {
          showToast(`已刪除便利貼${target.title ? `「${target.title}」` : ''}`, () => {
            store.stickies = prev;
            saveStickies(true);
          });
        }
        render();
      }
    },
    onCompositionStart(e) {
      if (e.target?.dataset?.stitle || e.target?.dataset?.sbody) {
        store.stickyComposing = true;
      }
    },
    onCompositionEnd(e) {
      if (e.target?.dataset?.stitle) {
        store.stickyComposing = false;
        const n = store.stickies.find(x => x.id === e.target.dataset.stitle);
        if (n) {
          n.title = e.target.value;
          n.updatedAt = Date.now();
          saveStickies(false);
          syncCardMeta(e.target, n);
        }
      } else if (e.target?.dataset?.sbody) {
        store.stickyComposing = false;
        const n = store.stickies.find(x => x.id === e.target.dataset.sbody);
        if (n) {
          n.content = e.target.value;
          n.updatedAt = Date.now();
          saveStickies(false);
          syncCardMeta(e.target, n);
        }
      }
    },
    onInput(e) {
      if (e.target?.dataset?.stitle) {
        if (store.stickyComposing || e.isComposing) return true;
        const n = store.stickies.find(x => x.id === e.target.dataset.stitle);
        if (n) {
          n.title = e.target.value;
          n.updatedAt = Date.now();
          saveStickies(false);
          syncCardMeta(e.target, n);
        }
        return true;
      }
      if (e.target?.dataset?.sbody) {
        if (store.stickyComposing || e.isComposing) return true;
        const n = store.stickies.find(x => x.id === e.target.dataset.sbody);
        if (n) {
          n.content = e.target.value;
          n.updatedAt = Date.now();
          saveStickies(false);
          syncCardMeta(e.target, n);
        }
        return true;
      }
      return false;
    }
  });
})();
