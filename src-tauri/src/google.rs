use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine as _};
use chrono::{DateTime, Days, Local, NaiveDate, NaiveTime, TimeZone};
use rand::Rng;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::fs;
use std::io::{Read, Write};
use std::net::TcpListener;
use std::path::PathBuf;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager};
use tauri_plugin_opener::OpenerExt;
use url::Url;

const SCOPES: &str = "https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly https://www.googleapis.com/auth/tasks";

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct GoogleAuthStore {
    pub client_id: String,
    pub client_secret: String,
    pub access_token: String,
    pub refresh_token: String,
    pub expires_at: u64,
    pub email: String,
}

#[derive(Debug, Serialize)]
pub struct GoogleStatus {
    pub connected: bool,
    pub has_creds: bool,
    pub client_id: String,
    pub has_secret: bool,
    pub email: String,
}

#[derive(Debug, Serialize)]
pub struct GCalendar {
    pub id: String,
    pub name: String,
    pub primary: bool,
    pub color: String,
}

#[derive(Debug, Serialize)]
pub struct CalEvent {
    pub id: String,
    pub cal_id: String,
    pub title: String,
    pub date: String,
    pub end_date: String,
    pub multi_day: bool,
    pub start: String,
    pub end: String,
    pub start_ms: Option<i64>,
    pub end_ms: Option<i64>,
    pub all_day: bool,
    pub meet_url: String,
    pub location: String,
    pub reminder_mins: Vec<i64>,
}

#[derive(Debug, Serialize)]
pub struct GTaskList {
    pub id: String,
    pub title: String,
}

#[derive(Debug, Serialize)]
pub struct GTask {
    pub id: String,
    pub list_id: String,
    pub list_title: String,
    pub title: String,
    pub notes: String,
    pub due: String,
    pub done: bool,
    pub completed_at: String,
}

#[derive(Debug, Serialize)]
pub struct TasksPayload {
    pub default_list_id: String,
    pub lists: Vec<GTaskList>,
    pub tasks: Vec<GTask>,
}

fn now_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}

fn auth_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("google_auth.json"))
}

