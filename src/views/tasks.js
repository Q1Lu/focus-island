/* Focus Island — View: Notion Spreadsheet Tasks & Grouped List */
(() => {
  const FI = window.FI;
  const {
    $, invoke, todayStr, addDays, esc, ic, fmtSlashDate, parseSlashDate,
    fmtMsLeft, cdLevel, dateBoxHtml,
    G, UI, store,
    saveLocalTodos, getTaskTypeLists, createTaskTypeList, deleteLocalTaskList,
    getAllTasks, getTaskMeta, setTaskMeta, taskTypeColorClass,
    moveTaskToList, createTaskFromFields,
    askCustomOption, openOptionsManager, showToast, closeModal, render
  } = FI;

  const TASK_TYPE_COLORS = ['#a78bfa', '#fb923c', '#34d399', '#38bdf8', '#f472b6', '#facc15'];

  function renderTasks() {
    const t = todayStr();
    const tmr = addDays(t, 1);
    const w7 = addDays(t, 7);
    const lists = getTaskTypeLists();
    const listNameMap = new Map(lists.map(l => [l.id, l.title]));
    const all = getAllTasks().map(x => {
      const m = getTaskMeta(x.id);
      const status = x.done ? 'done' : (m.status === 'doing' ? 'doing' : 'todo');
      return {
        ...x,
        status,
        priority: m.priority || '',
        listTitle: x.listTitle || listNameMap.get(x.listId) || '',
        tag: m.tag || ''
      };
    });
    if (['today', 'week7', 'done'].includes(UI.taskList)) UI.taskList = 'all';

    const usedTags = [...new Set(all.map(x => x.tag).filter(Boolean))];
    const openAll = all.filter(x => !x.done);
    const lateAll = openAll.filter(x => x.due && x.due < t);
    const todayAll = openAll.filter(x => x.due === t);

    const listScoped = UI.taskList === 'all' ? all : all.filter(x => x.listId === UI.taskList);
    const openScoped = listScoped.filter(x => !x.done);
    const doneScoped = listScoped.filter(x => x.done);

    const cntAll = listScoped.length;
    const cntToday = openScoped.filter(x => x.due && x.due <= t).length;
    const cntWeek7 = openScoped.filter(x => x.due && x.due <= w7).length;
    const cntDone = doneScoped.length;
    const cntLate = openScoped.filter(x => x.due && x.due < t).length;

    let rows = listScoped;
    if (UI.taskLateOnly) {
      rows = openScoped.filter(x => x.due && x.due < t);
    } else if (UI.taskTime === 'today') {
      rows = openScoped.filter(x => x.due && x.due <= t);
    } else if (UI.taskTime === 'week7') {
      rows = openScoped.filter(x => x.due && x.due <= w7);
    } else if (UI.taskTime === 'done') {
      rows = doneScoped;
    }

    if (UI.taskPrio !== 'all') rows = rows.filter(x => x.priority === UI.taskPrio);

    const prioRank = { high: 0, med: 1, low: 2, '': 3 };
    const statusRank = { doing: 0, todo: 1, done: 2 };
    rows = rows.slice().sort((a, b) => {
      if (UI.taskSort === 'status') {
        const d = statusRank[a.status] - statusRank[b.status];
        if (d) return d;
      } else if (UI.taskSort === 'prio') {
        const d = prioRank[a.priority] - prioRank[b.priority];
        if (d) return d;
      } else if (UI.taskSort === 'title') {
        return a.text.localeCompare(b.text, 'zh-Hant');
      }
      if (a.done !== b.done) return a.done ? 1 : -1;
      const ad = a.due || '9999-99-99', bd = b.due || '9999-99-99';
      if (ad !== bd) return ad.localeCompare(bd);
      return prioRank[a.priority] - prioRank[b.priority];
    });

    const prioLabel = { high: '高', med: '中', low: '低', '': '' };
    const defaultNewListId = UI.taskList !== 'all' ? UI.taskList : (G.connected ? G.defaultListId : (lists[0]?.id || ''));

    const tableHtml = `
      <datalist id="ntTagDatalist">
        ${usedTags.map(tg => `<option value="${esc(tg)}"></option>`).join('')}
      </datalist>
      <div class="nt-sheet-wrap">
        <div class="nt-sheet-scroll">
          <table class="nt-sheet">
            <colgroup>
              <col class="nt-col-status">
              <col class="nt-col-title">
              <col class="nt-col-due">
              <col class="nt-col-prio">
              <col class="nt-col-type">
              <col class="nt-col-tag">
              <col class="nt-col-notes">
            </colgroup>
            <thead>
              <tr>
                <th>狀態</th>
                <th>任務名稱</th>
                <th>到期日</th>
                <th>優先順序</th>
                <th>任務類型</th>
                <th>選取</th>
                <th>說明</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(x => {
                const cdHtml = !x.done && x.dl
                  ? `<span class="tk-cdn ${cdLevel(x.dl - Date.now())}" data-dl="${x.dl}">${fmtMsLeft(x.dl - Date.now())}</span>`
                  : '';
                const lid = esc(x.listId || '');
                const tid = esc(x.id);
                const hasListOpt = !!(x.listId && lists.some(l => l.id === x.listId));
                return `
                  <tr class="${x.done ? 'is-done' : ''}" data-tkrow="${tid}">
                    <td>
                      <select class="nt-st-sel ${x.status}" data-tkfield="status" data-id="${tid}" data-lid="${lid}">
                        <option value="todo" ${x.status === 'todo' ? 'selected' : ''}>● 未開始</option>
                        <option value="doing" ${x.status === 'doing' ? 'selected' : ''}>● 進行中</option>
                        <option value="done" ${x.status === 'done' ? 'selected' : ''}>● 已完成</option>
                      </select>
                    </td>
                    <td>
                      <div class="nt-title-wrap">
                        <input class="nt-cell-in nt-title-in" value="${esc(x.text)}" data-tkfield="title" data-id="${tid}" data-lid="${lid}" placeholder="任務名稱…">
                        <span class="nt-row-acts">
                          ${!x.done ? `<button type="button" class="nt-ic-btn" data-act="focusTask" data-id="${esc(x.text)}" title="用番茄鐘專注">${ic('clock', 'ic-sm')}</button>` : ''}
                          <button type="button" class="nt-ic-btn del" data-act="delTask" data-id="${tid}" data-lid="${lid}" title="刪除任務">${ic('trash', 'ic-sm')}</button>
                        </span>
                      </div>
                    </td>
                    <td>
                      <div class="nt-due-cell">
                        ${dateBoxHtml({ value: x.due, ghost: true, placeholder: 'YYYY/MM/DD', attrs: `data-tkfield="due" data-id="${tid}" data-lid="${lid}"` })}
                        ${cdHtml}
                      </div>
                    </td>
                    <td>
                      <select class="nt-pill-sel nt-prio-sel ${x.priority ? 'p-' + x.priority : ''}" data-tkfield="priority" data-id="${tid}" data-lid="${lid}">
                        <option value="" ${!x.priority ? 'selected' : ''}>—</option>
                        <option value="high" ${x.priority === 'high' ? 'selected' : ''}>高</option>
                        <option value="med" ${x.priority === 'med' ? 'selected' : ''}>中</option>
                        <option value="low" ${x.priority === 'low' ? 'selected' : ''}>低</option>
                      </select>
                    </td>
                    <td>
                      <select class="nt-pill-sel nt-type-sel ${taskTypeColorClass(x.listId || x.listTitle)}" data-tkfield="listId" data-id="${tid}" data-lid="${lid}">
                        ${!hasListOpt ? `<option value="${lid}" selected>${esc(x.listTitle || '—')}</option>` : ''}
                        ${lists.map(l => `<option value="${esc(l.id)}" ${x.listId === l.id ? 'selected' : ''}>${esc(l.title)}</option>`).join('')}
                        <option value="__new__">＋ 自訂類型…</option>
                      </select>
                    </td>
                    <td>
                      <input class="nt-tag-in${x.tag ? ' has-val' : ''}" list="ntTagDatalist" value="${esc(x.tag)}" data-tkfield="tag" data-id="${tid}" data-lid="${lid}" placeholder="選填標籤…">
                    </td>
                    <td>
                      <input class="nt-cell-in" value="${esc(x.notes || '')}" data-tkfield="notes" data-id="${tid}" data-lid="${lid}" placeholder="選填說明…">
                    </td>
                  </tr>
                `;
              }).join('') || `<tr><td colspan="7" class="nt-empty-cell">目前沒有符合篩選條件的任務，直接在下方列輸入即可新增</td></tr>`}

              <tr class="nt-add-row" id="ntInlineAddRow">
                <td>
                  <select id="ntNewStatus" class="nt-st-sel todo">
                    <option value="todo">● 未開始</option>
                    <option value="doing">● 進行中</option>
                  </select>
                </td>
                <td>
                  <div class="nt-title-wrap">
                    <input id="ntNewTitle" class="nt-cell-in" placeholder="＋ 全新任務（Enter 新增）" autocomplete="off">
                    <button type="button" class="nt-ic-btn nt-add-btn" data-act="tkAddInline" title="新增任務">${ic('plus', 'ic-sm')}</button>
                  </div>
                </td>
                <td>${dateBoxHtml({ id: 'ntNewDue', value: UI.taskTime === 'today' ? t : '', ghost: true, placeholder: 'YYYY/MM/DD' })}</td>
                <td>
                  <select id="ntNewPrio" class="nt-pill-sel nt-prio-sel">
                    <option value="">—</option>
                    <option value="high">高</option>
                    <option value="med">中</option>
                    <option value="low">低</option>
                  </select>
                </td>
                <td>
                  <select id="ntNewList" class="nt-pill-sel nt-type-sel ${taskTypeColorClass(defaultNewListId)}" data-customopt="taskList">
                    ${lists.map(l => `<option value="${esc(l.id)}" ${defaultNewListId === l.id ? 'selected' : ''}>${esc(l.title)}</option>`).join('')}
                    <option value="__new__">＋ 自訂類型…</option>
                  </select>
                </td>
                <td><input id="ntNewTag" class="nt-tag-in" list="ntTagDatalist" placeholder="選填…"></td>
                <td><input id="ntNewNotes" class="nt-cell-in" placeholder="選填說明…"></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    const groups = [
      { key: 'late', label: '已逾期', items: rows.filter(x => !x.done && x.due && x.due < t) },
      { key: 'today', label: '今天', items: rows.filter(x => !x.done && x.due === t) },
      { key: 'tmr', label: '明天', items: rows.filter(x => !x.done && x.due === tmr) },
      { key: 'w7', label: '未來 7 天', items: rows.filter(x => !x.done && x.due && x.due > tmr && x.due <= w7) },
      { key: 'other', label: '稍後 / 無期限', items: rows.filter(x => !x.done && (!x.due || x.due > w7)) },
      { key: 'done', label: '已完成', items: rows.filter(x => x.done) }
    ].filter(g => g.items.length);

    const listHtml = `
      <div class="tk-grp-card">
        ${groups.map(g => `
          <div class="tk-grp-sec">
            <div class="tk-grp-head is-${g.key}">
              <span class="tk-grp-dot" aria-hidden="true"></span>
              <span>${g.label}</span>
              <span class="tk-grp-cnt num">${g.items.length}</span>
            </div>
            ${g.items.map(x => {
              const cdHtml = !x.done && x.dl
                ? `<span class="tk-cdn ${cdLevel(x.dl - Date.now())}" data-dl="${x.dl}">${fmtMsLeft(x.dl - Date.now())}</span>`
                : '';
              const typeCls = taskTypeColorClass(x.listId || x.listTitle);
              const metaPills = [
                x.status === 'doing' ? '<span class="tk-meta-pill st-doing">● 進行中</span>' : '',
                x.listTitle ? `<span class="tk-meta-pill ${typeCls}">${esc(x.listTitle)}</span>` : '',
                x.priority ? `<span class="tk-meta-pill p-${x.priority}">優先：${prioLabel[x.priority]}</span>` : '',
                x.tag ? `<span class="tk-meta-pill is-tag">${esc(x.tag)}</span>` : '',
                x.notes ? `<span class="tk-meta-note ell">${esc(x.notes)}</span>` : ''
              ].filter(Boolean).join('');
              return `
                <div class="tk-grp-row${x.done ? ' is-done' : ''}">
                  <button type="button" class="tt-sq-chk${x.done ? ' done' : ''}" data-act="todo" data-id="${esc(x.id)}" data-lid="${esc(x.listId || '')}" title="${x.done ? '取消完成' : '完成'}">${x.done ? ic('check', 'ic-sm') : ''}</button>
                  <div class="tk-grp-main sp">
                    <div class="tk-grp-title ell${x.done ? ' done-txt' : ''}">${esc(x.text)}</div>
                    ${metaPills ? `<div class="tk-meta-row">${metaPills}</div>` : ''}
                  </div>
                  <div class="tk-grp-right">
                    ${cdHtml}
                    ${x.due ? `<span class="tk-grp-due xs num ${!x.done && x.due < t ? 'bad' : 'dim'}">${esc(fmtSlashDate(x.due))}</span>` : ''}
                    ${!x.done ? `<button type="button" class="btn-sec xs" data-act="focusTask" data-id="${esc(x.text)}" title="用番茄鐘專注">${ic('clock', 'ic-sm')}</button>` : ''}
                    <button type="button" class="nt-ic-btn del tk-grp-del" data-act="delTask" data-id="${esc(x.id)}" data-lid="${esc(x.listId || '')}" title="刪除任務">${ic('trash', 'ic-sm')}</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `).join('') || '<div class="tk-empty-box">目前沒有符合條件的待辦任務</div>'}
      </div>
    `;

    return `
      <div class="tk-page">
        <div class="page-head">
          <div>
            <h1>待辦清單</h1>
            <p>${lateAll.length ? `已逾期 ${lateAll.length} 項、` : ''}今日到期 ${todayAll.length} 項・共 ${openAll.length} 項進行中${G.connected ? '（已同步 Google Tasks 清單）' : ''}</p>
          </div>
          <div class="row">
            <button type="button" class="btn-sec" data-act="manageTaskOpts">✎ 管理類型</button>
            <button type="button" class="btn-sec" data-act="modal" data-id="tasklist">${ic('plus', 'ic-sm')}新增類型</button>
            <button type="button" class="btn-pri" data-act="modal" data-id="task">${ic('plus', 'ic-sm')}新增任務</button>
          </div>
        </div>

        <div class="u-sheet-card">
          <div class="u-sheet-bar tk-top-bar">
            <div class="tk-view-seg" role="tablist" aria-label="檢視模式">
              <button type="button" class="${UI.taskView === 'table' ? 'on' : ''}" data-act="taskView" data-id="table">表格</button>
              <button type="button" class="${UI.taskView === 'list' ? 'on' : ''}" data-act="taskView" data-id="list">清單</button>
            </div>

            <span class="u-bar-sep" aria-hidden="true"></span>

            <div class="tk-pill-bar">
              <button type="button" class="u-pill${!UI.taskLateOnly && UI.taskTime === 'all' ? ' on' : ''}" data-act="taskTime" data-id="all">全部 <span class="num">${cntAll}</span></button>
              <button type="button" class="u-pill${!UI.taskLateOnly && UI.taskTime === 'today' ? ' on' : ''}" data-act="taskTime" data-id="today">今天 <span class="num">${cntToday}</span></button>
              <button type="button" class="u-pill${!UI.taskLateOnly && UI.taskTime === 'week7' ? ' on' : ''}" data-act="taskTime" data-id="week7">未來 7 天 <span class="num">${cntWeek7}</span></button>
              <button type="button" class="u-pill${!UI.taskLateOnly && UI.taskTime === 'done' ? ' on' : ''}" data-act="taskTime" data-id="done">已完成 <span class="num">${cntDone}</span></button>
            </div>

            <span class="u-bar-sep" aria-hidden="true"></span>

            <select class="u-pill-sel${UI.taskList !== 'all' ? ' is-active' : ''}" data-tkfilter="list" title="篩選任務類型（Google Tasks 清單）">
              <option value="all" ${UI.taskList === 'all' ? 'selected' : ''}>全部類型 (${lists.length})</option>
              ${lists.map(l => `<option value="${esc(l.id)}" ${UI.taskList === l.id ? 'selected' : ''}>${esc(l.title)}</option>`).join('')}
              <option value="__new__">＋ 自訂類型…</option>
            </select>

            <select class="u-pill-sel${UI.taskPrio !== 'all' ? ' is-active' : ''}" data-tkfilter="prio" title="篩選優先順序">
              <option value="all" ${UI.taskPrio === 'all' ? 'selected' : ''}>全部優先</option>
              <option value="high" ${UI.taskPrio === 'high' ? 'selected' : ''}>優先：高</option>
              <option value="med" ${UI.taskPrio === 'med' ? 'selected' : ''}>優先：中</option>
              <option value="low" ${UI.taskPrio === 'low' ? 'selected' : ''}>優先：低</option>
            </select>

            <select class="u-pill-sel" data-tkfilter="sort" title="排序方式">
              <option value="due" ${UI.taskSort === 'due' ? 'selected' : ''}>依到期日</option>
              <option value="status" ${UI.taskSort === 'status' ? 'selected' : ''}>依狀態</option>
              <option value="prio" ${UI.taskSort === 'prio' ? 'selected' : ''}>依優先順序</option>
              <option value="title" ${UI.taskSort === 'title' ? 'selected' : ''}>依名稱</option>
            </select>

            <button type="button" class="u-pill tk-late-btn${UI.taskLateOnly ? ' on' : ''}${cntLate ? ' has-late' : ''}" data-act="taskLate">${cntLate ? '<span class="tk-late-dot" aria-hidden="true"></span>' : ''}僅看逾期${cntLate ? ` <span class="num">(${cntLate})</span>` : ''}</button>
          </div>

          ${UI.taskView === 'list' ? listHtml : tableHtml}
        </div>
      </div>
    `;
  }

  function openTaskModal() {
    const bd = $('#modalBackdrop'), card = $('#modalCard');
    const lists = getTaskTypeLists();
    const defLid = UI.taskList !== 'all' ? UI.taskList : (G.connected ? G.defaultListId : (lists[0]?.id || ''));
    card.innerHTML = `
      <h2>新增待辦任務</h2>
      <form id="modalForm" data-mtype="task" class="grid">
        <label class="field">任務名稱<input name="title" required placeholder="例如：工作紀錄 / 準備面試"></label>
        <div class="grid g-2">
          <label class="field">狀態<select name="status"><option value="todo">● 未開始</option><option value="doing">● 進行中</option></select></label>
          <label class="field">到期日（可留空）${dateBoxHtml({ name: 'due', value: UI.taskTime === 'today' ? todayStr() : '' })}</label>
        </div>
        <div class="grid g-2">
          <label class="field">優先順序（選填）<select name="priority"><option value="">—</option><option value="high">高</option><option value="med">中</option><option value="low">低</option></select></label>
          <label class="field">任務類型（清單）<select name="listId" data-customopt="taskList">${lists.map(l => `<option value="${esc(l.id)}" ${defLid === l.id ? 'selected' : ''}>${esc(l.title)}</option>`).join('')}<option value="__new__">＋ 自訂類型…</option></select></label>
        </div>
        <label class="field">選取標籤（選填）<input name="tag" placeholder="例如：雜事 / 學業 / 師訓"></label>
        <label class="field">說明（選填）<input name="notes" placeholder="補充細節或 [HH:MM] 時間標記…"></label>
        <div class="row tk-modal-foot"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">建立任務</button></div>
      </form>
    `;
    bd.hidden = false;
    card.querySelector('input')?.focus();
  }

  function openTaskListModal() {
    const bd = $('#modalBackdrop'), card = $('#modalCard');
    card.innerHTML = `
      <h2>新增任務類型（Google Tasks 清單）</h2>
      <form id="modalForm" data-mtype="tasklist" class="grid">
        <label class="field">類型 / 清單名稱<input name="title" required placeholder="例如：雜事 / 學習 / 想做的事"></label>
        <div class="xs dim">${G.connected ? '將同步建立為你的 Google Tasks 清單並顯示在任務類型欄' : '將於本機建立新的任務類型清單'}</div>
        <div class="row tk-modal-foot"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">建立類型</button></div>
      </form>
    `;
    bd.hidden = false;
    card.querySelector('input')?.focus();
  }

  async function addInlineTaskRow() {
    const titleEl = $('#ntNewTitle');
    const title = titleEl?.value.trim();
    if (!title) { titleEl?.focus(); return; }
    const ok = await createTaskFromFields({
      title,
      status: $('#ntNewStatus')?.value || 'todo',
      due: $('#ntNewDue')?.value || '',
      priority: $('#ntNewPrio')?.value || '',
      listId: $('#ntNewList')?.value || '',
      tag: $('#ntNewTag')?.value || '',
      notes: $('#ntNewNotes')?.value || ''
    });
    if (ok) $('#ntNewTitle')?.focus();
  }

  FI.registerView('tasks', {
    render: renderTasks,
    modals: {
      task: openTaskModal,
      tasklist: openTaskListModal
    },
    actions: {
      taskView(id) { UI.taskView = id || 'table'; render(); },
      taskTime(id) { UI.taskTime = id || 'all'; UI.taskLateOnly = false; render(); },
      taskLate() { UI.taskLateOnly = !UI.taskLateOnly; render(); },
      taskList(id) { UI.taskList = id; UI.taskSel = ''; render(); },
      taskSel(id) { UI.taskSel = id; render(); },
      toggleTaskDone() { UI.taskDoneOpen = !UI.taskDoneOpen; render(); },
      async tkAddInline() { await addInlineTaskRow(); },
      manageTaskOpts() {
        openOptionsManager({
          title: '管理任務類型',
          subtitle: G.connected
            ? '目前已同步 Google Tasks 雲端清單（可於此新增；刪除雲端清單請於 Google Tasks 操作）'
            : '點擊標籤旁的 ✕ 可刪除本機任務類型，原任務將自動移至其他類型',
          sections: [
            {
              label: G.connected ? 'Google Tasks 類型清單' : '任務類型清單',
              placeholder: '輸入新任務類型名稱…',
              getItems: () => {
                const curTasks = getAllTasks();
                return getTaskTypeLists().map((l, idx) => ({
                  value: l.id,
                  label: l.title,
                  color: TASK_TYPE_COLORS[idx % TASK_TYPE_COLORS.length],
                  locked: G.connected,
                  lockTip: 'Google Tasks 雲端清單請至 Google Tasks 刪除',
                  count: curTasks.filter(t => t.listId === l.id).length
                }));
              },
              onAdd: async name => {
                try {
                  const created = await createTaskTypeList(name);
                  if (created) showToast(`已新增任務類型「${created.title}」`);
                } catch (err) {
                  showToast('建立失敗：' + err);
                  return false;
                }
              },
              onDelete: id => deleteLocalTaskList(id)
            }
          ]
        });
      },
      delTask(id, el) {
        const lid = el.dataset.lid || '';
        if (G.connected) {
          const t = G.tasks.find(x => x.id === id);
          if (t) {
            G.tasks = G.tasks.filter(x => x.id !== id);
            render();
            invoke('google_delete_task', { listId: lid || t.list_id, taskId: t.id })
              .then(() => showToast('已刪除任務'))
              .catch(err => { G.tasks.unshift(t); showToast('刪除失敗：' + err); render(); });
          }
        } else {
          store.localTodos = store.localTodos.filter(x => x.id !== id);
          saveLocalTodos();
          showToast('已刪除任務');
          render();
        }
      },
      todo(id, el) {
        const lid = el.dataset.lid || '';
        if (G.connected) {
          const t = G.tasks.find(x => x.id === id);
          if (t) {
            t.done = !t.done;
            setTaskMeta(t.id, { status: t.done ? 'done' : 'todo' });
            render();
            invoke('google_toggle_task', { listId: lid || t.list_id, taskId: t.id, done: t.done })
              .catch(() => { t.done = !t.done; render(); });
          }
        } else {
          const t = store.localTodos.find(x => x.id === id);
          if (t) {
            t.done = !t.done;
            setTaskMeta(t.id, { status: t.done ? 'done' : 'todo' });
            saveLocalTodos();
            render();
          }
        }
      }
    },
    onInput(e) {
      if (e.target.id === 'ntNewTag') {
        e.target.classList.toggle('has-val', !!e.target.value.trim());
        return true;
      }
      return false;
    },
    onChange(e) {
      if (e.target.id === 'ntNewStatus') {
        e.target.className = 'nt-st-sel ' + (e.target.value || 'todo');
        return true;
      }
      if (e.target.id === 'ntNewPrio') {
        const v = e.target.value;
        e.target.className = 'nt-pill-sel nt-prio-sel' + (v ? ' p-' + v : '');
        return true;
      }
      if (e.target.id === 'ntNewList') {
        const v = e.target.value;
        e.target.className = 'nt-pill-sel nt-type-sel ' + taskTypeColorClass(v);
        return true;
      }
      if (e.target.id === 'ntNewTag') {
        e.target.classList.toggle('has-val', !!e.target.value.trim());
        return true;
      }

      if (e.target.dataset.tkfilter) {
        const f = e.target.dataset.tkfilter;
        const v = e.target.value;
        if (f === 'list') {
          if (v === '__new__') {
            e.target.value = UI.taskList || 'all';
            askCustomOption({
              title: '自訂任務類型（新增清單）',
              placeholder: '例如：雜事 / 學習 / 想做的事',
              hint: G.connected ? '將同步建立至你的 Google Tasks 清單' : '將於本機建立新的任務類型',
              onSave: async name => {
                try {
                  const created = await createTaskTypeList(name);
                  if (created) {
                    UI.taskList = created.id;
                    showToast(`已建立任務類型「${created.title}」`);
                    render();
                  }
                } catch (err) {
                  showToast('建立失敗：' + err);
                }
              }
            });
            return true;
          }
          UI.taskList = v;
        } else if (f === 'prio') UI.taskPrio = v;
        else if (f === 'sort') UI.taskSort = v;
        render();
        return true;
      }

      if (e.target.dataset.tkfield) {
        const field = e.target.dataset.tkfield;
        const tid = e.target.dataset.id;
        const lid = e.target.dataset.lid || '';
        const val = e.target.value;

        if (field === 'status') {
          const isDone = val === 'done';
          setTaskMeta(tid, { status: val });
          if (G.connected) {
            const t = G.tasks.find(x => x.id === tid);
            if (t && t.done !== isDone) {
              t.done = isDone;
              invoke('google_toggle_task', { listId: lid || t.list_id, taskId: t.id, done: isDone }).catch(() => {});
            }
          } else {
            const t = store.localTodos.find(x => x.id === tid);
            if (t && t.done !== isDone) { t.done = isDone; saveLocalTodos(); }
          }
          render();
          return true;
        }

        if (field === 'priority') {
          setTaskMeta(tid, { priority: val });
          render();
          return true;
        }

        if (field === 'listId') {
          if (val === '__new__') {
            e.target.value = lid;
            askCustomOption({
              title: '自訂任務類型（新增清單）',
              placeholder: '例如：雜事 / 學習 / 想做的事',
              hint: G.connected ? '將同步建立為 Google Tasks 清單並移動此任務' : '將建立新類型並移動此任務',
              onSave: async name => {
                try {
                  const created = await createTaskTypeList(name);
                  if (created) await moveTaskToList(tid, lid, created.id);
                } catch (err) {
                  showToast('建立失敗：' + err);
                }
              }
            });
            return true;
          }
          if (val && val !== lid) moveTaskToList(tid, lid, val);
          return true;
        }

        if (field === 'tag') {
          setTaskMeta(tid, { tag: val.trim() });
          e.target.classList.toggle('has-val', !!val.trim());
          return true;
        }

        if (field === 'title') {
          const clean = val.trim();
          if (!clean) return true;
          if (G.connected) {
            const t = G.tasks.find(x => x.id === tid);
            if (t) {
              t.title = clean;
              invoke('google_update_task', { listId: lid || t.list_id, taskId: tid, title: clean })
                .catch(err => showToast('更新標題失敗：' + err));
            }
          } else {
            const t = store.localTodos.find(x => x.id === tid);
            if (t) { t.text = clean; saveLocalTodos(); }
          }
          return true;
        }

        if (field === 'due') {
          const trimmed = val.trim();
          const parsed = trimmed ? parseSlashDate(trimmed) : '';
          if (trimmed && !parsed) {
            showToast('日期格式請輸入 YYYY/MM/DD（例如 2026/05/09）');
            return true;
          }
          e.target.value = fmtSlashDate(parsed);
          const nat = e.target.closest('.fi-date-box')?.querySelector('.fi-date-native');
          if (nat) nat.value = parsed;
          if (G.connected) {
            const t = G.tasks.find(x => x.id === tid);
            if (t) {
              t.due = parsed;
              invoke('google_update_task', {
                listId: lid || t.list_id,
                taskId: tid,
                dueDate: parsed || null,
                clearDue: !parsed
              }).catch(err => showToast('更新到期日失敗：' + err));
            }
          } else {
            const t = store.localTodos.find(x => x.id === tid);
            if (t) { t.due = parsed; saveLocalTodos(); }
          }
          render();
          return true;
        }

        if (field === 'notes') {
          if (G.connected) {
            const t = G.tasks.find(x => x.id === tid);
            if (t) {
              t.notes = val;
              invoke('google_update_task_notes', { listId: lid || t.list_id, taskId: tid, notes: val })
                .catch(err => showToast('更新說明失敗：' + err));
            }
          } else {
            const t = store.localTodos.find(x => x.id === tid);
            if (t) { t.notes = val; saveLocalTodos(); }
          }
          return true;
        }
      }
      return false;
    },
    onKeydown(e) {
      if (e.key === 'Enter' && !e.isComposing && e.target.closest('#ntInlineAddRow')) {
        e.preventDefault();
        addInlineTaskRow();
        return true;
      }
      return false;
    },
    async onSubmit(e) {
      if (e.target.id === 'modalForm' && e.target.dataset.mtype === 'tasklist') {
        e.preventDefault();
        const fd = new FormData(e.target);
        const title = String(fd.get('title') || '').trim();
        if (title) {
          try {
            const created = await createTaskTypeList(title);
            if (created) {
              UI.taskList = created.id;
              showToast(`已建立任務類型「${created.title}」`);
            }
          } catch (err) {
            showToast('建立類型失敗：' + err);
          }
        }
        closeModal();
        render();
        return true;
      }
      if (e.target.id === 'modalForm' && e.target.dataset.mtype === 'task') {
        e.preventDefault();
        const fd = new FormData(e.target);
        await createTaskFromFields({
          title: fd.get('title'),
          status: String(fd.get('status') || 'todo'),
          due: String(fd.get('due') || ''),
          priority: String(fd.get('priority') || ''),
          tag: String(fd.get('tag') || ''),
          notes: String(fd.get('notes') || ''),
          listId: String(fd.get('listId') || '')
        });
        closeModal();
        render();
        return true;
      }
      return false;
    }
  });
})();
