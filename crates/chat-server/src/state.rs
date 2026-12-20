use crate::calls::CallRegistry;
use crate::hub::Hub;
use axum::Json;
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use chat_store::StoreError;
use serde_json::json;
use std::sync::{Arc, Mutex};

pub type SharedStore = Arc<Mutex<chat_store::Store>>;
pub type SharedCalls = Arc<Mutex<CallRegistry>>;
pub type SharedHub = Arc<Mutex<Hub>>;

#[derive(Clone)]
pub struct AppState {
    pub store: SharedStore,
    pub calls: SharedCalls,
    pub hub: SharedHub,
}

impl AppState {
    pub fn new(store: chat_store::Store) -> Self {
        Self {
            store: Arc::new(Mutex::new(store)),
            calls: Arc::new(Mutex::new(CallRegistry::new())),
            hub: Arc::new(Mutex::new(Hub::new())),
        }
    }
}

pub struct ApiError {
    status: StatusCode,
    message: String,
}

impl ApiError {
    pub fn not_found(message: impl Into<String>) -> Self {
        Self {
            status: StatusCode::NOT_FOUND,
            message: message.into(),
        }
    }

    pub fn bad_request(message: impl Into<String>) -> Self {
        Self {
            status: StatusCode::BAD_REQUEST,
            message: message.into(),
        }
    }

    pub fn internal(message: impl Into<String>) -> Self {
        Self {
            status: StatusCode::INTERNAL_SERVER_ERROR,
            message: message.into(),
        }
    }
}

impl From<StoreError> for ApiError {
    fn from(error: StoreError) -> Self {
        match error {
            StoreError::ConversationNotFound(id) => {
                Self::not_found(format!("conversation not found: {id}"))
            }
            StoreError::UserNotFound(id) => Self::bad_request(format!("user not found: {id}")),
            StoreError::EmptyMessage => Self::bad_request("message text must not be empty"),
            StoreError::Sqlite(err) => {
                tracing::error!(error = %err, "sqlite error");
                Self::internal("database error")
            }
        }
    }
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let body = Json(json!({ "error": self.message }));
        (self.status, body).into_response()
    }
}
