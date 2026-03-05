use serde::{Deserialize, Serialize};
use sqlx::postgres::PgPoolOptions;
use std::fs;
use std::path::Path;
use uuid::Uuid;
use tauri::State;

use crate::{error::AppError, state::AppState};

const CONNECTIONS_FILE: &str = "connections.json";

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ConnectionConfig {
    pub name: String,
    pub host: String,
    pub port: u16,
    pub user: String,
    pub password: Option<String>,
    pub database: String,
}

impl ConnectionConfig {
    pub fn build_url(&self) -> String {
        let auth = match &self.password {
            Some(p) => format!("{}:{}", self.user, p),
            None => self.user.clone(),
        };
        format!(
            "postgres://{}@{}:{}/{}",
            auth, self.host, self.port, self.database
        )
    }
}

#[derive(Serialize, Deserialize, Clone)]
pub struct ConnectionResponse {
    pub id: Uuid,
    pub config: ConnectionConfig,
    pub connected: bool,
}

// Helper to load connections from disk
pub fn load_connections_from_disk() -> Vec<ConnectionResponse> {
    if Path::new(CONNECTIONS_FILE).exists() {
        if let Ok(data) = fs::read_to_string(CONNECTIONS_FILE) {
            if let Ok(connections) = serde_json::from_str::<Vec<ConnectionResponse>>(&data) {
                return connections;
            }
        }
    }
    vec![]
}

// Helper to save connections to disk
fn save_connections_to_disk(connections: &Vec<ConnectionResponse>) {
    if let Ok(data) = serde_json::to_string_pretty(connections) {
        let _ = fs::write(CONNECTIONS_FILE, data);
    }
}

#[tauri::command]
pub async fn fetch_databases(config: ConnectionConfig) -> Result<Vec<String>, AppError> {
    // If user hasn't specified a database, we connect to 'postgres' by default to list databases
    let mut temp_config = config.clone();
    if temp_config.database.is_empty() {
        temp_config.database = "postgres".to_string();
    }
    
    let url = temp_config.build_url();
    let pool = PgPoolOptions::new()
        .max_connections(1)
        .connect(&url)
        .await?;

    #[derive(sqlx::FromRow)]
    struct DbItem { name: String }

    let dbs = sqlx::query_as::<_, DbItem>("SELECT datname as name FROM pg_database WHERE datistemplate = false")
        .fetch_all(&pool)
        .await?;
        
    pool.close().await;

    Ok(dbs.into_iter().map(|d| d.name).collect())
}

#[tauri::command]
pub async fn test_connection(config: ConnectionConfig) -> Result<bool, AppError> {
    let url = config.build_url();
    // Just try to connect and immediately close
    let pool = PgPoolOptions::new()
        .max_connections(1)
        .connect(&url)
        .await?;
    
    // Test a basic query
    sqlx::query("SELECT 1").execute(&pool).await?;
    
    pool.close().await;
    Ok(true)
}

#[tauri::command]
pub async fn create_connection(
    config: ConnectionConfig,
    state: State<'_, AppState>,
) -> Result<ConnectionResponse, AppError> {
    let url = config.build_url();
    let pool = PgPoolOptions::new()
        .max_connections(5)
        .connect(&url)
        .await?;

    // Create a new ID for this connection session
    let id = Uuid::new_v4();
    
    // Store it in the dynamic pool state
    let key = format!("{}:{}", id, config.database);
    state.pools.insert(key, pool);

    let connection = ConnectionResponse {
        id,
        config: config.clone(),
        connected: true,
    };

    // Append to file
    let mut saved_connections = load_connections_from_disk();
    saved_connections.push(connection.clone());
    save_connections_to_disk(&saved_connections);

    Ok(connection)
}

#[tauri::command]
pub async fn list_connections(
    state: State<'_, AppState>,
) -> Result<Vec<ConnectionResponse>, AppError> {
    let mut connections = load_connections_from_disk();
    
    // Auto-connect them in the background (simplified for MVP: just mark connected if pool exists)
    for conn in &mut connections {
        let key = format!("{}:{}", conn.id, conn.config.database);
        conn.connected = state.pools.contains_key(&key);
        
        // Let's actually spin up pools for saved connections if they aren't loaded into memory yet
        if !conn.connected {
            if let Ok(pool) = PgPoolOptions::new()
                .max_connections(5)
                .connect(&conn.config.build_url())
                .await 
            {
                state.pools.insert(key, pool);
                conn.connected = true;
            }
        }
    }
    
    Ok(connections)
}

pub async fn get_pool_for_database(
    connection_id: Uuid,
    database: &str,
    state: &State<'_, AppState>,
) -> Result<sqlx::PgPool, AppError> {
    let key = format!("{}:{}", connection_id, database);
    if let Some(pool) = state.pools.get(&key) {
        return Ok(pool.clone());
    }

    let conns = load_connections_from_disk();
    let conn = conns.iter().find(|c| c.id == connection_id).ok_or_else(|| {
        AppError::NotFound("Saved connection config not found".to_string())
    })?;

    let mut config = conn.config.clone();
    if !database.is_empty() {
         config.database = database.to_string();
    }

    let url = config.build_url();
    let pool = PgPoolOptions::new()
        .max_connections(5)
        .connect(&url)
        .await?;

    state.pools.insert(key, pool.clone());
    Ok(pool)
}
