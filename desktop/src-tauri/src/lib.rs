pub mod cmds;
pub mod contracts;
pub mod db;
pub mod logging;
pub mod modules;
pub mod utils;
use tauri::Manager;
use tauri_specta::{collect_commands, collect_events, Builder as SpectaBuilder};

pub struct Ctx {
    db: db::DB,
    srv: modules::HttpSrv,
    _watcher: modules::WatcherService,
    vrcapi: modules::VrcApiService,
}

#[tauri::command]
#[specta::specta]
fn get_vrchat_process_status(state: tauri::State<'_, Ctx>) -> modules::process::ProcessStatus {
    state
        ._watcher
        .status
        .read()
        .map(|status| status.process)
        .unwrap_or(modules::process::ProcessStatus::Unknown)
}

fn install_startup_panic_hook() {
    let default_hook = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |panic_info| {
        logging::error("app.panic", &[("message", &panic_info.to_string())]);
        default_hook(panic_info);
    }));
}

// ---------------------------------------------------------
// Specta Builder
// ---------------------------------------------------------

pub fn create_specta_builder() -> SpectaBuilder {
    SpectaBuilder::new()
        .commands(collect_commands![
            get_vrchat_process_status,
            cmds::http::server::set_server_port,
            cmds::http::server::get_server_port,
            cmds::http::server::get_server_url,
            cmds::vrclog::logs::export_logs,
            cmds::vrclog::logs::get_logs,
            cmds::vrclog::logs::delete_all_logs,
            cmds::vrclog::sessions::get_sessions,
            cmds::vrclog::sessions::get_statistics,
            cmds::vrclog::config::get_log_directory,
            cmds::vrclog::config::set_log_directory,
            cmds::vrcapi::auth::login,
            cmds::vrcapi::auth::logout,
            cmds::vrcapi::auth::verify_2fa,
            cmds::vrcapi::auth::check_auth,
            cmds::vrcapi::friends::get_friend_instances,
            cmds::vrcapi::invite::invite_myself,
            cmds::vrcapi::notifications::get_notifications,
            cmds::app::log_direct_launch_result,
            cmds::app::log_autostart_change
        ])
        .events(collect_events![
            modules::watcher::LogPayload,
            modules::watcher::VrcLogEvent
        ])
}

// ---------------------------------------------------------
// Entry Point
// ---------------------------------------------------------

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    logging::initialize();
    install_startup_panic_hook();
    let builder = create_specta_builder();

    let result = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--minimized"]), // with minimize on auto-start
        ))
        .invoke_handler(builder.invoke_handler())
        .on_window_event(|window, event| {
            modules::systray::handle_window_event(window, event);
        })
        .setup(move |app| {
            builder.mount_events(app);

            // DB 初期化
            let app_data_dir = app
                .handle()
                .path()
                .app_local_data_dir()
                .expect("failed to resolve app local data dir");

            let db = tauri::async_runtime::block_on(db::DB::new(app_data_dir.clone()))?;

            let backfill_db = db.clone();
            tauri::async_runtime::spawn(async move {
                if let Err(error) = backfill_db.backfill_sessions().await {
                    logging::error("session.backfill", &[("error", &error.to_string())]);
                }
            });

            app.manage(db.clone()); // グローバルステートとしてDBを登録

            // VRCAPI サービス初期化
            let vrcapi =
                modules::VrcApiService::new(app_data_dir).expect("Failed to init VrcApiService");
            app.manage(vrcapi.clone());

            // ログ監視開始
            let watcher = modules::watcher::spawn_log_watcher(app.handle().clone(), db.clone());
            // http srv 起動
            let srv = tauri::async_runtime::block_on(modules::http::HttpSrv::new(db.clone()));
            // 常駐化設定
            modules::systray::setup_tray(app.handle())?;

            // 起動引数チェック
            let args: Vec<String> = std::env::args().collect();
            let minimized = args.contains(&"--minimized".to_string());
            if minimized {
                logging::info("app.start", &[("mode", "minimized")]);
            } else {
                // 自動起動じゃない（手動起動）なら、ウィンドウを表示する
                if let Some(window) = app.get_webview_window("main") {
                    window.show()?;
                    window.set_focus()?;
                }
            }

            let ctx = Ctx {
                db,
                srv,
                _watcher: watcher,
                vrcapi,
            };
            app.manage(ctx); // グローバルステートとしてCtxを登録

            Ok(())
        })
        .run(tauri::generate_context!());

    if let Err(error) = result {
        logging::error("app.runtime", &[("error", &error.to_string())]);
    }
}
