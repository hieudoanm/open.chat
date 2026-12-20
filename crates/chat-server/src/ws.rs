//! `/api/ws` — signaling socket. Clients identify themselves with a `userId`
//! query param (no auth yet, matching the REST API's trust model). Each
//! connection subscribes to conversations and exchanges call lifecycle events
//! and WebRTC SDP/ICE signals.

use crate::calls::CallError;
use crate::state::AppState;
use axum::extract::ws::{Message, WebSocket, WebSocketUpgrade};
use axum::extract::{Query, State};
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use chat_core::signaling::{ClientMessage, ServerMessage};
use futures_util::{SinkExt, StreamExt};
use serde::Deserialize;
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WsQuery {
    pub user_id: String,
}

pub async fn ws_handler(
    State(state): State<AppState>,
    ws: WebSocketUpgrade,
    Query(query): Query<WsQuery>,
) -> Response {
    let user_exists = {
        let store = state.store.lock().expect("store poisoned");
        store.user_exists(&query.user_id).unwrap_or(false)
    };
    if !user_exists {
        return (
            StatusCode::BAD_REQUEST,
            axum::Json(serde_json::json!({
                "error": format!("user not found: {}", query.user_id)
            })),
        )
            .into_response();
    }
    ws.on_upgrade(move |socket| handle_socket(socket, state, query.user_id))
}

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn send_error(state: &AppState, conn_id: &str, message: impl Into<String>) {
    state.hub.lock().expect("hub poisoned").send_to_connection(
        conn_id,
        ServerMessage::Error {
            message: message.into(),
        },
    );
}

/// Fan a lifecycle message out to everyone who can observe the call:
/// current participants (all their tabs) plus conversation subscribers.
fn notify_call(state: &AppState, conversation_id: &str, call_id: &str, message: ServerMessage) {
    let participants = {
        let calls = state.calls.lock().expect("calls poisoned");
        calls.participants(call_id)
    };
    state
        .hub
        .lock()
        .expect("hub poisoned")
        .notify_call(conversation_id, &participants, message);
}

async fn handle_socket(socket: WebSocket, state: AppState, user_id: String) {
    let (mut sink, mut stream) = socket.split();
    let (conn_id, mut outbound) = {
        let mut hub = state.hub.lock().expect("hub poisoned");
        hub.connect(&user_id)
    };

    let writer = tokio::spawn(async move {
        while let Some(message) = outbound.receiver.recv().await {
            let Ok(text) = serde_json::to_string(&message) else {
                continue;
            };
            if sink.send(Message::Text(text.into())).await.is_err() {
                break;
            }
        }
    });

    while let Some(Ok(frame)) = stream.next().await {
        let Message::Text(text) = frame else {
            continue;
        };
        match serde_json::from_str::<ClientMessage>(text.as_str()) {
            Ok(message) => handle_client_message(&state, &conn_id, &user_id, message).await,
            Err(_) => send_error(&state, &conn_id, "invalid message"),
        }
    }

    writer.abort();
    cleanup_connection(&state, &conn_id, &user_id).await;
}

/// On disconnect: drop the connection, then remove the user from every call
/// they were in, broadcasting leave/end events to remaining participants.
async fn cleanup_connection(state: &AppState, conn_id: &str, user_id: &str) {
    let _ = state.hub.lock().expect("hub poisoned").disconnect(conn_id);

    let removed = {
        let mut calls = state.calls.lock().expect("calls poisoned");
        calls.remove_user_everywhere(user_id)
    };
    for outcome in removed {
        let message = if outcome.ended {
            ServerMessage::CallEnded {
                call_id: outcome.call_id.clone(),
            }
        } else {
            ServerMessage::CallLeft {
                call_id: outcome.call_id.clone(),
                user_id: user_id.to_string(),
            }
        };
        notify_call(state, &outcome.conversation_id, &outcome.call_id, message);
    }
}