fn load_store(app: &AppHandle) -> GoogleAuthStore {
    auth_path(app)
        .ok()
        .and_then(|p| fs::read_to_string(p).ok())
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

fn save_store(app: &AppHandle, store: &GoogleAuthStore) -> Result<(), String> {
    let path = auth_path(app)?;
    let txt = serde_json::to_string_pretty(store).map_err(|e| e.to_string())?;
    fs::write(path, txt).map_err(|e| e.to_string())
}

fn rand_urlsafe(len: usize) -> String {
    let mut bytes = vec![0u8; len];
    rand::thread_rng().fill(&mut bytes[..]);
    URL_SAFE_NO_PAD.encode(bytes)
}

fn make_status(store: &GoogleAuthStore) -> GoogleStatus {
    GoogleStatus {
        connected: !store.refresh_token.is_empty()
            || (!store.access_token.is_empty() && store.expires_at > now_secs()),
        has_creds: !store.client_id.trim().is_empty(),
        client_id: store.client_id.clone(),
        has_secret: !store.client_secret.trim().is_empty(),
        email: store.email.clone(),
    }
}

async fn get_valid_token(app: &AppHandle) -> Result<String, String> {
    let mut store = load_store(app);
    if !store.access_token.is_empty() && store.expires_at > now_secs() + 60 {
        return Ok(store.access_token);
    }
    if store.refresh_token.is_empty() {
        return Err("尚未登入 Google 帳號".to_string());
    }
    if store.client_id.trim().is_empty() {
        return Err("缺少 Google OAuth Client ID".to_string());
    }

    let mut form = vec![
        ("client_id", store.client_id.clone()),
        ("refresh_token", store.refresh_token.clone()),
        ("grant_type", "refresh_token".to_string()),
    ];
    if !store.client_secret.trim().is_empty() {
        form.push(("client_secret", store.client_secret.clone()));
    }

    let client = reqwest::Client::new();
    let resp = client
        .post("https://oauth2.googleapis.com/token")
        .form(&form)
        .send()
        .await
        .map_err(|e| format!("無法連線至 Google 驗證伺服器：{e}"))?;

    let status = resp.status();
    let body: Value = resp.json().await.map_err(|e| e.to_string())?;
    if !status.is_success() {
        let err = body["error_description"]
            .as_str()
            .or_else(|| body["error"].as_str())
            .unwrap_or("Token 更新失敗，請重新登入");
        if body["error"].as_str() == Some("invalid_grant") {
            store.access_token.clear();
            store.refresh_token.clear();
            store.expires_at = 0;
            let _ = save_store(app, &store);
        }
        return Err(format!("Google 授權失效：{err}"));
    }

    let token = body["access_token"]
        .as_str()
        .ok_or_else(|| "Google 回傳缺少 access_token".to_string())?
        .to_string();
    let expires_in = body["expires_in"].as_u64().unwrap_or(3600);
    store.access_token = token.clone();
    store.expires_at = now_secs() + expires_in;
    save_store(app, &store)?;
    Ok(token)
}

#[tauri::command]
pub fn google_status(app: AppHandle) -> GoogleStatus {
    make_status(&load_store(&app))
}

#[tauri::command]
pub fn google_save_creds(
    app: AppHandle,
    client_id: String,
    client_secret: String,
) -> Result<GoogleStatus, String> {
    let mut store = load_store(&app);
    let cid = client_id.trim().to_string();
    let csec = client_secret.trim().to_string();
    if cid != store.client_id {
        store.access_token.clear();
        store.refresh_token.clear();
        store.expires_at = 0;
        store.email.clear();
    }
    store.client_id = cid;
    if !csec.is_empty() {
        store.client_secret = csec;
    }
    save_store(&app, &store)?;
    Ok(make_status(&store))
}

#[tauri::command]
pub fn google_logout(app: AppHandle) -> Result<GoogleStatus, String> {
    let mut store = load_store(&app);
    store.access_token.clear();
    store.refresh_token.clear();
    store.expires_at = 0;
    store.email.clear();
    save_store(&app, &store)?;
    Ok(make_status(&store))
}

#[tauri::command]
pub async fn google_login(app: AppHandle) -> Result<GoogleStatus, String> {
    let mut store = load_store(&app);
    if store.client_id.trim().is_empty() {
        return Err("請先填入 Google 桌面應用程式的 Client ID".to_string());
    }

    let listener = TcpListener::bind("127.0.0.1:0").map_err(|e| format!("無法建立本機回呼埠：{e}"))?;
    let port = listener.local_addr().map_err(|e| e.to_string())?.port();
    let redirect_uri = format!("http://127.0.0.1:{port}");

    let verifier = rand_urlsafe(48);
    let challenge = URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()));
    let state = rand_urlsafe(20);

    let auth_url = Url::parse_with_params(
        "https://accounts.google.com/o/oauth2/v2/auth",
        &[
            ("client_id", store.client_id.as_str()),
            ("redirect_uri", redirect_uri.as_str()),
            ("response_type", "code"),
            ("scope", SCOPES),
            ("access_type", "offline"),
            ("prompt", "consent"),
            ("code_challenge", challenge.as_str()),
            ("code_challenge_method", "S256"),
            ("state", state.as_str()),
        ],
    )
    .map_err(|e| e.to_string())?
    .to_string();

    app.opener()
        .open_url(auth_url, None::<&str>)
        .map_err(|e| format!("無法開啟瀏覽器進行登入：{e}"))?;

    let expected_state = state.clone();
    let code = tauri::async_runtime::spawn_blocking(move || -> Result<String, String> {
        listener.set_nonblocking(true).map_err(|e| e.to_string())?;
        let deadline = Instant::now() + Duration::from_secs(180);
        loop {
            match listener.accept() {
                Ok((mut stream, _)) => {
                    let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
                    let mut buf = [0u8; 4096];
                    let n = stream.read(&mut buf).unwrap_or(0);
                    let req = String::from_utf8_lossy(&buf[..n]);
                    let first_line = req.lines().next().unwrap_or("");
                    let path = first_line.split_whitespace().nth(1).unwrap_or("/");
                    let parsed = Url::parse(&format!("http://127.0.0.1{path}")).ok();

                    let mut got_code = None;
                    let mut got_state = None;
                    let mut got_err = None;
                    if let Some(u) = parsed {
                        for (k, v) in u.query_pairs() {
                            match k.as_ref() {
                                "code" => got_code = Some(v.into_owned()),
                                "state" => got_state = Some(v.into_owned()),
                                "error" => got_err = Some(v.into_owned()),
                                _ => {}
                            }
                        }
                    }

                    let (ok, html) = if let Some(err) = got_err {
                        (
                            Err(format!("Google 登入被取消或失敗：{err}")),
                            "<html><meta charset='utf-8'><body style='font-family:sans-serif;background:#111;color:#fff;text-align:center;padding:60px'><h2>授權未完成</h2><p>請回到 Focus Island 再試一次。</p></body></html>",
                        )
                    } else if got_state.as_deref() != Some(expected_state.as_str()) {
                        (
                            Err("安全驗證 state 不符，請重新登入".to_string()),
                            "<html><meta charset='utf-8'><body style='font-family:sans-serif;background:#111;color:#fff;text-align:center;padding:60px'><h2>驗證失敗</h2></body></html>",
                        )
                    } else if let Some(c) = got_code {
                        (
                            Ok(c),
                            "<html><meta charset='utf-8'><body style='font-family:sans-serif;background:#111;color:#fff;text-align:center;padding:60px'><h2>Focus Island 授權成功</h2><p>你可以關閉這個分頁，回到桌面動態島了。</p></body></html>",
                        )
                    } else {
                        continue; // Ignore favicon.ico or unrelated requests
                    };

                    let resp = format!(
                        "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                        html.len(),
                        html
                    );
                    let _ = stream.write_all(resp.as_bytes());
                    let _ = stream.flush();
                    return ok;
                }
                Err(ref e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                    if Instant::now() >= deadline {
                        return Err("登入逾時（超過 3 分鐘未完成授權）".to_string());
                    }
                    std::thread::sleep(Duration::from_millis(100));
                }
                Err(e) => return Err(format!("接收授權回呼失敗：{e}")),
            }
        }
    })
    .await
    .map_err(|e| e.to_string())??;

    let mut form = vec![
        ("code", code),
        ("client_id", store.client_id.clone()),
        ("redirect_uri", redirect_uri),
        ("grant_type", "authorization_code".to_string()),
        ("code_verifier", verifier),
    ];
    if !store.client_secret.trim().is_empty() {
        form.push(("client_secret", store.client_secret.clone()));
    }

    let client = reqwest::Client::new();
    let resp = client
        .post("https://oauth2.googleapis.com/token")
        .form(&form)
        .send()
        .await
        .map_err(|e| format!("交換 Token 失敗：{e}"))?;

    let status = resp.status();
    let body: Value = resp.json().await.map_err(|e| e.to_string())?;
    if !status.is_success() {
        let msg = body["error_description"]
            .as_str()
            .or_else(|| body["error"].as_str())
            .unwrap_or("請確認 Client ID / Client Secret 是否為「桌面應用程式」憑證");
        return Err(format!("換取 Google Token 失敗：{msg}"));
    }

    store.access_token = body["access_token"]
        .as_str()
        .ok_or_else(|| "回傳缺少 access_token".to_string())?
        .to_string();
    if let Some(rt) = body["refresh_token"].as_str() {
        if !rt.is_empty() {
            store.refresh_token = rt.to_string();
        }
    }
    store.expires_at = now_secs() + body["expires_in"].as_u64().unwrap_or(3600);

    // Fetch primary calendar ID (usually the user's email) for display
    if let Ok(cal_resp) = client
        .get("https://www.googleapis.com/calendar/v3/calendars/primary")
        .bearer_auth(&store.access_token)
        .send()
        .await
    {
        if let Ok(cal_json) = cal_resp.json::<Value>().await {
            if let Some(id) = cal_json["id"].as_str() {
                store.email = id.to_string();
            }
        }
    }

    save_store(&app, &store)?;
    Ok(make_status(&store))
}

