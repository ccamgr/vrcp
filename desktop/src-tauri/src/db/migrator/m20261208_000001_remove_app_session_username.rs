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
                    .drop_column(AppSessions::Username)
                    .to_owned(),
            )
            .await
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .alter_table(
                Table::alter()
                    .table(AppSessions::Table)
                    .add_column(ColumnDef::new(AppSessions::Username).string().null())
                    .to_owned(),
            )
            .await
    }
}

#[derive(DeriveIden)]
enum AppSessions {
    Table,
    Username,
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::migrator::Migrator;
    use sea_orm::{ConnectionTrait, Database, DatabaseBackend, Statement};

    #[tokio::test]
    async fn preserves_sessions_and_sync_state_when_removing_username() {
        let db = Database::connect("sqlite::memory:").await.unwrap();
        db.execute_unprepared("PRAGMA foreign_keys = ON")
            .await
            .unwrap();
        Migrator::up(&db, Some(5)).await.unwrap();
        db.execute_unprepared("INSERT INTO app_sessions(id,start_time,end_time,is_graceful,last_event_time,username) VALUES(7,10,100,1,100,'Old'); INSERT INTO instance_sessions(id,app_session_id,world_name,instance_id,start_time,end_time,is_graceful,last_event_time) VALUES(8,7,'World','wrld_test:1',20,90,1,90); INSERT INTO user_sessions(id,instance_session_id,user_id,display_name,join_time,leave_time) VALUES(9,8,'usr_friend','Friend',30,80); INSERT INTO settings(key,value) VALUES('session_projection_version','1'),('session_projection_status','complete'),('session_sync_generation','17');").await.unwrap();
        Migrator::up(&db, None).await.unwrap();
        let columns = db
            .query_all(Statement::from_string(
                DatabaseBackend::Sqlite,
                "PRAGMA table_info(app_sessions)".to_owned(),
            ))
            .await
            .unwrap();
        assert!(!columns
            .iter()
            .any(|row| row.try_get::<String>("", "name").unwrap() == "username"));
        let row = db.query_one(Statement::from_string(DatabaseBackend::Sqlite, "SELECT a.id AS app_id, i.id AS instance_id, u.id AS player_id, u.user_id, u.join_time, u.leave_time FROM app_sessions a JOIN instance_sessions i ON i.app_session_id=a.id JOIN user_sessions u ON u.instance_session_id=i.id".to_owned())).await.unwrap().unwrap();
        assert_eq!(row.try_get::<i32>("", "app_id").unwrap(), 7);
        assert_eq!(row.try_get::<i32>("", "instance_id").unwrap(), 8);
        assert_eq!(row.try_get::<i32>("", "player_id").unwrap(), 9);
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
    }
}
