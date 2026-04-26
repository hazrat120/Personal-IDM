use std::path::Path;
use std::sync::{Arc, Mutex};
use std::time::Duration;

use futures_util::StreamExt;
use reqwest::header::{CONTENT_LENGTH, RANGE, USER_AGENT};
use tokio::fs::{self, OpenOptions};
use tokio::io::AsyncWriteExt;
use tokio::process::Command;
use tokio::sync::mpsc::Sender;
use tokio::time::Instant;
use tokio_util::sync::CancellationToken;

use super::task::{DownloadStatus, DownloadTask};

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct DownloadProgress {
    pub id: String,
    pub downloaded: u64,
    pub total_size: u64,
    pub speed: f64,
    pub time_left: Option<u64>,
    pub status: DownloadStatus,
}

pub async fn start_download(
    task: Arc<Mutex<DownloadTask>>,
    progress_tx: Sender<DownloadProgress>,
    cancellation_token: CancellationToken,
) -> Result<(), String> {
    let (url, save_path, filename) = {
        let guard = task.lock().map_err(|_| "task lock poisoned".to_string())?;
        (guard.url.clone(), guard.save_path.clone(), guard.filename.clone())
    };

    {
        let mut guard = task.lock().map_err(|_| "task lock poisoned".to_string())?;
        guard.status = DownloadStatus::Active;
        guard.error_message = None;
    }

    let client = reqwest::Client::builder()
        .redirect(reqwest::redirect::Policy::custom(|attempt| attempt.follow()))
        .timeout(Duration::from_secs(30))
        .build()
        .map_err(|e| format!("failed to build client: {e}"))?;

    let output_path = Path::new(&save_path).join(&filename);
    if let Some(parent) = output_path.parent() {
        fs::create_dir_all(parent)
            .await
            .map_err(|e| format!("failed to create output directory: {e}"))?;
    }

    if is_youtube_like_url(&url) {
        return download_with_ytdlp(task, progress_tx, &url, &save_path).await;
    }

    // Some media hosts block HEAD; we continue with GET even if HEAD fails.
    let head_response = client
        .head(&url)
        .header(USER_AGENT, "Mozilla/5.0 IDM Clone/1.0")
        .send()
        .await;

    let remote_total = match head_response {
        Ok(response) => response
            .headers()
            .get(CONTENT_LENGTH)
            .and_then(|v| v.to_str().ok())
            .and_then(|s| s.parse::<u64>().ok())
            .unwrap_or(0),
        Err(_) => 0,
    };

    let existing_bytes = match fs::metadata(&output_path).await {
        Ok(meta) => meta.len(),
        Err(_) => 0,
    };

    {
        let mut guard = task.lock().map_err(|_| "task lock poisoned".to_string())?;
        guard.downloaded = existing_bytes;
        guard.total_size = remote_total;
    }

    let mut request = client.get(&url);
    let resume = existing_bytes > 0;
    if resume {
        request = request.header(RANGE, format!("bytes={existing_bytes}-"));
    }

    let response = request
        .header(USER_AGENT, "Mozilla/5.0 IDM Clone/1.0")
        .send()
        .await
        .map_err(|e| mark_failed(&task, classify_network_error(&e)))?;

    if !response.status().is_success() && response.status().as_u16() != 206 {
        return Err(mark_failed(
            &task,
            format!("network error: http {}", response.status().as_u16()),
        ));
    }

    let mut file = if resume {
        OpenOptions::new()
            .append(true)
            .open(&output_path)
            .await
            .map_err(|e| mark_failed(&task, format!("disk write error: {e}")))?
    } else {
        OpenOptions::new()
            .create(true)
            .write(true)
            .truncate(true)
            .open(&output_path)
            .await
            .map_err(|e| mark_failed(&task, format!("disk write error: {e}")))?
    };

    let mut stream = response.bytes_stream();
    let mut bytes_since_last_tick: u64 = 0;
    let mut last_tick = Instant::now();

    while let Some(chunk_result) = stream.next().await {
        if cancellation_token.is_cancelled() {
            let progress = {
                let mut guard = task.lock().map_err(|_| "task lock poisoned".to_string())?;
                guard.status = DownloadStatus::Paused;
                DownloadProgress {
                    id: guard.id.clone(),
                    downloaded: guard.downloaded,
                    total_size: guard.total_size,
                    speed: 0.0,
                    time_left: guard.time_left,
                    status: guard.status.clone(),
                }
            };
            let _ = progress_tx.send(progress).await;
            return Ok(());
        }

        let chunk = chunk_result.map_err(|e| mark_failed(&task, classify_network_error(&e)))?;

        file.write_all(&chunk)
            .await
            .map_err(|e| mark_failed(&task, format!("disk write error: {e}")))?;

        let mut emit_progress = None;
        {
            let mut guard = task.lock().map_err(|_| "task lock poisoned".to_string())?;
            guard.downloaded = guard.downloaded.saturating_add(chunk.len() as u64);
            bytes_since_last_tick = bytes_since_last_tick.saturating_add(chunk.len() as u64);

            if last_tick.elapsed() >= Duration::from_millis(500) {
                let speed = bytes_since_last_tick as f64 / 0.5;
                guard.speed = speed;
                guard.time_left = if guard.total_size > guard.downloaded && speed > 0.0 {
                    Some(((guard.total_size - guard.downloaded) as f64 / speed) as u64)
                } else {
                    None
                };

                emit_progress = Some(DownloadProgress {
                    id: guard.id.clone(),
                    downloaded: guard.downloaded,
                    total_size: guard.total_size,
                    speed: guard.speed,
                    time_left: guard.time_left,
                    status: guard.status.clone(),
                });

                bytes_since_last_tick = 0;
                last_tick = Instant::now();
            }
        }

        if let Some(progress) = emit_progress {
            let _ = progress_tx.send(progress).await;
        }
    }

    file.flush()
        .await
        .map_err(|e| mark_failed(&task, format!("disk write error: {e}")))?;

    let completed_progress = {
        let mut guard = task.lock().map_err(|_| "task lock poisoned".to_string())?;
        guard.status = DownloadStatus::Completed;
        guard.speed = 0.0;
        guard.time_left = None;

        DownloadProgress {
            id: guard.id.clone(),
            downloaded: guard.downloaded,
            total_size: guard.total_size,
            speed: guard.speed,
            time_left: guard.time_left,
            status: guard.status.clone(),
        }
    };
    let _ = progress_tx.send(completed_progress).await;

    Ok(())
}

