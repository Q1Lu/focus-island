use serde::Serialize;
use tauri::AppHandle;

#[derive(Debug, Clone, Serialize)]
pub struct WinNotifItem {
    pub id: u32,
    pub app: String,
    pub title: String,
    pub body: String,
    pub created_ms: i64,
}

#[derive(Debug, Clone, Serialize)]
pub struct WinNotifSnapshot {
    pub supported: bool,
    pub access: String,
    pub items: Vec<WinNotifItem>,
    pub error: String,
}

#[cfg(target_os = "windows")]
mod imp {
    use super::{WinNotifItem, WinNotifSnapshot};
    use std::collections::HashSet;
    use std::time::Duration;
    use tauri::{AppHandle, Emitter, Manager};
    use tauri_plugin_opener::OpenerExt;
    use windows::UI::Notifications::Management::{
        UserNotificationListener, UserNotificationListenerAccessStatus,
    };
    use windows::UI::Notifications::{KnownNotificationBindings, NotificationKinds};

    fn status_str(s: UserNotificationListenerAccessStatus) -> String {
        match s {
            UserNotificationListenerAccessStatus::Allowed => "allowed".to_string(),
            UserNotificationListenerAccessStatus::Denied => "denied".to_string(),
            _ => "unspecified".to_string(),
        }
    }

