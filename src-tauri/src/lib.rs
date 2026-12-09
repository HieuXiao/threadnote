pub mod storage;

use std::path::Path;
use std::process::Command;
use tauri::{Manager, WindowEvent};

use crate::storage::workspace_fs::{
    load_workspace_from_dir, save_workspace_to_dir, WorkspaceSnapshot,
};

#[tauri::command]
fn load_workspace(data_directory: String) -> Result<WorkspaceSnapshot, String> {
    let trimmed = data_directory.trim();
    if trimmed.is_empty() {
        return Ok(WorkspaceSnapshot::default());
    }
    load_workspace_from_dir(Path::new(trimmed))
}

#[tauri::command]
fn save_workspace(data_directory: String, snapshot: WorkspaceSnapshot) -> Result<(), String> {
    let trimmed = data_directory.trim();
    if trimmed.is_empty() {
        return Err("Data Directory is not configured.".to_string());
    }
    save_workspace_to_dir(Path::new(trimmed), &snapshot)
}

#[tauri::command]
fn ensure_data_directory(path: String) -> Result<String, String> {
    let trimmed = path.trim();
    if trimmed.is_empty() {
        return Err("Please choose a Data Directory path.".to_string());
    }

    let dir = Path::new(trimmed);
    if !dir.is_absolute() {
        return Err(
            "Data Directory must be an absolute path (for example, C:\\ThreadNoteData)."
                .to_string(),
        );
    }

    if dir.exists() {
        if !dir.is_dir() {
            return Err(format!("Selected path is a file, not a folder: {trimmed}"));
        }
    } else {
        std::fs::create_dir_all(dir).map_err(|err| {
            format!(
                "Could not create folder \"{trimmed}\": {err}. Please choose a writable folder via Explorer."
            )
        })?;
    }

    Ok(trimmed.to_string())
}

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
        .invoke_handler(tauri::generate_handler![
            ensure_data_directory,
            open_directory_in_explorer,
            load_workspace,
            save_workspace
        ])
        .run(tauri::generate_context!())
        .expect("error while running ThreadNote application");
}
