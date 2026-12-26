mod google;
mod habitify;

use serde::Serialize;
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, LogicalPosition, LogicalSize, Manager,
};
use tauri_plugin_autostart::ManagerExt;
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};
use tauri_plugin_updater::UpdaterExt;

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
    let toggle_pomo = MenuItem::with_id(app, "pomo", "🍅 開始 / 暫停番茄鐘 (Alt+Shift+P)", true, None::<&str>)?;
    let toggle_island = MenuItem::with_id(app, "island", "🏝 展開 / 收合動態島 (Alt+Shift+I)", true, None::<&str>)?;
    let open_settings = MenuItem::with_id(app, "settings", "⚙️ 設定", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "✕ 結束 Focus Island", true, None::<&str>)?;

    let menu = Menu::with_items(app, &[&toggle_pomo, &toggle_island, &open_settings, &quit])?;

    let mut builder = TrayIconBuilder::new()
        .menu(&menu)
        .tooltip("Focus Island — 專注動態島")
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "pomo" => {
                let _ = app.emit("tray-pomo-toggle", ());
            }
            "island" => {
                let _ = app.emit("tray-island-toggle", ());
            }
            "settings" => {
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
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.show();
                }
                let _ = app.emit("tray-island-toggle", ());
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

    let handle = app.handle().clone();
    let _ = app.global_shortcut().on_shortcut(pomo_shortcut, move |_app, _s, event| {
        if event.state == ShortcutState::Pressed {
            let _ = handle.emit("shortcut-pomo-toggle", ());
        }
    });

    let handle2 = app.handle().clone();
    let _ = app.global_shortcut().on_shortcut(island_shortcut, move |_app, _s, event| {
        if event.state == ShortcutState::Pressed {
            let _ = handle2.emit("shortcut-island-toggle", ());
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
            google::google_log_pomo,
            google::open_external_url,
            habitify::habitify_status,
            habitify::habitify_save_key,
            habitify::habitify_logout,
            habitify::habitify_get_journal,
            habitify::habitify_complete,
            habitify::habitify_undo,
            habitify::habitify_add_log
        ])
        .setup(|app| {
            setup_tray(app)?;
            setup_shortcuts(app);
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Focus Island");
}
