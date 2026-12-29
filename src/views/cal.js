/* Focus Island — View: Desktop 3-Column Calendar */
(() => {
  const FI = window.FI;
  const {
    $, invoke, pad, WD, todayStr, parseDate, addDays, daysInMonth, ymd, md,
    isoWeekNumber, esc, ic, uid, jget, jset,
    G, UI, store,
    saveLocalTodos, getAllTasks, getEventsForDate, syncGoogle,
    showToast, render
  } = FI;

  const colorAttr = col => (col ? ` style="--c:${esc(col)}"` : '');

  function renderCal() {
    const ym = UI.calMonth, sel = UI.calSel, t = todayStr();
    const first = `${ym}-01`;
    const offset = parseDate(first).getDay();
    const totalCells = Math.ceil((offset + daysInMonth(ym)) / 7) * 7;
    const rows = totalCells / 7;
    const startGrid = addDays(first, -offset);
    const allTasks = getAllTasks();

    const set = jget('fi_set', {});
    const selectedCalIds = Array.isArray(set.calIds) ? set.calIds : null;

    const selEvents = getEventsForDate(sel);
    const selTasks = allTasks.filter(x => x.due === sel);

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

        const spanRaw = (G.connected ? G.events : [])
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
          return `<button class="sam-day-bg sam-col-${c}${inMon ? '' : ' out'}${ds === t ? ' now' : ''}${ds === sel ? ' sel' : ''}" data-act="calSel" data-id="${ds}">
            <div class="sam-day-top num"><b class="${dow === 0 ? 'sun' : dow === 6 ? 'sat' : ''}">${+ds.slice(8, 10)}</b></div>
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
          const singles = getEventsForDate(ds).filter(e => !e.multi_day && !e.all_day);
          const vis = singles.slice(0, 3);
          const extra = singles.length - vis.length;
          return `<div class="sam-single-cell sam-col-${c}${inMon ? '' : ' out'}">
            ${vis.map(e => `<div class="sam-ev-chip single"${colorAttr(e.color)} data-act="calSel" data-id="${ds}" title="${esc(e.start)} ${esc(e.title)}">${esc(e.title)}</div>`).join('')}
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
                const hit = getEventsForDate(ds).filter(e => e.start.startsWith(hh + ':'));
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
            <span class="badge cal-cnt-badge num">${selEvents.length} 個行程</span>
          </div>
          <ul>
            ${selEvents.map(e => `<li class="ev-row">
              <span class="sm num dim">${esc(e.start)}</span>
              <span class="ev-bar"${colorAttr(e.color)}></span>
              <div class="ell">
                <div class="cal-ev-title ell">${esc(e.title)}</div>
                <div class="xs dim num ell">${e.end ? `${esc(e.start)} - ${esc(e.end)}` : '全天'}${e.calName ? ' ・ ' + esc(e.calName) : ''}${e.location ? ' ・ ' + esc(e.location) : ''}</div>
              </div>
              ${e.meet_url ? `<button class="btn-sec sm cal-meet-btn" data-act="openurl" data-id="${esc(e.meet_url)}">${ic('video', 'ic-xs')}<span>加入會議</span></button>` : ''}
            </li>`).join('') || '<li class="cal-empty-day dim sm">這天沒有行程</li>'}
          </ul>
        </section>
      `;
    }

    const prevTitle = UI.calMode === 'week' ? '上一週' : UI.calMode === 'day' ? '前一天' : '上個月';
    const nextTitle = UI.calMode === 'week' ? '下一週' : UI.calMode === 'day' ? '後一天' : '下個月';

    return `
      <div class="page-head">
        <div>
          <h1 class="num">${+ym.slice(0, 4)} 年 ${+ym.slice(5, 7)} 月</h1>
          <p>左側勾選 Google 日曆分類，右側檢視當日行程與待辦</p>
        </div>
        <div class="cal-head-acts">
          <button class="btn-sec${UI.calFilterOpen ? ' on' : ''}" data-act="toggleCalFilter">${ic('sliders', 'ic-sm')}<span>${UI.calFilterOpen ? '收合日曆篩選' : '展開日曆篩選'}</span></button>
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
          ${selTasks.length ? `
            <div class="cal-agenda-sub">
              <span>當日待辦</span>
              <span class="num">${selTasks.length}</span>
            </div>
            <ul class="cal-agenda-tasks">
              ${selTasks.map(x => `<li class="list-row cal-task-row">
                <button class="tt-sq-chk${x.done ? ' done' : ''}" data-act="todo" data-id="${esc(x.id)}" data-lid="${esc(x.listId || '')}">${x.done ? ic('check', 'ic-xs') : ''}</button>
                <span class="sm cal-task-txt${x.done ? ' done-txt' : ''}">${esc(x.text)}</span>
              </li>`).join('')}
            </ul>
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
