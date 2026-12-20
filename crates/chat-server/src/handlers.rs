use crate::state::{ApiError, AppState};
use axum::Json;
use axum::extract::{Path, Query, State};
use axum::http::StatusCode;
use chat_core::signaling::ActiveCall;
use chat_core::{Bootstrap, Message, NewMessage};
use serde::Deserialize;

pub async fn health() -> Json<serde_json::Value> {
    Json(serde_json::json!({ "ok": true }))
}

pub async fn bootstrap(State(state): State<AppState>) -> Result<Json<Bootstrap>, ApiError> {
    let store = state
        .store
        .lock()
        .map_err(|_| ApiError::internal("store poisoned"))?;
    Ok(Json(Bootstrap {
        users: store.users()?,
        channels: store.channels()?,
        dms: store.dms()?,
    }))
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MessagesQuery {
    pub limit: Option<usize>,
    pub before: Option<i64>,
}

pub async fn list_messages(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Query(query): Query<MessagesQuery>,
) -> Result<Json<Vec<Message>>, ApiError> {
    let store = state
        .store
        .lock()
        .map_err(|_| ApiError::internal("store poisoned"))?;
    if !store.conversation_exists(&id)? {
        return Err(ApiError::not_found(format!("conversation not found: {id}")));
    }
    let limit = query.limit.unwrap_or(100).clamp(1, 500);
    Ok(Json(store.messages(&id, limit, query.before)?))
}

/// Active call in a conversation, or `null` when none is running.
pub async fn active_call(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<Option<ActiveCall>>, ApiError> {
    let exists = {
        let store = state
            .store
            .lock()
            .map_err(|_| ApiError::internal("store poisoned"))?;
        store.conversation_exists(&id)?
    };
    if !exists {
        return Err(ApiError::not_found(format!("conversation not found: {id}")));
    }
    let calls = state
        .calls
        .lock()
        .map_err(|_| ApiError::internal("calls poisoned"))?;
    Ok(Json(calls.active_in_conversation(&id)))
}

pub async fn post_message(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Json(body): Json<NewMessage>,
) -> Result<(StatusCode, Json<Message>), ApiError> {
    let store = state
        .store
        .lock()
        .map_err(|_| ApiError::internal("store poisoned"))?;
    let message = store.post_message(&id, &body.author_id, &body.text)?;
    Ok((StatusCode::CREATED, Json(message)))
}
