use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    response::IntoResponse,
    Json,
};
use uuid::Uuid;

use crate::matching::{self, MatchingError};
use crate::models::*;
use crate::state::AppState;

// ---------------------------------------------------------------------------
// Health
// ---------------------------------------------------------------------------

pub async fn health() -> impl IntoResponse {
    Json(serde_json::json!({ "status": "ok", "service": "trading-engine" }))
}

// ---------------------------------------------------------------------------
// POST /orders — place a new order
// ---------------------------------------------------------------------------

pub async fn place_order(
    State(state): State<AppState>,
    Json(req): Json<PlaceOrderRequest>,
) -> impl IntoResponse {
    let market_id = req.market_id;

    let mut book_ref = state.get_or_create_book(market_id);
    let book = book_ref.value_mut();

    match matching::place_order(book, req) {
        Ok((order, trades)) => (
            StatusCode::CREATED,
            Json(serde_json::to_value(PlaceOrderResponse { order, trades }).unwrap()),
        ),
        Err(e) => {
            let status = match &e {
                MatchingError::CircuitBreakerHalted => StatusCode::SERVICE_UNAVAILABLE,
                MatchingError::UnsupportedOrderType(_) => StatusCode::NOT_IMPLEMENTED,
                _ => StatusCode::BAD_REQUEST,
            };
            (
                status,
                Json(serde_json::to_value(ErrorResponse { error: e.to_string() }).unwrap()),
            )
        }
    }
}

// ---------------------------------------------------------------------------
// DELETE /orders/:id — cancel an order
// ---------------------------------------------------------------------------

pub async fn cancel_order(
    State(state): State<AppState>,
    Path(order_id): Path<Uuid>,
) -> impl IntoResponse {
    // We need to find which book this order lives in.
    for mut entry in state.books.iter_mut() {
        let book = entry.value_mut();
        if let Some(cancelled) = book.cancel_order(order_id) {
            return (StatusCode::OK, Json(serde_json::to_value(cancelled).unwrap()));
        }
    }
    (
        StatusCode::NOT_FOUND,
        Json(serde_json::to_value(ErrorResponse {
            error: "order not found or already terminal".to_string(),
        }).unwrap()),
    )
}

// ---------------------------------------------------------------------------
// GET /orders?user_id=...&market_id=...
// ---------------------------------------------------------------------------

pub async fn get_orders(
    State(state): State<AppState>,
    Query(params): Query<OrdersQuery>,
) -> impl IntoResponse {
    let mut results: Vec<Order> = Vec::new();

    let books_to_search: Vec<Uuid> = match params.market_id {
        Some(mid) => vec![mid],
        None => state.books.iter().map(|e| *e.key()).collect(),
    };

    for mid in books_to_search {
        if let Some(book_ref) = state.books.get(&mid) {
            let book = book_ref.value();
            for order in book.orders.values() {
                let matches_user = params
                    .user_id
                    .map_or(true, |uid| order.user_id == uid);
                if matches_user {
                    results.push(order.clone());
                }
            }
        }
    }

    // Sort newest first.
    results.sort_by(|a, b| b.created_at.cmp(&a.created_at));
    Json(results)
}

// ---------------------------------------------------------------------------
// GET /orderbook/:market_id — top 10 levels
// ---------------------------------------------------------------------------

pub async fn get_orderbook(
    State(state): State<AppState>,
    Path(market_id): Path<Uuid>,
) -> impl IntoResponse {
    let book_ref = state.get_or_create_book(market_id);
    let snapshot = book_ref.value().snapshot(10);
    Json(snapshot)
}

// ---------------------------------------------------------------------------
// GET /orderbook/:market_id/depth — full depth
// ---------------------------------------------------------------------------

pub async fn get_orderbook_depth(
    State(state): State<AppState>,
    Path(market_id): Path<Uuid>,
) -> impl IntoResponse {
    let book_ref = state.get_or_create_book(market_id);
    let snapshot = book_ref.value().snapshot(usize::MAX);
    Json(snapshot)
}
