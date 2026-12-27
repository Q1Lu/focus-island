mod google;

use serde::Serialize;
use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, LogicalPosition, LogicalSize, Manager, WindowEvent,
};
use tauri_plugin_autostart::ManagerExt;
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};
use tauri_plugin_updater::UpdaterExt;

static DASHBOARD_OPEN: AtomicBool = AtomicBool::new(false);

#[derive(Serialize)]
struct MonitorInfo {
    index: usize,
    name: String,
    x: f64,
    y: f64,
    width: f64,
    height: f64,
    scale_factor: f64,
    is_primary: bool,
}

#[derive(Serialize)]
struct CursorPos {
    x: f64,
    y: f64,
}

fn switch_to_dashboard(app: &AppHandle) -> Result<(), String> {
    DASHBOARD_OPEN.store(true, Ordering::SeqCst);
    if let Some(main_win) = app.get_webview_window("main") {
        let _ = main_win.hide();
    }
    if let Some(dash_win) = app.get_webview_window("dashboard") {
        let _ = dash_win.unminimize();
        dash_win.show().map_err(|e| e.to_string())?;
        let _ = dash_win.set_focus();
    }
    let _ = app.emit("mode-changed", "dashboard");
    Ok(())
}

fn switch_to_island(app: &AppHandle) -> Result<(), String> {
    DASHBOARD_OPEN.store(false, Ordering::SeqCst);
    if let Some(dash_win) = app.get_webview_window("dashboard") {
        let _ = dash_win.hide();
    }
    if let Some(main_win) = app.get_webview_window("main") {
        main_win.show().map_err(|e| e.to_string())?;
        let _ = main_win.set_always_on_top(true);
    }
    let _ = app.emit("mode-changed", "island");
    Ok(())
}

#[tauri::command]
fn open_dashboard(app: AppHandle) -> Result<(), String> {
    switch_to_dashboard(&app)
}

#[tauri::command]
fn open_island(app: AppHandle) -> Result<(), String> {
    switch_to_island(&app)
}

#[derive(Serialize, serde::Deserialize, Clone)]
struct NotificationPayload {
    id: String,
    title: String,
    body: String,
    time_label: String,
    kind: String,
    task_id: Option<String>,
    list_id: Option<String>,
}

#[tauri::command]
fn show_notification(app: AppHandle, payload: NotificationPayload) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("notify") {
        let w = 368.0_f64;
        let h = 182.0_f64;
        if let Ok(Some(m)) = win.primary_monitor() {
            let sf = m.scale_factor();
            let mx = m.position().x as f64 / sf;
            let my = m.position().y as f64 / sf;
            let mw = m.size().width as f64 / sf;
            let mh = m.size().height as f64 / sf;
            let x = mx + mw - w - 16.0;
            let y = my + mh - h - 58.0;
            let _ = win.set_size(LogicalSize::new(w, h));
            let _ = win.set_position(LogicalPosition::new(x, y));
        }
        win.show().map_err(|e| e.to_string())?;
        let _ = win.set_always_on_top(true);
    }
    let _ = app.emit("notify-push", payload);
    Ok(())
}

#[tauri::command]
fn resize_notification(app: AppHandle, height: f64) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("notify") {
        let w = 368.0_f64;
        let h = height.clamp(160.0, 460.0);
        if let Ok(Some(m)) = win.primary_monitor() {
            let sf = m.scale_factor();
            let mx = m.position().x as f64 / sf;
            let my = m.position().y as f64 / sf;
            let mw = m.size().width as f64 / sf;
            let mh = m.size().height as f64 / sf;
            let x = mx + mw - w - 16.0;
            let y = my + mh - h - 58.0;
            let _ = win.set_size(LogicalSize::new(w, h));
            let _ = win.set_position(LogicalPosition::new(x, y));
        }
    }
    Ok(())
}

