/* Focus Island — View: Projects & 14-Day Gantt Timeline */
(() => {
  const FI = window.FI;
  const {
    $, WD, todayStr, parseDate, addDays, fmtSlashDate, esc, ic, uid,
    DB, saveDB, showToast, closeModal, render
  } = FI;

  function renderProjects() {
    const today = todayStr();
    const windowDays = 14;
    const baseOffset = -5;
    const todayPct = ((0 - baseOffset) / windowDays) * 100;
    const projects = Array.isArray(DB.projects) ? DB.projects : [];
    const totalTasks = projects.reduce((s, p) => s + (p.tasks?.length || 0), 0);
    const doneTasks = projects.reduce((s, p) => s + (p.tasks || []).filter(x => x.done).length, 0);
    const overallPct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;

    const scaleDays = Array.from({ length: windowDays }, (_, i) => {
      const offset = baseOffset + i;
      const ds = addDays(today, offset);
      const dt = parseDate(ds);
      const dow = dt.getDay();
      const mon = dt.getMonth() + 1;
      const day = dt.getDate();
      return {
        offset,
        ds,
        wd: WD[dow],
        label: day === 1 ? `${mon}/1` : `${day}`,
        isToday: offset === 0,
        isWknd: dow === 0 || dow === 6
      };
    });
    const rangeStart = fmtSlashDate(scaleDays[0].ds).slice(5);
    const rangeEnd = fmtSlashDate(scaleDays[scaleDays.length - 1].ds).slice(5);

    const rowsHtml = projects.map(p => (p.tasks || []).map(t => {
      const durDays = Math.max(1, Number(t.dur) || 1);
      const startOffset = Number(t.startOffset) || 0;
      const left = Math.max(0, Math.min(92, ((startOffset - baseOffset) / windowDays) * 100));
      const width = Math.max(8, Math.min(100 - left, (durDays / windowDays) * 100));
      const startLabel = fmtSlashDate(addDays(today, startOffset)).slice(5);
      const endLabel = fmtSlashDate(addDays(today, startOffset + durDays - 1)).slice(5);
      const pidTid = `${esc(p.id)}|${esc(t.id)}`;
      const projColor = esc(p.color || 'var(--accent)');

      return `<div class="gantt-row${t.done ? ' is-done' : ''}" style="--c:${projColor}">
        <div class="gantt-task-cell">
          <button type="button" class="chk-btn${t.done ? ' done' : ''}" data-act="ptoggle" data-id="${pidTid}" aria-pressed="${t.done ? 'true' : 'false'}" aria-label="切換「${esc(t.name)}」完成狀態">${t.done ? ic('check', 'ic-sm') : ''}</button>
          <button type="button" class="gantt-task-btn" data-act="ptoggle" data-id="${pidTid}" title="點擊切換完成狀態">
            <span class="gantt-task-title ell${t.done ? ' done-txt' : ''}">${esc(t.name)}</span>
            <span class="gantt-task-proj ell"><i class="gantt-proj-dot"></i>${esc(p.name)}</span>
          </button>
        </div>
        <div class="gantt-status-cell">
          <span class="badge gantt-badge${t.done ? ' is-done' : ''}">${t.done ? '完成' : '進行中'}</span>
        </div>
        <div class="gantt-track">
          <div class="gantt-today-band" aria-hidden="true"></div>
          <div class="gantt-today" aria-hidden="true"></div>
          <button type="button" class="gantt-bar${t.done ? ' is-done' : ''}" data-act="ptoggle" data-id="${pidTid}" style="--left:${left.toFixed(3)}%;--width:${width.toFixed(3)}%" title="${esc(t.name)}（${esc(startLabel)} – ${esc(endLabel)}・${durDays} 天，點擊切換完成）">
            <span class="gantt-bar-txt ell">${esc(t.name)}</span>
          </button>
        </div>
      </div>`;
    }).join('')).join('');

    return `
      <div class="page-head">
        <div>
          <h1>專案與甘特時間軸</h1>
          <p>跨週排程總覽・已完成 ${doneTasks} / ${totalTasks} 個里程碑${totalTasks ? `（${overallPct}%）` : ''}</p>
        </div>
        <button type="button" class="btn-pri" data-act="modal" data-id="project">${ic('plus', 'ic-sm')}新增里程碑</button>
      </div>

      <div class="prj-summary-grid">
        ${projects.map(p => {
          const list = p.tasks || [];
          const d = list.filter(x => x.done).length;
          const pct = list.length ? Math.round((d / list.length) * 100) : 0;
          const isComplete = list.length > 0 && d === list.length;
          const remain = Math.max(0, list.length - d);
          const projColor = esc(p.color || 'var(--accent)');
          return `<section class="card prj-card${isComplete ? ' is-complete' : ''}" style="--c:${projColor}">
            <div class="prj-card-head">
              <span class="prj-dot" aria-hidden="true"></span>
              <h3 class="prj-name ell">${esc(p.name)}</h3>
              <span class="sp"></span>
              <b class="prj-pct num">${pct}%</b>
            </div>
            <div class="bar prj-bar"><i style="--w:${pct}%"></i></div>
            <div class="prj-card-foot">
              <span class="num">${d} / ${list.length} 階段完成</span>
              <span class="prj-card-state${isComplete ? ' is-done' : ''}">${isComplete ? '全部完成' : `尚餘 ${remain} 項`}</span>
            </div>
          </section>`;
        }).join('')}
      </div>

      <section class="card gantt-wrap">
        <div class="card-head gantt-card-head">
          <div class="gantt-title-group">
            <h2>${ic('projects', 'ic-sm')}14 天甘特時間軸</h2>
            <span class="gantt-range-pill num">${rangeStart} – ${rangeEnd}</span>
            <span class="gantt-today-legend"><i class="gantt-today-dot"></i>紅線為今日</span>
          </div>
          <span class="xs dim">點擊任務或時間條切換完成狀態</span>
        </div>
        <div class="gantt-scroll">
          <div class="gantt-table" style="--today:${todayPct.toFixed(4)}%">
            <div class="gantt-head">
              <div>專案 / 里程碑</div>
              <div>狀態</div>
              <div class="gantt-scale">
                <div class="gantt-today-cap" aria-hidden="true"></div>
                ${scaleDays.map(d => `
                  <div class="gantt-day${d.isToday ? ' is-today' : ''}${d.isWknd ? ' is-wknd' : ''}" title="${esc(fmtSlashDate(d.ds))}（週${d.wd}）${d.isToday ? '・今日' : ''}">
                    <span class="gantt-day-wd">${d.isToday ? '今' : d.wd}</span>
                    <span class="gantt-day-num num">${d.label}</span>
                  </div>
                `).join('')}
              </div>
            </div>
            <div class="gantt-body">
              ${rowsHtml || '<div class="gantt-empty">尚無專案里程碑，點擊右上角「新增里程碑」開始排程。</div>'}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function openProjectModal() {
    const bd = $('#modalBackdrop'), card = $('#modalCard');
    const projects = Array.isArray(DB.projects) ? DB.projects : [];
    card.innerHTML = `
      <h2>新增專案里程碑</h2>
      <form id="modalForm" data-mtype="project" class="grid">
        <label class="field">所屬專案<select name="pid">${projects.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label>
        <label class="field">里程碑名稱<input name="name" required placeholder="例如：完成記帳匯出 CSV" autocomplete="off"></label>
        <div class="grid g-2">
          <label class="field">開始（距今幾天）<input name="startOffset" type="number" min="-5" max="8" value="0"></label>
          <label class="field">持續天數<input name="dur" type="number" min="1" max="14" value="3"></label>
        </div>
        <div class="row prj-modal-foot">
          <span class="sp"></span>
          <button type="button" class="btn-sec" data-act="closeModal">取消</button>
          <button type="submit" class="btn-pri">加入時間軸</button>
        </div>
      </form>
    `;
    bd.hidden = false;
    card.querySelector('input')?.focus();
  }

  FI.registerView('projects', {
    render: renderProjects,
    modals: { project: openProjectModal },
    actions: {
      ptoggle(id) {
        const [pid, tid] = String(id || '').split('|');
        const p = (DB.projects || []).find(x => x.id === pid);
        const t = p?.tasks?.find(x => x.id === tid);
        if (t) { t.done = !t.done; saveDB(); render(); }
      }
    },
    onSubmit(e) {
      if (e.target.id === 'modalForm' && e.target.dataset.mtype === 'project') {
        e.preventDefault();
        const fd = new FormData(e.target);
        const name = String(fd.get('name') || '').trim();
        const p = (DB.projects || []).find(x => x.id === fd.get('pid'));
        if (p && name) {
          p.tasks.push({
            id: uid(),
            name,
            startOffset: parseInt(fd.get('startOffset'), 10) || 0,
            dur: Math.max(1, parseInt(fd.get('dur'), 10) || 3),
            done: false
          });
          saveDB();
          showToast('已加入甘特時間軸');
        }
        closeModal();
        render();
        return true;
      }
      return false;
    }
  });
})();
