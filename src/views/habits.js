/* Focus Island — View: Habits Check-in, Annual Heatmap & Right-Click Context Menu */
(() => {
  const FI = window.FI;
  const {
    $, WD, todayStr, parseDate, addDays, md, esc, ic, uid,
    fmtSlashDate, parseSlashDate, dateBoxHtml,
    DB, UI, saveDB,
    getHabitGroups, addCustomHabitGroup, deleteCustomHabitGroup,
    habVal, habRate, habTotalDays, habStreak,
    openOptionsManager, showToast, closeModal, render
  } = FI;

  const HABIT_COLOR_OPTS = [
    ['#60a5fa', '天空藍'],
    ['#38bdf8', '晴空藍'],
    ['#34d399', '翠綠'],
    ['#a3e635', '青檸綠'],
    ['#fb923c', '活力橘'],
    ['#facc15', '暖陽黃'],
    ['#a78bfa', '靛紫'],
    ['#f472b6', '玫瑰粉']
  ];

  let habitModalState = null;

  function resolveDefaultHabitGroup(preferred = '') {
    const groups = getHabitGroups();
    if (preferred && groups.includes(preferred)) return preferred;
    if (groups.includes('其他')) return '其他';
    return groups[0] || '其他';
  }

  function cellLevelClass(ratio) {
    if (ratio >= 1) return ' l4';
    if (ratio >= 0.67) return ' l3';
    if (ratio >= 0.34) return ' l2';
    if (ratio > 0) return ' l1';
    return '';
  }

  function renderHabits() {
    const t = todayStr();
    const activeHabits = DB.habits.filter(h => !h.archived);

    if (UI.habitView === 'heatmap') {
      const weeks = 32;
      const totalDays = weeks * 7;
      const startDay = addDays(t, -(totalDays - 1));
      const d30 = Array.from({ length: 30 }, (_, i) => addDays(t, -i));

      const tracksHtml = activeHabits.map(h => {
        let completedDays = 0;
        let totalUnits = 0;
        const cells = [];
        for (let i = 0; i < totalDays; i++) {
          const ds = addDays(startDay, i);
          const v = habVal(ds, h);
          const ratio = Math.min(1, v / h.goal);
          if (ratio >= 1) completedDays++;
          totalUnits += v;
          const lvl = cellLevelClass(ratio);
          cells.push(`<i class="fh-cell${lvl}${ds === t ? ' today' : ''}" title="${esc(fmtSlashDate(ds))}：${v}/${h.goal}${esc(h.unit || '')}"></i>`);
        }
        const st = habStreak(h);
        return `
          <div class="fh-track" style="--c:${esc(h.color)}" data-habctx="${esc(h.id)}" title="右鍵開啟操作選單">
            <div class="row">
              <span class="hab-ic">${ic(h.icon || 'check', 'ic-sm')}</span>
              <div class="ell">
                <div class="fh-track-name ell">${esc(h.name)}</div>
                <div class="xs dim num">近 ${weeks} 週達標 ${completedDays} 天・累計 ${totalUnits} ${esc(h.unit || '次')}</div>
              </div>
              <span class="sp"></span>
              <span class="hab-streak num">${ic('flame', 'ic-xs')}${st} 天連續</span>
            </div>
            <div class="fh-grid-wrap"><div class="fh-grid">${cells.join('')}</div></div>
          </div>
        `;
      }).join('');

      const rates30 = d30.slice().reverse().map(ds => ({ ds, r: Math.round(habRate(ds) * 100) }));
      const avg30 = rates30.length
        ? Math.round(rates30.reduce((sum, x) => sum + x.r, 0) / rates30.length)
        : 0;
      const trendBars = rates30.map(({ ds, r }) =>
        `<button type="button" title="${esc(md(ds))}：${r}%"><i style="--h:${Math.max(4, r)}%"></i></button>`
      ).join('');

      return `
        <div class="page-head">
          <div>
            <h1>習慣・熱力圖檢視</h1>
            <p>近 ${weeks} 週習慣打卡熱力牆與 30 天整體完成率趨勢</p>
          </div>
          <div class="row">
            <div class="seg">
              <button type="button" data-act="habitView" data-id="list">清單打卡</button>
              <button type="button" class="on" data-act="habitView" data-id="heatmap">熱力圖</button>
            </div>
            <button type="button" class="btn-sec" data-act="manageHabitOpts">${ic('sliders', 'ic-sm')}管理分類</button>
            <button type="button" class="btn-pri" data-act="modal" data-id="habit">${ic('plus', 'ic-sm')}新增習慣</button>
          </div>
        </div>
        <div class="fh-tracks">
          ${tracksHtml || '<section class="card"><div class="hab-empty-list">尚未建立習慣，點右上角「新增習慣」開始累積熱力牆</div></section>'}
        </div>
        <section class="card">
          <div class="card-head">
            <h2>近 30 天整體完成率趨勢</h2>
            <span class="badge num">平均 ${avg30}%</span>
          </div>
          <div class="bars-chart hab-trend-chart">${trendBars}</div>
        </section>
      `;
    }

    const sunday = addDays(t, -parseDate(t).getDay());
    const weekDays = Array.from({ length: 7 }, (_, i) => addDays(sunday, i));
    const groups = [...new Set([...getHabitGroups(), ...activeHabits.map(h => h.group || '其他')])];
    const selHabit = activeHabits.find(h => h.id === UI.habitSel) || activeHabits[0] || null;
    const todayDone = activeHabits.filter(h => habVal(t, h) >= h.goal).length;

    const groupsHtml = groups.map(grp => {
      const items = activeHabits.filter(h => (h.group || '其他') === grp);
      if (!items.length) return '';
      return `
        <div class="tt-group-head">
          <span>▾</span>
          <span>${esc(grp)}</span>
          <span class="tt-group-cnt num">${items.length}</span>
        </div>
        ${items.map(h => {
          const totalD = habTotalDays(h);
          const streakD = habStreak(h);
          return `<div class="tt-hab-row${selHabit && selHabit.id === h.id ? ' sel' : ''}" style="--c:${esc(h.color)}" data-act="habitSel" data-id="${esc(h.id)}" data-habctx="${esc(h.id)}" title="右鍵開啟選單（編輯 / 開始專注 / 存檔 / 刪除）">
            <div class="tt-hab-info">
              <span class="tt-hab-avatar">${ic(h.icon || 'check', 'ic-sm')}</span>
              <div class="ell">
                <div class="tt-hab-name ell">${esc(h.name)}</div>
                <div class="tt-hab-meta num">
                  <span class="tt-hab-stat">${ic('bolt', 'ic-xs')}${totalD}天</span>
                  <span class="tt-hab-stat">${ic('flame', 'ic-xs')}${streakD}天</span>
                </div>
              </div>
            </div>
            ${weekDays.map(ds => {
              const v = habVal(ds, h);
              const done = v >= h.goal;
              const partial = !done && v > 0;
              const fut = ds > t;
              const tip = done
                ? `${fmtSlashDate(ds)} 已完成（點擊取消）`
                : partial
                  ? `${fmtSlashDate(ds)} 進行中 ${v}/${h.goal}${h.unit || ''}（點擊打卡完成）`
                  : `${fmtSlashDate(ds)} 點擊打卡`;
              return `<button type="button" class="tt-day-dot${done ? ' on' : ''}${partial ? ' partial' : ''}${fut ? ' fut' : ''}" data-act="habDay" data-id="${esc(h.id)}|${ds}" title="${esc(tip)}">
                ${done ? ic('check', 'ic-sm') : ''}
              </button>`;
            }).join('')}
          </div>`;
        }).join('')}
      `;
    }).join('');

    let detailHtml = '<div class="hab-empty-detail">點選左側習慣檢視紀錄，右鍵可編輯或刪除</div>';
    if (selHabit) {
      const last28 = Array.from({ length: 28 }, (_, i) => addDays(t, -(27 - i)));
      const remSummary = selHabit.remMode === 'interval'
        ? `每 ${selHabit.remEveryMin || 30} 分鐘提醒（${selHabit.remStart || '09:00'}–${selHabit.remEnd || '22:00'}）`
        : selHabit.remMode === 'fixed' && selHabit.remTimes?.length
          ? `固定提醒 ${selHabit.remTimes.join('、')}`
          : '未設定提醒';
      const goalSummary = (selHabit.goalMode === 'amount' || selHabit.goal > 1)
        ? `每天 ${selHabit.goal} ${esc(selHabit.unit || '次')}（每次 +${selHabit.step || 1}）`
        : '當天完成打卡';
      detailHtml = `
        <div class="hab-det-head">
          <span class="tt-hab-avatar">${ic(selHabit.icon || 'check', 'ic-sm')}</span>
          <div class="sp ell">
            <div class="hab-det-title ell">${esc(selHabit.name)}</div>
            <div class="xs dim ell">${esc(selHabit.group || '其他')}・${goalSummary}</div>
          </div>
          <button type="button" class="btn-sec sm" data-act="editHabit" data-id="${esc(selHabit.id)}">編輯</button>
        </div>

        <div class="hab-det-meta">
          <div>提醒：${esc(remSummary)}</div>
          <div>開始日期：${esc(fmtSlashDate(selHabit.startDate || t))}・目標天數：${selHabit.targetDays && selHabit.targetDays !== 'forever' ? esc(selHabit.targetDays) + ' 天' : '永遠'}</div>
        </div>

        <div class="hab-det-stats">
          <div class="hab-stat-box">
            <div class="xs dim">累計打卡</div>
            <div class="hab-stat-val num">${habTotalDays(selHabit)} <span class="xs dim">天</span></div>
          </div>
          <div class="hab-stat-box">
            <div class="xs dim">目前連續</div>
            <div class="hab-stat-val accent num">${habStreak(selHabit)} <span class="xs dim">天</span></div>
          </div>
        </div>

        <div class="hab-cal28-lbl">近 28 天打卡紀錄（點擊可直接切換）</div>
        <div class="hab-cal28-grid">
          ${last28.map(ds => {
            const v = habVal(ds, selHabit);
            const done = v >= selHabit.goal;
            const partial = !done && v > 0;
            return `<button type="button" class="tt-cal28-dot${done ? ' on' : ''}${partial ? ' partial' : ''}${ds === t ? ' today' : ''}" data-act="habDay" data-id="${esc(selHabit.id)}|${ds}" title="${esc(fmtSlashDate(ds))}：${v}/${selHabit.goal}${esc(selHabit.unit || '')}">${+ds.slice(8, 10)}</button>`;
          }).join('')}
        </div>
      `;
    }

    return `
      <div class="page-head">
        <div>
          <h1>習慣</h1>
          <p>今日已完成 ${todayDone} / ${activeHabits.length} 項・點擊圓點快速打卡，右鍵習慣可開啟操作選單</p>
        </div>
        <div class="row">
          <div class="seg">
            <button type="button" class="on" data-act="habitView" data-id="list">清單打卡</button>
            <button type="button" data-act="habitView" data-id="heatmap">熱力圖</button>
          </div>
          <button type="button" class="btn-sec" data-act="manageHabitOpts">${ic('sliders', 'ic-sm')}管理分類</button>
          <button type="button" class="btn-pri" data-act="modal" data-id="habit">${ic('plus', 'ic-sm')}新增習慣</button>
        </div>
      </div>

      <div class="tt-hab-layout">
        <section class="card">
          <div class="tt-week-head">
            <div class="tt-week-lbl">本週進度</div>
            ${weekDays.map(ds => `
              <div class="tt-wk-col${ds === t ? ' now' : ''}">
                <span>週${WD[parseDate(ds).getDay()]}</span>
                <b class="num">${+ds.slice(8, 10)}</b>
                <span class="tt-wk-ring" style="--v:${Math.round(habRate(ds) * 100)}"></span>
              </div>
            `).join('')}
          </div>
          ${groupsHtml || '<div class="hab-empty-list">尚未建立習慣，點右上角「新增習慣」開始追蹤</div>'}
        </section>

        <aside class="card hab-detail"${selHabit ? ` style="--c:${esc(selHabit.color)}"` : ''}>${detailHtml}</aside>
      </div>
    `;
  }

  function renderHabitModal() {
    const s = habitModalState;
    if (!s) return;
    const card = $('#modalCard');
    if (!card) return;
    const hasCurColor = HABIT_COLOR_OPTS.some(([hex]) => hex === s.color);
    const colorOpts = hasCurColor ? HABIT_COLOR_OPTS : [...HABIT_COLOR_OPTS, [s.color, '自訂色']];
    const groups = getHabitGroups();
    const groupOpts = groups.includes(s.group) ? groups : [...groups, s.group].filter(Boolean);

    card.innerHTML = `
      <h2>${s.id ? '編輯習慣' : '新增習慣'}</h2>
      <form id="habitModalForm" class="hab-modal-form">
        <div class="hab-modal-name-row">
          <span class="tt-hab-avatar lg" id="hmAvatar" style="--c:${esc(s.color)}">${ic(s.icon || 'check', 'ic-sm')}</span>
          <input class="sheet-in hab-modal-title-in" name="name" value="${esc(s.name)}" required placeholder="習慣名稱，例如：喝水 / 運動 / 閱讀">
        </div>

        <div class="tt-hm-row">
          <span class="tt-hm-lbl">頻率</span>
          <select class="sheet-in" name="freq">
            <option value="daily" ${s.freq === 'daily' ? 'selected' : ''}>每天</option>
            <option value="weekdays" ${s.freq === 'weekdays' ? 'selected' : ''}>平日（週一至週五）</option>
            <option value="weekly" ${s.freq === 'weekly' ? 'selected' : ''}>每週固定</option>
          </select>
        </div>

        <div class="tt-hm-row top">
          <span class="tt-hm-lbl">目標</span>
          <div class="hab-hm-stack">
            <div class="seg">
              <button type="button" class="${s.goalMode === 'check' ? 'on' : ''}" data-hm="goalMode" data-val="check">當天完成打卡</button>
              <button type="button" class="${s.goalMode === 'amount' ? 'on' : ''}" data-hm="goalMode" data-val="amount">當天完成一定量</button>
            </div>
            ${s.goalMode === 'amount' ? `
              <div class="hab-hm-sub hab-hm-sub-grid">
                <label class="field">每天目標<input name="goal" type="number" min="1" value="${s.goal}" required></label>
                <label class="field">單位<input name="unit" value="${esc(s.unit)}" placeholder="ML / 頁 / 分"></label>
                <label class="field">每次記錄<input name="step" type="number" min="1" value="${s.step}" required></label>
              </div>
            ` : ''}
          </div>
        </div>

        <div class="tt-hm-row">
          <span class="tt-hm-lbl">開始日期</span>
          ${dateBoxHtml({ name: 'startDate', value: s.startDate })}
        </div>

        <div class="tt-hm-row">
          <span class="tt-hm-lbl">目標天數</span>
          <select class="sheet-in" name="targetDays">
            ${[['forever', '永遠'], ['7', '7 天'], ['21', '21 天'], ['30', '30 天'], ['100', '100 天'], ['365', '365 天']].map(([v, l]) =>
              `<option value="${v}" ${String(s.targetDays) === v ? 'selected' : ''}>${l}</option>`
            ).join('')}
          </select>
        </div>

        <div class="tt-hm-row">
          <span class="tt-hm-lbl">分類時段</span>
          <div class="hab-hm-pair">
            <select class="sheet-in" name="group" data-customopt="habitGroup">
              ${groupOpts.map(g => `<option value="${esc(g)}" ${s.group === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}
              <option value="__new__">＋ 自訂分類…</option>
            </select>
            <select class="sheet-in" name="color">
              ${colorOpts.map(([hex, lbl]) => `<option value="${esc(hex)}" ${s.color === hex ? 'selected' : ''}>${esc(lbl)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="tt-hm-row top">
          <span class="tt-hm-lbl">提醒</span>
          <div class="hab-hm-stack">
            <div class="seg">
              <button type="button" class="${s.remMode === 'none' ? 'on' : ''}" data-hm="remMode" data-val="none">不提醒</button>
              <button type="button" class="${s.remMode === 'fixed' ? 'on' : ''}" data-hm="remMode" data-val="fixed">固定時間</button>
              <button type="button" class="${s.remMode === 'interval' ? 'on' : ''}" data-hm="remMode" data-val="interval">定時間隔</button>
            </div>
            ${s.remMode === 'fixed' ? `
              <div class="hab-hm-sub">
                <div class="hab-rem-add-row">
                  <input type="time" id="hmAddTimeIn" class="sheet-in hab-time-in" value="09:00">
                  <button type="button" class="btn-sec" data-hm="addTime">${ic('plus', 'ic-xs')}新增時間</button>
                </div>
                <div class="tt-rem-chips">
                  ${s.remTimes.map((tm, i) => `<span class="tt-rem-chip num">${esc(tm)}<button type="button" class="tt-rem-del" data-hm="delTime" data-val="${i}" title="移除提醒">✕</button></span>`).join('') || '<span class="xs dim">尚未加入提醒時間</span>'}
                </div>
              </div>
            ` : s.remMode === 'interval' ? `
              <div class="hab-hm-sub hab-hm-sub-interval">
                <label class="field">每隔（分）<input name="remEveryMin" type="number" min="5" max="480" value="${s.remEveryMin}"></label>
                <label class="field">開始時段<input name="remStart" type="time" value="${esc(s.remStart)}"></label>
                <label class="field">結束時段<input name="remEnd" type="time" value="${esc(s.remEnd)}"></label>
              </div>
            ` : ''}
          </div>
        </div>

        <label class="hab-hm-check">
          <input type="checkbox" name="autoLog" ${s.autoLog ? 'checked' : ''}>
          <span>自動顯示打卡日誌</span>
        </label>

        <div class="hab-modal-foot">
          ${s.id ? `<button type="button" class="btn-sec danger" data-act="delHabit" data-id="${esc(s.id)}">刪除</button>` : ''}
          <span class="sp"></span>
          <button type="button" class="btn-sec" data-act="closeModal">取消</button>
          <button type="submit" class="btn-pri">儲存</button>
        </div>
      </form>
    `;
  }

  function openHabitModal(habit = null) {
    habitModalState = habit ? {
      id: habit.id,
      name: habit.name || '',
      freq: habit.freq || 'daily',
      goalMode: habit.goalMode || ((habit.goal || 1) > 1 ? 'amount' : 'check'),
      goal: habit.goal || 1,
      unit: habit.unit || '',
      step: habit.step || 1,
      startDate: habit.startDate || todayStr(),
      targetDays: habit.targetDays || 'forever',
      group: resolveDefaultHabitGroup(habit.group || '其他'),
      color: habit.color || '#60a5fa',
      icon: habit.icon || 'check',
      remMode: habit.remMode || 'none',
      remTimes: Array.isArray(habit.remTimes) ? [...habit.remTimes] : ['09:00'],
      remEveryMin: habit.remEveryMin || 30,
      remStart: habit.remStart || '09:00',
      remEnd: habit.remEnd || '22:00',
      autoLog: !!habit.autoLog
    } : {
      id: '',
      name: '',
      freq: 'daily',
      goalMode: 'check',
      goal: 3000,
      unit: 'ML',
      step: 300,
      startDate: todayStr(),
      targetDays: 'forever',
      group: resolveDefaultHabitGroup(),
      color: '#60a5fa',
      icon: 'check',
      remMode: 'none',
      remTimes: ['09:00'],
      remEveryMin: 30,
      remStart: '09:00',
      remEnd: '22:00',
      autoLog: false
    };
    renderHabitModal();
    const bd = $('#modalBackdrop');
    if (bd) bd.hidden = false;
    $('#modalCard input[name="name"]')?.focus();
  }

  function syncHabitModalDraft() {
    const f = $('#habitModalForm');
    if (!f || !habitModalState) return;
    const fd = new FormData(f);
    habitModalState.name = String(fd.get('name') ?? habitModalState.name);
    habitModalState.freq = String(fd.get('freq') ?? habitModalState.freq);
    if (fd.has('goal')) habitModalState.goal = Math.max(1, +fd.get('goal') || 1);
    if (fd.has('unit')) habitModalState.unit = String(fd.get('unit') || '');
    if (fd.has('step')) habitModalState.step = Math.max(1, +fd.get('step') || 1);
    habitModalState.startDate = parseSlashDate(fd.get('startDate')) || habitModalState.startDate;
    habitModalState.targetDays = String(fd.get('targetDays') ?? habitModalState.targetDays);
    const grp = String(fd.get('group') ?? habitModalState.group);
    if (grp && grp !== '__new__') habitModalState.group = grp;
    habitModalState.color = String(fd.get('color') ?? habitModalState.color);
    if (fd.has('remEveryMin')) habitModalState.remEveryMin = Math.max(5, parseInt(fd.get('remEveryMin'), 10) || 30);
    if (fd.has('remStart')) habitModalState.remStart = String(fd.get('remStart') || '09:00');
    if (fd.has('remEnd')) habitModalState.remEnd = String(fd.get('remEnd') || '22:00');
    habitModalState.autoLog = f.querySelector('input[name="autoLog"]')?.checked || false;
  }

  FI.registerView('habits', {
    render: renderHabits,
    modals: { habit: openHabitModal },
    onCustomGroupAdded(g) {
      if (habitModalState) habitModalState.group = g;
    },
    actions: {
      habitView(id) { UI.habitView = id; render(); },
      habitSel(id) { UI.habitSel = id; render(); },
      habDay(id) {
        const [hid, ds] = id.split('|');
        const h = DB.habits.find(x => x.id === hid);
        if (!h || !ds) return;
        DB.habitLogs[ds] = DB.habitLogs[ds] || {};
        const done = (DB.habitLogs[ds][hid] || 0) >= h.goal;
        DB.habitLogs[ds][hid] = done ? 0 : h.goal;
        saveDB();
        render();
      },
      editHabit(id) {
        const h = DB.habits.find(x => x.id === id);
        if (h) openHabitModal(h);
      },
      archiveHabit(id) {
        const h = DB.habits.find(x => x.id === id);
        if (h) {
          h.archived = true;
          if (UI.habitSel === id) UI.habitSel = '';
          saveDB();
          showToast(`已存檔習慣「${h.name}」`, () => { h.archived = false; saveDB(); });
          render();
        }
      },
      delHabit(id) {
        DB.habits = DB.habits.filter(x => x.id !== id);
        if (UI.habitSel === id) UI.habitSel = '';
        saveDB();
        closeModal();
        showToast('已刪除習慣');
        render();
      },
      manageHabitOpts() {
        openOptionsManager({
          title: '管理習慣分類時段',
          subtitle: '點擊標籤旁的 ✕ 可刪除分類，原習慣將自動安全轉移',
          sections: [
            {
              label: '習慣分類時段',
              placeholder: '輸入新分類（如：睡前、工作、健身）…',
              getItems: () => getHabitGroups().map(g => ({
                value: g,
                label: g,
                count: DB.habits.filter(h => !h.archived && (h.group || '其他') === g).length
              })),
              onAdd: name => {
                const clean = String(name || '').trim();
                if (!clean) return false;
                const existed = getHabitGroups().includes(clean);
                const g = addCustomHabitGroup(clean);
                if (g) showToast(existed ? `習慣分類「${g}」已存在` : `已新增習慣分類「${g}」`);
              },
              onDelete: grp => deleteCustomHabitGroup(grp)
            }
          ]
        });
      }
    },
    onClick(e) {
      const hmBtn = e.target.closest('[data-hm]');
      if (!hmBtn || !habitModalState) return false;
      syncHabitModalDraft();
      const k = hmBtn.dataset.hm;
      const v = hmBtn.dataset.val;
      if (k === 'goalMode') habitModalState.goalMode = v;
      else if (k === 'remMode') habitModalState.remMode = v;
      else if (k === 'addTime') {
        const tm = $('#hmAddTimeIn')?.value || '09:00';
        if (tm && !habitModalState.remTimes.includes(tm)) {
          habitModalState.remTimes.push(tm);
          habitModalState.remTimes.sort();
        }
      } else if (k === 'delTime') {
        habitModalState.remTimes.splice(parseInt(v, 10), 1);
      }
      renderHabitModal();
      return true;
    },
    onChange(e) {
      if (e.target.closest('#habitModalForm') && e.target.name === 'color' && habitModalState) {
        habitModalState.color = e.target.value;
        $('#hmAvatar')?.style.setProperty('--c', habitModalState.color);
        return true;
      }
      return false;
    },
    onContextMenu(e) {
      const row = e.target.closest('[data-habctx]');
      if (!row) return false;
      e.preventDefault();
      const hid = row.dataset.habctx;
      const h = DB.habits.find(x => x.id === hid);
      const menu = $('#habCtxMenu');
      if (!h || !menu) return true;
      menu.innerHTML = `
        <button type="button" class="ctx-item" data-act="editHabit" data-id="${esc(h.id)}">${ic('pen', 'ic-sm')}<span>編輯</span></button>
        <button type="button" class="ctx-item" data-act="focusTask" data-id="${esc(h.name)}">${ic('clock', 'ic-sm')}<span>開始專注</span></button>
        <button type="button" class="ctx-item" data-act="archiveHabit" data-id="${esc(h.id)}">${ic('notes', 'ic-sm')}<span>存檔</span></button>
        <button type="button" class="ctx-item danger" data-act="delHabit" data-id="${esc(h.id)}">${ic('trash', 'ic-sm')}<span>刪除</span></button>
      `;
      menu.hidden = false;
      const mw = menu.offsetWidth || 168;
      const mh = menu.offsetHeight || 168;
      const x = Math.min(e.clientX, window.innerWidth - mw - 8);
      const y = Math.min(e.clientY, window.innerHeight - mh - 8);
      menu.style.left = `${Math.max(8, x)}px`;
      menu.style.top = `${Math.max(8, y)}px`;
      return true;
    },
    onSubmit(e) {
      if (e.target.id === 'habitModalForm' && habitModalState) {
        e.preventDefault();
        syncHabitModalDraft();
        const s = habitModalState;
        const name = (s.name || '').trim();
        if (!name) return true;
        const payload = {
          name,
          freq: s.freq || 'daily',
          goalMode: s.goalMode || 'check',
          goal: s.goalMode === 'amount' ? Math.max(1, s.goal || 1) : 1,
          unit: s.goalMode === 'amount' ? (s.unit || '').trim() : '',
          step: s.goalMode === 'amount' ? Math.max(1, s.step || 1) : 1,
          startDate: s.startDate || todayStr(),
          targetDays: s.targetDays || 'forever',
          group: s.group || resolveDefaultHabitGroup(),
          color: s.color || '#60a5fa',
          icon: s.icon || 'check',
          remMode: s.remMode || 'none',
          remTimes: s.remMode === 'fixed' ? [...s.remTimes] : [],
          remEveryMin: s.remMode === 'interval' ? Math.max(5, s.remEveryMin || 30) : 30,
          remStart: s.remStart || '09:00',
          remEnd: s.remEnd || '22:00',
          autoLog: !!s.autoLog,
          archived: false
        };
        if (s.id) {
          const h = DB.habits.find(x => x.id === s.id);
          if (h) Object.assign(h, payload);
          showToast(`已更新習慣「${name}」`);
        } else {
          const nh = { id: uid(), ...payload };
          DB.habits.push(nh);
          UI.habitSel = nh.id;
          showToast(`已新增習慣「${name}」`);
        }
        habitModalState = null;
        saveDB();
        closeModal();
        render();
        return true;
      }
      return false;
    }
  });
})();

