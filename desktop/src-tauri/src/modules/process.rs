use serde::Serialize;
use specta::Type;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum ProcessStatus {
    Unknown,
    Running,
    Stopped,
}

#[cfg(target_os = "windows")]
pub fn check() -> ProcessStatus {
    use std::os::windows::process::CommandExt;
    let output = std::process::Command::new("tasklist")
        .args(["/FI", "IMAGENAME eq VRChat.exe", "/FO", "CSV", "/NH"])
        .creation_flags(0x08000000)
        .output();
    match output {
        Ok(output) if output.status.success() => {
            let text = String::from_utf8_lossy(&output.stdout);
            if text
                .lines()
                .any(|line| line.to_ascii_lowercase().starts_with("\"vrchat.exe\","))
            {
                ProcessStatus::Running
            } else if text.lines().any(|line| line.starts_with('"')) {
                ProcessStatus::Unknown
            } else {
                ProcessStatus::Stopped
            }
        }
        _ => ProcessStatus::Unknown,
    }
}

#[cfg(target_os = "linux")]
pub fn check() -> ProcessStatus {
    let Ok(entries) = std::fs::read_dir("/proc") else {
        return ProcessStatus::Unknown;
    };
    let mut uncertain = false;
    for entry in entries {
        let Ok(entry) = entry else {
            uncertain = true;
            continue;
        };
        if !entry
            .file_name()
            .to_string_lossy()
            .bytes()
            .all(|b| b.is_ascii_digit())
        {
            continue;
        }
        match std::fs::read_to_string(entry.path().join("comm")) {
            Ok(name) if name.trim().eq_ignore_ascii_case("VRChat.exe") => {
                return ProcessStatus::Running
            }
            Ok(_) => {}
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => {}
            Err(_) => uncertain = true,
        }
    }
    if uncertain {
        ProcessStatus::Unknown
    } else {
        ProcessStatus::Stopped
    }
}

#[cfg(not(any(target_os = "windows", target_os = "linux")))]
pub fn check() -> ProcessStatus {
    ProcessStatus::Unknown
}
