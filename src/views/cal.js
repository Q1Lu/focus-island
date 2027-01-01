/* Focus Island — View: Desktop 3-Column Unified Calendar (Events + Tasks + Countdowns) */
(() => {
  const FI = window.FI;
  const {
    $, invoke, pad, WD, todayStr, parseDate, addDays, daysInMonth, ymd, md,
    isoWeekNumber, esc, ic, uid, jget, jset,
    DB, G, UI, store,
    saveLocalTodos, getAllTasks, getEventsForDate, syncGoogle,
    showToast, render
  } = FI;

  const colorAttr = col => (col ? ` style="--c:${esc(col)}"` : '');

  function getCountdownsForDate(ds) {
    const list = Array.isArray(DB.countdowns) ? DB.countdowns : [];
    const mdKey = ds.slice(5);
    return list.filter(c => {
      if (!c || !c.targetDate) return false;
      if (c.targetDate === ds) return true;
      return c.repeat === 'yearly' && c.targetDate.slice(5) === mdKey;
    });
  }

  function cdDaysBadge(ds, today) {
    const diff = Math.round((parseDate(ds) - parseDate(today)) / 86400000);
    if (diff === 0) return '今天';
    return diff > 0 ? `剩 ${diff} 天` : `已過 ${Math.abs(diff)} 天`;
  }

  function renderCal() {
    const ym = UI.calMonth, sel = UI.calSel, t = todayStr();
    const first = `${ym}-01`;
    const offset = parseDate(first).getDay();
    const totalCells = Math.ceil((offset + daysInMonth(ym)) / 7) * 7;
    const rows = totalCells / 7;
    const startGrid = addDays(first, -offset);
    const allTasks = getAllTasks();
    const layers = UI.calLayers || { ev: true, tk: true, cd: true };

    const set = jget('fi_set', {});
    const selectedCalIds = Array.isArray(set.calIds) ? set.calIds : null;

    const selEvents = layers.ev ? getEventsForDate(sel) : [];
    const selTasks = layers.tk ? allTasks.filter(x => x.due === sel) : [];
    const selCountdowns = layers.cd ? getCountdownsForDate(sel) : [];

    let centerHtml = '';
    if (UI.calMode === 'month') {
      const calColorMap = new Map(G.calendars.map(c => [c.id, c.color || '']));
      const dowHeaders = `<div class="sam-dow-row"><div></div>` + ['週日', '週一', '週二', '週三', '週四', '週五', '週六']
        .map((label, idx) => `<div class="sam-dow${idx === 0 ? ' sun' : idx === 6 ? ' sat' : ''}">${label}</div>`).join('') + `</div>`;
      let weeksHtml = '';
      for (let r = 0; r < rows; r++) {
        const rowStart = addDays(startGrid, r * 7);
        const weekDays = Array.from({ length: 7 }, (_, c) => addDays(rowStart, c));
        const wkStart = weekDays[0], wkEnd = weekDays[6];

        const spanRaw = (layers.ev && G.connected ? G.events : [])
          .filter(ev => {
            const ed = ev.end_date || ev.date;
            const isSolid = !!ev.multi_day || ed > ev.date || !!ev.all_day;
            return isSolid && ev.date <= wkEnd && ed >= wkStart;
          })
          .map(ev => {
            const ed = ev.end_date || ev.date;
            const sCol = ev.date <= wkStart ? 0 : weekDays.indexOf(ev.date);
            const eCol = ed >= wkEnd ? 6 : weekDays.indexOf(ed);
            return {
              ev,
              sCol: Math.max(0, sCol),
              eCol: Math.min(6, eCol < 0 ? 6 : eCol),
              contL: ev.date < wkStart,
              contR: ed > wkEnd,
              color: calColorMap.get(ev.cal_id) || ''
            };
          })
          .sort((a, b) => a.sCol - b.sCol || (b.eCol - b.sCol) - (a.eCol - a.sCol));

        const laneEnds = [];
        const placedSpans = [];
        for (const item of spanRaw) {
          let lane = laneEnds.findIndex(endCol => endCol < item.sCol);
          if (lane === -1) { lane = laneEnds.length; laneEnds.push(item.eCol); }
          else laneEnds[lane] = item.eCol;
          if (lane < 4) placedSpans.push({ ...item, lane });
        }

        const bgCells = weekDays.map((ds, c) => {
          const dow = parseDate(ds).getDay();
          const inMon = ds.startsWith(ym);
          const hasCd = layers.cd && getCountdownsForDate(ds).length > 0;
          return `<button class="sam-day-bg sam-col-${c}${inMon ? '' : ' out'}${ds === t ? ' now' : ''}${ds === sel ? ' sel' : ''}" data-act="calSel" data-id="${ds}">
            <div class="sam-day-top num"><b class="${dow === 0 ? 'sun' : dow === 6 ? 'sat' : ''}">${+ds.slice(8, 10)}</b>${hasCd ? '<span class="cal-cd-dot" title="倒數日"></span>' : ''}</div>
          </button>`;
        }).join('');

        const spanLayer = placedSpans.length
          ? `<div class="sam-span-layer">${placedSpans.map(sp => {
            const cls = `sam-span-bar${sp.contL ? ' cont-l' : ''}${sp.contR ? ' cont-r' : ''}`;
            const spVars = `--s:${sp.sCol + 1};--e:${sp.eCol + 2};--lane:${sp.lane + 1}${sp.color ? `;--c:${esc(sp.color)}` : ''}`;
            return `<div class="${cls}" style="${spVars}" data-act="calSel" data-id="${weekDays[sp.sCol]}" title="${esc(sp.ev.title)}">${esc(sp.ev.title)}</div>`;
          }).join('')}</div>`
          : `<div class="sam-span-spacer"></div>`;

        const singleCells = weekDays.map((ds, c) => {
          const inMon = ds.startsWith(ym);
          const chips = [];
          if (layers.cd) {
            for (const cd of getCountdownsForDate(ds)) {
              chips.push(`<div class="sam-ev-chip cd-chip" data-act="calSel" data-id="${ds}" title="倒數日：${esc(cd.title)}">${ic('hourglass', 'ic-xs')}<span class="ell">${esc(cd.title)}</span></div>`);
            }
          }
          if (layers.ev) {
            for (const e of getEventsForDate(ds).filter(x => !x.multi_day && !x.all_day)) {
              chips.push(`<div class="sam-ev-chip single"${colorAttr(e.color)} data-act="calSel" data-id="${ds}" title="${esc(e.start)} ${esc(e.title)}">${esc(e.title)}</div>`);
            }
          }
          if (layers.tk) {
            for (const tk of allTasks.filter(x => x.due === ds)) {
              chips.push(`<div class="sam-ev-chip tk-chip${tk.done ? ' done' : ''}" data-act="calSel" data-id="${ds}" title="待辦：${esc(tk.text)}"><span class="tk-chip-mark">${tk.done ? '✓' : '○'}</span><span class="ell">${esc(tk.text)}</span></div>`);
            }
          }
          const vis = chips.slice(0, 4);
          const extra = chips.length - vis.length;
          return `<div class="sam-single-cell sam-col-${c}${inMon ? '' : ' out'}">
            ${vis.join('')}
            ${extra > 0 ? `<div class="sam-more-cnt xs dim num">+${extra}</div>` : ''}
          </div>`;
        }).join('');

        weeksHtml += `<div class="sam-wk-row">
          <div class="sam-wk-num num">${isoWeekNumber(rowStart)}</div>
          ${bgCells}
          ${spanLayer}
          ${singleCells}
        </div>`;
      }
      centerHtml = `<section class="sam-month-table">${dowHeaders}${weeksHtml}</section>`;
    } else if (UI.calMode === 'week') {
      const sun = addDays(sel, -parseDate(sel).getDay());
      const days = Array.from({ length: 7 }, (_, i) => addDays(sun, i));
      const hours = Array.from({ length: 18 }, (_, i) => i + 6);
      centerHtml = `
        <div class="sam-week-scroll-wrap">
          <div class="week-timeline">
            <div class="wt-head">時間</div>
            ${days.map(ds => {
              const dow = parseDate(ds).getDay();
              const wkCls = dow === 0 ? ' sun' : dow === 6 ? ' sat' : '';
              return `<div class="wt-head day${wkCls}${ds === t ? ' now' : ''}${ds === sel ? ' sel' : ''}" data-act="calSel" data-id="${ds}">週${WD[dow]} ${+ds.slice(8, 10)}</div>`;
            }).join('')}
            ${hours.map(hr => {
              const hh = pad(hr);
              return `<div class="wt-hour num">${hh}:00</div>` + days.map(ds => {
                const hit = layers.ev ? getEventsForDate(ds).filter(e => e.start.startsWith(hh + ':')) : [];
                return `<div class="wt-slot${ds === sel ? ' sel' : ''}">${hit.map(e => `<div class="wt-ev"${colorAttr(e.color)} data-act="calSel" data-id="${ds}" title="${esc(e.start)} ${esc(e.title)}"><span class="wt-ev-time num">${esc(e.start)}</span> ${esc(e.title)}</div>`).join('')}</div>`;
              }).join('');
            }).join('')}
          </div>
        </div>
      `;
    } else {
      centerHtml = `
        <section class="card cal-day-card">
          <div class="card-head">
            <h2>${md(sel)} 星期${WD[parseDate(sel).getDay()]}</h2>
            <span class="badge cal-cnt-badge num">${selCountdowns.length + selEvents.length + selTasks.length} 項</span>
          </div>
          ${selCountdowns.length ? `
            <div class="cal-day-sec-lbl">倒數日</div>
            <ul class="cal-day-cd-list">
              ${selCountdowns.map(c => `<li class="cal-cd-row">
                <span class="cal-cd-ic">${ic('hourglass', 'ic-xs')}</span>
                <span class="ell cal-ev-title">${esc(c.title)}</span>
                <span class="sp"></span>
                <span class="xs num cal-cd-days">${cdDaysBadge(sel, t)}</span>
              </li>`).join('')}
            </ul>
          ` : ''}
          <ul>
            ${selEvents.map(e => `<li class="ev-row">
              <span class="sm num dim">${esc(e.start)}</span>
              <span class="ev-bar"${colorAttr(e.color)}></span>
              <div class="ell">
                <div class="cal-ev-title ell">${esc(e.title)}</div>
                <div class="xs dim num ell">${e.end ? `${esc(e.start)} - ${esc(e.end)}` : '全天'}${e.calName ? ' ・ ' + esc(e.calName) : ''}${e.location ? ' ・ ' + esc(e.location) : ''}</div>
              </div>
              ${e.meet_url ? `<button class="btn-sec sm cal-meet-btn" data-act="openurl" data-id="${esc(e.meet_url)}">${ic('video', 'ic-xs')}<span>加入會議</span></button>` : ''}
            </li>`).join('') || (!selCountdowns.length && !selTasks.length ? '<li class="cal-empty-day dim sm">這天沒有行程、待辦或倒數日</li>' : '')}
          </ul>
          ${selTasks.length ? `
            <div class="cal-day-sec-lbl">當日待辦</div>
            <ul class="cal-agenda-tasks">
              ${selTasks.map(x => `<li class="list-row cal-task-row">
                <button class="tt-sq-chk${x.done ? ' done' : ''}" data-act="todo" data-id="${esc(x.id)}" data-lid="${esc(x.listId || '')}">${x.done ? ic('check', 'ic-xs') : ''}</button>
                <span class="sm cal-task-txt${x.done ? ' done-txt' : ''}">${esc(x.text)}</span>
              </li>`).join('')}
            </ul>
          ` : ''}
        </section>
      `;
    }

    const prevTitle = UI.calMode === 'week' ? '上一週' : UI.calMode === 'day' ? '前一天' : '上個月';
    const nextTitle = UI.calMode === 'week' ? '下一週' : UI.calMode === 'day' ? '後一天' : '下個月';

    return `
      <div class="page-head">
        <div>
          <h1 class="num">${+ym.slice(0, 4)} 年 ${+ym.slice(5, 7)} 月</h1>
          <p>整合檢視 Google 行程、當日待辦與倒數日，右側可直接勾選待辦</p>
        </div>
        <div class="cal-head-acts">
          <div class="cal-layer-bar" role="group" aria-label="行事曆顯示圖層">
            <button class="cal-layer-pill${layers.ev ? ' on' : ''}" data-act="toggleCalLayer" data-id="ev"><span class="cal-ly-bar"></span><span>行程</span></button>
            <button class="cal-layer-pill${layers.tk ? ' on' : ''}" data-act="toggleCalLayer" data-id="tk"><span class="cal-ly-box"></span><span>待辦</span></button>
            <button class="cal-layer-pill${layers.cd ? ' on' : ''}" data-act="toggleCalLayer" data-id="cd"><span class="cal-ly-dash"></span><span>倒數日</span></button>
          </div>
          <button class="btn-sec${UI.calFilterOpen ? ' on' : ''}" data-act="toggleCalFilter">${ic('sliders', 'ic-sm')}<span>${UI.calFilterOpen ? '收合篩選' : '展開篩選'}</span></button>
          <div class="cal-nav-grp">
            <button class="btn-sec cal-nav-arrow" data-act="calMon" data-id="-1" title="${prevTitle}" aria-label="${prevTitle}">${ic('left', 'ic-sm')}</button>
            <button class="btn-sec" data-act="calMon" data-id="0">今天</button>
            <button class="btn-sec cal-nav-arrow" data-act="calMon" data-id="1" title="${nextTitle}" aria-label="${nextTitle}">${ic('right', 'ic-sm')}</button>
          </div>
        </div>
      </div>

      <div class="sam-cal-layout${UI.calFilterOpen ? '' : ' no-filter'}">
        ${UI.calFilterOpen ? `
        <aside class="card compact">
          <div class="tt-list-nav cal-mode-nav">
            <button class="tt-list-item${UI.calMode === 'month' ? ' on' : ''}" data-act="calMode" data-id="month">${ic('cal', 'ic-sm')}<span>月</span></button>
            <button class="tt-list-item${UI.calMode === 'week' ? ' on' : ''}" data-act="calMode" data-id="week">${ic('habits', 'ic-sm')}<span>週</span></button>
            <button class="tt-list-item${UI.calMode === 'day' ? ' on' : ''}" data-act="calMode" data-id="day">${ic('today', 'ic-sm')}<span>日</span></button>
          </div>
          <div class="tt-list-sec cal-filter-sec">Google 日曆（${G.calendars.length}）</div>
          ${G.connected && G.calendars.length ? `<div class="cal-filter-list">${G.calendars.map(c => {
            const on = selectedCalIds ? selectedCalIds.includes(c.id) : c.primary;
            return `<button class="sam-cal-check${on ? '' : ' off'}" data-act="toggleGCal" data-id="${esc(c.id)}">
              <span class="sam-chk-dot${on ? ' on' : ''}"${colorAttr(c.color)}>${on ? ic('check', 'ic-xs') : ''}</span>
              <span class="ell">${esc(c.name)}</span>
            </button>`;
          }).join('')}</div>` : '<div class="cal-filter-empty xs dim">尚未連接 Google 帳號，請於動態島設定登入以勾選日曆分類</div>'}
        </aside>` : ''}

        <div>${centerHtml}</div>

        <aside class="card cal-agenda">
          <div class="cal-agenda-head">
            <div class="cal-agenda-day kpi-val num">${+sel.slice(8, 10)}</div>
            <div class="cal-agenda-meta">
              <div class="cal-agenda-wd">週${WD[parseDate(sel).getDay()]}</div>
              <div class="xs dim num">${md(sel)}</div>
            </div>
            ${sel === t ? '<span class="badge cal-today-badge">今天</span>' : ''}
          </div>

          ${layers.cd && selCountdowns.length ? `
            <div class="cal-agenda-sub">
              <span>倒數日</span>
              <button class="cal-sub-link" data-act="view" data-id="countdown">管理 →</button>
            </div>
            <ul class="cal-agenda-cds">
              ${selCountdowns.map(c => `<li class="cal-cd-row">
                <span class="cal-cd-ic">${ic('hourglass', 'ic-xs')}</span>
                <span class="sm ell">${esc(c.title)}</span>
                <span class="sp"></span>
                <span class="xs num cal-cd-days">${cdDaysBadge(sel, t)}</span>
              </li>`).join('')}
            </ul>
          ` : ''}

          ${layers.ev ? `
            <ul class="cal-agenda-events">
              ${selEvents.map(e => `<li class="ev-row">
                <span class="xs num dim">${esc(e.start)}</span>
                <span class="ev-bar"${colorAttr(e.color)}></span>
                <div class="ell">
                  <div class="cal-ev-title ell">${esc(e.title)}</div>
                  <div class="xs dim num ell">${e.end ? `${esc(e.start)} - ${esc(e.end)}` : '全天'}${e.location ? ' ・ ' + esc(e.location) : ''}</div>
                </div>
                ${e.meet_url ? `<button class="btn-sec xs cal-meet-btn" data-act="openurl" data-id="${esc(e.meet_url)}" title="開啟 Google Meet">${ic('video', 'ic-xs')}<span>加入</span></button>` : ''}
              </li>`).join('') || '<li class="cal-empty-agenda dim sm">這天沒有行程</li>'}
            </ul>
          ` : ''}

          ${layers.tk ? `
            <div class="cal-agenda-sub">
              <span>當日待辦${selTasks.length ? ` (${selTasks.length})` : ''}</span>
              <button class="cal-sub-link" data-act="view" data-id="tasks">全部 →</button>
            </div>
            ${selTasks.length ? `
              <ul class="cal-agenda-tasks">
                ${selTasks.map(x => `<li class="list-row cal-task-row">
                  <button class="tt-sq-chk${x.done ? ' done' : ''}" data-act="todo" data-id="${esc(x.id)}" data-lid="${esc(x.listId || '')}">${x.done ? ic('check', 'ic-xs') : ''}</button>
                  <span class="sm cal-task-txt${x.done ? ' done-txt' : ''}">${esc(x.text)}</span>
                </li>`).join('')}
              </ul>
            ` : '<div class="cal-empty-agenda dim xs">這天沒有待辦</div>'}
          ` : ''}

          <form id="calQuickAdd" class="cal-quick-add">
            <input id="calQuickIn" class="journal-in cal-quick-in" placeholder="於 ${md(sel)} 新增待辦…" autocomplete="off">
            <button type="submit" class="btn-pri cal-quick-btn" title="新增待辦" aria-label="新增待辦">${ic('plus', 'ic-sm')}</button>
          </form>
        </aside>
      </div>
    `;
  }

  FI.registerView('cal', {
    render: renderCal,
    actions: {
      calMode(id) { UI.calMode = id; render(); },
      toggleCalFilter() { UI.calFilterOpen = !UI.calFilterOpen; render(); },
      toggleCalLayer(id) {
        if (!UI.calLayers) UI.calLayers = { ev: true, tk: true, cd: true };
        UI.calLayers[id] = !UI.calLayers[id];
        render();
      },
      calSel(id) { UI.calSel = id; UI.calMonth = id.slice(0, 7); render(); },
      calMon(id) {
        if (id === '0') {
          UI.calSel = todayStr();
          UI.calMonth = UI.calSel.slice(0, 7);
        } else if (UI.calMode === 'week') {
          UI.calSel = addDays(UI.calSel, Number(id) * 7);
          UI.calMonth = UI.calSel.slice(0, 7);
        } else if (UI.calMode === 'day') {
          UI.calSel = addDays(UI.calSel, Number(id));
          UI.calMonth = UI.calSel.slice(0, 7);
        } else {
          const dt = parseDate(UI.calMonth + '-01');
          dt.setMonth(dt.getMonth() + Number(id));
          UI.calMonth = ymd(dt).slice(0, 7);
        }
        render();
      },
      toggleGCal(id) {
        const set = jget('fi_set', {});
        const cur = new Set(Array.isArray(set.calIds) ? set.calIds : G.calendars.filter(c => c.primary).map(c => c.id));
        if (cur.has(id)) cur.delete(id);
        else cur.add(id);
        set.calIds = [...cur];
        jset('fi_set', set);
        render();
        syncGoogle(false);
      }
    },
    async onSubmit(e) {
      if (e.target.id === 'calQuickAdd') {
        e.preventDefault();
        const inp = $('#calQuickIn');
        const text = (inp?.value || '').trim();
        if (!text) return true;
        inp.value = '';
        if (G.connected) {
          try {
            const created = await invoke('google_add_task', { listId: G.defaultListId, title: text, dueDate: UI.calSel, notes: null });
            if (created) G.tasks.unshift(created);
            showToast(`已新增至 ${md(UI.calSel)}：${text}`);
          } catch (err) {
            showToast('新增失敗：' + err);
          }
        } else {
          store.localTodos.unshift({ id: uid(), listId: 'inbox', text, due: UI.calSel, dueTime: '', done: false });
          saveLocalTodos();
          showToast(`已新增至 ${md(UI.calSel)}：${text}`);
        }
        render();
        return true;
      }
      return false;
    }
  });
})();
