use serde::Serialize;
use specta::Type;
use std::path::PathBuf;
use tauri::State;

use crate::{modules::watcher, Ctx};

#[derive(Serialize, Type)]
pub struct LogDirectorySettings {
    #[serde(rename = "configuredDirectory")]
    configured_directory: Option<String>,
    #[serde(rename = "detectedDirectory")]
    detected_directory: Option<String>,
}

#[tauri::command]
#[specta::specta]
pub async fn get_log_directory(state: State<'_, Ctx>) -> Result<LogDirectorySettings, String> {
    let configured_directory = state
        .db
        .settings()
        .get_setting(watcher::VRCHAT_LOG_DIRECTORY_SETTING)
        .await
        .map_err(|error| error.to_string())?;
    let detected_directory =
        watcher::detect_vrc_log_dir().map(|path| path.to_string_lossy().to_string());

    Ok(LogDirectorySettings {
        configured_directory,
        detected_directory,
    })
}

#[tauri::command]
#[specta::specta]
pub async fn set_log_directory(
    directory: Option<String>,
    state: State<'_, Ctx>,
) -> Result<(), String> {
    match directory {
        Some(directory) => {
            let path = PathBuf::from(&directory);
            if !path.is_dir() {
                return Err(
                    "The selected VRChat log folder does not exist or is not a directory."
                        .to_string(),
                );
            }
            state
                .db
                .settings()
                .set_setting(watcher::VRCHAT_LOG_DIRECTORY_SETTING, &directory)
                .await
                .map_err(|error| error.to_string())?;
        }
        None => {
            state
                .db
                .settings()
                .delete_setting(watcher::VRCHAT_LOG_DIRECTORY_SETTING)
                .await
                .map_err(|error| error.to_string())?;
        }
    }

    Ok(())
}