fn extract_meet_url(item: &Value) -> String {
    if let Some(h) = item["hangoutLink"].as_str() {
        if !h.is_empty() {
            return h.to_string();
        }
    }
    if let Some(entries) = item["conferenceData"]["entryPoints"].as_array() {
        for e in entries {
            if e["entryPointType"].as_str() == Some("video") {
                if let Some(uri) = e["uri"].as_str() {
                    return uri.to_string();
                }
            }
        }
    }
    for field in ["location", "description"] {
        if let Some(text) = item[field].as_str() {
            for word in text.split_whitespace() {
                if word.starts_with("https://meet.google.com/")
                    || word.starts_with("https://zoom.us/")
                    || word.contains(".zoom.us/j/")
                    || word.starts_with("https://teams.microsoft.com/")
                {
                    return word.trim_end_matches(&['.', ',', ')', '>', '"', '\''][..]).to_string();
                }
            }
        }
    }
    String::new()
}

fn extract_popup_reminders(items: &[Value]) -> Vec<i64> {
    let mut mins: Vec<i64> = items
        .iter()
        .filter_map(|r| {
            if r["method"].as_str() == Some("popup") {
                r["minutes"].as_i64().filter(|&m| m >= 0)
            } else {
                None
            }
        })
        .collect();
    mins.sort_unstable_by(|a, b| b.cmp(a));
    mins.dedup();
    mins
}

