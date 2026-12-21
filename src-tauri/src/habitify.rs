use chrono::Local;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

const BASE: &str = "https://api.habitify.me/v2";

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
struct HabitifyStore {
    api_key: String,
}

#[derive(Debug, Serialize)]
pub struct HabitifyStatus {
    pub connected: bool,
}

#[derive(Debug, Serialize)]
pub struct HabitItem {
    pub id: String,
    pub name: String,
    pub status: String,
    pub done: bool,
    pub current: f64,
    pub target: f64,
    pub unit: String,
    pub streak: i64,
    pub is_duration: bool,
}

fn store_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("habitify_auth.json"))
}

fn load_key(app: &AppHandle) -> String {
    store_path(app)
        .ok()
        .and_then(|p| fs::read_to_string(p).ok())
        .and_then(|s| serde_json::from_str::<HabitifyStore>(&s).ok())
        .map(|s| s.api_key)
        .unwrap_or_default()
}

fn save_key(app: &AppHandle, api_key: String) -> Result<(), String> {
    let path = store_path(app)?;
    let txt = serde_json::to_string_pretty(&HabitifyStore { api_key }).map_err(|e| e.to_string())?;
    fs::write(path, txt).map_err(|e| e.to_string())
}

fn today_ymd() -> String {
    Local::now().format("%Y-%m-%d").to_string()
}

fn num_at(v: &Value, keys: &[&str]) -> Option<f64> {
    for k in keys {
        if let Some(n) = v.get(*k).and_then(|x| x.as_f64()) {
            return Some(n);
        }
    }
    None
}

fn str_at(v: &Value, keys: &[&str]) -> Option<String> {
    for k in keys {
        if let Some(s) = v.get(*k).and_then(|x| x.as_str()) {
            if !s.is_empty() {
                return Some(s.to_string());
            }
        }
    }
    None
}

fn parse_habit_item(raw: &Value) -> Option<HabitItem> {
    // Support both flat item and `{ habit: {...}, progress: {...}, status: ... }` shapes
    let h = raw.get("habit").filter(|x| x.is_object()).unwrap_or(raw);
    let id = str_at(h, &["id", "habitId", "_id"])
        .or_else(|| str_at(raw, &["id", "habitId"]))?;
    let name = str_at(h, &["name", "title"])
        .or_else(|| str_at(raw, &["name", "title"]))
        .unwrap_or_else(|| "未命名習慣".to_string());

    let status = str_at(raw, &["status", "dayStatus"])
        .or_else(|| str_at(h, &["status"]))
        .unwrap_or_else(|| "in_progress".to_string())
        .to_lowercase();

    let prog = raw
        .get("progress")
        .or_else(|| h.get("progress"))
        .unwrap_or(&Value::Null);
    let goal = h
        .get("goal")
        .or_else(|| raw.get("goal"))
        .unwrap_or(&Value::Null);

    let current = num_at(prog, &["currentValue", "current_value", "value", "completed"])
        .or_else(|| num_at(raw, &["currentValue", "current_value", "loggedValue"]))
        .unwrap_or(0.0);

    let target = num_at(prog, &["targetValue", "target_value", "goalValue", "target"])
        .or_else(|| num_at(goal, &["value", "targetValue", "target"]))
        .or_else(|| num_at(h, &["goalValue", "targetValue"]))
        .unwrap_or(1.0)
        .max(1.0);

    let unit = str_at(prog, &["unitType", "unit_type", "unit"])
        .or_else(|| str_at(goal, &["unitType", "unit_type", "unit"]))
        .or_else(|| str_at(h, &["unitType", "unit_type", "unit"]))
        .unwrap_or_default();

    let streak = raw
        .get("streak")
        .and_then(|s| s.as_i64().or_else(|| s.get("current").and_then(|x| x.as_i64())))
        .or_else(|| h.get("streak").and_then(|s| s.as_i64()))
        .unwrap_or(0);

    let done = status == "completed"
        || status == "done"
        || raw.get("isCompleted").and_then(|x| x.as_bool()) == Some(true)
        || (target > 0.0 && current >= target);

    let u_low = unit.to_lowercase();
    let is_duration = matches!(
        u_low.as_str(),
        "min" | "mins" | "minute" | "minutes" | "hr" | "hrs" | "hour" | "hours" | "sec" | "seconds"
    );

    Some(HabitItem {
        id,
        name,
        status,
        done,
        current,
        target,
        unit,
        streak,
        is_duration,
    })
}

#[tauri::command]
pub fn habitify_status(app: AppHandle) -> HabitifyStatus {
    HabitifyStatus {
        connected: !load_key(&app).trim().is_empty(),
    }
}

#[tauri::command]
pub async fn habitify_save_key(app: AppHandle, api_key: String) -> Result<HabitifyStatus, String> {
    let key = api_key.trim().to_string();
    if key.is_empty() {
        return Err("請填入 Habitify API Key".to_string());
    }
    // Validate key immediately against /v2/habits?limit=1
    let client = reqwest::Client::new();
    let resp = client
        .get(format!("{BASE}/habits?limit=1"))
        .header("X-API-Key", &key)
        .send()
        .await
        .map_err(|e| format!("無法連線至 Habitify：{e}"))?;

    if !resp.status().is_success() {
        let code = resp.status();
        let body: Value = resp.json().await.unwrap_or_default();
        let msg = body["message"]
            .as_str()
            .or_else(|| body["error"].as_str())
            .unwrap_or("API Key 無效或無權限");
        return Err(format!("Habitify 驗證失敗（{code}）：{msg}"));
    }

    save_key(&app, key)?;
    Ok(HabitifyStatus { connected: true })
}

