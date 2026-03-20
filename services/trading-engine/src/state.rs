use crate::orderbook::OrderBook;
use dashmap::DashMap;
use std::sync::Arc;
use uuid::Uuid;

/// Shared application state accessible from all Axum handlers.
#[derive(Clone)]
pub struct AppState {
    /// One order book per market, keyed by market_id.
    pub books: Arc<DashMap<Uuid, OrderBook>>,
}

impl AppState {
    pub fn new() -> Self {
        Self {
            books: Arc::new(DashMap::new()),
        }
    }

    /// Get or lazily create the order book for a given market.
    pub fn get_or_create_book(&self, market_id: Uuid) -> dashmap::mapref::one::RefMut<'_, Uuid, OrderBook> {
        self.books
            .entry(market_id)
            .or_insert_with(|| OrderBook::new(market_id))
    }
}