#[tauri::command]
pub async fn google_list_calendars(app: AppHandle) -> Result<Vec<GCalendar>, String> {
    let token = get_valid_token(&app).await?;
    let client = reqwest::Client::new();
    let resp = client
        .get("https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=reader&maxResults=100")
        .bearer_auth(&token)
        .send()
        .await
        .map_err(|e| format!("讀取日曆清單失敗：{e}"))?;

    let status = resp.status();
    let body: Value = resp.json().await.map_err(|e| e.to_string())?;
    if !status.is_success() {
        let msg = body["error"]["message"].as_str().unwrap_or("未知錯誤");
        return Err(format!("Google Calendar 錯誤：{msg}"));
    }

    let mut cals = Vec::new();
    if let Some(items) = body["items"].as_array() {
        for c in items {
            if c["deleted"].as_bool() == Some(true) || c["hidden"].as_bool() == Some(true) {
                continue;
            }
            let id = c["id"].as_str().unwrap_or("").to_string();
            if id.is_empty() {
                continue;
            }
            let name = c["summaryOverride"]
                .as_str()
                .or_else(|| c["summary"].as_str())
                .unwrap_or("日曆")
                .to_string();
            cals.push(GCalendar {
                id,
                name,
                primary: c["primary"].as_bool() == Some(true),
                color: c["backgroundColor"].as_str().unwrap_or("#a1a1aa").to_string(),
            });
        }
    }
    cals.sort_by(|a, b| b.primary.cmp(&a.primary).then(a.name.cmp(&b.name)));
    Ok(cals)
}

