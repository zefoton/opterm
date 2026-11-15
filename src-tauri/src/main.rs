// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    use std::io::Write;
    let is_askpass = std::env::var("OPTERM_ASKPASS_MODE").is_ok()
        || std::env::args().any(|a| a == "--askpass")
        || std::env::var("OPTERM_SSH_PASSWORD").is_ok();

    if is_askpass {
        if let Ok(pass) = std::env::var("OPTERM_SSH_PASSWORD") {
            let mut out = std::io::stdout().lock();
            let _ = writeln!(out, "{}", pass);
            let _ = out.flush();
        }
        return;
    }

    // Prevent WebView2 HRESULT(0x800700AA) "The requested resource is in use" panic
    // if an orphaned WebView2 process or another instance is holding EBWebView\Default\LOCK
    if std::env::var("WEBVIEW2_USER_DATA_FOLDER").is_err() {
        if let Ok(local_app_data) = std::env::var("LOCALAPPDATA") {
            let default_eb = std::path::PathBuf::from(&local_app_data)
                .join("com.beznproject.opterm")
                .join("EBWebView");
            let lock_file = default_eb.join("Default").join("LOCK");
            if lock_file.exists() {
                let is_locked = std::fs::OpenOptions::new()
                    .write(true)
                    .open(&lock_file)
                    .is_err();
                if is_locked {
                    let fallback_eb = std::path::PathBuf::from(&local_app_data)
                        .join("com.beznproject.opterm")
                        .join(format!("EBWebView_{}", std::process::id()));
                    let _ = std::fs::create_dir_all(&fallback_eb);
                    std::env::set_var("WEBVIEW2_USER_DATA_FOLDER", fallback_eb);
                }
            }
        }
    }

    opterm_lib::run();
}