#[tauri::command]
fn hide_notification(app: AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("notify") {
        win.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn open_sticky(app: AppHandle, note_id: Option<String>) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("sticky") {
        let _ = win.unminimize();
        win.show().map_err(|e| e.to_string())?;
        let _ = win.set_focus();
    }
    let _ = app.emit("sticky-open", note_id.unwrap_or_default());
    Ok(())
}

#[tauri::command]
fn hide_sticky(app: AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("sticky") {
        win.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn set_sticky_topmost(app: AppHandle, enabled: bool) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("sticky") {
        win.set_always_on_top(enabled).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn sticky_sync(app: AppHandle) -> Result<(), String> {
    let _ = app.emit("sticky-updated", ());
    Ok(())
}

#[tauri::command]
fn notify_done_event(app: AppHandle, task_id: String, list_id: String) -> Result<(), String> {
    let _ = app.emit("notify-task-done", serde_json::json!({ "taskId": task_id, "listId": list_id }));
    Ok(())
}

#[tauri::command]
fn is_dashboard_open() -> bool {
    DASHBOARD_OPEN.load(Ordering::SeqCst)
}

#[tauri::command]
fn get_monitors(app: AppHandle) -> Result<Vec<MonitorInfo>, String> {
    let win = app
        .get_webview_window("main")
        .ok_or_else(|| "main window not found".to_string())?;
    let primary = win.primary_monitor().map_err(|e| e.to_string())?;
    let primary_pos = primary.as_ref().map(|m| *m.position());
    let monitors = win.available_monitors().map_err(|e| e.to_string())?;

    Ok(monitors
        .into_iter()
        .enumerate()
        .map(|(idx, m)| {
            let sf = m.scale_factor();
            let pos = m.position();
            let size = m.size();
            let is_primary = primary_pos.map(|p| p == *pos).unwrap_or(idx == 0);
            MonitorInfo {
                index: idx,
                name: m
                    .name()
                    .cloned()
                    .unwrap_or_else(|| format!("螢幕 {}", idx + 1)),
                x: pos.x as f64 / sf,
                y: pos.y as f64 / sf,
                width: size.width as f64 / sf,
                height: size.height as f64 / sf,
                scale_factor: sf,
                is_primary,
            }
        })
        .collect())
}

#[tauri::command]
fn get_cursor_pos(app: AppHandle) -> Result<CursorPos, String> {
    let win = app
        .get_webview_window("main")
        .ok_or_else(|| "main window not found".to_string())?;
    let sf = win.scale_factor().unwrap_or(1.0);
    let pos = win.cursor_position().map_err(|e| e.to_string())?;
    Ok(CursorPos {
        x: pos.x / sf,
        y: pos.y / sf,
    })
}

#[tauri::command]
fn set_island_bounds(app: AppHandle, x: f64, y: f64, width: f64, height: f64) -> Result<(), String> {
    let win = app
        .get_webview_window("main")
        .ok_or_else(|| "main window not found".to_string())?;
    win.set_size(LogicalSize::new(width.max(60.0), height.max(6.0)))
        .map_err(|e| e.to_string())?;
    win.set_position(LogicalPosition::new(x, y))
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn quit_app(app: AppHandle) {
    app.exit(0);
}

#[tauri::command]
fn set_window_visible(app: AppHandle, visible: bool) -> Result<(), String> {
    if visible && DASHBOARD_OPEN.load(Ordering::SeqCst) {
        return Ok(());
    }
    let win = app
        .get_webview_window("main")
        .ok_or_else(|| "main window not found".to_string())?;
    if visible {
        win.show().map_err(|e| e.to_string())?;
        let _ = win.set_always_on_top(true);
    } else {
        win.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn set_always_on_top(app: AppHandle, enabled: bool) -> Result<(), String> {
    let win = app
        .get_webview_window("main")
        .ok_or_else(|| "main window not found".to_string())?;
    win.set_always_on_top(enabled).map_err(|e| e.to_string())
}

#[tauri::command]
fn is_fullscreen_active() -> bool {
    #[cfg(target_os = "windows")]
    {
        use windows_sys::Win32::UI::Shell::{
            SHQueryUserNotificationState, QUNS_BUSY, QUNS_PRESENTATION_MODE,
            QUNS_RUNNING_D3D_FULL_SCREEN,
        };
        unsafe {
            let mut state = 0i32;
            if SHQueryUserNotificationState(&mut state) == 0 {
                return state == QUNS_BUSY
                    || state == QUNS_RUNNING_D3D_FULL_SCREEN
                    || state == QUNS_PRESENTATION_MODE;
            }
        }
        false
    }
    #[cfg(not(target_os = "windows"))]
    {
        false
    }
}

#[tauri::command]
fn get_autostart(app: AppHandle) -> Result<bool, String> {
    app.autolaunch().is_enabled().map_err(|e| e.to_string())
}

#[tauri::command]
fn set_autostart(app: AppHandle, enabled: bool) -> Result<(), String> {
    let manager = app.autolaunch();
    if enabled {
        manager.enable().map_err(|e| e.to_string())
    } else {
        manager.disable().map_err(|e| e.to_string())
    }
}

fn setup_tray(app: &tauri::App) -> tauri::Result<()> {
    let toggle_dashboard = MenuItem::with_id(app, "dashboard", "📊 開啟 / 切回動態島 (Alt+Shift+D)", true, None::<&str>)?;
    let toggle_pomo = MenuItem::with_id(app, "pomo", "🍅 開始 / 暫停番茄鐘 (Alt+Shift+P)", true, None::<&str>)?;
    let toggle_island = MenuItem::with_id(app, "island", "🏝 展開 / 收合動態島 (Alt+Shift+I)", true, None::<&str>)?;
    let open_settings = MenuItem::with_id(app, "settings", "⚙️ 設定", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "✕ 結束 Focus Island", true, None::<&str>)?;

    let menu = Menu::with_items(app, &[&toggle_dashboard, &toggle_pomo, &toggle_island, &open_settings, &quit])?;

    let mut builder = TrayIconBuilder::new()
        .menu(&menu)
        .tooltip("Focus Island — 專注動態島 & 生活儀表板")
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "dashboard" => {
                if DASHBOARD_OPEN.load(Ordering::SeqCst) {
                    let _ = switch_to_island(app);
                } else {
                    let _ = switch_to_dashboard(app);
                }
            }
            "pomo" => {
                let _ = app.emit("tray-pomo-toggle", ());
            }
            "island" => {
                if DASHBOARD_OPEN.load(Ordering::SeqCst) {
                    let _ = switch_to_island(app);
                }
                let _ = app.emit("tray-island-toggle", ());
            }
            "settings" => {
                if DASHBOARD_OPEN.load(Ordering::SeqCst) {
                    let _ = switch_to_island(app);
                }
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.show();
                    let _ = w.set_focus();
                }
                let _ = app.emit("tray-open-settings", ());
            }
            "quit" => {
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                if DASHBOARD_OPEN.load(Ordering::SeqCst) {
                    if let Some(w) = app.get_webview_window("dashboard") {
                        let _ = w.unminimize();
                        let _ = w.show();
                        let _ = w.set_focus();
                    }
                } else {
                    if let Some(w) = app.get_webview_window("main") {
                        let _ = w.show();
                    }
                    let _ = app.emit("tray-island-toggle", ());
                }
            }
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    builder.build(app)?;
    Ok(())
}

fn setup_shortcuts(app: &tauri::App) {
    let pomo_shortcut = Shortcut::new(Some(Modifiers::ALT | Modifiers::SHIFT), Code::KeyP);
    let island_shortcut = Shortcut::new(Some(Modifiers::ALT | Modifiers::SHIFT), Code::KeyI);
    let dash_shortcut = Shortcut::new(Some(Modifiers::ALT | Modifiers::SHIFT), Code::KeyD);

    let handle = app.handle().clone();
    let _ = app.global_shortcut().on_shortcut(pomo_shortcut, move |_app, _s, event| {
        if event.state == ShortcutState::Pressed {
            let _ = handle.emit("shortcut-pomo-toggle", ());
        }
    });

    let handle2 = app.handle().clone();
    let _ = app.global_shortcut().on_shortcut(island_shortcut, move |_app, _s, event| {
        if event.state == ShortcutState::Pressed {
            if DASHBOARD_OPEN.load(Ordering::SeqCst) {
                let _ = switch_to_island(&handle2);
            }
            let _ = handle2.emit("shortcut-island-toggle", ());
        }
    });

    let handle3 = app.handle().clone();
    let _ = app.global_shortcut().on_shortcut(dash_shortcut, move |_app, _s, event| {
        if event.state == ShortcutState::Pressed {
            if DASHBOARD_OPEN.load(Ordering::SeqCst) {
                let _ = switch_to_island(&handle3);
            } else {
                let _ = switch_to_dashboard(&handle3);
            }
        }
    });
}

#[derive(Serialize)]
struct UpdateInfo {
    version: String,
    body: String,
}

#[tauri::command]
async fn check_update(app: AppHandle) -> Result<Option<UpdateInfo>, String> {
    let updater = app.updater().map_err(|e| e.to_string())?;
    match updater.check().await.map_err(|e| e.to_string())? {
        Some(update) => Ok(Some(UpdateInfo {
            version: update.version,
            body: update.body.unwrap_or_default(),
        })),
        None => Ok(None),
    }
}

#[tauri::command]
async fn install_update(app: AppHandle) -> Result<(), String> {
    let updater = app.updater().map_err(|e| e.to_string())?;
    if let Some(update) = updater.check().await.map_err(|e| e.to_string())? {
        update
            .download_and_install(|_, _| {}, || {})
            .await
            .map_err(|e| e.to_string())?;
        app.restart();
    }
    Ok(())
}

fn pomo_logs_path(app: &AppHandle) -> Result<std::path::PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("pomodoro_logs.json"))
}

#[tauri::command]
fn load_pomo_logs(app: AppHandle) -> Result<String, String> {
    let path = pomo_logs_path(&app)?;
    if !path.exists() {
        return Ok("[]".to_string());
    }
    std::fs::read_to_string(&path).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_pomo_logs(app: AppHandle, data: String) -> Result<String, String> {
    let path = pomo_logs_path(&app)?;
    std::fs::write(&path, data).map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().to_string())
}

#[tauri::command]
fn get_pomo_logs_path(app: AppHandle) -> Result<String, String> {
    let path = pomo_logs_path(&app)?;
    Ok(path.to_string_lossy().to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![
            open_dashboard,
            open_island,
            is_dashboard_open,
            show_notification,
            resize_notification,
            hide_notification,
            notify_done_event,
            open_sticky,
            hide_sticky,
            set_sticky_topmost,
            sticky_sync,
            load_pomo_logs,
            save_pomo_logs,
            get_pomo_logs_path,
            get_monitors,
            get_cursor_pos,
            set_island_bounds,
            set_window_visible,
            set_always_on_top,
            is_fullscreen_active,
            get_autostart,
            set_autostart,
            quit_app,
            check_update,
            install_update,
            google::google_status,
            google::google_save_creds,
            google::google_login,
            google::google_logout,
            google::google_list_calendars,
            google::google_get_events,
            google::google_get_tasks,
            google::google_add_task,
            google::google_toggle_task,
            google::google_update_task_notes,
            google::google_log_pomo,
            google::open_external_url
        ])
        .setup(|app| {
            setup_tray(app)?;
            setup_shortcuts(app);
            if let Some(dash) = app.get_webview_window("dashboard") {
                let app_handle = app.handle().clone();
                dash.on_window_event(move |event| {
                    if let WindowEvent::CloseRequested { api, .. } = event {
                        api.prevent_close();
                        let _ = switch_to_island(&app_handle);
                    }
                });
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Focus Island");
}
