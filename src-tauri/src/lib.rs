pub mod storage;

use std::path::Path;
use std::process::Command;
use tauri::{Manager, WindowEvent};

#[tauri::command]
fn open_directory_in_explorer(path: String) -> Result<(), String> {
    let dir = Path::new(&path);
    if !dir.is_absolute() {
        return Err("Data directory path must be an absolute path.".to_string());
    }
    if !dir.is_dir() {
        return Err(format!("Directory does not exist: {path}"));
    }

    #[cfg(target_os = "windows")]
    {
        Command::new("explorer")
            .arg(dir)
            .spawn()
            .map_err(|err| format!("Failed to open Windows Explorer: {err}"))?;
    }

    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(dir)
            .spawn()
            .map_err(|err| format!("Failed to open Finder: {err}"))?;
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        Command::new("xdg-open")
            .arg(dir)
            .spawn()
            .map_err(|err| format!("Failed to open file manager: {err}"))?;
    }

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_sql::Builder::default().build())
        .on_window_event(|window, event| {
            // Ensure ThreadNote never stays resident in the background after the main window closes.
            if matches!(event, WindowEvent::Destroyed) && window.label() == "main" {
                window.app_handle().exit(0);
            }
        })
        .invoke_handler(tauri::generate_handler![open_directory_in_explorer])
        .run(tauri::generate_context!())
        .expect("error while running ThreadNote application");
}
