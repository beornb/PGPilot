use serde::{Deserialize, Serialize};
use serde_json::Value;
use sqlx::{Column, Executor, Row, TypeInfo, ValueRef};
use std::time::Instant;
use tauri::State;
use uuid::Uuid;

use crate::{error::AppError, state::AppState};

#[derive(Serialize)]
pub struct QueryResult {
    // True if returning tabular results (SELECT), false if it was just execution (UPDATE, INSERT...)
    pub has_rows: bool,
    pub columns: Vec<String>,
    pub rows: Vec<Vec<Value>>,
    pub affected_rows: u64,
    pub execution_time_ms: u64,
}

#[tauri::command]
pub async fn execute_query(
    connection_id: Uuid,
    database: String,
    query: String,
    state: State<'_, AppState>,
) -> Result<QueryResult, AppError> {
    let pool = crate::connections::get_pool_for_database(connection_id, &database, &state).await?;

    let start = Instant::now();
    let result = pool.fetch_all(query.as_str()).await;
    let execution_time_ms = start.elapsed().as_millis() as u64;

    match result {
        Ok(sql_rows) => {
            if sql_rows.is_empty() {
                // Could be an empty select, or a DDL/DML that doesn't return rows.
                // Let's check a raw execution to get rows affected.
                let exec_result = pool.execute(query.as_str()).await?;
                return Ok(QueryResult {
                    has_rows: false,
                    columns: vec![],
                    rows: vec![],
                    affected_rows: exec_result.rows_affected(),
                    execution_time_ms,
                });
            }

            // Map Rows to JSON dynamically
            let first_row = &sql_rows[0];
            let columns: Vec<String> = first_row
                .columns()
                .iter()
                .map(|c| c.name().to_string())
                .collect();

            let mut mapped_rows = Vec::with_capacity(sql_rows.len());

            for row in sql_rows {
                let mut row_vals = Vec::with_capacity(columns.len());
                for (i, col) in columns.iter().enumerate() {
                    let val: serde_json::Value = match row.try_get_raw(i) {
                        Ok(raw) => {
                            if raw.is_null() {
                                serde_json::Value::Null
                            } else {
                                // Simple Query Protocol returns everything as text bytes!
                                let bytes_res = raw.as_bytes();
                                match bytes_res {
                                    Ok(bytes) => {
                                        let string_val = String::from_utf8_lossy(bytes).into_owned();
                                        
                                        // Attempt to convert known numeric/boolean types into proper JSON types
                                        let type_name = row.column(i).type_info().name();
                                        match type_name {
                                            "BOOL" => serde_json::Value::Bool(string_val == "t" || string_val == "true" || string_val == "1"),
                                            "INT2" | "INT4" | "INT8" | "FLOAT4" | "FLOAT8" | "NUMERIC" | "OID" => {
                                                // Quick conversion leveraging Serde-JSON's string parser
                                                match serde_json::from_str(&string_val) {
                                                    Ok(v) => v,
                                                    Err(_) => serde_json::Value::String(string_val)
                                                }
                                            },
                                            "JSON" | "JSONB" => {
                                                match serde_json::from_str(&string_val) {
                                                    Ok(v) => v,
                                                    Err(_) => serde_json::Value::String(string_val)
                                                }
                                            },
                                            _ => serde_json::Value::String(string_val)
                                        }
                                    },
                                    Err(_) => serde_json::Value::String("<binary/unsupported>".to_string())
                                }
                            }
                        }
                        Err(_) => serde_json::Value::Null,
                    };
                    row_vals.push(val);
                }
                mapped_rows.push(row_vals);
            }

            Ok(QueryResult {
                has_rows: true,
                columns,
                rows: mapped_rows,
                affected_rows: 0,
                execution_time_ms,
            })
        }
        Err(e) => Err(AppError::Database(e)),
    }
}