#[tauri::command]
pub async fn google_get_events(
    app: AppHandle,
    calendar_ids: Option<Vec<String>>,
    days_back: Option<u64>,
    days_ahead: Option<u64>,
) -> Result<Vec<CalEvent>, String> {
    let token = get_valid_token(&app).await?;
    let now = Local::now();
    let today_start = Local
        .from_local_datetime(&now.date_naive().and_time(NaiveTime::MIN))
        .single()
        .unwrap_or(now);
    let back = days_back.unwrap_or(0).min(180);
    let ahead = days_ahead.unwrap_or(2).min(180);
    let range_start = if back > 0 {
        today_start.checked_sub_days(Days::new(back)).unwrap_or(today_start)
    } else {
        today_start
    };
    let range_end = today_start
        .checked_add_days(Days::new(ahead))
        .unwrap_or(today_start);
    let max_res = if back > 0 || ahead > 7 { "250" } else { "50" };

    let cals: Vec<String> = match calendar_ids {
        Some(list) if !list.is_empty() => list,
        _ => vec!["primary".to_string()],
    };

    let client = reqwest::Client::new();
    let mut out = Vec::new();
    let mut last_err = String::new();

    for cal_id in cals.iter().take(15) {
        let base = format!(
            "https://www.googleapis.com/calendar/v3/calendars/{}/events",
            urlencoding_segment(cal_id)
        );
        let url = Url::parse_with_params(
            &base,
            &[
                ("singleEvents", "true"),
                ("orderBy", "startTime"),
                ("maxResults", max_res),
                ("timeMin", &range_start.to_rfc3339()),
                ("timeMax", &range_end.to_rfc3339()),
            ],
        )
        .map_err(|e| e.to_string())?;

        let resp = match client.get(url).bearer_auth(&token).send().await {
            Ok(r) => r,
            Err(e) => {
                last_err = format!("讀取日曆失敗：{e}");
                continue;
            }
        };

        let status = resp.status();
        let body: Value = match resp.json().await {
            Ok(v) => v,
            Err(e) => {
                last_err = e.to_string();
                continue;
            }
        };
        if !status.is_success() {
            let msg = body["error"]["message"].as_str().unwrap_or("未知錯誤");
            last_err = format!("Google Calendar 錯誤：{msg}");
            continue;
        }

        let default_reminders = body["defaultReminders"]
            .as_array()
            .map(|arr| extract_popup_reminders(arr))
            .unwrap_or_default();

        if let Some(items) = body["items"].as_array() {
            for it in items {
                if it["status"].as_str() == Some("cancelled") {
                    continue;
                }
                if it["description"]
                    .as_str()
                    .unwrap_or("")
                    .contains("#生活手帳提醒")
                {
                    continue;
                }
                let id = it["id"].as_str().unwrap_or("").to_string();
                let title = it["summary"].as_str().unwrap_or("（無標題）").to_string();
                let location = it["location"].as_str().unwrap_or("").to_string();
                let meet_url = extract_meet_url(it);
                let reminder_mins = if it["reminders"]["useDefault"].as_bool() == Some(true) {
                    default_reminders.clone()
                } else if let Some(overrides) = it["reminders"]["overrides"].as_array() {
                    extract_popup_reminders(overrides)
                } else {
                    Vec::new()
                };

                if let Some(dt_str) = it["start"]["dateTime"].as_str() {
                    let s_dt = DateTime::parse_from_rfc3339(dt_str)
                        .ok()
                        .map(|d| d.with_timezone(&Local));
                    let e_dt = it["end"]["dateTime"]
                        .as_str()
                        .and_then(|s| DateTime::parse_from_rfc3339(s).ok())
                        .map(|d| d.with_timezone(&Local));
                    let start_date = s_dt.map(|d| d.format("%Y-%m-%d").to_string()).unwrap_or_default();
                    let end_date = match (s_dt, e_dt) {
                        (Some(s), Some(e)) => {
                            let ed = if e.time() == NaiveTime::from_hms_opt(0, 0, 0).unwrap() && e.date_naive() > s.date_naive() {
                                e.date_naive().checked_sub_days(Days::new(1)).unwrap_or(s.date_naive())
                            } else {
                                e.date_naive()
                            };
                            ed.format("%Y-%m-%d").to_string()
                        }
                        _ => start_date.clone(),
                    };
                    let multi_day = !start_date.is_empty() && end_date > start_date;
                    out.push(CalEvent {
                        id,
                        cal_id: cal_id.clone(),
                        title,
                        date: start_date,
                        end_date,
                        multi_day,
                        start: s_dt.map(|d| d.format("%H:%M").to_string()).unwrap_or_default(),
                        end: e_dt.map(|d| d.format("%H:%M").to_string()).unwrap_or_default(),
                        start_ms: s_dt.map(|d| d.timestamp_millis()),
                        end_ms: e_dt.map(|d| d.timestamp_millis()),
                        all_day: false,
                        meet_url,
                        location,
                        reminder_mins,
                    });
                } else if let Some(d_str) = it["start"]["date"].as_str() {
                    let start_date = d_str.to_string();
                    let end_date = it["end"]["date"]
                        .as_str()
                        .and_then(|s| NaiveDate::parse_from_str(s, "%Y-%m-%d").ok())
                        .and_then(|d| d.checked_sub_days(Days::new(1)))
                        .map(|d| d.format("%Y-%m-%d").to_string())
                        .unwrap_or_else(|| start_date.clone());
                    let multi_day = !start_date.is_empty() && end_date > start_date;
                    out.push(CalEvent {
                        id,
                        cal_id: cal_id.clone(),
                        title,
                        date: start_date,
                        end_date,
                        multi_day,
                        start: String::new(),
                        end: String::new(),
                        start_ms: None,
                        end_ms: None,
                        all_day: true,
                        meet_url,
                        location,
                        reminder_mins,
                    });
                }
            }
        }
    }

    if out.is_empty() && !last_err.is_empty() {
        return Err(last_err);
    }

    out.sort_by(|a, b| {
        a.date
            .cmp(&b.date)
            .then(b.all_day.cmp(&a.all_day))
            .then(a.start_ms.unwrap_or(0).cmp(&b.start_ms.unwrap_or(0)))
    });
    Ok(out)
}

