use super::repositories::{
    logs::LogsRepository, sessions::SessionsRepository, settings::SettingsRepository,
};
use crate::contracts::sessions::SessionPayload;
use crate::db::migrator::Migrator;
use sea_orm::{ConnectionTrait, Database, DatabaseBackend, DatabaseConnection, DbErr, Statement};
use sea_orm_migration::MigratorTrait;
use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::Mutex;

// エラー型のエイリアス (必要に応じて拡張可能)
pub type DbResult<T> = Result<T, DbErr>;

#[derive(Clone)]
pub struct DB {
    pub connection: DatabaseConnection,
    projection_lock: Arc<Mutex<()>>,
}

impl DB {
    /// データベースへの接続と初期化
    pub async fn new(app_dir: PathBuf) -> DbResult<Self> {
        if !app_dir.exists() {
            std::fs::create_dir_all(&app_dir).map_err(|e| DbErr::Custom(e.to_string()))?;
        }

        let db_path = app_dir.join("vrcp.db");
        // mode=rwc: 読み書き作成モード
        let db_url = format!("sqlite://{}?mode=rwc", db_path.to_string_lossy());

        let connection = Database::connect(&db_url).await?;

        // SQLite固有設定: 外部キー制約の有効化
        connection
            .execute(Statement::from_string(
                DatabaseBackend::Sqlite,
                "PRAGMA foreign_keys = ON;".to_owned(),
            ))
            .await?;

        // マイグレーションの実行
        Migrator::up(&connection, None).await?;

        Ok(Self {
            connection,
            projection_lock: Arc::new(Mutex::new(())),
        })
    }

    // --- Repositories Accessors ---
    // これにより db.logs().add(...) のようにアクセスできます

    pub fn logs(&self) -> LogsRepository {
        LogsRepository::new(self.connection.clone())
    }

    pub fn settings(&self) -> SettingsRepository {
        SettingsRepository::new(self.connection.clone())
    }

    pub fn sessions(&self) -> SessionsRepository {
        SessionsRepository::new(self.connection.clone())
    }

    pub async fn record_log(
        &self,
        payload: &crate::modules::watcher::LogPayload,
    ) -> DbResult<bool> {
        let result = {
            let _guard = self.projection_lock.lock().await;
            self.sessions().record_log(payload).await?
        };
        if result.rebuild_required || !result.inserted {
            self.backfill_sessions().await?;
        }
        Ok(result.inserted)
    }

    pub async fn backfill_sessions(&self) -> DbResult<()> {
        let _guard = self.projection_lock.lock().await;
        self.sessions().backfill().await
    }

    pub async fn touch_active_session(&self, timestamp: i64) -> DbResult<()> {
        let _guard = self.projection_lock.lock().await;
        self.sessions().touch_active_session(timestamp).await
    }

    pub async fn get_sessions(
        &self,
        start: Option<i64>,
        end: Option<i64>,
    ) -> Result<Vec<SessionPayload>, DbErr> {
        self.backfill_sessions().await?;
        let _guard = self.projection_lock.lock().await;
        self.sessions().get_sessions(start, end).await
    }

    pub async fn statistics(
        &self,
        self_id: &str,
        start: i64,
        end: i64,
    ) -> DbResult<crate::modules::statistics::Statistics> {
        if start > end {
            return Err(DbErr::Custom("Invalid statistics range".into()));
        }
        self.backfill_sessions().await?;
        let _guard = self.projection_lock.lock().await;
        let repo = self.sessions();
        let mut cursor = None;
        let mut all = Vec::new();
        loop {
            let (page, next) = repo.get_sessions_page(None, None, cursor, 500).await?;
            all.extend(page);
            match next {
                Some(value) => cursor = Some(value),
                None => break,
            }
        }
        Ok(crate::modules::statistics::calculate(
            &all, self_id, start, end,
        ))
    }

    pub async fn get_sessions_page(
        &self,
        start: Option<i64>,
        end: Option<i64>,
        cursor: Option<(i64, i32)>,
        limit: u64,
    ) -> Result<(Vec<SessionPayload>, Option<(i64, i32)>, i64, String), DbErr> {
        self.backfill_sessions().await?;
        let _guard = self.projection_lock.lock().await;
        let sessions = self.sessions();
        let (payloads, next_cursor) = sessions
            .get_sessions_page(start, end, cursor, limit)
            .await?;
        let generation = sessions.sync_generation().await?;
        let source = sessions.sync_source().await?;
        Ok((payloads, next_cursor, generation, source))
    }

    pub async fn delete_all_log_data(&self) -> DbResult<()> {
        let _guard = self.projection_lock.lock().await;
        self.sessions().delete_all().await?;
        self.connection
            .execute(Statement::from_string(
                DatabaseBackend::Sqlite,
                "VACUUM;".to_owned(),
            ))
            .await
            .map(|_| ())
    }
}
