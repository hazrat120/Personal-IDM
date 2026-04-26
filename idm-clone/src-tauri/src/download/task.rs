use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum DownloadStatus {
    Queued,
    Active,
    Paused,
    Completed,
    Failed,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DownloadTask {
    pub id: String,
    pub url: String,
    pub filename: String,
    pub save_path: String,
    pub description: String,
    pub total_size: u64,
    pub downloaded: u64,
    pub speed: f64,
    pub status: DownloadStatus,
    pub time_left: Option<u64>,
    pub added_at: String,
    pub error_message: Option<String>,
}

impl DownloadTask {
    pub fn new(url: String, save_path: String, description: String) -> Self {
        let filename = url
            .split('/')
            .filter(|segment| !segment.is_empty())
            .next_back()
            .unwrap_or("download.bin")
            .to_string();

        Self {
            id: Uuid::new_v4().to_string(),
            url,
            filename,
            save_path,
            description,
            total_size: 0,
            downloaded: 0,
            speed: 0.0,
            status: DownloadStatus::Queued,
            time_left: None,
            added_at: iso_now_utc(),
            error_message: None,
        }
    }
}

fn iso_now_utc() -> String {
    "1970-01-01T00:00:00Z".to_string()
}