#[tauri::command]
pub async fn google_get_tasks(app: AppHandle) -> Result<TasksPayload, String> {
    let token = get_valid_token(&app).await?;
    let client = reqwest::Client::new();

    let lists_resp = client
        .get("https://tasks.googleapis.com/tasks/v1/users/@me/lists?maxResults=20")
        .bearer_auth(&token)
        .send()
        .await
        .map_err(|e| format!("讀取 Google Tasks 清單失敗：{e}"))?;

    let status = lists_resp.status();
    let lists_json: Value = lists_resp.json().await.map_err(|e| e.to_string())?;
    if !status.is_success() {
        let msg = lists_json["error"]["message"].as_str().unwrap_or("請確認已啟用 Google Tasks API");
        return Err(format!("Google Tasks 錯誤：{msg}"));
    }

    let raw_lists = lists_json["items"].as_array().cloned().unwrap_or_default();
    let mut task_lists = Vec::new();
    for list in raw_lists.iter().take(20) {
        let lid = list["id"].as_str().unwrap_or("").to_string();
        let ltitle = list["title"].as_str().unwrap_or("待辦").to_string();
        if !lid.is_empty() {
            task_lists.push(GTaskList { id: lid, title: ltitle });
        }
    }

    let default_list_id = task_lists
        .first()
        .map(|l| l.id.clone())
        .unwrap_or_else(|| "@default".to_string());

    let mut all_tasks = Vec::new();
    for list in &task_lists {
        let url = format!(
            "https://tasks.googleapis.com/tasks/v1/lists/{}/tasks?showCompleted=true&showHidden=false&maxResults=100",
            urlencoding_segment(&list.id)
        );
        if let Ok(r) = client.get(&url).bearer_auth(&token).send().await {
            if let Ok(j) = r.json::<Value>().await {
                if let Some(items) = j["items"].as_array() {
                    for it in items {
                        if it["deleted"].as_bool() == Some(true) || it["hidden"].as_bool() == Some(true) {
                            continue;
                        }
                        let title = it["title"].as_str().unwrap_or("").trim().to_string();
                        if title.is_empty() {
                            continue;
                        }
                        let due = it["due"]
                            .as_str()
                            .map(|s| s.chars().take(10).collect::<String>())
                            .unwrap_or_default();
                        let notes = it["notes"].as_str().unwrap_or("").trim().to_string();
                        all_tasks.push(GTask {
                            id: it["id"].as_str().unwrap_or("").to_string(),
                            list_id: list.id.clone(),
                            list_title: list.title.clone(),
                            title,
                            notes,
                            due,
                            done: it["status"].as_str() == Some("completed"),
                            completed_at: it["completed"].as_str().unwrap_or("").to_string(),
                        });
                    }
                }
            }
        }
    }

    Ok(TasksPayload {
        default_list_id,
        lists: task_lists,
        tasks: all_tasks,
    })
}

#[tauri::command]
pub async fn google_create_task_list(
    app: AppHandle,
    title: String,
) -> Result<GTaskList, String> {
    let name = title.trim();
    if name.is_empty() {
        return Err("清單名稱不可為空".to_string());
    }
    let token = get_valid_token(&app).await?;
    let client = reqwest::Client::new();
    let resp = client
        .post("https://tasks.googleapis.com/tasks/v1/users/@me/lists")
        .bearer_auth(&token)
        .json(&json!({ "title": name }))
        .send()
        .await
        .map_err(|e| format!("建立清單失敗：{e}"))?;

    let status = resp.status();
    let j: Value = resp.json().await.map_err(|e| e.to_string())?;
    if !status.is_success() {
        let msg = j["error"]["message"].as_str().unwrap_or("建立清單失敗");
        return Err(format!("Google Tasks 錯誤：{msg}"));
    }

    Ok(GTaskList {
        id: j["id"].as_str().unwrap_or("").to_string(),
        title: j["title"].as_str().unwrap_or(name).to_string(),
    })
}

#[tauri::command]
pub async fn google_add_task(
    app: AppHandle,
    list_id: String,
    title: String,
    due_date: Option<String>,
    notes: Option<String>,
) -> Result<GTask, String> {
    let token = get_valid_token(&app).await?;
    let lid = if list_id.is_empty() { "@default".to_string() } else { list_id };
    let mut body = json!({ "title": title.trim() });
    if let Some(d) = due_date {
        if !d.is_empty() {
            body["due"] = json!(format!("{d}T00:00:00.000Z"));
        }
    }
    if let Some(n) = notes {
        if !n.trim().is_empty() {
            body["notes"] = json!(n.trim());
        }
    }

    let url = format!(
        "https://tasks.googleapis.com/tasks/v1/lists/{}/tasks",
        urlencoding_segment(&lid)
    );
    let client = reqwest::Client::new();
    let resp = client
        .post(&url)
        .bearer_auth(&token)
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("新增待辦失敗：{e}"))?;

    let status = resp.status();
    let j: Value = resp.json().await.map_err(|e| e.to_string())?;
    if !status.is_success() {
        let msg = j["error"]["message"].as_str().unwrap_or("新增失敗");
        return Err(format!("Google Tasks 錯誤：{msg}"));
    }

    Ok(GTask {
        id: j["id"].as_str().unwrap_or("").to_string(),
        list_id: lid,
        list_title: String::new(),
        title: j["title"].as_str().unwrap_or("").to_string(),
        notes: j["notes"].as_str().unwrap_or("").to_string(),
        due: j["due"].as_str().map(|s| s.chars().take(10).collect()).unwrap_or_default(),
        done: false,
        completed_at: String::new(),
    })
}

