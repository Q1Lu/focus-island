/* Focus Island — View: Pomodoro Focus Center */
(() => {
  const FI = window.FI;
  const {
    $, pad, todayStr, parseDate, addDays, esc, ic, uid, jget, fmtSlashDate,
    DB, UI, P, store, savePomo, savePomoLogs, getAllTasks, getTaskTypeLists,
    isCountup, pModeDurMs, pLeftMs, pElapsedMs, pDisplayMs, fmtPomoClock, stopPomoAlarmFromDash,
    renderSidebarPomo, showToast, render
  } = FI;

  function countdownDaysLeft(dateStr, today) {
    const a = parseDate(today).getTime();
    const b = parseDate(dateStr || today).getTime();
    return Math.round((b - a) / 864e5);
  }

  function fmtDaysBadge(days) {
    if (days > 0) return `剩 ${days} 天`;
    if (days === 0) return '就是今天';
    return `已過 ${Math.abs(days)} 天`;
  }

  function renderFocus() {
    const t = todayStr();
    const lists = getTaskTypeLists();
    const listMap = new Map(lists.map(l => [l.id, l.title]));
    const openTks = getAllTasks().filter(x => !x.done).map(x => ({
      ...x,
      listTitle: x.listTitle || listMap.get(x.listId) || ''
    }));
    const cdItems = (DB.countdowns || []).map(c => {
      const days = countdownDaysLeft(c.date, t);
      return { ...c, days, daysLabel: fmtDaysBadge(days) };
    }).sort((a, b) => {
      const au = a.days >= 0 ? 0 : 1, bu = b.days >= 0 ? 0 : 1;
      if (au !== bu) return au - bu;
      return au === 0 ? a.days - b.days : b.days - a.days;
    });

    const curTargetKey = P.targetKey || (P.todoId ? `task:${P.todoId}` : '');
    const curSrc = P.source === 'countdown' ? 'countdown' : (P.source === 'task' || P.todoId ? 'task' : 'free');
    const activeSrc = ['free', 'task', 'countdown'].includes(UI.pomoSrc) ? UI.pomoSrc : curSrc;

    const curCd = curSrc === 'countdown'
      ? cdItems.find(c => curTargetKey === `cd:${c.id}` || c.title === P.todoTitle)
      : null;
    const curBadgeText = curSrc === 'countdown' && P.todoTitle
      ? `目前：倒數日 · ${P.todoTitle}`
      : curSrc === 'task' && P.todoTitle
        ? `目前：待辦 · ${P.todoTitle}`
        : '目前：自由專注';
    const curSubText = curSrc === 'countdown' && P.todoTitle
      ? `正在為「${P.todoTitle}${curCd ? `（${curCd.daysLabel}）` : ''}」專注`
      : curSrc === 'task' && P.todoTitle
        ? `正在專注待辦「${P.todoTitle}」`
        : '自由專注模式（不綁定特定項目）';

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
      src === 'countdown'
        ? { cls: 'pomo-src-cd', label: '倒數日' }
        : src === 'task'
          ? { cls: 'pomo-src-task', label: '待辦' }
          : src === 'cal'
            ? { cls: 'pomo-src-free', label: '舊行程' }
            : { cls: 'pomo-src-free', label: '自由' }
    );

    const pickListHtml = activeSrc === 'free'
      ? `<div class="pomo-pick-empty">自由專注模式：不綁定特定待辦或倒數日，結束後紀錄將歸類為「自由」。</div>`
      : activeSrc === 'task'
        ? (openTks.length
            ? openTks.slice(0, 12).map(x => {
                const key = `task:${x.id}`;
                const on = curTargetKey === key || (curSrc === 'task' && P.todoId === x.id);
                const meta = [x.listTitle, x.due ? fmtSlashDate(x.due).slice(5) : '無期限'].filter(Boolean).join(' · ');
                return `<button type="button" class="pomo-pick-row${on ? ' on' : ''}" data-act="pomoPick" data-id="${esc(key)}" data-src="task" data-tid="${esc(x.id)}" data-title="${esc(x.text)}">
                  <span class="pomo-pick-title ell">${esc(x.text)}</span>
                  <span class="pomo-pick-meta num">${esc(meta)}</span>
                </button>`;
              }).join('')
            : `<div class="pomo-pick-empty">目前沒有進行中的待辦任務 <button type="button" class="btn-sec xs" data-go="tasks">前往新增</button></div>`)
        : (cdItems.length
            ? cdItems.slice(0, 12).map(c => {
                const key = `cd:${c.id}`;
                const on = curTargetKey === key || (curSrc === 'countdown' && P.todoTitle === c.title);
                const meta = [c.cat, c.daysLabel].filter(Boolean).join(' · ');
                return `<button type="button" class="pomo-pick-row${on ? ' on' : ''}" data-act="pomoPick" data-id="${esc(key)}" data-src="countdown" data-tid="" data-title="${esc(c.title)}">
                  <span class="pomo-pick-title ell">${esc(c.title)}</span>
                  <span class="pomo-pick-meta num">${esc(meta)}</span>
                </button>`;
              }).join('')
            : `<div class="pomo-pick-empty">尚未建立倒數日目標 <button type="button" class="btn-sec xs" data-go="countdown">前往新增</button></div>`);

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
            <div class="pomo-target-sub">${esc(curSubText)}</div>
          </div>

          <div class="pomo-src-picker">
            <div class="pomo-src-head">
              <span class="pomo-target-label">選擇專注來源</span>
              <span class="pomo-cur-badge ell">${esc(curBadgeText)}</span>
            </div>
            <div class="pomo-src-seg" role="tablist" aria-label="專注目標來源">
              <button type="button" class="${activeSrc === 'free' ? 'on' : ''}" data-act="pomoSrc" data-id="free">自由專注</button>
              <button type="button" class="${activeSrc === 'task' ? 'on' : ''}" data-act="pomoSrc" data-id="task">待辦清單 <span class="num">(${openTks.length})</span></button>
              <button type="button" class="${activeSrc === 'countdown' ? 'on' : ''}" data-act="pomoSrc" data-id="countdown">倒數日 <span class="num">(${cdItems.length})</span></button>
            </div>
            <div class="pomo-pick-list">${pickListHtml}</div>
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
            <h2>各待辦／倒數日累計專注時間</h2>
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
      pomoSrc(id) {
        UI.pomoSrc = ['free', 'task', 'countdown'].includes(id) ? id : 'free';
        if (UI.pomoSrc === 'free') {
          P.targetKey = '';
          P.todoId = '';
          P.todoTitle = '';
          P.source = 'free';
          savePomo();
          renderSidebarPomo();
          showToast('已切換為自由專注');
        }
        render();
      },
      pomoPick(id, el) {
        const src = el?.dataset?.src || 'free';
        const title = el?.dataset?.title || '';
        const tid = el?.dataset?.tid || '';
        P.targetKey = id || '';
        if (src === 'task') {
          P.todoId = tid;
          P.todoTitle = title;
          P.source = 'task';
          UI.pomoSrc = 'task';
        } else if (src === 'countdown') {
          P.todoId = '';
          P.todoTitle = title;
          P.source = 'countdown';
          UI.pomoSrc = 'countdown';
        } else {
          P.todoId = '';
          P.todoTitle = '';
          P.source = 'free';
          UI.pomoSrc = 'free';
        }
        savePomo();
        renderSidebarPomo();
        showToast(title ? `已指定專注目標：${title}` : '已切換為自由專注');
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
