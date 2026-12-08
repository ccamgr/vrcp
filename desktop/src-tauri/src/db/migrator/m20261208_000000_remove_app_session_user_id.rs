use sea_orm_migration::prelude::*;

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .alter_table(
                Table::alter()
                    .table(AppSessions::Table)
                    .drop_column(AppSessions::UserId)
                    .to_owned(),
            )
            .await
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .alter_table(
                Table::alter()
                    .table(AppSessions::Table)
                    .add_column(ColumnDef::new(AppSessions::UserId).string().null())
                    .to_owned(),
            )
            .await
    }
}

#[derive(DeriveIden)]
enum AppSessions {
    Table,
    UserId,
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::migrator::Migrator;
    use sea_orm::{ConnectionTrait, Database, DatabaseBackend, Statement};

    #[tokio::test]
    async fn migration_preserves_existing_sessions_and_projection_state() {
        let db = Database::connect("sqlite::memory:").await.unwrap();
        db.execute_unprepared("PRAGMA foreign_keys = ON")
            .await
            .unwrap();
        Migrator::up(&db, Some(4)).await.unwrap();
        db.execute_unprepared("INSERT INTO logs(id,timestamp,event_type,data,hash) VALUES(42,15,'Login','legacy data',123)").await.unwrap();
        db.execute_unprepared("INSERT INTO app_sessions(id,start_time,end_time,is_graceful,last_event_time,user_id,username) VALUES(7,10,100,1,100,'usr_old','Old'); INSERT INTO instance_sessions(id,app_session_id,world_name,instance_id,start_time,end_time,is_graceful,last_event_time) VALUES(8,7,'World','wrld_test:1',20,90,1,90); INSERT INTO user_sessions(id,instance_session_id,user_id,display_name,join_time,leave_time) VALUES(9,8,'usr_friend','Friend',30,80); INSERT INTO settings(key,value) VALUES('session_projection_version','1'),('session_projection_status','complete'),('session_sync_generation','17');").await.unwrap();
        Migrator::up(&db, Some(1)).await.unwrap();
        let columns = db
            .query_all(Statement::from_string(
                DatabaseBackend::Sqlite,
                "PRAGMA table_info(app_sessions)".to_owned(),
            ))
            .await
            .unwrap();
        assert!(!columns
            .iter()
            .any(|row| row.try_get::<String>("", "name").unwrap() == "user_id"));
        let row = db.query_one(Statement::from_string(DatabaseBackend::Sqlite, "SELECT a.id AS app_id, a.username, i.id AS instance_id, i.app_session_id, u.id AS user_row_id, u.user_id, u.join_time, u.leave_time FROM app_sessions a JOIN instance_sessions i ON i.app_session_id=a.id JOIN user_sessions u ON u.instance_session_id=i.id".to_owned())).await.unwrap().unwrap();
        assert_eq!(row.try_get::<i32>("", "app_id").unwrap(), 7);
        assert_eq!(row.try_get::<String>("", "username").unwrap(), "Old");
        assert_eq!(row.try_get::<i32>("", "instance_id").unwrap(), 8);
        assert_eq!(row.try_get::<i32>("", "user_row_id").unwrap(), 9);
        assert_eq!(row.try_get::<String>("", "user_id").unwrap(), "usr_friend");
        assert_eq!(row.try_get::<i64>("", "join_time").unwrap(), 30);
        assert_eq!(row.try_get::<i64>("", "leave_time").unwrap(), 80);
        let generation = db
            .query_one(Statement::from_string(
                DatabaseBackend::Sqlite,
                "SELECT value FROM settings WHERE key='session_sync_generation'".to_owned(),
            ))
            .await
            .unwrap()
            .unwrap();
        assert_eq!(generation.try_get::<String>("", "value").unwrap(), "17");
        let log = db
            .query_one(Statement::from_string(
                DatabaseBackend::Sqlite,
                "SELECT id,data FROM logs WHERE id=42".to_owned(),
            ))
            .await
            .unwrap()
            .unwrap();
        assert_eq!(log.try_get::<String>("", "data").unwrap(), "legacy data");
    }
}