#[tauri::command]
pub async fn google_toggle_task(
    app: AppHandle,
    list_id: String,
    task_id: String,
    done: bool,
) -> Result<(), String> {
    let token = get_valid_token(&app).await?;
    let lid = if list_id.is_empty() { "@default".to_string() } else { list_id };
    let url = format!(
        "https://tasks.googleapis.com/tasks/v1/lists/{}/tasks/{}",
        urlencoding_segment(&lid),
        urlencoding_segment(&task_id)
    );
    let body = if done {
        json!({ "status": "completed" })
    } else {
        json!({ "status": "needsAction", "completed": Value::Null })
    };

    let client = reqwest::Client::new();
    let resp = client
        .patch(&url)
        .bearer_auth(&token)
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("更新待辦失敗：{e}"))?;

    if !resp.status().is_success() {
        let j: Value = resp.json().await.unwrap_or_default();
        let msg = j["error"]["message"].as_str().unwrap_or("更新失敗");
        return Err(format!("Google Tasks 錯誤：{msg}"));
    }
    Ok(())
}

#[tauri::command]
pub async fn google_update_task_notes(
    app: AppHandle,
    list_id: String,
    task_id: String,
    notes: String,
) -> Result<(), String> {
    let token = get_valid_token(&app).await?;
    let lid = if list_id.is_empty() { "@default".to_string() } else { list_id };
    let url = format!(
        "https://tasks.googleapis.com/tasks/v1/lists/{}/tasks/{}",
        urlencoding_segment(&lid),
        urlencoding_segment(&task_id)
    );
    let body = json!({ "notes": notes });
    let client = reqwest::Client::new();
    let resp = client
        .patch(&url)
        .bearer_auth(&token)
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("更新待辦備註失敗：{e}"))?;

    if !resp.status().is_success() {
        let j: Value = resp.json().await.unwrap_or_default();
        let msg = j["error"]["message"].as_str().unwrap_or("更新失敗");
        return Err(format!("Google Tasks 錯誤：{msg}"));
    }
    Ok(())
}

#[tauri::command]
pub async fn google_update_task(
    app: AppHandle,
    list_id: String,
    task_id: String,
    title: Option<String>,
    due_date: Option<String>,
    clear_due: Option<bool>,
    notes: Option<String>,
) -> Result<(), String> {
    let token = get_valid_token(&app).await?;
    let lid = if list_id.is_empty() { "@default".to_string() } else { list_id };
    let url = format!(
        "https://tasks.googleapis.com/tasks/v1/lists/{}/tasks/{}",
        urlencoding_segment(&lid),
        urlencoding_segment(&task_id)
    );
    let mut obj = serde_json::Map::new();
    if let Some(t) = title {
        let trimmed = t.trim();
        if !trimmed.is_empty() {
            obj.insert("title".to_string(), json!(trimmed));
        }
    }
    if clear_due.unwrap_or(false) {
        obj.insert("due".to_string(), Value::Null);
    } else if let Some(d) = due_date {
        let d = d.trim();
        if d.is_empty() {
            obj.insert("due".to_string(), Value::Null);
        } else {
            obj.insert("due".to_string(), json!(format!("{d}T00:00:00.000Z")));
        }
    }
    if let Some(n) = notes {
        obj.insert("notes".to_string(), json!(n));
    }
    if obj.is_empty() {
        return Ok(());
    }
    let client = reqwest::Client::new();
    let resp = client
        .patch(&url)
        .bearer_auth(&token)
        .json(&Value::Object(obj))
        .send()
        .await
        .map_err(|e| format!("更新待辦失敗：{e}"))?;

    if !resp.status().is_success() {
        let j: Value = resp.json().await.unwrap_or_default();
        let msg = j["error"]["message"].as_str().unwrap_or("更新失敗");
        return Err(format!("Google Tasks 錯誤：{msg}"));
    }
    Ok(())
}

#[tauri::command]
pub async fn google_delete_task(
    app: AppHandle,
    list_id: String,
    task_id: String,
) -> Result<(), String> {
    let token = get_valid_token(&app).await?;
    let lid = if list_id.is_empty() { "@default".to_string() } else { list_id };
    let url = format!(
        "https://tasks.googleapis.com/tasks/v1/lists/{}/tasks/{}",
        urlencoding_segment(&lid),
        urlencoding_segment(&task_id)
    );
    let client = reqwest::Client::new();
    let resp = client
        .delete(&url)
        .bearer_auth(&token)
        .send()
        .await
        .map_err(|e| format!("刪除待辦失敗：{e}"))?;

    if !resp.status().is_success() {
        let j: Value = resp.json().await.unwrap_or_default();
        let msg = j["error"]["message"].as_str().unwrap_or("刪除失敗");
        return Err(format!("Google Tasks 錯誤：{msg}"));
    }
    Ok(())
}

