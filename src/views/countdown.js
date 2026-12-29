/* Focus Island — View: Countdown & Anniversaries */
(() => {
  const FI = window.FI;
  const {
    $, WD, todayStr, parseDate, addDays, esc, ic, uid,
    fmtSlashDate, parseSlashDate, fmtCdLive, dateBoxHtml,
    DB, UI, saveDB,
    getCountdownCats, addCustomCountdownCat, deleteCustomCountdownCat,
    askCustomOption, openOptionsManager, showToast, closeModal, render
  } = FI;

  const COLOR_OPTS = [
    ['#7c6df7', '靛紫'],
    ['#60a5fa', '天空藍'],
    ['#34d399', '翠綠'],
    ['#fb923c', '活力橘'],
    ['#f43f5e', '玫瑰紅'],
    ['#facc15', '暖陽黃']
  ];

  function safeColor(hex, fallback = '#7c6df7') {
    const s = String(hex || '').trim();
    return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : fallback;
  }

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
    return Math.max(0, Math.min(100, Math.round(((now - s) / (e - s)) * 100)));
  }

  function renderCountdown() {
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

    const featured =
      items.find(x => x.pinned) ||
      upcoming.slice().sort((a, b) => a.days - b.days)[0] ||
      past.slice().sort((a, b) => b.days - a.days)[0] ||
      null;

    let list = items;
    if (UI.cdFilter === 'upcoming') list = upcoming;
    else if (UI.cdFilter === 'past') list = past;
    if (UI.cdCat !== 'all') list = list.filter(x => (x.cat || '其他') === UI.cdCat);

    const isFiltered = UI.cdFilter !== 'all' || UI.cdCat !== 'all';

    list = list.slice().sort((a, b) => {
      if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
      const aUp = a.days >= 0, bUp = b.days >= 0;
      if (aUp !== bUp) return aUp ? -1 : 1;
      if (aUp) return a.days - b.days;
      return b.days - a.days;
    });

    const heroHtml = featured ? (() => {
      const col = safeColor(featured.color, 'var(--accent)');
      const dirLabel = featured.days === 0 ? '就是今天！' : featured.days > 0 ? '距離目標還有' : '距離那天已過';
      const absD = Math.abs(featured.days);
      return `
        <section class="cd-hero" style="--c:${col}">
          <div class="cd-hero-main">
            <div class="cd-hero-meta">
              ${featured.pinned ? `<span class="cd-cat-pill is-pin">${ic('pin', 'ic-xs')}釘選倒數</span>` : ''}
              <span class="cd-cat-pill">${esc(featured.cat || '其他')}</span>
              <span class="cd-hero-dir">${dirLabel}</span>
            </div>
            <div class="cd-hero-title">${esc(featured.title)}</div>
            <div class="cd-hero-date num">
              ${ic('cal', 'ic-xs')}
              <span>目標日期：${esc(fmtSlashDate(featured.date))}（週${featured.wd}）${featured.time ? ' ' + esc(featured.time) : ''}</span>
            </div>
            ${featured.note ? `<div class="cd-hero-note">${esc(featured.note)}</div>` : ''}
            ${featured.prog !== null ? `
              <div class="cd-hero-prog-wrap">
                <div class="cd-prog-meta">
                  <span>起始 ${esc(fmtSlashDate(featured.startDate))}</span>
                  <span class="num">${featured.prog}%</span>
                </div>
                <div class="cd-prog"><i style="width:${featured.prog}%"></i></div>
              </div>
            ` : ''}
          </div>
          <div class="cd-hero-right">
            <div class="cd-hero-days num${featured.days === 0 ? ' is-today' : ''}">${featured.days === 0 ? 'TODAY' : `${absD}<small>天</small>`}</div>
            <div class="cd-live-pill" data-cdtarget="${featured.tgtMs}">${fmtCdLive(featured.tgtMs - now)}</div>
            <div class="cd-hero-acts">
              <button class="btn-sec sm${featured.pinned ? ' cd-hero-pin-on' : ''}" data-act="cdPin" data-id="${esc(featured.id)}" title="${featured.pinned ? '取消釘選' : '釘選為精選卡片'}">${ic('pin', 'ic-xs')}${featured.pinned ? '已釘選' : '釘選'}</button>
              <button class="btn-sec sm" data-act="cdEdit" data-id="${esc(featured.id)}">${ic('pen', 'ic-xs')}編輯</button>
            </div>
          </div>
        </section>
      `;
    })() : '';

    const emptyHtml = items.length ? `
      <section class="card cd-empty">
        <div class="cd-empty-ic">${ic('hourglass', 'ic-lg')}</div>
        <div class="cd-empty-title">此篩選條件下沒有倒數日</div>
        <div class="cd-empty-desc">目前沒有符合條件的項目，你可以清除篩選條件檢視全部，或直接新增一筆倒數日。</div>
        <div class="cd-empty-acts">
          <button class="btn-sec" data-act="cdResetFilter">顯示全部</button>
          <button class="btn-pri" data-act="modal" data-id="countdown">${ic('plus', 'ic-sm')}新增倒數日</button>
        </div>
      </section>
    ` : `
      <section class="card cd-empty">
        <div class="cd-empty-ic">${ic('hourglass', 'ic-lg')}</div>
        <div class="cd-empty-title">還沒有任何倒數日</div>
        <div class="cd-empty-desc">記錄重要考試、出國旅行、生日或紀念日，系統會即時顯示剩餘天數與毫秒倒數</div>
        <div class="cd-empty-acts">
          <button class="btn-pri" data-act="modal" data-id="countdown">${ic('plus', 'ic-sm')}建立第一個倒數日</button>
        </div>
      </section>
    `;

    return `
      <div class="page-head">
        <div>
          <h1>倒數日</h1>
          <p>${upcoming.length} 個即將到來・${past.length} 個紀念日／已過日期</p>
        </div>
        <div class="row">
          <button class="btn-sec" data-act="manageCdOpts">${ic('sliders', 'ic-sm')}管理分類</button>
          <button class="btn-pri" data-act="modal" data-id="countdown">${ic('plus', 'ic-sm')}新增倒數日</button>
        </div>
      </div>

      ${heroHtml}

      <div class="filter-bar cd-filter-bar">
        <div class="cd-filter-chips">
          <button class="chip${UI.cdFilter === 'all' ? ' on' : ''}" data-act="cdFilter" data-id="all">全部 <span class="cd-chip-cnt num">${items.length}</span></button>
          <button class="chip${UI.cdFilter === 'upcoming' ? ' on' : ''}" data-act="cdFilter" data-id="upcoming">即將到來 <span class="cd-chip-cnt num">${upcoming.length}</span></button>
          <button class="chip${UI.cdFilter === 'past' ? ' on' : ''}" data-act="cdFilter" data-id="past">紀念日 / 已過 <span class="cd-chip-cnt num">${past.length}</span></button>
        </div>
        <select class="pill-sel cd-cat-sel" id="cdCatFilter" title="篩選分類">
          <option value="all" ${UI.cdCat === 'all' ? 'selected' : ''}>全部分類 (${cats.length})</option>
          ${cats.map(c => `<option value="${esc(c)}" ${UI.cdCat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          <option value="__new__">＋ 自訂分類…</option>
        </select>
        ${isFiltered ? `<button type="button" class="cd-clear-btn" data-act="cdResetFilter">${ic('x', 'ic-xs')}清除篩選</button>` : ''}
      </div>

      ${list.length ? `
        <div class="cd-grid">
          ${list.map(x => {
            const col = safeColor(x.color);
            const absD = Math.abs(x.days);
            const stateCls = x.days === 0 ? ' is-today' : x.days < 0 ? ' is-past' : '';
            const dirTag = x.days === 0
              ? '<span class="cd-dir-tag today">就是今天</span>'
              : x.days > 0
                ? '<span class="cd-dir-tag upcoming">倒數</span>'
                : '<span class="cd-dir-tag past">已經過</span>';
            return `
              <article class="cd-card${x.pinned ? ' pinned' : ''}${stateCls}" style="--c:${col}">
                <div class="cd-card-head">
                  <span class="cd-cat-pill">${esc(x.cat || '其他')}</span>
                  <span class="sp"></span>
                  <span class="cd-card-acts">
                    <button class="nt-ic-btn cd-pin-btn${x.pinned ? ' on' : ''}" data-act="cdPin" data-id="${esc(x.id)}" title="${x.pinned ? '取消釘選' : '釘選到精選卡片'}">${ic('pin', 'ic-sm')}</button>
                    <button class="nt-ic-btn" data-act="cdEdit" data-id="${esc(x.id)}" title="編輯">${ic('pen', 'ic-sm')}</button>
                    <button class="nt-ic-btn del" data-act="cdDel" data-id="${esc(x.id)}" title="刪除">${ic('trash', 'ic-sm')}</button>
                  </span>
                </div>
                <div class="cd-card-title ell" title="${esc(x.title)}">${esc(x.title)}</div>
                <div class="cd-days-row">
                  <span class="cd-days-num num">${x.days === 0 ? '0' : absD}</span>
                  <span class="cd-days-unit">天</span>
                  ${dirTag}
                </div>
                <div class="cd-card-date num">
                  ${ic('cal', 'ic-xs')}
                  <span>${esc(fmtSlashDate(x.date))}（週${x.wd}）${x.time ? ' ' + esc(x.time) : ''}</span>
                </div>
                <div class="cd-live-pill cd-live-pill-sm" data-cdtarget="${x.tgtMs}">${fmtCdLive(x.tgtMs - now)}</div>
                ${x.prog !== null ? `
                  <div class="cd-prog-wrap">
                    <div class="cd-prog-meta">
                      <span>進度</span>
                      <span class="num">${x.prog}%</span>
                    </div>
                    <div class="cd-prog"><i style="width:${x.prog}%"></i></div>
                  </div>
                ` : ''}
                ${x.note ? `<div class="cd-card-note ell" title="${esc(x.note)}">${esc(x.note)}</div>` : ''}
              </article>
            `;
          }).join('')}
        </div>
      ` : emptyHtml}
    `;
  }

  function openCountdownModal(item = null) {
    const bd = $('#modalBackdrop'), card = $('#modalCard');
    if (!bd || !card) return;
    const cats = [...new Set([...getCountdownCats(), ...(item?.cat ? [item.cat] : [])])];
    const cur = item || {
      id: '', title: '', date: addDays(todayStr(), 14), time: '', startDate: '',
      cat: cats[0] || '考試', color: '#7c6df7', note: '', pinned: DB.countdowns.length === 0
    };
    const curColor = safeColor(cur.color);
    const colors = COLOR_OPTS.some(([hex]) => hex.toLowerCase() === curColor.toLowerCase())
      ? COLOR_OPTS
      : [...COLOR_OPTS, [curColor, '自訂色']];

    card.innerHTML = `
      <div class="cd-modal-head">
        <h2>${cur.id ? '編輯倒數日' : '新增倒數日'}</h2>
        <button type="button" class="icon-btn" data-act="closeModal" title="關閉">${ic('x', 'ic-sm')}</button>
      </div>
      <form id="modalForm" data-mtype="countdown" data-cdid="${esc(cur.id)}" class="grid cd-modal-form">
        <label class="field">標題<input name="title" required value="${esc(cur.title)}" placeholder="例如：期末考 / 日本旅行 / 生日" autocomplete="off"></label>
        <div class="grid g-2 cd-modal-row">
          <label class="field">目標日期${dateBoxHtml({ name: 'date', value: cur.date, required: true })}</label>
          <label class="field">目標時間（選填）<input name="time" type="time" value="${esc(cur.time || '')}"></label>
        </div>
        <div class="grid g-2 cd-modal-row">
          <label class="field">分類<select name="cat" data-customopt="countdownCat">${cats.map(c => `<option value="${esc(c)}" ${cur.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}<option value="__new__">＋ 自訂分類…</option></select></label>
          <label class="field">代表色<select name="color">${colors.map(([hex, lbl]) => `<option value="${hex}" ${curColor.toLowerCase() === hex.toLowerCase() ? 'selected' : ''}>${lbl}</option>`).join('')}</select></label>
        </div>
        <label class="field">起始日期（選填，用於計算進度條）${dateBoxHtml({ name: 'startDate', value: cur.startDate || '' })}</label>
        <label class="field">備註（選填）<input name="note" value="${esc(cur.note || '')}" placeholder="寫一段激勵自己的話或準備清單…" autocomplete="off"></label>
        <label class="cd-check-field">
          <input type="checkbox" name="pinned" ${cur.pinned ? 'checked' : ''}>
          <span>釘選到「倒數日」最上方精選卡片</span>
        </label>
        <div class="cd-modal-foot">
          ${cur.id ? `<button type="button" class="btn-sec danger" data-act="cdDel" data-id="${esc(cur.id)}">刪除</button>` : ''}
          <span class="sp"></span>
          <button type="button" class="btn-sec" data-act="closeModal">取消</button>
          <button type="submit" class="btn-pri">${cur.id ? '儲存變更' : '建立倒數日'}</button>
        </div>
      </form>
    `;
    bd.hidden = false;
    card.querySelector('input[name="title"]')?.focus();
  }

  FI.registerView('countdown', {
    render: renderCountdown,
    modals: { countdown: openCountdownModal },
    actions: {
      cdFilter(id) { UI.cdFilter = id || 'all'; render(); },
      cdResetFilter() {
        UI.cdFilter = 'all';
        UI.cdCat = 'all';
        render();
      },
      cdPin(id) {
        const target = DB.countdowns.find(x => x.id === id);
        if (target) {
          const next = !target.pinned;
          DB.countdowns.forEach(x => { x.pinned = false; });
          target.pinned = next;
          saveDB();
          showToast(next ? `已釘選「${target.title}」` : '已取消釘選');
          render();
        }
      },
      cdEdit(id) {
        const item = DB.countdowns.find(x => x.id === id);
        if (item) openCountdownModal(item);
      },
      cdDel(id) {
        const idx = DB.countdowns.findIndex(x => x.id === id);
        if (idx < 0) return;
        const [removed] = DB.countdowns.splice(idx, 1);
        saveDB();
        closeModal();
        showToast(`已刪除「${removed.title}」`, () => {
          DB.countdowns.splice(Math.min(idx, DB.countdowns.length), 0, removed);
          saveDB();
        });
        render();
      },
      manageCdOpts() {
        openOptionsManager({
          title: '管理倒數日分類',
          subtitle: '點擊標籤旁的 ✕ 可刪除分類，原項目會自動歸入「其他」',
          sections: [
            {
              label: '倒數日分類',
              placeholder: '輸入新分類（如：演唱會、比賽）…',
              getItems: () => {
                const cats = getCountdownCats();
                const isLast = cats.length <= 1;
                return cats.map(c => ({
                  value: c,
                  label: c,
                  count: DB.countdowns.filter(x => (x.cat || '其他') === c).length,
                  locked: isLast,
                  lockTip: '至少須保留一個倒數日分類'
                }));
              },
              onAdd: name => {
                const clean = String(name || '').trim();
                if (!clean) return false;
                if (getCountdownCats().includes(clean)) {
                  showToast(`分類「${clean}」已存在`);
                  return false;
                }
                const c = addCustomCountdownCat(clean);
                if (c) showToast(`已新增分類「${c}」`);
              },
              onDelete: cat => deleteCustomCountdownCat(cat)
            }
          ]
        });
      }
    },
    onChange(e) {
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
          return true;
        }
        UI.cdCat = e.target.value;
        render();
        return true;
      }
      return false;
    },
    onSubmit(e) {
      if (e.target.id === 'modalForm' && e.target.dataset.mtype === 'countdown') {
        e.preventDefault();
        const fd = new FormData(e.target);
        const title = String(fd.get('title') || '').trim();
        const date = parseSlashDate(fd.get('date')) || todayStr();
        const startDate = parseSlashDate(fd.get('startDate')) || '';
        const time = String(fd.get('time') || '').trim();
        const rawCat = String(fd.get('cat') || '其他');
        const cat = rawCat === '__new__' ? '其他' : rawCat;
        const color = safeColor(fd.get('color'));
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
        closeModal();
        render();
        return true;
      }
      return false;
    }
  });
})();