#[tauri::command]
pub fn habitify_logout(app: AppHandle) -> Result<HabitifyStatus, String> {
    save_key(&app, String::new())?;
    Ok(HabitifyStatus { connected: false })
}

#[tauri::command]
pub async fn habitify_get_journal(
    app: AppHandle,
    date: Option<String>,
) -> Result<Vec<HabitItem>, String> {
    let key = load_key(&app);
    if key.trim().is_empty() {
        return Err("尚未設定 Habitify API Key".to_string());
    }
    let d = date.filter(|s| !s.is_empty()).unwrap_or_else(today_ymd);
    let client = reqwest::Client::new();
    let resp = client
        .get(format!("{BASE}/habits/journal?date={d}"))
        .header("X-API-Key", &key)
        .send()
        .await
        .map_err(|e| format!("讀取 Habitify 失敗：{e}"))?;

    let status = resp.status();
    let body: Value = resp.json().await.map_err(|e| e.to_string())?;
    if !status.is_success() {
        let msg = body["message"]
            .as_str()
            .or_else(|| body["error"].as_str())
            .unwrap_or("讀取失敗");
        return Err(format!("Habitify 錯誤（{status}）：{msg}"));
    }

    let arr = body
        .as_array()
        .or_else(|| body.get("data").and_then(|x| x.as_array()))
        .or_else(|| body.get("habits").and_then(|x| x.as_array()))
        .or_else(|| body.get("items").and_then(|x| x.as_array()))
        .or_else(|| body.get("data").and_then(|d| d.get("habits")).and_then(|x| x.as_array()))
        .cloned()
        .unwrap_or_default();

    let mut out: Vec<HabitItem> = arr.iter().filter_map(parse_habit_item).collect();
    // Uncompleted habits first
    out.sort_by(|a, b| a.done.cmp(&b.done).then(a.name.cmp(&b.name)));
    Ok(out)
}

#[tauri::command]
pub async fn habitify_complete(
    app: AppHandle,
    habit_id: String,
    date: Option<String>,
) -> Result<(), String> {
    let key = load_key(&app);
    if key.trim().is_empty() {
        return Err("尚未設定 Habitify API Key".to_string());
    }
    let d = date.filter(|s| !s.is_empty()).unwrap_or_else(today_ymd);
    let client = reqwest::Client::new();
    let payload = json!({ "targetDate": d });

    let resp = client
        .post(format!("{BASE}/habits/{habit_id}/logs/complete"))
        .header("X-API-Key", &key)
        .json(&payload)
        .send()
        .await
        .map_err(|e| format!("打卡失敗：{e}"))?;

    if resp.status().is_success() {
        return Ok(());
    }
    // Fallback if endpoint path is /completed
    if resp.status().as_u16() == 404 {
        let resp2 = client
            .post(format!("{BASE}/habits/{habit_id}/logs/completed"))
            .header("X-API-Key", &key)
            .json(&payload)
            .send()
            .await
            .map_err(|e| format!("打卡失敗：{e}"))?;
        if resp2.status().is_success() {
            return Ok(());
        }
        let body: Value = resp2.json().await.unwrap_or_default();
        let msg = body["message"].as_str().unwrap_or("打卡失敗");
        return Err(format!("Habitify 錯誤：{msg}"));
    }

    let body: Value = resp.json().await.unwrap_or_default();
    let msg = body["message"].as_str().unwrap_or("打卡失敗");
    Err(format!("Habitify 錯誤：{msg}"))
}

#[tauri::command]
pub async fn habitify_undo(
    app: AppHandle,
    habit_id: String,
    date: Option<String>,
) -> Result<(), String> {
    let key = load_key(&app);
    if key.trim().is_empty() {
        return Err("尚未設定 Habitify API Key".to_string());
    }
    let d = date.filter(|s| !s.is_empty()).unwrap_or_else(today_ymd);
    let client = reqwest::Client::new();
    let resp = client
        .post(format!("{BASE}/habits/{habit_id}/logs/undo"))
        .header("X-API-Key", &key)
        .json(&json!({ "targetDate": d }))
        .send()
        .await
        .map_err(|e| format!("復原失敗：{e}"))?;

    if !resp.status().is_success() {
        let body: Value = resp.json().await.unwrap_or_default();
        let msg = body["message"].as_str().unwrap_or("復原失敗");
        return Err(format!("Habitify 錯誤：{msg}"));
    }
    Ok(())
}

#[tauri::command]
pub async fn habitify_add_log(
    app: AppHandle,
    habit_id: String,
    value: f64,
    unit: Option<String>,
    date: Option<String>,
) -> Result<(), String> {
    let key = load_key(&app);
    if key.trim().is_empty() {
        return Err("尚未設定 Habitify API Key".to_string());
    }
    let d = date.filter(|s| !s.is_empty()).unwrap_or_else(today_ymd);
    let mut payload = json!({
        "value": value,
        "targetDate": d
    });
    if let Some(u) = unit {
        if !u.trim().is_empty() {
            payload["unit"] = json!(u.trim());
        }
    }

    let client = reqwest::Client::new();
    let resp = client
        .post(format!("{BASE}/habits/{habit_id}/logs"))
        .header("X-API-Key", &key)
        .json(&payload)
        .send()
        .await
        .map_err(|e| format!("記錄進度失敗：{e}"))?;

    if !resp.status().is_success() {
        let body: Value = resp.json().await.unwrap_or_default();
        let msg = body["message"].as_str().unwrap_or("記錄進度失敗");
        return Err(format!("Habitify 錯誤：{msg}"));
    }
    Ok(())
}
