use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};

use tauri::{AppHandle, Emitter};
use tokio::sync::mpsc;
use tokio_util::sync::CancellationToken;

use super::engine::{self, DownloadProgress};
use super::task::{DownloadStatus, DownloadTask};
use crate::store::persistence::{load_downloads, save_downloads};

#[derive(Clone)]
pub struct DownloadManager {
    pub downloads: Arc<Mutex<HashMap<String, DownloadTask>>>,
    pub active_tasks: Arc<Mutex<HashMap<String, CancellationToken>>>,
    pub app_handle: AppHandle,
    pub save_dir: PathBuf,
}

impl DownloadManager {
    pub fn new(app_handle: AppHandle) -> Self {
        let downloads = load_downloads(&app_handle);
        Self {
            downloads: Arc::new(Mutex::new(downloads)),
            active_tasks: Arc::new(Mutex::new(HashMap::new())),
            app_handle,
            save_dir: default_downloads_dir(),
        }
    }

    pub async fn add_download(
        &self,
        url: String,
        description: String,
        save_path: Option<String>,
    ) -> Result<String, String> {
        let resolved_save_path = save_path
            .map(|value| value.trim().to_string())
            .filter(|value| !value.is_empty())
            .unwrap_or_else(|| self.save_dir.to_string_lossy().to_string());

        let task = DownloadTask::new(url, resolved_save_path, description);
        let task_id = task.id.clone();
        let task_arc = Arc::new(Mutex::new(task.clone()));

        let mut guard = self
            .downloads
            .lock()
            .map_err(|_| "download manager lock poisoned".to_string())?;
        guard.insert(task_id.clone(), task);
        save_downloads(&guard, &self.app_handle);
        drop(guard);

        self.spawn_download(task_id.clone(), task_arc)?;
        Ok(task_id)
    }

    pub async fn pause_download(&self, id: &str) -> Result<(), String> {
        let token = {
            let mut active = self
                .active_tasks
                .lock()
                .map_err(|_| "active tasks lock poisoned".to_string())?;
            active.remove(id)
        };
        if let Some(token) = token {
            token.cancel();
        }

        let updated_task = {
            let mut guard = self
                .downloads
                .lock()
                .map_err(|_| "download manager lock poisoned".to_string())?;
            let task = guard
                .get_mut(id)
                .ok_or_else(|| format!("download not found: {id}"))?;
            task.status = DownloadStatus::Paused;
            task.speed = 0.0;
            task.time_left = None;
            task.clone()
        };
        self.persist_state()?;

        let _ = self.app_handle.emit("download-updated", updated_task);
        Ok(())
    }

    pub async fn resume_download(&self, id: &str) -> Result<(), String> {
        let task = {
            let mut guard = self
                .downloads
                .lock()
                .map_err(|_| "download manager lock poisoned".to_string())?;
            let task = guard
                .get_mut(id)
                .ok_or_else(|| format!("download not found: {id}"))?;
            task.status = DownloadStatus::Queued;
            task.error_message = None;
            task.clone()
        };
        self.persist_state()?;

        let task_arc = Arc::new(Mutex::new(task));
        self.spawn_download(id.to_string(), task_arc)
    }

    pub async fn delete_download(&self, id: &str) -> Result<(), String> {
        if let Some(token) = self
            .active_tasks
            .lock()
            .map_err(|_| "active tasks lock poisoned".to_string())?
            .remove(id)
        {
            token.cancel();
        }

        let removed = self
            .downloads
            .lock()
            .map_err(|_| "download manager lock poisoned".to_string())?
            .remove(id)
            .ok_or_else(|| format!("download not found: {id}"))?;

        let file_path = PathBuf::from(&removed.save_path).join(&removed.filename);
        if file_path.exists() {
            std::fs::remove_file(&file_path).map_err(|e| e.to_string())?;
        }
        self.persist_state()?;

        let _ = self.app_handle.emit("download-deleted", id.to_string());
        Ok(())
    }

    pub async fn get_all_downloads(&self) -> Result<Vec<DownloadTask>, String> {
        let guard = self
            .downloads
            .lock()
            .map_err(|_| "download manager lock poisoned".to_string())?;
        Ok(guard.values().cloned().collect())
    }

    fn spawn_download(&self, id: String, task: Arc<Mutex<DownloadTask>>) -> Result<(), String> {
        let cancellation_token = CancellationToken::new();
        self.active_tasks
            .lock()
            .map_err(|_| "active tasks lock poisoned".to_string())?
            .insert(id.clone(), cancellation_token.clone());

        let (progress_tx, mut progress_rx) = mpsc::channel::<DownloadProgress>(64);
        let emit_handle = self.app_handle.clone();
        tokio::spawn(async move {
            while let Some(progress) = progress_rx.recv().await {
                let _ = emit_handle.emit("download-progress", progress);
            }
        });

        let downloads = self.downloads.clone();
        let active_tasks = self.active_tasks.clone();
        let app_handle = self.app_handle.clone();
        tokio::spawn(async move {
            let _ = engine::start_download(task.clone(), progress_tx, cancellation_token).await;
            if let Ok(final_task) = task.lock().map(|t| t.clone()) {
                if let Ok(mut map) = downloads.lock() {
                    map.insert(id.clone(), final_task);
                    save_downloads(&map, &app_handle);
                }
            }
            if let Ok(mut running) = active_tasks.lock() {
                running.remove(&id);
            }
        });

        Ok(())
    }

    fn persist_state(&self) -> Result<(), String> {
        let guard = self
            .downloads
            .lock()
            .map_err(|_| "download manager lock poisoned".to_string())?;
        save_downloads(&guard, &self.app_handle);
        Ok(())
    }
}

fn default_downloads_dir() -> PathBuf {
    if let Ok(profile) = std::env::var("USERPROFILE") {
        return PathBuf::from(profile).join("Downloads");
    }
    if let Ok(home) = std::env::var("HOME") {
        return PathBuf::from(home).join("Downloads");
    }
    PathBuf::from(".")
}
