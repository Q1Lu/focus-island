/* Focus Island — View: Pomodoro Focus Center */
(() => {
  const FI = window.FI;
  const {
    $, pad, todayStr, addDays, esc, ic, uid, jget,
    P, store, savePomo, savePomoLogs, getAllTasks, getEventsForDate,
    isCountup, pModeDurMs, pLeftMs, pElapsedMs, pDisplayMs, fmtPomoClock, stopPomoAlarmFromDash,
    renderSidebarPomo, showToast, render
  } = FI;

  function renderFocus() {
    const t = todayStr();
    const openTks = getAllTasks().filter(x => !x.done);
    const todayEvs = getEventsForDate(t);
    const curTargetKey = P.targetKey || (P.todoId ? `task:${P.todoId}` : '');
    const isSet = jget('fi_set', {});
    const focusMin = Math.max(1, Number(isSet.focusMin) || 25);
    const shortMin = Math.max(1, Number(isSet.shortMin) || 5);
    const longMin = Math.max(1, Number(isSet.longMin) || 15);

    const up = isCountup();
    const totalMs = pModeDurMs(P.mode);
    const dispMs = pDisplayMs();
    const elapsedMs = pElapsedMs();
    const pct = up
      ? (P.running || elapsedMs >= 500 ? Math.max(6, Math.round(((elapsedMs % (60 * 60e3)) / (60 * 60e3)) * 100)) : 0)
      : Math.round(Math.max(0, Math.min(1, elapsedMs / totalMs)) * 100);
    const modeLabel = up ? '正向計時' : P.mode === 'short' ? '短休息' : P.mode === 'long' ? '長休息' : '專注模式';
    const statusText = up
      ? (P.running ? '正向計時中（不自動中斷）' : elapsedMs >= 1000 ? '正向計時已暫停' : '正向計時就緒')
      : (P.running ? `${modeLabel}進行中` : (elapsedMs >= 1000 ? `${modeLabel}已暫停` : `${modeLabel}就緒`));
    const mainBtnLabel = up
      ? (P.running ? '暫停計時' : '開始正向計時')
      : P.mode === 'focus'
        ? (P.running ? '暫停專注' : '開始專注')
        : (P.running ? '暫停休息' : '開始休息');

    const activeAlarm = jget('fi_pomo_alarm', null);

    const todayLogs = store.pomoLogs.filter(x => x.date === t);
    const todayMin = todayLogs.reduce((s, x) => s + (x.min || 0), 0);
    const last14 = Array.from({ length: 14 }, (_, i) => addDays(t, -(13 - i)));
    const dayMins = d => store.pomoLogs.filter(x => x.date === d).reduce((s, x) => s + (x.min || 0), 0);
    const last14Data = last14.map(ds => ({ ds, min: dayMins(ds) }));
    const peak14 = Math.max(0, ...last14Data.map(x => x.min));
    const max14 = Math.max(25, peak14);
    const weekMin = last14Data.slice(7).reduce((s, x) => s + x.min, 0);

    const byWork = new Map();
    for (const l of store.pomoLogs) {
      const k = l.title || '自由專注';
      byWork.set(k, (byWork.get(k) || 0) + (l.min || 0));
    }
    const workRank = [...byWork.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    const maxWork = Math.max(1, workRank[0]?.[1] || 1);

    const fmtTs = ms => {
      if (!ms) return '';
      const d = new Date(ms);
      return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };
    const fmtShortDate = ds => `${+ds.slice(5, 7)}/${+ds.slice(8, 10)}`;
    const srcMeta = src => (
      src === 'cal'
        ? { cls: 'pomo-src-cal', label: '行程' }
        : src === 'task'
          ? { cls: 'pomo-src-task', label: '待辦' }
          : { cls: 'pomo-src-free', label: '自由' }
    );

    return `
      <div class="page-head">
        <div>
          <h1>番茄鐘專注中心</h1>
          <p class="pomo-sub"><span>專注紀錄自動獨立儲存於本機檔案</span><code class="pomo-path">${store.pomoLogPath ? esc(store.pomoLogPath) : 'pomodoro_logs.json'}</code><span>（不寫入 Google 日曆）</span></p>
        </div>
        <div class="row">
          <button class="btn-sec" data-act="exportPomoJson">匯出 pomodoro_logs.json</button>
        </div>
      </div>

      ${activeAlarm ? `
        <div class="pomo-alarm-banner">
          <span class="pomo-alarm-ic">${ic('bell', 'ic-sm')}</span>
          <div class="sp">
            <div class="pomo-alarm-title">${esc(activeAlarm.title || '番茄鐘時間到！')}</div>
            <div class="pomo-alarm-body">${esc(activeAlarm.body || '鬧鈴持續響鈴中，點擊右側按鈕停止')}</div>
          </div>
          <button class="btn-pri pomo-alarm-stop-btn" data-act="pomoStopAlarm">停止鬧鈴</button>
        </div>
      ` : ''}

      <div class="grid g-main-side pomo-top-grid">
        <section class="card pomo-hero${P.running ? ' running' : ''}" data-mode="${esc(P.mode || 'focus')}">
          <div class="seg pomo-mode-seg">
            <button class="${P.mode === 'focus' ? 'on' : ''}" data-act="pomoMode" data-id="focus">專注 ${focusMin} 分</button>
            <button class="${P.mode === 'countup' ? 'on' : ''}" data-act="pomoMode" data-id="countup">正向計時</button>
            <button class="${P.mode === 'short' ? 'on' : ''}" data-act="pomoMode" data-id="short">短休 ${shortMin} 分</button>
            <button class="${P.mode === 'long' ? 'on' : ''}" data-act="pomoMode" data-id="long">長休 ${longMin} 分</button>
          </div>

          <div class="pomo-clock-wrap">
            <div class="pomo-status">
              <span class="pomo-status-dot"></span>
              <span>${statusText}</span>
            </div>
            <div class="pomo-clock-lg num">${fmtPomoClock(dispMs, up)}</div>
            <div class="pomo-hero-prog"><i style="width:${pct}%"></i></div>
          </div>

          <div class="pomo-target-box">
            <label class="pomo-target-label" for="dashPomoTarget">目前專注的工作（可選待辦或今日行程）</label>
            <select id="dashPomoTarget" class="sheet-in pomo-target-sel">
              <option value="">自由專注（不指定工作）</option>
              ${openTks.length ? `<optgroup label="待辦清單 (Tasks)">${openTks.map(x => `<option value="task:${esc(x.id)}" data-title="${esc(x.text)}" ${curTargetKey === 'task:' + x.id ? 'selected' : ''}>${esc(x.text)}</option>`).join('')}</optgroup>` : ''}
              ${todayEvs.length ? `<optgroup label="今日行程 (Calendar)">${todayEvs.map((ev, i) => `<option value="cal:${esc(ev.title + '|' + i)}" data-title="${esc(ev.title)}" ${curTargetKey === 'cal:' + ev.title + '|' + i || (P.source === 'cal' && P.todoTitle === ev.title) ? 'selected' : ''}>${esc(ev.start)} ${esc(ev.title)}</option>`).join('')}</optgroup>` : ''}
            </select>
          </div>

          <div class="pomo-actions">
            <button class="btn-pri pomo-btn-main" data-act="pomo">${ic(P.running ? 'pause' : 'play', 'ic-sm')}<span>${mainBtnLabel}</span></button>
            <button class="btn-sec" data-act="pomoFinishNow">${ic('check', 'ic-sm')}<span>結束並記錄</span></button>
            <button class="btn-sec" data-act="pomoReset">重設</button>
          </div>
        </section>

        <div class="pomo-side-col">
          <div class="grid g-2 pomo-kpi-grid">
            <section class="card pomo-kpi">
              <div class="kicker">
                <span>今日專注</span>
                <span class="pomo-kpi-ic">${ic('clock', 'ic-sm')}</span>
              </div>
              <div class="kpi-val num pomo-kpi-val">${todayMin}<span class="pomo-kpi-unit">分鐘</span></div>
              <div class="pomo-kpi-sub num">${todayLogs.length} 段專注</div>
            </section>
            <section class="card pomo-kpi">
              <div class="kicker">
                <span>近 7 天總計</span>
                <span class="pomo-kpi-ic">${ic('flame', 'ic-sm')}</span>
              </div>
              <div class="kpi-val num pomo-kpi-val">${(weekMin / 60).toFixed(1)}<span class="pomo-kpi-unit">小時</span></div>
              <div class="pomo-kpi-sub num">${weekMin} 分鐘</div>
            </section>
          </div>

          <section class="card pomo-chart-card">
            <div class="card-head">
              <h2>近 14 天專注時長</h2>
              <span class="xs dim num">${peak14 ? `單日最高 ${peak14} 分` : '近 14 日趨勢'}</span>
            </div>
            <div class="bars-chart pomo-bars">
              ${last14Data.map(({ ds, min }) => `<button class="${ds === t ? 'on' : ''}${min === 0 ? ' zero' : ''}" title="${ds}：${min} 分鐘" aria-label="${ds} ${min} 分鐘"><i style="height:${min > 0 ? Math.max(8, Math.round((min / max14) * 100)) : 4}%"></i></button>`).join('')}
            </div>
            <div class="pomo-bars-axis num">
              <span>${fmtShortDate(last14[0])}</span>
              <span>${fmtShortDate(last14[6])}</span>
              <span>今天</span>
            </div>
          </section>
        </div>
      </div>

      <div class="grid g-2 pomo-bottom-grid">
        <section class="card pomo-panel">
          <div class="card-head">
            <h2>各工作／行程累計專注時間</h2>
            ${workRank.length ? `<span class="xs dim num">前 ${workRank.length} 項</span>` : ''}
          </div>
          <div class="pomo-rank-list">
            ${workRank.map(([name, mins], idx) => `
              <div class="pomo-rank-item">
                <div class="pomo-rank-row">
                  <span class="pomo-rank-idx num">${idx + 1}</span>
                  <b class="pomo-rank-name ell">${esc(name)}</b>
                  <span class="sp"></span>
                  <b class="pomo-rank-min num">${mins} 分鐘</b>
                </div>
                <div class="bar"><i style="width:${Math.round((mins / maxWork) * 100)}%"></i></div>
              </div>
            `).join('') || '<div class="pomo-empty">尚未有專注紀錄，開始第一段番茄鐘吧！</div>'}
          </div>
        </section>

        <section class="card pomo-panel">
          <div class="card-head">
            <h2>專注歷史紀錄</h2>
            <span class="xs dim num">共 ${store.pomoLogs.length} 筆</span>
          </div>
          <ul class="pomo-log-list">
            ${store.pomoLogs.slice().reverse().slice(0, 30).map(l => {
              const sm = srcMeta(l.source);
              return `
                <li class="list-row pomo-log-row">
                  <span class="cat-tag ${sm.cls}">${sm.label}</span>
                  <div class="sp ell">
                    <div class="pomo-log-title ell">${esc(l.title || '自由專注')}</div>
                    <div class="pomo-log-meta num">${esc(l.date)}${l.startAt ? ` ・ ${fmtTs(l.startAt)} - ${fmtTs(l.at)}` : ''}${l.mode === 'countup' ? ' ・ 正向' : ''}</div>
                  </div>
                  <span class="pomo-log-dur num">${l.min} 分</span>
                  <button class="icon-btn del" data-act="delPomoLog" data-id="${esc(l.id)}" title="刪除紀錄">${ic('trash', 'ic-sm')}</button>
                </li>
              `;
            }).join('') || '<li class="pomo-empty">尚無專注紀錄</li>'}
          </ul>
        </section>
      </div>
    `;
  }

  FI.registerView('focus', {
    render: renderFocus,
    actions: {
      pomoStopAlarm() {
        stopPomoAlarmFromDash();
        showToast('已停止番茄鐘鬧鈴');
        render();
      },
      pomoMode(id) {
        P.mode = id;
        P.running = false;
        P.endAt = 0;
        P.startAt = 0;
        P.elapsedMs = 0;
        P.resumedAt = 0;
        P.remMs = id === 'countup' ? 0 : pModeDurMs(id);
        savePomo();
        renderSidebarPomo();
        render();
      },
      pomoReset() {
        P.running = false;
        P.endAt = 0;
        P.startAt = 0;
        P.elapsedMs = 0;
        P.resumedAt = 0;
        P.remMs = isCountup() ? 0 : pModeDurMs(P.mode);
        savePomo();
        renderSidebarPomo();
        render();
      },
      pomoFinishNow() {
        const up = isCountup();
        const elapsedMs = pElapsedMs();
        if (up && elapsedMs < 5000) {
          P.running = false;
          P.elapsedMs = 0;
          P.resumedAt = 0;
          P.startAt = 0;
          savePomo();
          showToast('正向計時未滿 5 秒，已重設');
          render();
          return;
        }
        const loggedMin = Math.max(1, Math.round(elapsedMs / 60000));
        const now = Date.now();
        store.pomoLogs.push({
          id: uid(),
          date: todayStr(),
          min: loggedMin,
          mode: up ? 'countup' : P.mode,
          title: P.todoTitle || '',
          source: P.source || (P.todoTitle ? 'task' : 'free'),
          startAt: P.startAt || (now - elapsedMs),
          at: now
        });
        P.running = false;
        P.endAt = 0;
        P.startAt = 0;
        P.elapsedMs = 0;
        P.resumedAt = 0;
        P.remMs = up ? 0 : pModeDurMs(P.mode);
        savePomo();
        savePomoLogs();
        showToast(`已記錄 ${loggedMin} 分鐘${up ? '正向' : ''}專注${P.todoTitle ? `（${P.todoTitle}）` : ''}`);
        render();
      },
      delPomoLog(id) {
        store.pomoLogs = store.pomoLogs.filter(x => x.id !== id);
        savePomoLogs();
        showToast('已刪除專注紀錄');
        render();
      },
      exportPomoJson() {
        const blob = new Blob([JSON.stringify(store.pomoLogs, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'pomodoro_logs.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('已匯出 pomodoro_logs.json');
      }
    },
    onChange(e) {
      if (e.target.id === 'dashPomoTarget') {
        const val = e.target.value;
        const opt = e.target.selectedOptions?.[0];
        const title = opt?.dataset?.title || '';
        P.targetKey = val;
        if (val.startsWith('task:')) {
          P.todoId = val.slice(5);
          P.todoTitle = title;
          P.source = 'task';
        } else if (val.startsWith('cal:')) {
          P.todoId = '';
          P.todoTitle = title;
          P.source = 'cal';
        } else {
          P.todoId = '';
          P.todoTitle = '';
          P.source = 'free';
        }
        savePomo();
        renderSidebarPomo();
        showToast(title ? `已指定專注項目：${title}` : '已切換為自由專注');
        return true;
      }
      return false;
    },
    onTick() {
      const up = isCountup();
      const disp = pDisplayMs();
      const clk = $('.pomo-clock-lg');
      if (clk) clk.textContent = fmtPomoClock(disp, up);
      const prog = $('.pomo-hero-prog i');
      if (prog) {
        const pct = up
          ? (P.running || disp >= 500 ? Math.max(6, Math.round(((disp % (60 * 60e3)) / (60 * 60e3)) * 100)) : 0)
          : Math.round(Math.max(0, Math.min(1, pElapsedMs() / pModeDurMs(P.mode))) * 100);
        prog.style.width = `${pct}%`;
      }
    }
  });
})();
