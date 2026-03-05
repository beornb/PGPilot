use serde::Serialize;
use tauri::State;
use uuid::Uuid;

use crate::{error::AppError, state::AppState};

#[derive(Serialize, sqlx::FromRow)]
pub struct DatabaseItem {
    pub name: String,
}

#[derive(Serialize, sqlx::FromRow)]
pub struct SchemaItem {
    pub name: String,
}

#[derive(Serialize)]
pub struct ObjectItem {
    pub name: String,
    pub kind: String, // 'table', 'view', 'function'
}

#[tauri::command]
pub async fn list_databases(
    connection_id: Uuid,
    state: State<'_, AppState>,
) -> Result<Vec<DatabaseItem>, AppError> {
    // Find any open pool for this connection ID to list databases
    let pool = {
        let prefix = format!("{}:", connection_id);
        let mut found = None;
        for item in state.pools.iter() {
            if item.key().starts_with(&prefix) {
                found = Some(item.value().clone());
                break;
            }
        }
        found
    }.ok_or_else(|| {
        AppError::NotFound("Connection pool not found or closed".to_string())
    })?;

    let dbs = sqlx::query_as::<_, DatabaseItem>(
        "SELECT datname as name FROM pg_database WHERE datistemplate = false"
    )
    .fetch_all(&pool)
    .await?;

    Ok(dbs)
}

#[tauri::command]
pub async fn list_schemas(
    connection_id: Uuid,
    database: String,
    state: State<'_, AppState>,
) -> Result<Vec<SchemaItem>, AppError> {
    let pool = crate::connections::get_pool_for_database(connection_id, &database, &state).await?;

    let schemas = sqlx::query_as::<_, SchemaItem>(
        "SELECT schema_name as name FROM information_schema.schemata WHERE schema_name NOT IN ('information_schema', 'pg_catalog', 'pg_toast')"
    )
    .fetch_all(&pool)
    .await?;

    Ok(schemas)
}

#[tauri::command]
pub async fn list_objects(
    connection_id: Uuid,
    database: String,
    schema: String,
    state: State<'_, AppState>,
) -> Result<Vec<ObjectItem>, AppError> {
    let pool = crate::connections::get_pool_for_database(connection_id, &database, &state).await?;

    #[derive(sqlx::FromRow)]
    struct RawObjectItem {
        name: Option<String>,
        kind: Option<String>,
    }

    let records = sqlx::query_as::<_, RawObjectItem>(
        r#"
        SELECT table_name as name, table_type as kind
        FROM information_schema.tables 
        WHERE table_schema = $1
        "#
    )
    .bind(schema)
    .fetch_all(&pool)
    .await?;

    let objects = records.into_iter().map(|r| ObjectItem { 
        name: r.name.unwrap_or_default(), 
        kind: r.kind.unwrap_or_default().to_lowercase()
    }).collect();

    Ok(objects)
}
