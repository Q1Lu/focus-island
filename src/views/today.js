/* Focus Island — View: Today Bento Homepage */
(() => {
  const FI = window.FI;
  const {
    $, invoke, pad, WD, todayStr, parseDate, addDays, esc, ic, uid, jget, jset,
    parseSlashDate, dateBoxHtml,
    DB, G, UI, store,
    saveDB, saveLocalTodos, getAllTasks, getEventsForDate,
    habVal, habRate, habDoneCount,
    showToast, closeModal, render
  } = FI;

  function renderToday() {
    const d = UI.day, t = todayStr();
    const dt = parseDate(d);
    const monthsEn = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const nextYear = dt.getFullYear() + 1;
    const yearEnd = new Date(dt.getFullYear(), 11, 31);
    const daysToNextYear = Math.max(0, Math.ceil((yearEnd - dt) / 86400000));
    const yearPct = Math.round(((365 - daysToNextYear) / 365) * 100);

    const tasks = getAllTasks();
    const openTasks = tasks.filter(x => !x.done);
    const evs = getEventsForDate(d);
    const nextEv = evs[0] || null;

    if (!DB.top3[d]) DB.top3[d] = [{ text: '', done: false }, { text: '', done: false }, { text: '', done: false }];
    const top3 = DB.top3[d];

    const habPct = habRate(d);
    const top3Filled = top3.filter(x => x.text.trim());
    const top3Pct = top3Filled.length ? top3Filled.filter(x => x.done).length / top3Filled.length : habPct;
    const todayScore = Math.round(((habPct + top3Pct) / 2) * 100);
    const R = 34, C = 2 * Math.PI * R;

    const evGroups = { MORNING: [], AFTERNOON: [], EVENING: [] };
    for (const e of evs) {
      const hr = parseInt((e.start || '09').slice(0, 2), 10);
      if (isNaN(hr) || hr < 12) evGroups.MORNING.push(e);
      else if (hr < 18) evGroups.AFTERNOON.push(e);
      else evGroups.EVENING.push(e);
    }

    // Water (synced with Dynamic Island Water page & settings)
    const isSet = jget('fi_set', {});
    const waterLogs = jget('fi_water_logs', {});
    const waterGoal = Math.max(1, Number(isSet.waterGoal) || 2000);
    const waterStep = Math.max(1, Number(isSet.waterStep) || 250);
    const waterUnit = isSet.waterUnit || 'ml';
    const waterNow = typeof waterLogs[d] === 'number' ? waterLogs[d] : (DB.habitLogs[d]?.water || 0);
    const waterDotCount = Math.max(1, Math.min(10, Math.ceil(waterGoal / waterStep)));
    const waterDotsDone = Math.round((waterNow / waterGoal) * waterDotCount);
    const waterPct = Math.min(100, Math.round((waterNow / waterGoal) * 100));

    // Sleep 7-day bars
    const sleepVal = DB.sleep[d] ?? 7.5;
    const last7 = Array.from({ length: 7 }, (_, i) => addDays(d, -(6 - i)));
    const sleep7 = last7.map(ds => DB.sleep[ds] ?? 7);
    const sleepAvg = (sleep7.reduce((s, v) => s + v, 0) / 7).toFixed(1);

    // Move minutes
    const moveMin = DB.move[d] || 0;
    const moveGoal = 30;
    const moveR = 24, moveC = 2 * Math.PI * moveR;
    const movePct = Math.min(1, moveMin / moveGoal);

    // Reading
    const readToday = DB.reading.logs[d] || 0;
    const readGoal = DB.reading.goal || 20;
    const readWeek = last7.reduce((s, ds) => s + (DB.reading.logs[ds] || 0), 0);
    const readPct = Math.min(100, Math.round((readToday / readGoal) * 100));

    // Check-in (Mood & Energy)
    const ci = DB.checkin[d] || { mood: -1, energy: -1 };
    const moods = ['低落', '略差', '普通', '不錯', '超棒'];
    const energies = ['沒電', '偏低', '穩定', '充沛', '滿格'];

    // One Line A Day history
    const journalVal = DB.journal[d] ?? '';
    const recentJournals = Object.entries(DB.journal)
      .filter(([ds, txt]) => ds !== d && txt && txt.trim())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 3);

    const todayPomoMin = store.pomoLogs.filter(x => x.date === t).reduce((s, x) => s + (x.min || 0), 0);
    const greeting = new Date().getHours() < 12 ? '早安' : new Date().getHours() < 18 ? '午安' : '晚安';
    const last5 = Array.from({ length: 5 }, (_, i) => addDays(d, -(4 - i)));

    return `
      <!-- Top Bento Row (4 Cards) -->
      <div class="nap-top">
        <section class="nap-card nap-card-hero">
          <div class="xs dim">星期${WD[dt.getDay()]}</div>
          <div class="nap-date-big num">${monthsEn[dt.getMonth()]} ${pad(dt.getDate())}</div>
          <div class="xs nap-greeting">${greeting}</div>
          <div class="xs dim ell">${nextEv ? `下一個行程：${esc(nextEv.start)} ${esc(nextEv.title)}` : '今天接下來沒有行程'}</div>
          <div class="nap-year-prog">
            <div class="row xs dim num nap-year-meta"><span>距離 ${nextYear} 還有 ${daysToNextYear} 天</span><span class="sp"></span><span>${yearPct}%</span></div>
            <div class="bar"><i style="width:${yearPct}%"></i></div>
          </div>
        </section>

        <section class="nap-card nap-card-center">
          <div class="nap-ring-box">
            <svg class="nap-ring-svg" viewBox="0 0 84 84" width="84" height="84">
              <circle class="nap-ring-track" cx="42" cy="42" r="${R}" stroke-width="7"/>
              <circle class="nap-ring-fill" cx="42" cy="42" r="${R}" stroke-width="7" stroke-dasharray="${(todayScore / 100) * C} ${C}" transform="rotate(-90 42 42)"/>
            </svg>
            <span class="num nap-ring-pct">${todayScore}%</span>
          </div>
          <div class="xs dim num">${dt.getFullYear()} 年 ${dt.getMonth() + 1} 月</div>
        </section>

        <section class="nap-card">
          <div class="nap-lbl"><span>CLEAR YOUR HEAD</span><span class="xs muted">清空腦袋</span></div>
          <textarea class="nap-textarea" id="brainDumpIn" placeholder="把腦中雜念寫下來，每行一件事…">${esc(DB.brainDump)}</textarea>
          <div class="row">
            <span class="xs muted">自動暫存</span>
            <span class="sp"></span>
            <button class="nap-step-btn" data-act="dumpToTasks">全部轉為待辦</button>
          </div>
        </section>

        <section class="nap-card">
          <div class="nap-lbl"><span>TOP 3</span><span class="num">${top3.filter(x => x.done).length}/3</span></div>
          <div class="nap-top3-list">
            ${top3.map((it, idx) => `
              <div class="row nap-top3-row">
                <button class="chk-btn${it.done ? ' done' : ''}" data-act="top3Toggle" data-id="${idx}" aria-label="切換第 ${idx + 1} 項完成狀態">${it.done ? ic('check', 'ic-sm') : ''}</button>
                <input class="sheet-in sm nap-top3-in${it.done ? ' done-txt' : ''}" data-top3in="${idx}" value="${esc(it.text)}" placeholder="${['今日第一要事', '第二件事', '第三件事'][idx]}">
              </div>
            `).join('')}
          </div>
        </section>
      </div>

      <!-- Main 2-Column Bento Body -->
      <div class="nap-body">
        <div class="nap-col">
          <section class="nap-card nap-card-plan">
            <div class="nap-lbl"><span>TODAY'S PLAN</span><span class="num">${evs.length} 項行程</span></div>
            <div class="nap-plan-body">
              ${['MORNING', 'AFTERNOON', 'EVENING'].map(sec => {
                const list = evGroups[sec];
                if (!list.length) return '';
                const zh = sec === 'MORNING' ? '早上' : sec === 'AFTERNOON' ? '下午' : '晚上';
                return `<div class="nap-plan-sec">${sec}・${zh}</div>` + list.map(e => `
                  <div class="nap-plan-row">
                    <span class="xs dim num nap-plan-time">${esc(e.start)}</span>
                    <span class="nap-dot" style="--dot-c:${esc(e.color)}"></span>
                    <div class="sp ell">
                      <div class="sm ell nap-plan-title">${esc(e.title)}</div>
                      ${e.end ? `<div class="xs dim num">到 ${esc(e.end)}</div>` : ''}
                    </div>
                    <button class="btn-sec xs" data-act="focusCal" data-id="${esc(e.title)}" title="用番茄鐘專注此行程">${ic('clock', 'ic-sm')}</button>
                  </div>
                `).join('');
              }).join('') || '<div class="dim sm nap-empty-plan">今天沒有 Google Calendar 行程</div>'}
            </div>
            <form id="napPlanForm" class="row nap-plan-form">
              <input id="napPlanIn" class="sheet-in sm" placeholder="新增今天待辦：例如 15:00 開會…">
              <button type="submit" class="btn-pri sm nap-icon-submit" title="加入今日計畫" aria-label="加入今日計畫">${ic('plus', 'ic-sm')}</button>
            </form>
          </section>

          <section class="nap-card">
            <div class="nap-lbl"><span>THE LIST</span><span class="num">${openTasks.length} open</span></div>
            <form id="napListForm" class="row nap-list-form">
              <input id="napListIn" class="sheet-in sm" placeholder="新增一項不限時間的待辦…">
              <button type="submit" class="btn-sec sm">新增</button>
            </form>
            <ul>
              ${openTasks.slice(0, 7).map(x => `
                <li class="nap-plan-row">
                  <button class="chk-btn" data-act="todo" data-id="${esc(x.id)}" data-lid="${esc(x.listId || '')}" aria-label="標記完成"></button>
                  <span class="sm sp ell nap-task-txt">${esc(x.text)}</span>
                  <button class="btn-sec xs" data-act="focusTask" data-id="${esc(x.text)}" title="用番茄鐘專注">${ic('clock', 'ic-sm')}</button>
                </li>
              `).join('') || '<li class="dim xs nap-empty-list">目前沒有待辦</li>'}
            </ul>
          </section>
        </div>

        <div class="nap-col">
          <div class="nap-row-3">
            <section class="nap-card">
              <div class="nap-lbl"><span>WATER</span><span class="xs dim">喝水（${esc(waterUnit)}）</span></div>
              <div class="row nap-water-row">
                <div class="water-cup"><i style="height:${waterPct}%"></i></div>
                <div class="sp">
                  <div class="num nap-metric-val">${waterNow}<span class="xs dim nap-metric-unit">/${waterGoal}</span></div>
                  <div class="nap-water-dots">${Array.from({ length: waterDotCount }, (_, i) => `<i class="${i < waterDotsDone ? 'on' : ''}"></i>`).join('')}</div>
                  <div class="row nap-water-btns">
                    <button class="nap-step-btn" data-act="water" data-id="${-waterStep}">−${waterStep}</button>
                    <button class="nap-step-btn pri" data-act="water" data-id="${waterStep}">＋${waterStep}</button>
                  </div>
                </div>
              </div>
            </section>

            <section class="nap-card">
              <div class="nap-lbl"><span>SLEEP</span><span class="xs dim num">7日均 ${sleepAvg}h</span></div>
              <div class="row nap-sleep-btns">
                <div class="num nap-sleep-val">${sleepVal}<span class="sm dim nap-metric-unit">h</span></div>
                <span class="sp"></span>
                <button class="nap-step-btn" data-act="sleepStep" data-id="-0.5" title="減少 0.5 小時">−</button>
                <button class="nap-step-btn pri" data-act="sleepStep" data-id="0.5" title="增加 0.5 小時">＋</button>
              </div>
              <div class="nap-sleep-bars">
                ${last7.map((ds, idx) => {
                  const v = sleep7[idx];
                  const hPct = Math.max(12, Math.min(100, Math.round((v / 10) * 100)));
                  return `<div class="nap-sleep-col${ds === d ? ' now' : ''}" title="${ds}：${v}h"><i style="height:${hPct}%"></i><span>${WD[parseDate(ds).getDay()]}</span></div>`;
                }).join('')}
              </div>
            </section>

            <section class="nap-card">
              <div class="nap-lbl"><span>MOVE</span><span class="xs dim">目標 ${moveGoal}m</span></div>
              <div class="row nap-move-row">
                <div class="nap-move-ring">
                  <svg class="nap-ring-svg" viewBox="0 0 58 58" width="58" height="58">
                    <circle class="nap-ring-track" cx="29" cy="29" r="${moveR}" stroke-width="6"/>
                    <circle class="nap-ring-fill" cx="29" cy="29" r="${moveR}" stroke-width="6" stroke-dasharray="${movePct * moveC} ${moveC}" transform="rotate(-90 29 29)"/>
                  </svg>
                  <span class="num nap-move-val">${moveMin}</span>
                </div>
                <div class="nap-move-btns">
                  <button class="nap-step-btn pri" data-act="moveStep" data-id="10">+10 分</button>
                  <div class="row nap-btn-row-tight">
                    <button class="nap-step-btn sp" data-act="moveStep" data-id="5">+5</button>
                    <button class="nap-step-btn sp" data-act="moveStep" data-id="-5">-5</button>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div class="nap-row-mid">
            <section class="nap-card">
              <div class="nap-lbl"><span>HABITS</span><span class="num">${habDoneCount(d)}/${DB.habits.length} today</span></div>
              <div>
                ${DB.habits.slice(0, 5).map(h => {
                  const done = habVal(d, h) >= h.goal;
                  return `<div class="nap-plan-row nap-hab-row">
                    <button class="chk-btn${done ? ' done' : ''}" data-act="habDay" data-id="${h.id}|${d}" aria-label="切換「${esc(h.name)}」打卡">${done ? ic('check', 'ic-sm') : ''}</button>
                    <span class="xs sp ell nap-hab-name${done ? ' done-txt' : ''}">${esc(h.name)}</span>
                    <div class="nap-mini-dots">${last5.map(ds => `<i class="${habVal(ds, h) >= h.goal ? 'on' : ''}"></i>`).join('')}</div>
                  </div>`;
                }).join('')}
              </div>
            </section>

            <section class="nap-card">
              <div class="nap-lbl"><span>READING</span><span class="xs dim">閱讀</span></div>
              <input class="sheet-in sm nap-book-in" id="readBookIn" value="${esc(DB.reading.book)}" placeholder="書名…">
              <div class="num nap-read-val">${readToday} <span class="xs dim nap-metric-unit">/ ${readGoal} 頁</span></div>
              <div class="bar"><i style="width:${readPct}%"></i></div>
              <div class="xs dim num">本週共 ${readWeek} 頁</div>
              <div class="row nap-read-btns">
                <button class="nap-step-btn sp" data-act="readStep" data-id="-5">-5</button>
                <button class="nap-step-btn sp" data-act="readStep" data-id="-1">-1</button>
                <button class="nap-step-btn pri sp" data-act="readStep" data-id="1">+1</button>
                <button class="nap-step-btn pri sp" data-act="readStep" data-id="5">+5</button>
              </div>
            </section>

            <section class="nap-card">
              <div class="nap-lbl"><span>CHECK-IN</span><span class="xs dim">狀態</span></div>
              <div class="nap-ci-group">
                <div class="xs dim">Mood 心情</div>
                <div class="nap-checkin-row">
                  ${moods.map((m, i) => `<button class="nap-ci-btn${ci.mood === i ? ' on' : ''}" data-act="ciMood" data-id="${i}">${m}</button>`).join('')}
                </div>
              </div>
              <div class="nap-ci-group">
                <div class="xs dim">Energy 能量</div>
                <div class="nap-checkin-row">
                  ${energies.map((en, i) => `<button class="nap-ci-btn${ci.energy === i ? ' on' : ''}" data-act="ciEnergy" data-id="${i}">${en}</button>`).join('')}
                </div>
              </div>
            </section>
          </div>

          <div class="nap-row-bot">
            <section class="nap-card">
              <div class="nap-lbl"><span>STREAKS</span><button class="nap-lbl-act" data-act="modal" data-id="streak">＋新增</button></div>
              <div>
                ${DB.streaks.map(st => {
                  const daysSince = Math.max(0, Math.floor((parseDate(t) - parseDate(st.since)) / 86400000));
                  const pct = Math.min(100, Math.round((daysSince / Math.max(1, st.goal)) * 100));
                  return `<div class="nap-streak-row">
                    <div class="nap-streak-num num">${daysSince}</div>
                    <div class="sp ell">
                      <div class="xs ell nap-streak-name">${esc(st.name)}</div>
                      <div class="bar nap-streak-bar"><i style="width:${pct}%"></i></div>
                    </div>
                    <button class="nap-step-btn nap-step-xs" data-act="slipStreak" data-id="${st.id}" title="重設連續天數">重設</button>
                  </div>`;
                }).join('') || '<div class="xs muted nap-empty-list">尚未建立連續紀錄</div>'}
              </div>
            </section>

            <section class="nap-card">
              <div class="nap-lbl"><span>ONE LINE A DAY</span><span class="xs dim">每日一句</span></div>
              <input class="journal-in" id="journalIn" value="${esc(journalVal)}" placeholder="今天有什麼值得記住的事？">
              <div class="nap-journal-hist">
                ${recentJournals.map(([ds, txt]) => `<div class="xs dim ell"><b class="num nap-journal-date">${ds.slice(5)}</b>${esc(txt)}</div>`).join('') || '<div class="xs muted">寫下每天的一句話，累積成專屬日記</div>'}
              </div>
            </section>

            <section class="nap-card nap-card-focus">
              <div class="nap-lbl"><span>${nextYear} FOCUS</span><span class="xs dim">專注</span></div>
              <div>
                <div class="nap-focus-word">${esc(DB.yearGoal.word)}</div>
                <div class="xs dim nap-focus-stat">今日番茄鐘 <b class="num nap-focus-min">${todayPomoMin} 分</b></div>
              </div>
              <button class="btn-pri sm nap-full-btn" data-act="view" data-id="focus">開啟番茄鐘專區 →</button>
            </section>
          </div>
        </div>
      </div>
    `;
  }

  function openStreakModal() {
    const bd = $('#modalBackdrop'), card = $('#modalCard');
    card.innerHTML = `
      <h2>新增連續紀錄 (Streak)</h2>
      <form id="modalForm" data-mtype="streak" class="grid">
        <label class="field">項目名稱<input name="name" required placeholder="例如：不喝含糖飲料 / 早睡不熬夜"></label>
        <div class="grid g-2">
          <label class="field">開始日期${dateBoxHtml({ name: 'since', value: todayStr(), required: true })}</label>
          <label class="field">目標天數<input name="goal" type="number" min="1" value="30" required></label>
        </div>
        <div class="row nap-modal-foot"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">新增紀錄</button></div>
      </form>
    `;
    bd.hidden = false;
    card.querySelector('input')?.focus();
  }

  FI.registerView('today', {
    render: renderToday,
    modals: { streak: openStreakModal },
    actions: {
      day(id) { UI.day = id; render(); },
      async dumpToTasks() {
        const lines = String(DB.brainDump || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        if (!lines.length) { showToast('清空腦袋目前是空的'); return; }
        for (const text of lines) {
          if (G.connected) {
            try {
              const created = await invoke('google_add_task', { listId: G.defaultListId, title: text, dueDate: UI.day, notes: null });
              if (created) G.tasks.unshift(created);
            } catch (_) {}
          } else {
            store.localTodos.unshift({ id: uid(), listId: 'inbox', text, due: UI.day, dueTime: '', done: false });
          }
        }
        if (!G.connected) saveLocalTodos();
        DB.brainDump = '';
        saveDB();
        showToast(`已將 ${lines.length} 項想法轉為待辦`);
        render();
      },
      top3Toggle(id) {
        const idx = parseInt(id, 10);
        const d = UI.day;
        if (!DB.top3[d]) DB.top3[d] = [{ text: '', done: false }, { text: '', done: false }, { text: '', done: false }];
        if (DB.top3[d][idx]) {
          DB.top3[d][idx].done = !DB.top3[d][idx].done;
          saveDB();
          render();
        }
      },
      sleepStep(id) {
        const d = UI.day;
        const cur = DB.sleep[d] ?? 7.5;
        DB.sleep[d] = Math.max(0, Math.min(16, Math.round((cur + parseFloat(id)) * 2) / 2));
        saveDB();
        render();
      },
      moveStep(id) {
        const d = UI.day;
        DB.move[d] = Math.max(0, (DB.move[d] || 0) + parseInt(id, 10));
        saveDB();
        render();
      },
      readStep(id) {
        const d = UI.day;
        DB.reading.logs[d] = Math.max(0, (DB.reading.logs[d] || 0) + parseInt(id, 10));
        saveDB();
        render();
      },
      ciMood(id) {
        const d = UI.day;
        DB.checkin[d] = DB.checkin[d] || { mood: -1, energy: -1 };
        DB.checkin[d].mood = parseInt(id, 10);
        saveDB();
        render();
      },
      ciEnergy(id) {
        const d = UI.day;
        DB.checkin[d] = DB.checkin[d] || { mood: -1, energy: -1 };
        DB.checkin[d].energy = parseInt(id, 10);
        saveDB();
        render();
      },
      slipStreak(id) {
        const st = DB.streaks.find(x => x.id === id);
        if (st) {
          st.since = todayStr();
          saveDB();
          showToast(`已重設「${st.name}」的連續紀錄`);
          render();
        }
      },
      water(id) {
        const d = UI.day;
        const wLogs = jget('fi_water_logs', {});
        const cur = typeof wLogs[d] === 'number' ? wLogs[d] : (DB.habitLogs[d]?.water || 0);
        const next = Math.max(0, cur + Number(id));
        wLogs[d] = next;
        jset('fi_water_logs', wLogs);
        DB.habitLogs[d] = DB.habitLogs[d] || {};
        DB.habitLogs[d].water = next;
        saveDB();
        render();
      }
    },
    onInput(e) {
      if (e.target.id === 'brainDumpIn') {
        DB.brainDump = e.target.value;
        saveDB();
        return true;
      }
      if (e.target.dataset.top3in !== undefined) {
        const idx = parseInt(e.target.dataset.top3in, 10);
        const d = UI.day;
        if (!DB.top3[d]) DB.top3[d] = [{ text: '', done: false }, { text: '', done: false }, { text: '', done: false }];
        if (DB.top3[d][idx]) { DB.top3[d][idx].text = e.target.value; saveDB(); }
        return true;
      }
      if (e.target.id === 'readBookIn') {
        DB.reading.book = e.target.value;
        saveDB();
        return true;
      }
      if (e.target.id === 'journalIn') {
        DB.journal[UI.day] = e.target.value;
        saveDB();
        return true;
      }
      if (e.target.dataset.range === 'sleep') {
        DB.sleep[UI.day] = parseFloat(e.target.value);
        saveDB();
        render();
        return true;
      }
      return false;
    },
    async onSubmit(e) {
      if (e.target.id === 'napPlanForm') {
        e.preventDefault();
        const inp = $('#napPlanIn');
        const raw = (inp?.value || '').trim();
        if (!raw) return true;
        inp.value = '';
        const tm = raw.match(/([01]?\d|2[0-3]):[0-5]\d/)?.[0] || '';
        const text = raw.replace(tm, '').replace(/\s+/g, ' ').trim() || raw;
        if (G.connected) {
          try {
            const created = await invoke('google_add_task', { listId: G.defaultListId, title: text, dueDate: UI.day, notes: tm ? `[${tm}]` : null });
            if (created) G.tasks.unshift(created);
            showToast(`已加入今日計畫：${text}`);
          } catch (err) { showToast('新增失敗：' + err); }
        } else {
          store.localTodos.unshift({ id: uid(), listId: 'inbox', text, due: UI.day, dueTime: tm, done: false });
          saveLocalTodos();
          showToast(`已加入今日計畫：${text}`);
        }
        render();
        return true;
      }
      if (e.target.id === 'napListForm') {
        e.preventDefault();
        const inp = $('#napListIn');
        const text = (inp?.value || '').trim();
        if (!text) return true;
        inp.value = '';
        if (G.connected) {
          try {
            const created = await invoke('google_add_task', { listId: G.defaultListId, title: text, dueDate: null, notes: null });
            if (created) G.tasks.unshift(created);
            showToast(`已新增待辦：${text}`);
          } catch (err) { showToast('新增失敗：' + err); }
        } else {
          store.localTodos.unshift({ id: uid(), listId: 'inbox', text, due: '', dueTime: '', done: false });
          saveLocalTodos();
          showToast(`已新增待辦：${text}`);
        }
        render();
        return true;
      }
      if (e.target.id === 'modalForm' && e.target.dataset.mtype === 'streak') {
        e.preventDefault();
        const fd = new FormData(e.target);
        const name = String(fd.get('name') || '').trim();
        if (name) {
          DB.streaks.push({
            id: uid(),
            name,
            since: parseSlashDate(fd.get('since')) || todayStr(),
            goal: Math.max(1, parseInt(fd.get('goal'), 10) || 30)
          });
          saveDB();
          showToast(`已新增連續紀錄「${name}」`);
        }
        closeModal();
        render();
        return true;
      }
      return false;
    }
  });
})();