    fn read_toasts(listener: &UserNotificationListener) -> Result<Vec<WinNotifItem>, String> {
        let op = listener
            .GetNotificationsAsync(NotificationKinds::Toast)
            .map_err(|e| e.to_string())?;
        let list = op.get().map_err(|e| e.to_string())?;
        let count = list.Size().map_err(|e| e.to_string())?;
        let generic_name = KnownNotificationBindings::ToastGeneric().map_err(|e| e.to_string())?;

        let mut items = Vec::new();
        for i in 0..count {
            let Ok(un) = list.GetAt(i) else { continue };
            let id = un.Id().unwrap_or(0);
            let app = un
                .AppInfo()
                .and_then(|a| a.DisplayInfo())
                .and_then(|d| d.DisplayName())
                .map(|s| s.to_string())
                .unwrap_or_else(|_| "Windows".to_string());

            let created_ms = un
                .CreationTime()
                .map(|dt| (dt.UniversalTime / 10_000) - 11_644_473_600_000)
                .unwrap_or(0);

            let mut lines: Vec<String> = Vec::new();
            if let Ok(notif) = un.Notification() {
                if let Ok(visual) = notif.Visual() {
                    if let Ok(binding) = visual.GetBinding(&generic_name) {
                        if let Ok(texts) = binding.GetTextElements() {
                            let tlen = texts.Size().unwrap_or(0);
                            for j in 0..tlen {
                                if let Ok(el) = texts.GetAt(j) {
                                    if let Ok(t) = el.Text() {
                                        let s = t.to_string().trim().to_string();
                                        if !s.is_empty() {
                                            lines.push(s);
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            let title = if !lines.is_empty() {
                lines[0].clone()
            } else {
                app.clone()
            };
            let body = if lines.len() > 1 {
                lines[1..].join(" ")
            } else {
                String::new()
            };

            items.push(WinNotifItem {
                id,
                app,
                title,
                body,
                created_ms,
            });
        }

        items.sort_by(|a, b| b.created_ms.cmp(&a.created_ms).then(b.id.cmp(&a.id)));
        Ok(items)
    }

    pub fn snapshot(request_if_needed: bool) -> WinNotifSnapshot {
        let listener = match UserNotificationListener::Current() {
            Ok(l) => l,
            Err(e) => {
                return WinNotifSnapshot {
                    supported: false,
                    access: "unsupported".to_string(),
                    items: vec![],
                    error: format!("系統不支援通知監聽：{e}"),
                };
            }
        };

        let status = if request_if_needed {
            match listener.RequestAccessAsync().and_then(|op| op.get()) {
                Ok(s) => s,
                Err(_) => listener
                    .GetAccessStatus()
                    .unwrap_or(UserNotificationListenerAccessStatus::Unspecified),
            }
        } else {
            listener
                .GetAccessStatus()
                .unwrap_or(UserNotificationListenerAccessStatus::Unspecified)
        };

        if status != UserNotificationListenerAccessStatus::Allowed {
            return WinNotifSnapshot {
                supported: true,
                access: status_str(status),
                items: vec![],
                error: String::new(),
            };
        }

        match read_toasts(&listener) {
            Ok(items) => WinNotifSnapshot {
                supported: true,
                access: "allowed".to_string(),
                items,
                error: String::new(),
            },
            Err(e) => WinNotifSnapshot {
                supported: true,
                access: "allowed".to_string(),
                items: vec![],
                error: e,
            },
        }
    }

    pub fn remove(id: u32) -> Result<(), String> {
        let listener = UserNotificationListener::Current().map_err(|e| e.to_string())?;
        listener.RemoveNotification(id).map_err(|e| e.to_string())
    }

    pub fn clear() -> Result<(), String> {
        let listener = UserNotificationListener::Current().map_err(|e| e.to_string())?;
        listener.ClearNotifications().map_err(|e| e.to_string())
    }

    pub fn open_settings(app: &AppHandle) -> Result<(), String> {
        app.opener()
            .open_url("ms-settings:privacy-notifications", None::<&str>)
            .map_err(|e| e.to_string())
    }

    pub fn spawn_poller(app: AppHandle) {
        std::thread::spawn(move || {
            let mut seen: HashSet<u32> = HashSet::new();
            let mut initialized = false;
            let mut last_ids: Vec<u32> = Vec::new();

            // Wait briefly for webview listeners to mount
            std::thread::sleep(Duration::from_secs(2));

            loop {
                let snap = snapshot(false);
                if snap.access == "allowed" {
                    let cur_ids: Vec<u32> = snap.items.iter().map(|x| x.id).collect();
                    if !initialized {
                        for item in &snap.items {
                            seen.insert(item.id);
                        }
                        initialized = true;
                        last_ids = cur_ids;
                        let _ = app.emit("win-notif-sync", &snap);
                    } else {
                        let mut fresh: Vec<WinNotifItem> = Vec::new();
                        for item in &snap.items {
                            if !seen.contains(&item.id) {
                                seen.insert(item.id);
                                fresh.push(item.clone());
                            }
                        }
                        if cur_ids != last_ids {
                            last_ids = cur_ids;
                            let _ = app.emit("win-notif-sync", &snap);
                        }
                        if !fresh.is_empty() {
                            if let Some(main_win) = app.get_webview_window("main") {
                                if !crate::is_dashboard_open() {
                                    let _ = main_win.show();
                                    let _ = main_win.set_always_on_top(true);
                                }
                            }
                            let _ = app.emit("win-notif-new", &fresh);
                        }
                    }
                }
                std::thread::sleep(Duration::from_secs(2));
            }
        });
    }
}

#[cfg(not(target_os = "windows"))]
mod imp {
    use super::WinNotifSnapshot;
    use tauri::AppHandle;

    pub fn snapshot(_request_if_needed: bool) -> WinNotifSnapshot {
        WinNotifSnapshot {
            supported: false,
            access: "unsupported".to_string(),
            items: vec![],
            error: "僅支援 Windows 系統通知讀取".to_string(),
        }
    }

    pub fn remove(_id: u32) -> Result<(), String> {
        Ok(())
    }

    pub fn clear() -> Result<(), String> {
        Ok(())
    }

    pub fn open_settings(_app: &AppHandle) -> Result<(), String> {
        Ok(())
    }

    pub fn spawn_poller(_app: AppHandle) {}
}

#[tauri::command]
pub fn win_notif_list() -> WinNotifSnapshot {
    imp::snapshot(false)
}

#[tauri::command]
pub fn win_notif_request_access() -> WinNotifSnapshot {
    imp::snapshot(true)
}

#[tauri::command]
pub fn win_notif_remove(id: u32) -> Result<(), String> {
    imp::remove(id)
}

#[tauri::command]
pub fn win_notif_clear() -> Result<(), String> {
    imp::clear()
}

#[tauri::command]
pub fn open_win_notif_settings(app: AppHandle) -> Result<(), String> {
    imp::open_settings(&app)
}

pub fn spawn_poller(app: AppHandle) {
    imp::spawn_poller(app);
}
