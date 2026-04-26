pub mod download;
pub mod store;

pub mod commands {
    use crate::download::manager::DownloadManager;
    use tauri::{AppHandle, State};
    use tauri_plugin_dialog::{DialogExt, FilePath};
    use tokio::sync::oneshot;

    #[tauri::command]
    pub async fn add_download(
        url: String,
        description: String,
        save_path: Option<String>,
        state: State<'_, DownloadManager>,
    ) -> Result<String, String> {
        state.add_download(url, description, save_path).await
    }

    #[tauri::command]
    pub async fn pause_download(
        id: String,
        state: State<'_, DownloadManager>,
    ) -> Result<(), String> {
        state.pause_download(&id).await
    }

    #[tauri::command]
    pub async fn resume_download(
        id: String,
        state: State<'_, DownloadManager>,
    ) -> Result<(), String> {
        state.resume_download(&id).await
    }

    #[tauri::command]
    pub async fn delete_download(
        id: String,
        state: State<'_, DownloadManager>,
    ) -> Result<(), String> {
        state.delete_download(&id).await
    }

    #[tauri::command]
    pub async fn get_downloads(
        state: State<'_, DownloadManager>,
    ) -> Result<Vec<crate::download::task::DownloadTask>, String> {
        state.get_all_downloads().await
    }

    #[tauri::command]
    pub async fn select_save_folder(app: AppHandle) -> Option<String> {
        let (tx, rx) = oneshot::channel::<Option<String>>();
        app.dialog().file().pick_folder(move |folder| {
            let mapped = folder.map(|picked| match picked {
                FilePath::Path(path) => path.to_string_lossy().to_string(),
                FilePath::Url(url) => url.to_string(),
            });
            let _ = tx.send(mapped);
        });

        rx.await.unwrap_or(None)
    }
}