fn classify_network_error(error: &reqwest::Error) -> String {
    if error.is_timeout() {
        "network timeout".to_string()
    } else if error.is_connect() && error.to_string().to_lowercase().contains("refused") {
        "connection refused".to_string()
    } else {
        format!("network error: {error}")
    }
}

fn mark_failed(task: &Arc<Mutex<DownloadTask>>, message: String) -> String {
    if let Ok(mut guard) = task.lock() {
        guard.status = DownloadStatus::Failed;
        guard.error_message = Some(message.clone());
    }
    message
}

fn is_youtube_like_url(url: &str) -> bool {
    let u = url.to_lowercase();
    u.contains("youtube.com/watch")
        || u.contains("youtube.com/shorts/")
        || u.contains("youtu.be/")
}

async fn download_with_ytdlp(
    task: Arc<Mutex<DownloadTask>>,
    progress_tx: Sender<DownloadProgress>,
    url: &str,
    save_dir: &str,
) -> Result<(), String> {
    let output_template = Path::new(save_dir).join("%(title)s.%(ext)s");
    let output_template = output_template.to_string_lossy().to_string();

    let output = Command::new("yt-dlp")
        .arg("-f")
        .arg("best")
        .arg("--no-playlist")
        .arg("-o")
        .arg(output_template)
        .arg(url)
        .output()
        .await
        .map_err(|e| {
            mark_failed(
                &task,
                format!("youtube download failed: yt-dlp not available ({e})"),
            )
        })?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr).to_string();
        return Err(mark_failed(
            &task,
            format!("youtube download failed: {stderr}"),
        ));
    }

    let done = {
        let mut guard = task.lock().map_err(|_| "task lock poisoned".to_string())?;
        guard.status = DownloadStatus::Completed;
        guard.speed = 0.0;
        guard.time_left = None;
        guard.error_message = None;
        guard.clone()
    };

    let _ = progress_tx
        .send(DownloadProgress {
            id: done.id,
            downloaded: done.downloaded,
            total_size: done.total_size,
            speed: done.speed,
            time_left: done.time_left,
            status: done.status,
        })
        .await;

    Ok(())
}
