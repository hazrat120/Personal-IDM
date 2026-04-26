// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use idm_clone_lib::download::manager::DownloadManager;
use tauri::Manager;

fn main() {
    let app = tauri::Builder::default()
        .setup(|app| {
            let manager = DownloadManager::new(app.handle().clone());
            app.manage(manager);
            Ok(())
        })
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            idm_clone_lib::commands::add_download,
            idm_clone_lib::commands::pause_download,
            idm_clone_lib::commands::resume_download,
            idm_clone_lib::commands::delete_download,
            idm_clone_lib::commands::get_downloads,
            idm_clone_lib::commands::select_save_folder
        ])
        .run(tauri::generate_context!());

    if let Err(error) = app {
        eprintln!("error while running tauri application: {error}");
    }
}
