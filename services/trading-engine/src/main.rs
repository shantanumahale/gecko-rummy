mod handlers;
mod matching;
mod models;
mod orderbook;
mod state;

use axum::{
    routing::{delete, get, post},
    Router,
};
use tower_http::cors::CorsLayer;
use tower_http::trace::TraceLayer;
use tracing_subscriber::EnvFilter;

use state::AppState;

#[tokio::main]
async fn main() {
    // Initialise tracing.
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info")),
        )
        .init();

    let state = AppState::new();

    let app = Router::new()
        .route("/health", get(handlers::health))
        .route("/orders", post(handlers::place_order).get(handlers::get_orders))
        .route("/orders/{id}", delete(handlers::cancel_order))
        .route("/orderbook/{market_id}", get(handlers::get_orderbook))
        .route(
            "/orderbook/{market_id}/depth",
            get(handlers::get_orderbook_depth),
        )
        .layer(CorsLayer::permissive())
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let addr = std::env::var("BIND_ADDR").unwrap_or_else(|_| "0.0.0.0:8081".to_string());
    tracing::info!("Trading engine listening on {addr}");

    let listener = tokio::net::TcpListener::bind(&addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