#[tauri::command]
pub async fn google_move_task_to_list(
    app: AppHandle,
    from_list_id: String,
    to_list_id: String,
    task_id: String,
    title: String,
    due_date: Option<String>,
    notes: Option<String>,
    done: bool,
) -> Result<GTask, String> {
    let token = get_valid_token(&app).await?;
    let from_lid = if from_list_id.is_empty() { "@default".to_string() } else { from_list_id };
    let to_lid = if to_list_id.is_empty() { "@default".to_string() } else { to_list_id };

    let mut body = json!({
        "title": title.trim(),
        "status": if done { "completed" } else { "needsAction" }
    });
    if let Some(d) = due_date {
        if !d.trim().is_empty() {
            body["due"] = json!(format!("{}T00:00:00.000Z", d.trim()));
        }
    }
    if let Some(n) = notes {
        if !n.is_empty() {
            body["notes"] = json!(n);
        }
    }

    let create_url = format!(
        "https://tasks.googleapis.com/tasks/v1/lists/{}/tasks",
        urlencoding_segment(&to_lid)
    );
    let client = reqwest::Client::new();
    let resp = client
        .post(&create_url)
        .bearer_auth(&token)
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("移動待辦失敗：{e}"))?;

    let status = resp.status();
    let j: Value = resp.json().await.map_err(|e| e.to_string())?;
    if !status.is_success() {
        let msg = j["error"]["message"].as_str().unwrap_or("移動失敗");
        return Err(format!("Google Tasks 錯誤：{msg}"));
    }

    // Delete old copy from source list (ignore if already gone)
    let del_url = format!(
        "https://tasks.googleapis.com/tasks/v1/lists/{}/tasks/{}",
        urlencoding_segment(&from_lid),
        urlencoding_segment(&task_id)
    );
    let _ = client.delete(&del_url).bearer_auth(&token).send().await;

    Ok(GTask {
        id: j["id"].as_str().unwrap_or("").to_string(),
        list_id: to_lid,
        list_title: String::new(),
        title: j["title"].as_str().unwrap_or(title.trim()).to_string(),
        notes: j["notes"].as_str().unwrap_or("").to_string(),
        due: j["due"].as_str().map(|s| s.chars().take(10).collect()).unwrap_or_default(),
        done,
        completed_at: j["completed"].as_str().unwrap_or("").to_string(),
    })
}

#[tauri::command]
pub async fn google_log_pomo(
    app: AppHandle,
    title: String,
    start_ms: i64,
    end_ms: i64,
) -> Result<(), String> {
    let token = get_valid_token(&app).await?;
    let s_dt = Local
        .timestamp_millis_opt(start_ms)
        .single()
        .unwrap_or_else(Local::now);
    let e_dt = Local
        .timestamp_millis_opt(end_ms)
        .single()
        .unwrap_or_else(Local::now);

    let body = json!({
        "summary": format!("專注：{}", if title.is_empty() { "番茄鐘" } else { &title }),
        "description": "由 Focus Island 自動記錄",
        "start": { "dateTime": s_dt.to_rfc3339() },
        "end": { "dateTime": e_dt.to_rfc3339() }
    });

    let client = reqwest::Client::new();
    let resp = client
        .post("https://www.googleapis.com/calendar/v3/calendars/primary/events")
        .bearer_auth(&token)
        .json(&body)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    if !resp.status().is_success() {
        let j: Value = resp.json().await.unwrap_or_default();
        let msg = j["error"]["message"].as_str().unwrap_or("寫入日曆失敗");
        return Err(msg.to_string());
    }
    Ok(())
}

#[tauri::command]
pub fn open_external_url(app: AppHandle, url: String) -> Result<(), String> {
    if !url.starts_with("http://") && !url.starts_with("https://") {
        return Err("僅支援開啟 http/https 連結".to_string());
    }
    app.opener().open_url(url, None::<&str>).map_err(|e| e.to_string())
}

fn urlencoding_segment(s: &str) -> String {
    url::form_urlencoded::byte_serialize(s.as_bytes()).collect()
}
