#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod state;
mod error;
mod connections;
mod explorer;
mod queries;

use state::AppState;

fn main() {
    tauri::Builder::default()
        .manage(AppState::new())
        .invoke_handler(tauri::generate_handler![
            connections::fetch_databases,
            connections::test_connection,
            connections::create_connection,
            connections::list_connections,
            explorer::list_databases,
            explorer::list_schemas,
            explorer::list_objects,
            queries::execute_query,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
