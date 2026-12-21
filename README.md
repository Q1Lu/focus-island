# 🏝️ Focus Island

Windows 桌面動態島（Tauri v2），將日常專注與資訊聚合在螢幕上方的小膠囊中：

- **🍅 番茄鐘**：專注／短休／長休計時、系統通知、提示音、全域快捷鍵（`Alt+Shift+P`）
- **☀️ 今日總覽**：快速待辦＋ 5 秒一鍵復原，並可指定項目直接開番茄鐘
- **📅 Google Calendar & Tasks**（Phase 3）：透過本機 OAuth 取得永久 Refresh Token，雙向同步行程與待辦
- **🏃 Habitify**（Phase 4）：透過 Habitify API v2 在動態島直接一鍵打卡與記錄數值進度
- **🪟 Windows 原生體驗**：透明毛玻璃無邊框置頂、滑鼠懸停展開、全螢幕自動隱藏、系統列常駐、開機自啟

## 下載 Windows 安裝檔

每次推上 `main` 分支時，GitHub Actions 會自動編譯 Windows 安裝檔：
1. 到本 Repo 的 **Actions** 分頁 → 點最新一次成功的 **Build Windows Installer**
2. 在頁面最下方的 **Artifacts** 下載 `focus-island-windows`（內含 `.exe` 安裝檔、`.msi` 與免安裝執行檔）

## 快捷鍵

| 快捷鍵 | 功能 |
|---|---|
| `Alt + Shift + P` | 開始／暫停番茄鐘 |
| `Alt + Shift + I` | 展開／收合動態島 |
| `Esc` | 收合動態島／關閉設定 |
