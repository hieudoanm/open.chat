//! Open Chat HTTP server: JSON API under `/api`, a WebSocket signaling
//! endpoint at `/api/ws`, and optional static hosting of the built landing
//! export.

mod calls;
mod handlers;
mod hub;
mod state;
mod ws;

pub use state::AppState;

use axum::http::{Method, StatusCode, header};
use chat_store::Store;
use std::path::PathBuf;
use tower_http::cors::{AllowOrigin, CorsLayer};
use tower_http::services::ServeDir;

async fn not_found() -> StatusCode {
    StatusCode::NOT_FOUND
}

pub fn app(state: AppState, static_dir: Option<PathBuf>) -> axum::Router {
    let cors = CorsLayer::new()
        .allow_origin(AllowOrigin::any())
        .allow_methods([Method::GET, Method::POST, Method::OPTIONS])
        .allow_headers([header::CONTENT_TYPE, header::AUTHORIZATION]);

    let api = axum::Router::new()
        .route("/health", axum::routing::get(handlers::health))
        .route("/bootstrap", axum::routing::get(handlers::bootstrap))
        .route(
            "/conversations/{id}/messages",
            axum::routing::get(handlers::list_messages).post(handlers::post_message),
        )
        .route(
            "/conversations/{id}/call",
            axum::routing::get(handlers::active_call),
        )
        .route("/ws", axum::routing::get(ws::ws_handler))
        .with_state(state.clone());

    let router = axum::Router::new().nest("/api", api).layer(cors);

    match static_dir {
        Some(dir) if dir.join("index.html").exists() => {
            tracing::info!(dir = ?dir, "serving static landing export");
            router.fallback_service(ServeDir::new(dir))
        }
        _ => router.fallback(not_found),
    }
    .with_state(state)
}

/// Open a store at `db_path` (or `:memory:`) and build the app router.
pub fn app_with_store(store: Store) -> axum::Router {
    app(AppState::new(store), None)
}

/// Open the default on-disk store (`CHAT_DB`, default `chat.db`) and serve
/// the API plus the landing static export when `static_dir` exists.
pub async fn serve(db_path: &str, static_dir: Option<PathBuf>, port: u16) {
    let store = Store::open(db_path).expect("failed to open chat database");
    let listener = tokio::net::TcpListener::bind(("0.0.0.0", port))
        .await
        .expect("failed to bind port");
    tracing::info!(port, db_path, "open-chat server listening");
    let router = app(AppState::new(store), static_dir);
    axum::serve(listener, router).await.expect("server failed");
}