async fn handle_client_message(
    state: &AppState,
    conn_id: &str,
    user_id: &str,
    message: ClientMessage,
) {
    match message {
        ClientMessage::Join { conversation_id } => {
            let exists = {
                let store = state.store.lock().expect("store poisoned");
                store.conversation_exists(&conversation_id).unwrap_or(false)
            };
            if !exists {
                send_error(
                    state,
                    conn_id,
                    format!("conversation not found: {conversation_id}"),
                );
                return;
            }
            let mut hub = state.hub.lock().expect("hub poisoned");
            hub.subscribe(conn_id, &conversation_id);
            hub.send_to_connection(conn_id, ServerMessage::Joined { conversation_id });
        }
        ClientMessage::Leave { conversation_id } => {
            state
                .hub
                .lock()
                .expect("hub poisoned")
                .unsubscribe(conn_id, &conversation_id);
        }
        ClientMessage::CallStart { conversation_id } => {
            let exists = {
                let store = state.store.lock().expect("store poisoned");
                store.conversation_exists(&conversation_id).unwrap_or(false)
            };
            if !exists {
                send_error(
                    state,
                    conn_id,
                    format!("conversation not found: {conversation_id}"),
                );
                return;
            }
            let result = {
                let mut calls = state.calls.lock().expect("calls poisoned");
                calls.start(&conversation_id, user_id, now_ms())
            };
            match result {
                Ok(call) => {
                    state
                        .hub
                        .lock()
                        .expect("hub poisoned")
                        .subscribe(conn_id, &conversation_id);
                    notify_call(
                        state,
                        &conversation_id,
                        &call.call_id,
                        ServerMessage::CallStarted {
                            call_id: call.call_id.clone(),
                            conversation_id: call.conversation_id.clone(),
                            by: user_id.to_string(),
                        },
                    );
                }
                Err(CallError::AlreadyActive) => {
                    send_error(
                        state,
                        conn_id,
                        "a call is already active in this conversation",
                    );
                }
                Err(err) => send_error(state, conn_id, err.to_string()),
            }
        }
        ClientMessage::CallJoin { call_id } => {
            let result = {
                let mut calls = state.calls.lock().expect("calls poisoned");
                calls.join(&call_id, user_id)
            };
            match result {
                Ok(snapshot) => {
                    notify_call(
                        state,
                        &snapshot.conversation_id,
                        &call_id,
                        ServerMessage::CallJoined {
                            call_id: call_id.clone(),
                            user_id: user_id.to_string(),
                            participants: snapshot.participants.clone(),
                        },
                    );
                }
                Err(err) => send_error(state, conn_id, err.to_string()),
            }
        }
        ClientMessage::CallLeave { call_id } => {
            let result = {
                let mut calls = state.calls.lock().expect("calls poisoned");
                calls.leave(&call_id, user_id)
            };
            match result {
                Ok(outcome) => {
                    let message = if outcome.ended {
                        ServerMessage::CallEnded {
                            call_id: outcome.call_id.clone(),
                        }
                    } else {
                        ServerMessage::CallLeft {
                            call_id: outcome.call_id.clone(),
                            user_id: user_id.to_string(),
                        }
                    };
                    notify_call(state, &outcome.conversation_id, &outcome.call_id, message);
                }
                Err(err) => send_error(state, conn_id, err.to_string()),
            }
        }
        ClientMessage::Signal {
            call_id,
            to,
            kind,
            payload,
        } => {
            let participants = {
                let calls = state.calls.lock().expect("calls poisoned");
                if !calls.is_participant(&call_id, user_id) {
                    send_error(
                        state,
                        conn_id,
                        format!("not a participant of call: {call_id}"),
                    );
                    return;
                }
                calls.participants(&call_id)
            };
            let message = ServerMessage::Signal {
                call_id: call_id.clone(),
                from: user_id.to_string(),
                to: to.clone(),
                kind,
                payload,
            };
            // Decide delivery first so the hub lock is never held while
            // `send_error` re-locks it.
            enum Delivery {
                Users(Vec<String>),
                Error(String),
            }
            let delivery = match to {
                // Direct signal: only to another participant of the call.
                Some(target) => {
                    if target == user_id || !participants.contains(&target) {
                        Delivery::Error(CallError::TargetNotParticipant(target).to_string())
                    } else {
                        Delivery::Users(vec![target])
                    }
                }
                // Mesh broadcast: every other participant.
                None => Delivery::Users(
                    participants
                        .iter()
                        .filter(|p| *p != user_id)
                        .cloned()
                        .collect(),
                ),
            };
            match delivery {
                Delivery::Users(targets) => {
                    let hub = state.hub.lock().expect("hub poisoned");
                    for target in targets {
                        hub.send_to_user(&target, message.clone());
                    }
                }
                Delivery::Error(err) => send_error(state, conn_id, err),
            }
        }
    }
}
