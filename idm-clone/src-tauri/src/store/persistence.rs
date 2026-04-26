use std::collections::HashMap;
use std::path::PathBuf;

use tauri::{AppHandle, Manager};
use crate::download::task::DownloadTask;
use crate::download::task::DownloadStatus;

pub fn save_downloads(downloads: &HashMap<String, DownloadTask>, app_handle: &AppHandle) {
    let path = storage_path(app_handle);
    let Some(path) = path else {
        return;
    };

    if let Some(parent) = path.parent() {
        let _ = std::fs::create_dir_all(parent);
    }

    if let Ok(json) = serde_json::to_string_pretty(downloads) {
        let _ = std::fs::write(path, json);
    }
}

pub fn load_downloads(app_handle: &AppHandle) -> HashMap<String, DownloadTask> {
    let path = storage_path(app_handle);
    let Some(path) = path else {
        return HashMap::new();
    };

    if !path.exists() {
        return HashMap::new();
    }

    let content = match std::fs::read_to_string(path) {
        Ok(content) => content,
        Err(_) => return HashMap::new(),
    };

    let mut downloads: HashMap<String, DownloadTask> = match serde_json::from_str(&content) {
        Ok(downloads) => downloads,
        Err(_) => return HashMap::new(),
    };

    for task in downloads.values_mut() {
        if matches!(task.status, DownloadStatus::Active) {
            task.status = DownloadStatus::Paused;
            task.speed = 0.0;
            task.time_left = None;
        }
    }

    downloads
}

fn storage_path(app_handle: &AppHandle) -> Option<PathBuf> {
    let app_data_dir = app_handle.path().app_data_dir().ok()?;
    Some(app_data_dir.join("downloads.json"))
}
