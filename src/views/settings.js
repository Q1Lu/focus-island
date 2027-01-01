/* Focus Island — View: Unified Grouped Settings Center */
(() => {
  const FI = window.FI;
  const {
    invoke, esc, ic, uid, jget, jset,
    DB, G, UI, ACCENTS,
    saveDB, syncGoogle, getOrderedNavItems, applyTheme, showToast, render
  } = FI;

  const ACCENT_LABELS = {
    blue: '蘋果藍 Blue',
    silver: '純銀白 Silver',
    sky: '冰川藍 Sky',
    indigo: '霧感靛 Indigo',
    emerald: '沉靜綠 Emerald',
    amber: '暖琥珀 Amber',
    orange: '暖橘 Orange',
    rose: '煙燻粉 Rose'
  };

  const NAV_GROUPS = [
    {
      label: '儀表板',
      items: [
        ['dash', 'sliders', '外觀與版面']
      ]
    },
    {
      label: '動態島',
      items: [
        ['island', 'bolt', '動態島行為與樣式']
      ]
    },
    {
      label: '共用與雲端',
      items: [
        ['sync', 'notes', '雲端同步與歸檔'],
        ['google', 'cal', 'Google 日曆與待辦'],
        ['pomo', 'clock', '番茄鐘與提醒'],
        ['about', 'settings', '關於與結束程式']
      ]
    }
  ];

  function renderSettings() {
    const isSet = Object.assign({
      size: '100', style: 'classic', open: 'hover', glass: false,
      autoMinimize: true, minimizeSec: 10, autoHideFullscreen: true, screen: 'primary',
      focusMin: 25, shortMin: 5, longMin: 15, sound: true
    }, jget('fi_set', {}));
    const waterUnit = isSet.waterUnit || 'ml';

    let body = '';
    if (UI.setTab === 'dash') {
      body = `
        <section class="card set-card">
          <div class="card-head set-card-head">
            <h2>${ic('sliders', 'ic-sm')}<span>儀表板外觀與版面</span></h2>
          </div>
          <div class="set-list">
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">深色 ／ 淺色模式</div>
                <div class="set-desc">切換主視窗明暗風格</div>
              </div>
              <div class="set-ctrl">
                <div class="seg" role="group" aria-label="深色或淺色模式">
                  <button type="button" class="${DB.theme !== 'light' ? 'on' : ''}" data-act="setTheme" data-id="dark">${ic('moon', 'ic-xs')}<span>深色</span></button>
                  <button type="button" class="${DB.theme === 'light' ? 'on' : ''}" data-act="setTheme" data-id="light">${ic('sun', 'ic-xs')}<span>淺色</span></button>
                </div>
              </div>
            </div>
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">主題強調色（同步套用至獨立提醒視窗）</div>
                <div class="set-desc">搭配你選擇的主題強調色</div>
              </div>
              <div class="set-ctrl">
                <div class="set-swatches" role="group" aria-label="主題強調色">
                  ${ACCENTS.map(([k]) => `<button type="button" class="acc-dot set-swatch${DB.accent === k ? ' on' : ''}" data-act="accent" data-id="${k}" title="${esc(ACCENT_LABELS[k] || k)}" aria-label="${esc(ACCENT_LABELS[k] || k)}" aria-pressed="${DB.accent === k ? 'true' : 'false'}"></button>`).join('')}
                </div>
              </div>
            </div>
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">收合主側邊欄為純線框圖示列</div>
                <div class="set-desc">只留無色圖示，讓月曆與試算表更寬敞</div>
              </div>
              <div class="set-ctrl">
                <label class="set-sw"><input type="checkbox" data-dashchk="sidebarCollapsed" ${DB.sidebarCollapsed ? 'checked' : ''} aria-label="收合主側邊欄為純線框圖示列"><i></i></label>
              </div>
            </div>
          </div>
        </section>

        <section class="card set-card">
          <div class="card-head set-card-head">
            <h2>${ic('habits', 'ic-sm')}<span>自訂左側側邊欄順序</span></h2>
            <button type="button" class="btn-sec sm" data-act="navReset">恢復預設</button>
          </div>
          <div class="set-card-hint">除了可以直接在左側拖曳調整外，也能在這裡用上下鍵精準排序（「設定」固定於最底部）</div>
          <div class="set-order-list">
            ${getOrderedNavItems().map(([k, icon, label], idx, arr) => `
              <div class="set-order-row">
                <span class="set-order-num num">${idx + 1}</span>
                <span class="set-order-ic">${ic(icon, 'ic-sm')}</span>
                <span class="set-order-name">${esc(label)}</span>
                <div class="set-order-btns">
                  <button type="button" class="btn-sec xs set-order-btn" data-act="navMove" data-id="${k}|-1" ${idx === 0 ? 'disabled' : ''} title="上移" aria-label="將${esc(label)}上移">↑</button>
                  <button type="button" class="btn-sec xs set-order-btn" data-act="navMove" data-id="${k}|1" ${idx === arr.length - 1 ? 'disabled' : ''} title="下移" aria-label="將${esc(label)}下移">↓</button>
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      `;
    } else if (UI.setTab === 'island') {
      body = `
        <section class="card set-card">
          <div class="card-head set-card-head">
            <h2>${ic('bolt', 'ic-sm')}<span>動態島行為與樣式</span></h2>
            <span class="set-head-meta">與動態島共用設定</span>
          </div>
          <div class="set-list">
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">顯示樣式</div>
                <div class="set-desc">貼齊上緣（瀏海耳朵）或懸浮膠囊</div>
              </div>
              <div class="set-ctrl">
                <div class="seg" role="group" aria-label="動態島顯示樣式">
                  <button type="button" class="${isSet.style === 'classic' ? 'on' : ''}" data-act="isSetSeg" data-id="style|classic">貼齊上緣</button>
                  <button type="button" class="${isSet.style === 'floating' ? 'on' : ''}" data-act="isSetSeg" data-id="style|floating">懸浮膠囊</button>
                </div>
              </div>
            </div>
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">閒置自動縮成極細橫黑線</div>
                <div class="set-desc">避免擋住視窗標題列</div>
              </div>
              <div class="set-ctrl">
                <label class="set-sw"><input type="checkbox" data-ischk="autoMinimize" ${isSet.autoMinimize ? 'checked' : ''} aria-label="閒置自動縮成極細橫黑線"><i></i></label>
              </div>
            </div>
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">閒置幾秒後縮小</div>
                <div class="set-desc">預設 10 秒</div>
              </div>
              <div class="set-ctrl">
                <div class="set-num-group">
                  <input type="number" min="3" max="300" class="sheet-in num set-num-in" value="${isSet.minimizeSec}" data-isnum="minimizeSec" aria-label="閒置幾秒後縮小">
                  <span class="set-num-unit">秒</span>
                </div>
              </div>
            </div>
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">全螢幕自動隱藏</div>
                <div class="set-desc">看影片或玩遊戲時自動收起</div>
              </div>
              <div class="set-ctrl">
                <label class="set-sw"><input type="checkbox" data-ischk="autoHideFullscreen" ${isSet.autoHideFullscreen ? 'checked' : ''} aria-label="全螢幕自動隱藏"><i></i></label>
              </div>
            </div>
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">收到 Windows 通知時自動展開動態島</div>
                <div class="set-desc">整合顯示於動態島「通知」分頁</div>
              </div>
              <div class="set-ctrl">
                <label class="set-sw"><input type="checkbox" data-ischk="winNotifPopup" ${isSet.winNotifPopup !== false ? 'checked' : ''} aria-label="收到 Windows 通知時自動展開動態島"><i></i></label>
              </div>
            </div>
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">每日喝水目標（${esc(waterUnit)}）</div>
                <div class="set-desc">同步套用於動態島喝水分頁與首頁水杯</div>
              </div>
              <div class="set-ctrl">
                <div class="set-num-group">
                  <input type="number" min="1" max="20000" class="sheet-in num set-num-in wide" value="${isSet.waterGoal || 2000}" data-isnum="waterGoal" aria-label="每日喝水目標">
                  <span class="set-num-unit">${esc(waterUnit)}</span>
                </div>
              </div>
            </div>
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">每次喝水增加量（${esc(waterUnit)}）</div>
                <div class="set-desc">按一次「＋喝水」增加的水量</div>
              </div>
              <div class="set-ctrl">
                <div class="set-num-group">
                  <input type="number" min="1" max="5000" class="sheet-in num set-num-in wide" value="${isSet.waterStep || 250}" data-isnum="waterStep" aria-label="每次喝水增加量">
                  <span class="set-num-unit">${esc(waterUnit)}</span>
                </div>
              </div>
            </div>
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">開啟定時喝水提醒</div>
                <div class="set-desc">未達每日目標時於動態島跳出喝水提醒（與「習慣 → 喝水達標」同步）</div>
              </div>
              <div class="set-ctrl">
                <label class="set-sw"><input type="checkbox" data-ischk="waterRemOn" ${isSet.waterRemOn ? 'checked' : ''} aria-label="開啟定時喝水提醒"><i></i></label>
              </div>
            </div>
            ${isSet.waterRemOn ? `
              <div class="set-row">
                <div class="set-info">
                  <div class="set-title">喝水提醒間隔（分鐘）</div>
                  <div class="set-desc">例如每 60 分鐘提醒一次</div>
                </div>
                <div class="set-ctrl">
                  <div class="set-num-group">
                    <input type="number" min="5" max="480" class="sheet-in num set-num-in" value="${isSet.waterRemEvery || 60}" data-isnum="waterRemEvery" aria-label="喝水提醒間隔">
                    <span class="set-num-unit">分鐘</span>
                  </div>
                </div>
              </div>
              <div class="set-row">
                <div class="set-info">
                  <div class="set-title">喝水提醒時段</div>
                  <div class="set-desc">只在指定時段內發送定時喝水提醒</div>
                </div>
                <div class="set-ctrl">
                  <div class="set-num-group">
                    <input type="time" class="sheet-in num" value="${esc(isSet.waterRemStart || '09:00')}" data-istime="waterRemStart" aria-label="喝水提醒開始時間">
                    <span class="set-num-unit">至</span>
                    <input type="time" class="sheet-in num" value="${esc(isSet.waterRemEnd || '22:00')}" data-istime="waterRemEnd" aria-label="喝水提醒結束時間">
                  </div>
                </div>
              </div>
            ` : ''}
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">測試喝水提醒</div>
                <div class="set-desc">立即於動態島頂部送出一則喝水提醒通知</div>
              </div>
              <div class="set-ctrl">
                <button type="button" class="btn-sec" data-act="testWaterRem">測試喝水提醒</button>
              </div>
            </div>
          </div>
        </section>
      `;
    } else if (UI.setTab === 'sync') {
      const approxKb = Math.max(1, Math.round(JSON.stringify(DB).length / 1024));
      body = `
        <section class="card set-card">
          <div class="card-head set-card-head">
            <h2>${ic('notes', 'ic-sm')}<span>Firebase 即時同步 ＋ Google Drive 按月歸檔</span></h2>
          </div>
          <div class="set-list">
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">本機資料量</div>
                <div class="set-desc">目前所有習慣、記帳、便利貼、專案共約 <span class="num">${approxKb}</span> KB（遠低於 Firebase 1 GB 免費額度）</div>
              </div>
              <div class="set-ctrl">
                <button type="button" class="btn-sec" data-act="exportMonthJson">匯出本月歸檔 JSON</button>
              </div>
            </div>
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">雲端同步架構（規劃就緒）</div>
                <div class="set-desc">熱資料走 Firebase Firestore（筆電／桌機／手機即時同步），舊月份打包為 YYYY-MM.json 歸檔至 Google Drive</div>
              </div>
              <div class="set-ctrl">
                <span class="g-badge set-status-pill">待綁定 Firebase 專案</span>
              </div>
            </div>
          </div>
        </section>
      `;
    } else if (UI.setTab === 'google') {
      body = `
        <section class="card set-card">
          <div class="card-head set-card-head">
            <h2>${ic('cal', 'ic-sm')}<span>Google Calendar &amp; Tasks</span></h2>
            <span class="g-badge set-status-pill${G.connected ? ' live' : ''}">${G.connected ? '已連線' : '未連線'}</span>
          </div>
          <div class="set-list">
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">${G.connected ? `已連線：${esc(G.email || 'Google 帳號')}` : '尚未連線'}</div>
                <div class="set-desc">${G.connected ? `已載入 ${G.calendars.length} 個日曆與 ${G.taskLists.length} 個 Tasks 清單` : '請切回動態島 → 設定 → Google 日曆完成 OAuth 登入'}</div>
              </div>
              <div class="set-ctrl">
                <button type="button" class="btn-pri" data-act="syncNow" ${G.syncing ? 'disabled' : ''}>${G.syncing ? '同步中…' : '立即同步'}</button>
              </div>
            </div>
          </div>
        </section>
      `;
    } else if (UI.setTab === 'pomo') {
      body = `
        <section class="card set-card">
          <div class="card-head set-card-head">
            <h2>${ic('clock', 'ic-sm')}<span>番茄鐘與鬧鈴提醒</span></h2>
          </div>
          <div class="set-list">
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">番茄鐘持續鬧鈴預覽</div>
                <div class="set-desc">時間到時持續播放鬧鈴聲並在動態島頂部顯示，直到手動按「停止鬧鈴」</div>
              </div>
              <div class="set-ctrl">
                <button type="button" class="btn-pri" data-act="testPomoAlarm">測試鬧鈴聲</button>
                <button type="button" class="btn-sec" data-act="testNotify">測試一般提醒</button>
              </div>
            </div>
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">專注時間（分鐘）</div>
                <div class="set-desc">預設 25 分鐘，儲存後同步套用至動態島</div>
              </div>
              <div class="set-ctrl">
                <div class="set-num-group">
                  <input type="number" min="1" max="120" class="sheet-in num set-num-in" value="${isSet.focusMin}" data-isnum="focusMin" aria-label="專注時間（分鐘）">
                  <span class="set-num-unit">分鐘</span>
                </div>
              </div>
            </div>
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">短休息（分鐘）</div>
                <div class="set-desc">預設 5 分鐘</div>
              </div>
              <div class="set-ctrl">
                <div class="set-num-group">
                  <input type="number" min="1" max="60" class="sheet-in num set-num-in" value="${isSet.shortMin}" data-isnum="shortMin" aria-label="短休息（分鐘）">
                  <span class="set-num-unit">分鐘</span>
                </div>
              </div>
            </div>
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">長休息（分鐘）</div>
                <div class="set-desc">預設 15 分鐘</div>
              </div>
              <div class="set-ctrl">
                <div class="set-num-group">
                  <input type="number" min="1" max="60" class="sheet-in num set-num-in" value="${isSet.longMin}" data-isnum="longMin" aria-label="長休息（分鐘）">
                  <span class="set-num-unit">分鐘</span>
                </div>
              </div>
            </div>
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">全域快捷鍵</div>
                <div class="set-desc set-kbd-row">
                  <span>切換主視窗／動態島</span><kbd class="set-kbd">Alt+Shift+D</kbd>
                  <span class="set-kbd-sep">・</span>
                  <span>番茄鐘</span><kbd class="set-kbd">Alt+Shift+P</kbd>
                </div>
              </div>
            </div>
          </div>
        </section>
      `;
    } else {
      body = `
        <section class="card set-card">
          <div class="card-head set-card-head">
            <h2>${ic('settings', 'ic-sm')}<span>關於 Focus Island</span></h2>
            <span class="set-ver-badge num">v0.6.6</span>
          </div>
          <div class="set-list">
            <div class="set-row">
              <div class="set-info">
                <div class="set-title">Focus Island v0.6.6</div>
                <div class="set-desc">自動從 GitHub Releases 檢查並安裝新版</div>
              </div>
              <div class="set-ctrl">
                <button type="button" class="btn-sec" data-act="checkUpd">檢查更新</button>
              </div>
            </div>
            <div class="set-row set-row-danger">
              <div class="set-info">
                <div class="set-title">完全終止 Focus Island</div>
                <div class="set-desc">關閉主視窗、動態島與背景常駐程式</div>
              </div>
              <div class="set-ctrl">
                <button type="button" class="btn-sec danger set-quit-btn" data-act="quitApp">結束程式</button>
              </div>
            </div>
          </div>
        </section>
      `;
    }

    return `
      <div class="page-head">
        <div>
          <h1>設定中心</h1>
          <p>統一管理儀表板、動態島與雲端同步設定</p>
        </div>
      </div>

      <div class="set-layout">
        <aside class="card compact set-nav" aria-label="設定分類">
          ${NAV_GROUPS.map(g => `
            <div class="set-group-label">${esc(g.label)}</div>
            ${g.items.map(([id, icon, label]) => `
              <button type="button" class="tt-list-item set-nav-item${UI.setTab === id ? ' on' : ''}" data-act="setTab" data-id="${id}"${UI.setTab === id ? ' aria-current="page"' : ''}>
                ${ic(icon, 'ic-sm')}
                <span>${esc(label)}</span>
              </button>
            `).join('')}
          `).join('')}
        </aside>
        <div class="set-content">${body}</div>
      </div>
    `;
  }

  FI.registerView('settings', {
    render: renderSettings,
    onClick(e) {
      const accBtn = e.target.closest('[data-act="accent"]');
      if (accBtn && UI.view === 'settings') {
        DB.accent = accBtn.dataset.id;
        saveDB();
        applyTheme();
        render();
        return true;
      }
      return false;
    },
    actions: {
      setTab(id) { UI.setTab = id; render(); },
      setTheme(id) { DB.theme = id; saveDB(); applyTheme(); render(); },
      isSetSeg(id) {
        const [k, v] = id.split('|');
        const s = jget('fi_set', {});
        s[k] = v;
        jset('fi_set', s);
        render();
        showToast('已更新動態島設定（切回動態島時生效）');
      },
      navMove(id) {
        const [k, dirStr] = id.split('|');
        const dir = parseInt(dirStr, 10);
        const order = getOrderedNavItems().map(it => it[0]);
        const idx = order.indexOf(k);
        const nextIdx = idx + dir;
        if (idx >= 0 && nextIdx >= 0 && nextIdx < order.length) {
          [order[idx], order[nextIdx]] = [order[nextIdx], order[idx]];
          DB.navOrder = order;
          saveDB();
          render();
        }
      },
      navReset() {
        DB.navOrder = [];
        saveDB();
        showToast('已恢復預設側邊欄順序');
        render();
      },
      syncNow() { syncGoogle(true); },
      testWaterRem() {
        const s = jget('fi_set', {});
        const goal = Math.max(1, Number(s.waterGoal) || 2000);
        const unit = s.waterUnit || 'ml';
        const d = FI.todayStr();
        const cur = Number(jget('fi_water_logs', {})[d] ?? DB.habitLogs?.[d]?.water ?? 0);
        invoke('show_notification', {
          payload: {
            id: uid(),
            title: '喝水提醒',
            body: `記得補充水分！目前進度 ${cur}/${goal} ${unit}`,
            time_label: '',
            kind: 'habit',
            task_id: 'water',
            list_id: null
          }
        }).catch(() => {});
        showToast('已發送測試喝水提醒至動態島');
      },
      testPomoAlarm() {
        jset('fi_pomo_alarm', {
          id: uid(),
          title: '番茄鐘鬧鈴測試',
          body: '時間到時會持續響鈴，點擊動態島或番茄鐘頁的「停止鬧鈴」即可靜音',
          test: true,
          startedAt: Date.now()
        });
        showToast('已觸發番茄鐘鬧鈴，點擊動態島「停止鬧鈴」即可關閉');
      },
      testNotify() {
        invoke('show_notification', {
          payload: {
            id: uid(),
            title: '測試獨立提醒視窗',
            body: '黑底白字＋主題強調色，點「稍後提醒」可選擇延後時段',
            time_label: '',
            kind: 'task',
            task_id: null,
            list_id: null
          }
        }).catch(() => {});
      },
      checkUpd() {
        showToast('正在檢查更新…');
        invoke('check_update').then(info => {
          if (info && info.version) showToast(`發現新版本 v${info.version}，可於動態島「設定 → 關於」安裝`);
          else showToast('目前已是最新版本');
        }).catch(e => showToast('檢查更新失敗：' + e));
      },
      quitApp() { invoke('quit_app').catch(() => {}); }
    },
    onChange(e) {
      if (e.target.dataset.dashchk) {
        DB[e.target.dataset.dashchk] = e.target.checked;
        saveDB();
        applyTheme();
        return true;
      }
      if (e.target.dataset.ischk) {
        const s = jget('fi_set', {});
        const k = e.target.dataset.ischk;
        s[k] = e.target.checked;
        jset('fi_set', s);
        if (k === 'waterRemOn') {
          const wh = DB.habits.find(h => h.id === 'water');
          if (wh) {
            if (s.waterRemOn) {
              wh.remMode = 'interval';
              wh.remEveryMin = Math.max(5, Number(s.waterRemEvery) || 60);
              wh.remStart = s.waterRemStart || '09:00';
              wh.remEnd = s.waterRemEnd || '22:00';
            } else if (wh.remMode === 'interval') {
              wh.remMode = 'none';
            }
            saveDB();
          }
          render();
        }
        showToast('已儲存動態島設定');
        return true;
      }
      if (e.target.dataset.istime) {
        const s = jget('fi_set', {});
        const k = e.target.dataset.istime;
        if (e.target.value) {
          s[k] = e.target.value;
          jset('fi_set', s);
          const wh = DB.habits.find(h => h.id === 'water');
          if (wh && s.waterRemOn) {
            wh.remStart = s.waterRemStart || '09:00';
            wh.remEnd = s.waterRemEnd || '22:00';
            saveDB();
          }
          showToast('已儲存喝水提醒時段');
        }
        return true;
      }
      if (e.target.dataset.isnum) {
        const s = jget('fi_set', {});
        const k = e.target.dataset.isnum;
        const min = parseInt(e.target.min, 10) || 1;
        const max = parseInt(e.target.max, 10) || 99999;
        const raw = parseInt(e.target.value, 10);
        const val = Number.isFinite(raw) ? Math.min(max, Math.max(min, raw)) : min;
        e.target.value = val;
        s[k] = val;
        jset('fi_set', s);
        if (k === 'waterGoal' || k === 'waterStep' || k === 'waterRemEvery') {
          const wh = DB.habits.find(h => h.id === 'water');
          if (wh) {
            if (k === 'waterGoal') wh.goal = val;
            if (k === 'waterStep') wh.step = val;
            if (k === 'waterRemEvery' && s.waterRemOn) wh.remEveryMin = val;
            saveDB();
          }
        }
        showToast('已儲存設定');
        return true;
      }
      return false;
    }
  });
})();
