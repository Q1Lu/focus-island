/* Focus Island — View: Finance Spreadsheet & Auto Multi-Chart Dashboard */
(() => {
  const FI = window.FI;
  const {
    $, pad, todayStr, parseDate, daysInMonth, ymd, esc, ic, uid,
    fmtSlashDate, parseSlashDate, moneyFmt, dateBoxHtml,
    DB, UI, store, saveDB,
    getMoneyTypes, findMoneyType, getMoneyPays, safeToSpendInfo,
    addCustomMoneyType, deleteCustomMoneyType,
    addCustomMoneyCat, deleteCustomMoneyCat,
    addCustomMoneyPay, deleteCustomMoneyPay,
    askCustomOption, openOptionsManager, showToast, closeModal, render
  } = FI;

  /* ---------- Spreadsheet Add-Row Draft Preservation ---------- */
  const sheetDraft = {
    date: '',
    type: '',
    note: '',
    cat: '',
    pay: '',
    amt: '',
    memo: ''
  };
  let skipDraftCapture = false;
  let searchComposing = false;

  const defaultCat = () => Object.keys(DB.budgets)[0] || '其他';
  const defaultPay = () => getMoneyPays()[0] || '現金';
  const defaultType = () => getMoneyTypes()[0]?.id || 'expense';
  const isSpecialOpt = v => v === '__new__' || v === '__manage__';

  function captureSheetDraft() {
    const form = $('#sheetAddForm');
    if (!form) return;
    const valOf = sel => form.querySelector(sel)?.value ?? '';
    const dRaw = valOf('input[name="date"]');
    const dParsed = parseSlashDate(dRaw);
    if (dParsed) sheetDraft.date = dParsed;
    else if (!dRaw) sheetDraft.date = '';

    const tVal = valOf('select[name="type"]');
    if (tVal && !isSpecialOpt(tVal)) sheetDraft.type = tVal;
    const cVal = valOf('select[name="cat"]');
    if (cVal && !isSpecialOpt(cVal)) sheetDraft.cat = cVal;
    const pVal = valOf('select[name="pay"]');
    if (pVal && !isSpecialOpt(pVal)) sheetDraft.pay = pVal;

    sheetDraft.note = valOf('input[name="note"]');
    sheetDraft.amt = valOf('input[name="amt"]');
    sheetDraft.memo = valOf('input[name="memo"]');
  }

  function clearSheetDraft() {
    sheetDraft.date = '';
    sheetDraft.type = '';
    sheetDraft.note = '';
    sheetDraft.cat = '';
    sheetDraft.pay = '';
    sheetDraft.amt = '';
    sheetDraft.memo = '';
  }

  /* ---------- Option B: Tag-Chip Options Manager ---------- */
  function openMoneyOptionsManager() {
    captureSheetDraft();
    openOptionsManager({
      title: '管理記帳類型／分類／付款方式',
      subtitle: '點標籤膠囊旁的 ✕ 可移除自訂選項，既有收支紀錄將自動安全轉移不遺失',
      sections: [
        {
          label: '記帳類型',
          hint: '內建「支出／收入」為鎖定項目；刪除自訂類型時，既有紀錄將自動改為「支出」',
          placeholder: '輸入新類型（如：轉帳、投資、退款）…',
          getItems: () => getMoneyTypes().map(mt => ({
            value: mt.id,
            label: mt.label,
            color: mt.color || '#94a3b8',
            locked: mt.id === 'expense' || mt.id === 'income',
            lockTip: '內建收支類型不可刪除',
            count: DB.expenses.filter(x => (x.type || 'expense') === mt.id).length
          })),
          onAdd: name => {
            const clean = String(name || '').trim();
            if (!clean) return false;
            const dup = getMoneyTypes().find(t => t.label === clean || t.id === clean);
            if (dup) { showToast(`類型「${dup.label}」已存在`); return false; }
            const mt = addCustomMoneyType(clean);
            if (mt) showToast(`已新增類型「${mt.label}」`);
          },
          onDelete: id => deleteCustomMoneyType(id)
        },
        {
          label: '記帳分類',
          hint: '刪除分類時，既有紀錄將自動轉移至「其他」（至少須保留 1 個分類）',
          placeholder: '輸入新分類（如：寵物、醫療、健身）…',
          getItems: () => Object.entries(DB.budgets).map(([cat, cfg]) => ({
            value: cat,
            label: cat,
            color: cfg?.color || '#94a3b8',
            count: DB.expenses.filter(x => x.cat === cat).length
          })),
          onAdd: name => {
            const clean = String(name || '').trim();
            if (!clean) return false;
            if (DB.budgets[clean]) { showToast(`分類「${clean}」已存在`); return false; }
            const c = addCustomMoneyCat(clean);
            if (c) showToast(`已新增分類「${c}」`);
          },
          onDelete: cat => deleteCustomMoneyCat(cat)
        },
        {
          label: '付款方式',
          hint: '刪除付款方式時，既有紀錄將自動改為剩餘第一項（至少須保留 1 種）',
          placeholder: '輸入新付款方式（如：悠遊卡、街口支付）…',
          getItems: () => {
            const defP = defaultPay();
            return getMoneyPays().map(p => ({
              value: p,
              label: p,
              count: DB.expenses.filter(x => (x.pay || defP) === p).length
            }));
          },
          onAdd: name => {
            const clean = String(name || '').trim();
            if (!clean) return false;
            if (getMoneyPays().includes(clean)) { showToast(`付款方式「${clean}」已存在`); return false; }
            const p = addCustomMoneyPay(clean);
            if (p) showToast(`已新增付款方式「${p}」`);
          },
          onDelete: pay => deleteCustomMoneyPay(pay)
        }
      ]
    });
  }

  /* ---------- Inline Custom Option Prompt Helper for Expense Modal ---------- */
  const MODAL_OPT_META = {
    type: { title: '新增自訂記帳類型', placeholder: '例如：轉帳 / 投資 / 退款' },
    cat: { title: '新增自訂記帳分類', placeholder: '例如：寵物 / 醫療 / 健身' },
    pay: { title: '新增自訂付款方式', placeholder: '例如：悠遊卡 / 街口支付 / 金融卡' }
  };

  function showExpenseModalInlineAdd(kind) {
    const wrap = $('#moneyModalOptWrap');
    const titleEl = $('#moneyModalOptTitle');
    const inp = $('#moneyModalOptIn');
    const meta = MODAL_OPT_META[kind];
    if (!wrap || !titleEl || !inp || !meta) return;
    wrap.dataset.kind = kind;
    titleEl.textContent = meta.title;
    inp.placeholder = meta.placeholder;
    inp.value = '';
    wrap.hidden = false;
    inp.focus();
  }

  function hideExpenseModalInlineAdd() {
    const wrap = $('#moneyModalOptWrap');
    const inp = $('#moneyModalOptIn');
    if (wrap) { wrap.hidden = true; wrap.dataset.kind = ''; }
    if (inp) inp.value = '';
  }

  function applyExpenseModalInlineAdd() {
    const wrap = $('#moneyModalOptWrap');
    const inp = $('#moneyModalOptIn');
    const form = $('#modalForm');
    if (!wrap || !inp || !form) return;
    const kind = wrap.dataset.kind;
    const clean = String(inp.value || '').trim();
    if (!clean) { inp.focus(); return; }

    let newVal = '';
    let newLabel = '';
    if (kind === 'type') {
      const mt = addCustomMoneyType(clean);
      if (mt) { newVal = mt.id; newLabel = mt.label; showToast(`已新增類型「${mt.label}」`); }
    } else if (kind === 'cat') {
      const c = addCustomMoneyCat(clean);
      if (c) { newVal = c; newLabel = c; showToast(`已新增分類「${c}」`); }
    } else if (kind === 'pay') {
      const p = addCustomMoneyPay(clean);
      if (p) { newVal = p; newLabel = p; showToast(`已新增付款方式「${p}」`); }
    }

    if (newVal) {
      const sel = form.querySelector(`select[name="${kind}"]`);
      if (sel) {
        const exists = Array.from(sel.options).some(o => o.value === newVal);
        if (!exists) {
          const opt = document.createElement('option');
          opt.value = newVal;
          opt.textContent = newLabel;
          const newOpt = sel.querySelector('option[value="__new__"]');
          if (newOpt) sel.insertBefore(opt, newOpt);
          else sel.appendChild(opt);
        }
        sel.value = newVal;
        sel.dataset.prev = newVal;
      }
    }
    hideExpenseModalInlineAdd();
  }

  /* ---------- In-Place Savings Goal Slider Update (Smooth Drag) ---------- */
  function updateGoalSimDom() {
    const extraEl = $('#moneyGoalExtraVal');
    if (extraEl) extraEl.textContent = `+${moneyFmt(UI.goalExtra)}`;
    for (const g of DB.goals) {
      const etaEl = document.querySelector(`.money-goal-eta[data-goal-id="${g.id}"]`);
      if (!etaEl) continue;
      const left = Math.max(0, g.target - g.saved);
      const baseMo = Math.ceil(left / Math.max(1, g.perMonth));
      const fastMo = Math.ceil(left / Math.max(1, g.perMonth + UI.goalExtra));
      const savedMo = Math.max(0, baseMo - fastMo);
      etaEl.textContent = left === 0 ? '已達標' : (savedMo > 0 ? `提早 ${savedMo} 個月達標` : `約 ${baseMo} 個月達標`);
      etaEl.className = `money-goal-eta xs num ${left === 0 || savedMo > 0 ? 'good' : 'dim'}`;
    }
  }

  /* ---------- Main Render ---------- */
  function renderMoney() {
    if (!skipDraftCapture) captureSheetDraft();
    skipDraftCapture = false;

    const t = todayStr();
    const ym = UI.moneyMonth || t.slice(0, 7);
    const ymSlash = fmtSlashDate(ym);
    const cats = Object.keys(DB.budgets);
    if (UI.moneyCat && !DB.budgets[UI.moneyCat]) UI.moneyCat = '';
    const mTypes = getMoneyTypes();
    const mPays = getMoneyPays();
    const defCat = defaultCat();
    const defPay = defaultPay();
    const defType = defaultType();

    const monthRows = DB.expenses.filter(x => x.date.startsWith(ym));
    const expenseRows = monthRows.filter(x => (x.type || 'expense') !== 'income');
    const incomeRows = monthRows.filter(x => x.type === 'income');
    const monthOut = expenseRows.reduce((s, x) => s + x.amt, 0);
    const monthIn = incomeRows.reduce((s, x) => s + x.amt, 0);
    const net = monthIn - monthOut;
    const totalBudget = Object.values(DB.budgets).reduce((s, b) => s + (b?.limit || 0), 0);
    const budgetRem = totalBudget - monthOut;
    const budgetUsedPct = Math.round((monthOut / Math.max(1, totalBudget)) * 100);

    const headHtml = `
      <div class="page-head">
        <div>
          <h1>記帳與預算</h1>
          <p>在試算表直接輸入收支，系統自動彙整預算與 6 組視覺化分析圖表</p>
        </div>
        <div class="money-head-actions">
          <div class="seg">
            <button type="button" class="${UI.moneyTab === 'sheet' ? 'on' : ''}" data-act="moneyTab" data-id="sheet">記帳試算表</button>
            <button type="button" class="${UI.moneyTab === 'charts' ? 'on' : ''}" data-act="moneyTab" data-id="charts">圖表分析（6 組）</button>
          </div>
          <input type="month" id="moneyMonthPick" class="money-month-in" value="${esc(ym)}" aria-label="選擇記帳月份">
          <button type="button" class="btn-sec money-opt-btn" data-act="manageMoneyOpts" title="開啟標籤膠囊管理列，新增或刪除自訂類型、分類與付款方式">
            <span class="money-opt-ic" aria-hidden="true">✎</span>
            <span>管理類型／分類／付款</span>
          </button>
          <button type="button" class="btn-sec" data-act="modal" data-id="category">${ic('plus', 'ic-sm')}新增分類預算</button>
        </div>
      </div>
    `;

    if (UI.moneyTab === 'sheet') {
      const q = (UI.moneyQuery || '').trim().toLowerCase();
      const activeType = UI.moneyType || 'all';
      if (activeType !== 'all' && !mTypes.some(mt => mt.id === activeType)) UI.moneyType = 'all';
      const curType = UI.moneyType || 'all';
      const visibleRows = monthRows
        .filter(x => {
          const rowType = x.type || 'expense';
          if (curType !== 'all' && rowType !== curType) return false;
          const payStr = x.pay || defPay;
          const mtLabel = findMoneyType(rowType).label;
          return (!UI.moneyCat || x.cat === UI.moneyCat) &&
            (!q || `${x.note} ${x.cat} ${payStr} ${mtLabel} ${x.memo || ''}`.toLowerCase().includes(q));
        })
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date));

      const draftDate = sheetDraft.date || t;
      const draftType = mTypes.some(mt => mt.id === sheetDraft.type) ? sheetDraft.type : (curType !== 'all' ? curType : defType);
      const draftCat = cats.includes(sheetDraft.cat) ? sheetDraft.cat : defCat;
      const draftPay = mPays.includes(sheetDraft.pay) ? sheetDraft.pay : defPay;
      const hasFilter = !!(curType !== 'all' || UI.moneyCat || q);

      return `
        ${headHtml}
        <div class="sheet-summary">
          <div class="sheet-stat">
            <div class="sheet-stat-head">
              <span class="xs dim">本月支出</span>
              <span class="sheet-stat-dot is-out"></span>
            </div>
            <div class="v num">${moneyFmt(monthOut)}</div>
            <div class="sheet-stat-sub num">${expenseRows.length} 筆支出紀錄</div>
          </div>
          <div class="sheet-stat">
            <div class="sheet-stat-head">
              <span class="xs dim">本月收入</span>
              <span class="sheet-stat-dot is-in"></span>
            </div>
            <div class="v num good">${moneyFmt(monthIn)}</div>
            <div class="sheet-stat-sub num">${incomeRows.length} 筆收入紀錄</div>
          </div>
          <div class="sheet-stat">
            <div class="sheet-stat-head">
              <span class="xs dim">本月結餘</span>
              <span class="sheet-stat-dot ${net < 0 ? 'is-bad' : 'is-in'}"></span>
            </div>
            <div class="v num ${net < 0 ? 'bad' : 'good'}">${net < 0 ? '-' : ''}${moneyFmt(Math.abs(net))}</div>
            <div class="sheet-stat-sub num">${monthIn > 0 ? `儲蓄率 ${Math.round((net / monthIn) * 100)}%` : '尚未記錄本月收入'}</div>
          </div>
          <div class="sheet-stat">
            <div class="sheet-stat-head">
              <span class="xs dim">預算剩餘</span>
              <span class="sheet-stat-dot ${budgetRem < 0 ? 'is-bad' : 'is-info'}"></span>
            </div>
            <div class="v num ${budgetRem < 0 ? 'bad' : ''}">${budgetRem < 0 ? '-' : ''}${moneyFmt(Math.abs(budgetRem))}</div>
            <div class="sheet-stat-sub num">總預算 ${moneyFmt(totalBudget)}・已用 ${budgetUsedPct}%</div>
          </div>
        </div>

        <form id="sheetAddForm" class="u-sheet-card sheet-wrap">
          <div class="u-sheet-bar money-toolbar">
            <button type="button" class="u-pill${curType === 'all' ? ' on' : ''}" data-act="moneyType" data-id="all">全部 <span class="num">${monthRows.length}</span></button>
            ${mTypes.map(mt => {
              const cnt = monthRows.filter(x => (x.type || 'expense') === mt.id).length;
              return `<button type="button" class="u-pill${curType === mt.id ? ' on' : ''}" data-act="moneyType" data-id="${esc(mt.id)}">${esc(mt.label)} <span class="num">${cnt}</span></button>`;
            }).join('')}

            <span class="u-bar-sep" aria-hidden="true"></span>

            <select id="moneyCatFilter" class="u-pill-sel${UI.moneyCat ? ' is-active' : ''}" aria-label="依分類篩選">
              <option value="">全部分類 (${cats.length})</option>
              ${cats.map(c => `<option value="${esc(c)}" ${UI.moneyCat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              <option value="__new__">＋ 自訂分類…</option>
              <option value="__manage__">✎ 管理／刪除分類…</option>
            </select>

            <input id="moneySearchIn" class="u-bar-in money-search" value="${esc(UI.moneyQuery)}" placeholder="搜尋項目、分類、備註…">
            ${hasFilter ? `<button type="button" class="u-pill" data-act="clearMoneyFilter">清除篩選</button>` : ''}

            <span class="sp"></span>
            <button type="button" class="u-pill" data-act="exportMonthJson">匯出 ${esc(ym)}.json</button>
            <button type="button" class="u-pill on" data-act="moneyTab" data-id="charts">圖表分析 →</button>
          </div>

          <div class="u-sheet-scroll">
            <table class="sheet-table">
              <thead>
                <tr>
                  <th class="col-date">日期</th>
                  <th class="col-type">類型</th>
                  <th class="col-note">項目名稱</th>
                  <th class="col-cat">分類</th>
                  <th class="col-pay">付款方式</th>
                  <th class="col-amt">金額</th>
                  <th class="col-memo">備註</th>
                  <th class="col-act"></th>
                </tr>
              </thead>
              <tbody>
                ${visibleRows.map(x => {
                  const mtObj = findMoneyType(x.type || 'expense');
                  const isInc = mtObj.id === 'income';
                  const rowCat = DB.budgets[x.cat] ? x.cat : defCat;
                  const rowPay = mPays.includes(x.pay) ? x.pay : defPay;
                  return `<tr>
                    <td class="num xs dim sheet-date-cell">${esc(fmtSlashDate(x.date))}</td>
                    <td>
                      <select class="sheet-pill-sel${isInc ? ' is-acc' : ''}" data-edittype="${esc(x.id)}">
                        ${mTypes.map(mt => `<option value="${esc(mt.id)}" ${mtObj.id === mt.id ? 'selected' : ''}>${esc(mt.label)}</option>`).join('')}
                        <option value="__new__">＋ 自訂類型…</option>
                        <option value="__manage__">✎ 管理／刪除類型…</option>
                      </select>
                    </td>
                    <td class="sheet-note-cell">${esc(x.note)}</td>
                    <td>
                      <select class="sheet-pill-sel" data-editcat="${esc(x.id)}">
                        ${cats.map(c => `<option value="${esc(c)}" ${rowCat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
                        <option value="__new__">＋ 自訂分類…</option>
                        <option value="__manage__">✎ 管理／刪除分類…</option>
                      </select>
                    </td>
                    <td>
                      <select class="sheet-pill-sel is-dim" data-editpay="${esc(x.id)}">
                        ${mPays.map(p => `<option value="${esc(p)}" ${rowPay === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
                        <option value="__new__">＋ 自訂付款方式…</option>
                        <option value="__manage__">✎ 管理／刪除付款方式…</option>
                      </select>
                    </td>
                    <td class="num sheet-amt-cell${isInc ? ' is-inc' : ''}">${isInc ? '+' : '-'}${moneyFmt(x.amt)}</td>
                    <td class="xs dim ell sheet-memo-cell" title="${esc(x.memo || '')}">${esc(x.memo || '')}</td>
                    <td class="sheet-act-cell"><button type="button" class="sheet-del-btn" data-act="delExp" data-id="${esc(x.id)}" title="刪除這筆紀錄">${ic('trash', 'ic-sm')}</button></td>
                  </tr>`;
                }).join('') || `<tr><td colspan="8" class="sheet-empty">${hasFilter ? '沒有符合篩選條件的記帳紀錄' : '這個月還沒有記帳資料，直接在下方列輸入即可開始！'}</td></tr>`}

                <tr class="sheet-add-row">
                  <td>${dateBoxHtml({ name: 'date', value: draftDate, ghost: true, placeholder: 'YYYY/MM/DD' })}</td>
                  <td>
                    <select class="sheet-pill-sel${draftType === 'income' ? ' is-acc' : ''}" name="type" data-sheetopt="type" data-prev="${esc(draftType)}">
                      ${mTypes.map(mt => `<option value="${esc(mt.id)}" ${draftType === mt.id ? 'selected' : ''}>${esc(mt.label)}</option>`).join('')}
                      <option value="__new__">＋ 自訂類型…</option>
                      <option value="__manage__">✎ 管理／刪除類型…</option>
                    </select>
                  </td>
                  <td><input class="sheet-cell-in" name="note" value="${esc(sheetDraft.note)}" required placeholder="＋ 直接輸入項目名稱（Enter 新增）" autocomplete="off"></td>
                  <td>
                    <select class="sheet-pill-sel" name="cat" data-sheetopt="cat" data-prev="${esc(draftCat)}">
                      ${cats.map(c => `<option value="${esc(c)}" ${draftCat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
                      <option value="__new__">＋ 自訂分類…</option>
                      <option value="__manage__">✎ 管理／刪除分類…</option>
                    </select>
                  </td>
                  <td>
                    <select class="sheet-pill-sel is-dim" name="pay" data-sheetopt="pay" data-prev="${esc(draftPay)}">
                      ${mPays.map(p => `<option value="${esc(p)}" ${draftPay === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
                      <option value="__new__">＋ 自訂付款方式…</option>
                      <option value="__manage__">✎ 管理／刪除付款方式…</option>
                    </select>
                  </td>
                  <td><input class="sheet-cell-in sheet-amt-in num" name="amt" type="number" min="1" value="${esc(sheetDraft.amt)}" required placeholder="金額"></td>
                  <td><input class="sheet-cell-in" name="memo" value="${esc(sheetDraft.memo)}" placeholder="選填備註…"></td>
                  <td class="sheet-act-cell"><button type="submit" class="nt-ic-btn sheet-add-btn" title="新增記帳">${ic('plus', 'ic-sm')}</button></td>
                </tr>
              </tbody>
            </table>
          </div>
        </form>
      `;
    }

    // Tab 2: Auto-Generated Multi-Chart Dashboard (6 Visual Charts)
    const sf = safeToSpendInfo();
    const dim = daysInMonth(ym);
    const days = Array.from({ length: dim }, (_, i) => `${ym}-${pad(i + 1)}`);
    const dayExpense = d => DB.expenses.filter(x => x.date === d && (x.type || 'expense') !== 'income').reduce((s, x) => s + x.amt, 0);
    const maxDay = Math.max(1, ...days.map(dayExpense));
    const selDay = UI.moneyDay && UI.moneyDay.startsWith(ym) ? UI.moneyDay : (t.startsWith(ym) ? t : days[0]);

    const catEntries = Object.entries(DB.budgets).map(([cat, cfg]) => ({
      cat,
      color: cfg?.color || '#94a3b8',
      limit: cfg?.limit || 0,
      amt: expenseRows.filter(x => x.cat === cat).reduce((s, x) => s + x.amt, 0)
    }));
    const sortedCatSpent = catEntries.filter(x => x.amt > 0).sort((a, b) => b.amt - a.amt);
    const totalOutSafe = Math.max(1, monthOut);
    const C = 2 * Math.PI * 58;
    let acc = 0;
    const monthOutTxt = moneyFmt(monthOut);
    const donutSvg = `<svg class="donut-svg" viewBox="0 0 156 156" role="img" aria-label="${esc(ymSlash)} 分類支出甜甜圈圖">
      <circle class="donut-track" cx="78" cy="78" r="58"/>
      ${sortedCatSpent.map(x => {
        const len = (x.amt / totalOutSafe) * C;
        const dashOffset = -acc;
        acc += len;
        return len > 0.5 ? `<circle class="donut-seg" cx="78" cy="78" r="58" stroke="${esc(x.color)}" stroke-dasharray="${len} ${C}" stroke-dashoffset="${dashOffset}" transform="rotate(-90 78 78)"/>` : '';
      }).join('')}
      <text class="donut-sub" x="78" y="73" text-anchor="middle">${esc(ymSlash)} 支出</text>
      <text class="donut-val${monthOutTxt.length > 8 ? ' is-compact' : ''}" x="78" y="94" text-anchor="middle">${monthOutTxt}</text>
    </svg>`;

    const last6 = Array.from({ length: 6 }, (_, i) => {
      const dt = parseDate(ym + '-01');
      dt.setMonth(dt.getMonth() - (5 - i));
      const mKey = ymd(dt).slice(0, 7);
      const outV = DB.expenses.filter(x => x.date.startsWith(mKey) && (x.type || 'expense') !== 'income').reduce((s, x) => s + x.amt, 0);
      const inV = DB.expenses.filter(x => x.date.startsWith(mKey) && x.type === 'income').reduce((s, x) => s + x.amt, 0);
      return { mKey, label: `${+mKey.slice(5, 7)}月`, outV, inV };
    });
    const max6 = Math.max(1, ...last6.flatMap(x => [x.outV, x.inV]));

    const payStats = mPays.map(p => ({
      name: p,
      amt: expenseRows.filter(x => (x.pay || defPay) === p).reduce((s, x) => s + x.amt, 0)
    })).filter(x => x.amt > 0).sort((a, b) => b.amt - a.amt);

    const paidBills = DB.bills.filter(b => b.paid).length;
    const totalBillsAmt = DB.bills.reduce((s, b) => s + (b.amt || 0), 0);

    return `
      ${headHtml}
      <div class="money-charts-view">
        <div class="grid g-3 money-kpi-grid">
          <section class="card kpi-card hero-grad">
            <div class="row">
              <span class="xs dim">Safe to Spend（今日可花額度）</span>
              <span class="sp"></span>
              ${sf.safeToday < 0 ? '<span class="money-hero-warn">今日超支</span>' : `<span class="xs dim num">剩 ${sf.daysLeft} 天</span>`}
            </div>
            <div class="kpi-val num money-kpi-val">${sf.safeToday < 0 ? '-' : ''}${moneyFmt(Math.abs(sf.safeToday))}</div>
            <div class="xs dim num">本月預算 ${moneyFmt(totalBudget)}・已用 ${budgetUsedPct}%</div>
          </section>
          <section class="card kpi-card">
            <div class="xs dim">${esc(ymSlash)} 支出 vs 收入</div>
            <div class="kpi-val num money-kpi-val">${moneyFmt(monthOut)}</div>
            <div class="xs num money-kpi-meta">
              <span class="good">收入 ${moneyFmt(monthIn)}</span>
              <span class="dim money-kpi-sep">·</span>
              <span class="${net < 0 ? 'bad' : 'good'}">結餘 ${net >= 0 ? '+' : '-'}${moneyFmt(Math.abs(net))}</span>
            </div>
          </section>
          <section class="card kpi-card">
            <div class="xs dim">付款方式分佈</div>
            <div class="money-pay-list">
              ${payStats.slice(0, 3).map(p => {
                const pct = Math.round((p.amt / totalOutSafe) * 100);
                return `<div class="money-pay-row">
                  <span class="money-pay-name ell">${esc(p.name)}</span>
                  <span class="money-pay-bar"><i style="--w:${pct}%"></i></span>
                  <b class="num">${moneyFmt(p.amt)}</b>
                </div>`;
              }).join('') || '<div class="xs dim">尚無支出資料</div>'}
            </div>
          </section>
        </div>

        <div class="grid g-2 money-chart-grid">
          <section class="card">
            <div class="card-head">
              <h2>1. 分類支出佔比（甜甜圈圖）</h2>
              <span class="xs dim">${sortedCatSpent.length ? '點擊分類檢視明細' : ''}</span>
            </div>
            <div class="donut-wrap">
              ${donutSvg}
              <div class="donut-legend">
                ${sortedCatSpent.map(x => `<button type="button" class="leg-btn" data-act="moneyJumpCat" data-id="${esc(x.cat)}" title="篩選「${esc(x.cat)}」支出明細">
                  <span class="leg-dot" style="--c:${esc(x.color)}"></span>
                  <span class="sp ell">${esc(x.cat)}</span>
                  <span class="xs dim num leg-pct">${Math.round((x.amt / totalOutSafe) * 100)}%</span>
                  <b class="num">${moneyFmt(x.amt)}</b>
                </button>`).join('') || '<div class="xs dim">在試算表輸入支出後自動生成</div>'}
              </div>
            </div>
          </section>

          <section class="card">
            <div class="card-head">
              <h2>2. 近 6 個月收支對比</h2>
              <div class="money-legend-inline">
                <span class="money-legend-item"><span class="money-legend-dot is-in"></span>收入</span>
                <span class="money-legend-item"><span class="money-legend-dot is-out"></span>支出</span>
              </div>
            </div>
            <div class="bars-chart money-compare-chart">
              ${last6.map(m => {
                const inH = m.inV > 0 ? Math.max(4, Math.round((m.inV / max6) * 100)) : 3;
                const outH = m.outV > 0 ? Math.max(4, Math.round((m.outV / max6) * 100)) : 3;
                return `<div class="money-compare-col">
                  <div class="money-compare-bars">
                    <span class="money-bar-in${m.inV === 0 ? ' is-zero' : ''}" style="--h:${inH}%" title="${esc(fmtSlashDate(m.mKey))} 收入 ${moneyFmt(m.inV)}"></span>
                    <span class="money-bar-out${m.outV === 0 ? ' is-zero' : ''}" style="--h:${outH}%" title="${esc(fmtSlashDate(m.mKey))} 支出 ${moneyFmt(m.outV)}"></span>
                  </div>
                </div>`;
              }).join('')}
            </div>
            <div class="money-compare-labels num">
              ${last6.map(m => `<span class="money-compare-lbl${m.mKey === ym ? ' is-cur' : ''}">${esc(m.label)}</span>`).join('')}
            </div>
          </section>
        </div>

        <div class="grid g-2 money-chart-grid">
          <section class="card">
            <div class="card-head">
              <h2>3. 每日花費長條圖</h2>
              <span class="money-day-pill num">${esc(fmtSlashDate(selDay))}：${moneyFmt(dayExpense(selDay))}</span>
            </div>
            <div class="bars-chart money-daily-chart">
              ${days.map(ds => {
                const amt = dayExpense(ds);
                const isFut = ds > t;
                const isZero = !isFut && amt === 0;
                const pct = isFut || isZero ? 3 : Math.max(6, Math.round((amt / maxDay) * 100));
                const cls = [ds === selDay ? 'on' : '', isFut ? 'fut' : '', isZero ? 'zero' : ''].filter(Boolean).join(' ');
                return `<button type="button" class="${cls}" data-act="moneyDay" data-id="${esc(ds)}" ${isFut ? 'disabled' : ''} title="${esc(fmtSlashDate(ds))} ${moneyFmt(amt)}"><i style="--h:${pct}%"></i></button>`;
              }).join('')}
            </div>
            <div class="row xs dim num money-daily-axis"><span>1 日</span><span class="sp"></span><span>${Math.ceil(dim / 2)} 日</span><span class="sp"></span><span>${dim} 日</span></div>
          </section>

          <section class="card">
            <div class="card-head">
              <h2>4. 分類預算進度</h2>
              <button type="button" class="btn-sec sm" data-act="manageMoneyOpts">✎ 管理分類</button>
            </div>
            <div class="money-budget-list">
              ${catEntries.map(x => {
                const over = x.limit > 0 && x.amt > x.limit;
                const pct = Math.min(100, Math.round((x.amt / Math.max(1, x.limit)) * 100));
                return `<div>
                  <div class="money-budget-head">
                    <span class="money-cat-dot" style="--c:${esc(x.color)}"></span>
                    <b>${esc(x.cat)}</b>
                    ${over ? '<span class="money-over-tag">超支</span>' : ''}
                    <span class="sp"></span>
                    <span class="num ${over ? 'bad' : 'dim'}">${moneyFmt(x.amt)} / ${moneyFmt(x.limit)}</span>
                  </div>
                  <div class="bar" style="--c:${over ? 'var(--bad)' : esc(x.color)}"><i style="width:${pct}%"></i></div>
                </div>`;
              }).join('')}
            </div>
          </section>
        </div>

        <div class="grid g-2">
          <section class="card">
            <div class="card-head">
              <h2>5. 固定帳單</h2>
              <div class="row">
                ${DB.bills.length ? `<span class="xs dim num">已繳 ${paidBills}/${DB.bills.length}・${moneyFmt(totalBillsAmt)}</span>` : ''}
                <button type="button" class="btn-sec sm" data-act="modal" data-id="bill">${ic('plus', 'ic-sm')}新增帳單</button>
              </div>
            </div>
            <ul class="money-bill-list">
              ${DB.bills.map(b => `<li class="list-row">
                <button type="button" class="chk-btn${b.paid ? ' done' : ''}" data-act="bill" data-id="${esc(b.id)}" title="${b.paid ? '標記未繳' : '標記已繳'}">${b.paid ? ic('check', 'ic-sm') : ''}</button>
                <div class="sp">
                  <div class="money-bill-name${b.paid ? ' done-txt' : ''}">${esc(b.name)}</div>
                  <div class="xs dim">每月 ${b.dueDay} 日</div>
                </div>
                <b class="num">${moneyFmt(b.amt)}</b>
                <button type="button" class="sheet-del-btn" data-act="delBill" data-id="${esc(b.id)}" title="刪除帳單">${ic('trash', 'ic-sm')}</button>
              </li>`).join('') || '<li class="dim sm money-empty-msg">尚未新增固定帳單</li>'}
            </ul>
          </section>

          <section class="card">
            <div class="card-head">
              <h2>6. 存錢目標加速模擬</h2>
              <button type="button" class="btn-sec sm" data-act="modal" data-id="goal">${ic('plus', 'ic-sm')}新增目標</button>
            </div>
            ${DB.goals.length ? `
              <div class="row xs good num money-goal-sim-head"><span>模擬每月多存</span><span class="sp"></span><b id="moneyGoalExtraVal">+${moneyFmt(UI.goalExtra)}</b></div>
              <input class="range-in money-goal-range" type="range" min="0" max="6000" step="500" value="${UI.goalExtra}" data-range="goalExtra" aria-label="模擬每月多存金額">
              <div class="money-goal-list">
                ${DB.goals.map(g => {
                  const left = Math.max(0, g.target - g.saved);
                  const baseMo = Math.ceil(left / Math.max(1, g.perMonth));
                  const fastMo = Math.ceil(left / Math.max(1, g.perMonth + UI.goalExtra));
                  const savedMo = Math.max(0, baseMo - fastMo);
                  const pct = Math.min(100, Math.round((g.saved / Math.max(1, g.target)) * 100));
                  return `<div class="money-goal-item">
                    <div class="row money-goal-head">
                      <b>${esc(g.name)}</b><span class="sp"></span>
                      <span class="money-goal-eta xs ${left === 0 || savedMo > 0 ? 'good' : 'dim'} num" data-goal-id="${esc(g.id)}">${left === 0 ? '已達標' : (savedMo > 0 ? `提早 ${savedMo} 個月達標` : `約 ${baseMo} 個月達標`)}</span>
                    </div>
                    <div class="bar" style="--c:${esc(g.color || 'var(--accent)')}"><i style="width:${pct}%"></i></div>
                    <div class="row xs dim num money-goal-foot">
                      <span>${moneyFmt(g.saved)} / ${moneyFmt(g.target)} (${pct}%)</span>
                      <span class="sp"></span>
                      <button type="button" class="btn-sec xs" data-act="addGoal" data-id="${esc(g.id)}">+存 $1,000</button>
                      <button type="button" class="sheet-del-btn" data-act="delGoal" data-id="${esc(g.id)}" title="刪除目標">${ic('trash', 'ic-sm')}</button>
                    </div>
                  </div>`;
                }).join('')}
              </div>
            ` : '<div class="dim sm money-empty-msg">尚未新增存錢目標</div>'}
          </section>
        </div>
      </div>
    `;
  }

  /* ---------- Modals ---------- */
  function openExpenseModal() {
    const bd = $('#modalBackdrop'), card = $('#modalCard');
    const mTypes = getMoneyTypes();
    const cats = Object.keys(DB.budgets);
    const mPays = getMoneyPays();
    const defT = mTypes[0]?.id || 'expense';
    const defC = cats[0] || '其他';
    const defP = mPays[0] || '現金';
    card.innerHTML = `
      <h2>記一筆收支</h2>
      <form id="modalForm" data-mtype="expense" class="grid">
        <label class="field">項目名稱<input name="note" required placeholder="例如：午餐牛肉麵" autocomplete="off"></label>
        <div class="grid g-2">
          <label class="field">類型
            <select name="type" data-modalopt="type" data-prev="${esc(defT)}">
              ${mTypes.map(mt => `<option value="${esc(mt.id)}">${esc(mt.label)}</option>`).join('')}
              <option value="__new__">＋ 自訂類型…</option>
            </select>
          </label>
          <label class="field">金額<input name="amt" type="number" min="1" required placeholder="150"></label>
        </div>
        <div class="grid g-2">
          <label class="field">分類
            <select name="cat" data-modalopt="cat" data-prev="${esc(defC)}">
              ${cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
              <option value="__new__">＋ 自訂分類…</option>
            </select>
          </label>
          <label class="field">付款方式
            <select name="pay" data-modalopt="pay" data-prev="${esc(defP)}">
              ${mPays.map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('')}
              <option value="__new__">＋ 自訂付款方式…</option>
            </select>
          </label>
        </div>
        <div id="moneyModalOptWrap" class="money-inline-add" hidden>
          <div id="moneyModalOptTitle" class="money-inline-add-title">新增自訂選項</div>
          <div class="money-inline-add-row">
            <input type="text" id="moneyModalOptIn" class="money-inline-add-in" autocomplete="off">
            <button type="button" class="btn-pri sm" data-act="applyModalOpt">新增</button>
            <button type="button" class="btn-sec sm" data-act="cancelModalOpt">取消</button>
          </div>
        </div>
        <div class="grid g-2">
          <label class="field">日期${dateBoxHtml({ name: 'date', value: UI.moneyDay || todayStr() })}</label>
          <label class="field">備註<input name="memo" placeholder="選填" autocomplete="off"></label>
        </div>
        <div class="money-modal-foot"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">儲存記帳</button></div>
      </form>
    `;
    bd.hidden = false;
    card.querySelector('input')?.focus();
  }

  function openBillModal() {
    const bd = $('#modalBackdrop'), card = $('#modalCard');
    card.innerHTML = `
      <h2>新增固定帳單</h2>
      <form id="modalForm" data-mtype="bill" class="grid">
        <label class="field">帳單名稱<input name="name" required placeholder="例如：房租 / 手機費"></label>
        <div class="grid g-2">
          <label class="field">金額<input name="amt" type="number" min="1" required placeholder="1000"></label>
          <label class="field">每月繳費日<input name="dueDay" type="number" min="1" max="31" value="15" required></label>
        </div>
        <div class="money-modal-foot"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">新增帳單</button></div>
      </form>
    `;
    bd.hidden = false;
    card.querySelector('input')?.focus();
  }

  function openGoalModal() {
    const bd = $('#modalBackdrop'), card = $('#modalCard');
    card.innerHTML = `
      <h2>新增存錢目標</h2>
      <form id="modalForm" data-mtype="goal" class="grid">
        <label class="field">目標名稱<input name="name" required placeholder="例如：日本旅行基金"></label>
        <div class="grid g-2">
          <label class="field">目標金額<input name="target" type="number" min="1" required placeholder="30000"></label>
          <label class="field">目前已存<input name="saved" type="number" min="0" value="0"></label>
        </div>
        <label class="field">每月預計存入<input name="perMonth" type="number" min="1" value="3000" required></label>
        <div class="money-modal-foot"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">建立目標</button></div>
      </form>
    `;
    bd.hidden = false;
    card.querySelector('input')?.focus();
  }

  function openCategoryModal() {
    const bd = $('#modalBackdrop'), card = $('#modalCard');
    card.innerHTML = `
      <h2>新增分類預算</h2>
      <form id="modalForm" data-mtype="category" class="grid">
        <label class="field">分類名稱<input name="name" required placeholder="例如：寵物 / 健身 / 醫療"></label>
        <div class="grid g-2">
          <label class="field">每月預算<input name="limit" type="number" min="100" value="2000" required></label>
          <label class="field">代表色<select name="color">
            <option value="#fb923c">活力橘</option><option value="#60a5fa">天空藍</option>
            <option value="#34d399">翠綠</option><option value="#a78bfa">靛紫</option>
            <option value="#f472b6">玫瑰粉</option><option value="#facc15">暖陽黃</option>
          </select></label>
        </div>
        <div class="money-modal-foot"><span class="sp"></span><button type="button" class="btn-sec" data-act="closeModal">取消</button><button type="submit" class="btn-pri">新增分類</button></div>
      </form>
    `;
    bd.hidden = false;
    card.querySelector('input')?.focus();
  }

  /* ---------- View Registration ---------- */
  FI.registerView('money', {
    render: renderMoney,
    modals: {
      expense: openExpenseModal,
      bill: openBillModal,
      goal: openGoalModal,
      category: openCategoryModal
    },
    actions: {
      moneyTab(id) {
        captureSheetDraft();
        UI.moneyTab = id;
        render();
      },
      moneyDay(id) { UI.moneyDay = id; render(); },
      moneyType(id) { UI.moneyType = id || 'all'; render(); },
      moneyCat(id) { UI.moneyCat = id; render(); },
      moneyJumpCat(id) {
        UI.moneyCat = id;
        UI.moneyTab = 'sheet';
        render();
      },
      clearMoneyFilter() {
        UI.moneyType = 'all';
        UI.moneyCat = '';
        UI.moneyQuery = '';
        render();
      },
      manageMoneyOpts() { openMoneyOptionsManager(); },
      applyModalOpt() { applyExpenseModalInlineAdd(); },
      cancelModalOpt() { hideExpenseModalInlineAdd(); },
      exportMonthJson() {
        const ym = UI.moneyMonth || todayStr().slice(0, 7);
        const payload = {
          month: ym,
          exportedAt: new Date().toISOString(),
          expenses: DB.expenses.filter(x => x.date.startsWith(ym)),
          habitLogs: Object.fromEntries(Object.entries(DB.habitLogs).filter(([d]) => d.startsWith(ym))),
          pomoLogs: store.pomoLogs.filter(x => x.date && x.date.startsWith(ym))
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${ym}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(`已匯出 ${ym}.json 歸檔檔案`);
      },
      delExp(id) {
        const removed = DB.expenses.find(x => x.id === id);
        DB.expenses = DB.expenses.filter(x => x.id !== id);
        saveDB();
        if (removed) showToast(`已刪除：${removed.note}`, () => { DB.expenses.push(removed); saveDB(); });
        render();
      },
      bill(id) {
        const b = DB.bills.find(x => x.id === id);
        if (b) { b.paid = !b.paid; saveDB(); render(); }
      },
      delBill(id) {
        DB.bills = DB.bills.filter(x => x.id !== id);
        saveDB();
        render();
      },
      addGoal(id) {
        const g = DB.goals.find(x => x.id === id);
        if (g) { g.saved = Math.min(g.target, g.saved + 1000); saveDB(); showToast(`已為「${g.name}」存入 $1,000`); render(); }
      },
      delGoal(id) {
        DB.goals = DB.goals.filter(x => x.id !== id);
        saveDB();
        render();
      }
    },
    onChange(e) {
      const target = e.target;
      if (target.id === 'moneyMonthPick') {
        captureSheetDraft();
        UI.moneyMonth = target.value || todayStr().slice(0, 7);
        render();
        return true;
      }

      // Expense modal custom option selects (inline reveal without clearing modal draft)
      if (target.dataset.modalopt) {
        const kind = target.dataset.modalopt;
        if (target.value === '__new__') {
          target.value = target.dataset.prev || target.options[0]?.value || '';
          showExpenseModalInlineAdd(kind);
          return true;
        }
        target.dataset.prev = target.value;
        return true;
      }

      // Spreadsheet add-row custom option selects (preserves all draft fields)
      if (target.dataset.sheetopt) {
        const field = target.dataset.sheetopt;
        const val = target.value;
        if (val === '__manage__') {
          target.value = target.dataset.prev || sheetDraft[field] || target.options[0]?.value || '';
          openMoneyOptionsManager();
          return true;
        }
        if (val === '__new__') {
          captureSheetDraft();
          const prev = target.dataset.prev || sheetDraft[field] || target.options[0]?.value || '';
          target.value = prev;
          const cfg = field === 'type'
            ? {
                title: '自訂記帳類型',
                placeholder: '例如：轉帳 / 投資 / 退款',
                save: name => {
                  const mt = addCustomMoneyType(name);
                  if (!mt) return;
                  captureSheetDraft();
                  sheetDraft.type = mt.id;
                  skipDraftCapture = true;
                  showToast(`已新增類型「${mt.label}」`);
                  render();
                }
              }
            : field === 'cat'
              ? {
                  title: '自訂記帳分類',
                  placeholder: '例如：寵物 / 醫療 / 健身',
                  save: name => {
                    const c = addCustomMoneyCat(name);
                    if (!c) return;
                    captureSheetDraft();
                    sheetDraft.cat = c;
                    skipDraftCapture = true;
                    showToast(`已新增分類「${c}」`);
                    render();
                  }
                }
              : {
                  title: '自訂付款方式',
                  placeholder: '例如：悠遊卡 / 街口支付 / 金融卡',
                  save: name => {
                    const p = addCustomMoneyPay(name);
                    if (!p) return;
                    captureSheetDraft();
                    sheetDraft.pay = p;
                    skipDraftCapture = true;
                    showToast(`已新增付款方式「${p}」`);
                    render();
                  }
                };
          askCustomOption({ title: cfg.title, placeholder: cfg.placeholder, onSave: cfg.save });
          return true;
        }
        target.dataset.prev = val;
        sheetDraft[field] = val;
        return true;
      }

      if (target.id === 'moneyCatFilter') {
        if (target.value === '__manage__') {
          target.value = UI.moneyCat || '';
          openMoneyOptionsManager();
          return true;
        }
        if (target.value === '__new__') {
          target.value = UI.moneyCat || '';
          askCustomOption({
            title: '自訂記帳分類',
            placeholder: '例如：寵物 / 醫療 / 投資',
            onSave: name => {
              const c = addCustomMoneyCat(name);
              if (c) { UI.moneyCat = c; showToast(`已新增分類「${c}」`); }
              render();
            }
          });
          return true;
        }
        UI.moneyCat = target.value;
        render();
        return true;
      }

      if (target.dataset.edittype) {
        const row = DB.expenses.find(x => x.id === target.dataset.edittype);
        if (!row) return true;
        const prev = row.type || 'expense';
        if (target.value === '__manage__') {
          target.value = prev;
          openMoneyOptionsManager();
          return true;
        }
        if (target.value === '__new__') {
          target.value = prev;
          askCustomOption({
            title: '自訂記帳類型',
            placeholder: '例如：轉帳 / 投資 / 退款',
            onSave: name => {
              const mt = addCustomMoneyType(name);
              if (mt) { row.type = mt.id; saveDB(); showToast(`已新增類型「${mt.label}」`); }
              render();
            }
          });
          return true;
        }
        row.type = target.value;
        saveDB();
        render();
        return true;
      }

      if (target.dataset.editcat) {
        const row = DB.expenses.find(x => x.id === target.dataset.editcat);
        if (!row) return true;
        const prev = row.cat || defaultCat();
        if (target.value === '__manage__') {
          target.value = prev;
          openMoneyOptionsManager();
          return true;
        }
        if (target.value === '__new__') {
          target.value = prev;
          askCustomOption({
            title: '自訂記帳分類',
            placeholder: '例如：寵物 / 醫療 / 健身',
            onSave: name => {
              const c = addCustomMoneyCat(name);
              if (c) { row.cat = c; saveDB(); showToast(`已新增分類「${c}」`); }
              render();
            }
          });
          return true;
        }
        row.cat = target.value;
        saveDB();
        render();
        return true;
      }

      if (target.dataset.editpay) {
        const row = DB.expenses.find(x => x.id === target.dataset.editpay);
        if (!row) return true;
        const prev = row.pay || defaultPay();
        if (target.value === '__manage__') {
          target.value = prev;
          openMoneyOptionsManager();
          return true;
        }
        if (target.value === '__new__') {
          target.value = prev;
          askCustomOption({
            title: '自訂付款方式',
            placeholder: '例如：悠遊卡 / 街口支付 / 金融卡',
            onSave: name => {
              const p = addCustomMoneyPay(name);
              if (p) { row.pay = p; saveDB(); showToast(`已新增付款方式「${p}」`); }
              render();
            }
          });
          return true;
        }
        row.pay = target.value;
        saveDB();
        render();
        return true;
      }

      if (target.closest?.('#sheetAddForm')) {
        captureSheetDraft();
        return true;
      }
      return false;
    },
    onInput(e) {
      if (e.target.id === 'moneySearchIn') {
        if (searchComposing) return true;
        const start = e.target.selectionStart;
        const end = e.target.selectionEnd;
        UI.moneyQuery = e.target.value;
        render();
        const el = $('#moneySearchIn');
        if (el) {
          el.focus();
          const s = typeof start === 'number' ? start : el.value.length;
          const en = typeof end === 'number' ? end : el.value.length;
          el.setSelectionRange(s, en);
        }
        return true;
      }
      if (e.target.dataset.range === 'goalExtra') {
        UI.goalExtra = parseInt(e.target.value, 10) || 0;
        updateGoalSimDom();
        return true;
      }
      if (e.target.closest?.('#sheetAddForm')) {
        captureSheetDraft();
        return true;
      }
      return false;
    },
    onCompositionStart(e) {
      if (e.target.id === 'moneySearchIn') searchComposing = true;
    },
    onCompositionEnd(e) {
      if (e.target.id === 'moneySearchIn') {
        searchComposing = false;
        UI.moneyQuery = e.target.value;
        render();
        const el = $('#moneySearchIn');
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      }
    },
    onKeydown(e) {
      if (e.target.id === 'moneyModalOptIn') {
        if (e.key === 'Enter') {
          e.preventDefault();
          applyExpenseModalInlineAdd();
          return true;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          hideExpenseModalInlineAdd();
          return true;
        }
      }
      return false;
    },
    onSubmit(e) {
      if (e.target.id === 'sheetAddForm') {
        e.preventDefault();
        const fd = new FormData(e.target);
        const note = String(fd.get('note') || '').trim();
        const amt = Math.max(1, +fd.get('amt') || 0);
        if (!note || !amt) return true;
        const date = parseSlashDate(fd.get('date')) || todayStr();
        const rawType = String(fd.get('type') || defaultType());
        const type = isSpecialOpt(rawType) ? defaultType() : rawType;
        const rawCat = String(fd.get('cat') || defaultCat());
        const cat = isSpecialOpt(rawCat) ? defaultCat() : rawCat;
        const rawPay = String(fd.get('pay') || defaultPay());
        const pay = isSpecialOpt(rawPay) ? defaultPay() : rawPay;
        const memo = String(fd.get('memo') || '').trim();
        const item = { id: uid(), date, type, note, cat, pay, amt, memo };
        DB.expenses.push(item);
        UI.moneyMonth = date.slice(0, 7);
        saveDB();
        clearSheetDraft();
        skipDraftCapture = true;
        showToast(`已新增${findMoneyType(type).label}：${note} ${moneyFmt(amt)}`, () => {
          DB.expenses = DB.expenses.filter(x => x.id !== item.id);
          saveDB();
        });
        render();
        $('#sheetAddForm input[name="note"]')?.focus();
        return true;
      }
      if (e.target.id === 'modalForm') {
        const type = e.target.dataset.mtype;
        if (!['expense', 'bill', 'goal', 'category'].includes(type)) return false;
        e.preventDefault();
        const fd = new FormData(e.target);
        if (type === 'expense') {
          const rawType = String(fd.get('type') || defaultType());
          const rawCat = String(fd.get('cat') || defaultCat());
          const rawPay = String(fd.get('pay') || defaultPay());
          const mType = isSpecialOpt(rawType) ? defaultType() : rawType;
          const cat = isSpecialOpt(rawCat) ? defaultCat() : rawCat;
          const pay = isSpecialOpt(rawPay) ? defaultPay() : rawPay;
          const date = parseSlashDate(fd.get('date')) || todayStr();
          const note = String(fd.get('note') || '').trim();
          const amt = Math.max(1, +fd.get('amt') || 0);
          const memo = String(fd.get('memo') || '').trim();
          if (!note) return true;
          const item = { id: uid(), type: mType, note, amt, cat, pay, date, memo };
          DB.expenses.push(item);
          UI.moneyMonth = date.slice(0, 7);
          saveDB();
          showToast(`已新增${findMoneyType(mType).label}：${note} ${moneyFmt(amt)}`, () => {
            DB.expenses = DB.expenses.filter(x => x.id !== item.id);
            saveDB();
          });
        } else if (type === 'bill') {
          DB.bills.push({
            id: uid(),
            name: String(fd.get('name')).trim(),
            amt: Math.max(1, +fd.get('amt') || 0),
            dueDay: Math.max(1, Math.min(31, +fd.get('dueDay') || 15)),
            paid: false
          });
          saveDB();
          showToast('已新增固定帳單');
        } else if (type === 'goal') {
          const colors = ['#60a5fa', '#a78bfa', '#34d399', '#fb923c', '#f472b6'];
          DB.goals.push({
            id: uid(),
            name: String(fd.get('name')).trim(),
            target: Math.max(1, +fd.get('target') || 10000),
            saved: Math.max(0, +fd.get('saved') || 0),
            perMonth: Math.max(1, +fd.get('perMonth') || 1000),
            color: colors[DB.goals.length % colors.length]
          });
          saveDB();
          showToast('已建立存錢目標');
        } else if (type === 'category') {
          const name = String(fd.get('name') || '').trim();
          if (name) {
            const existed = !!DB.budgets[name];
            DB.budgets[name] = {
              limit: Math.max(100, +fd.get('limit') || 2000),
              color: String(fd.get('color') || '#60a5fa')
            };
            saveDB();
            showToast(existed ? `已更新分類「${name}」預算` : `已新增分類「${name}」`);
          }
        }
        closeModal();
        render();
        return true;
      }
      return false;
    }
  });
})();
