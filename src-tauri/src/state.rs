use dashmap::DashMap;
use sqlx::PgPool;
use std::sync::Arc;

#[derive(Clone, Default)]
pub struct AppState {
    pub pools: Arc<DashMap<String, PgPool>>,
}

impl AppState {
    pub fn new() -> Self {
        Self {
            pools: Arc::new(DashMap::new()),
        }
    }
}
