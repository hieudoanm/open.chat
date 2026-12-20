use axum::body::Body;
use axum::http::{Request, StatusCode};
use chat_server::{AppState, app, app_with_store};
use chat_store::Store;
use tower::ServiceExt;

fn test_app() -> axum::Router {
    app_with_store(Store::in_memory().unwrap())
}

async fn json_body(response: axum::response::Response) -> serde_json::Value {
    let bytes = axum::body::to_bytes(response.into_body(), usize::MAX)
        .await
        .unwrap();
    serde_json::from_slice(&bytes).unwrap()
}

#[tokio::test]
async fn health_returns_ok() {
    let response = test_app()
        .oneshot(Request::get("/api/health").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(json_body(response).await["ok"], true);
}

#[tokio::test]
async fn bootstrap_returns_seeded_workspace() {
    let response = test_app()
        .oneshot(Request::get("/api/bootstrap").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = json_body(response).await;
    assert_eq!(body["users"].as_array().unwrap().len(), 5);
    assert_eq!(body["channels"].as_array().unwrap().len(), 5);
    assert_eq!(body["dms"].as_array().unwrap().len(), 3);
}

#[tokio::test]
async fn lists_and_posts_messages() {
    let app = test_app();

    let response = app
        .clone()
        .oneshot(
            Request::get("/api/conversations/c-general/messages")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let messages = json_body(response).await;
    assert_eq!(messages.as_array().unwrap().len(), 5);

    let post = Request::post("/api/conversations/c-general/messages")
        .header("content-type", "application/json")
        .body(Body::from(r#"{"authorId":"u-me","text":"hello server"}"#))
        .unwrap();
    let response = app.oneshot(post).await.unwrap();
    assert_eq!(response.status(), StatusCode::CREATED);
    let message = json_body(response).await;
    assert_eq!(message["text"], "hello server");
    assert_eq!(message["conversationId"], "c-general");
}

#[tokio::test]
async fn unknown_conversation_returns_404_error_shape() {
    let app = test_app();

    let get = app
        .clone()
        .oneshot(
            Request::get("/api/conversations/nope/messages")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(get.status(), StatusCode::NOT_FOUND);
    let body = json_body(get).await;
    assert!(body["error"].as_str().unwrap().contains("nope"));

    let post = Request::post("/api/conversations/nope/messages")
        .header("content-type", "application/json")
        .body(Body::from(r#"{"authorId":"u-me","text":"hi"}"#))
        .unwrap();
    let response = app.oneshot(post).await.unwrap();
    assert_eq!(response.status(), StatusCode::NOT_FOUND);
}

#[tokio::test]
async fn rejects_empty_message_and_unknown_author() {
    let app = test_app();

    let empty = Request::post("/api/conversations/c-general/messages")
        .header("content-type", "application/json")
        .body(Body::from(r#"{"authorId":"u-me","text":"   "}"#))
        .unwrap();
    let response = app.clone().oneshot(empty).await.unwrap();
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);

    let ghost = Request::post("/api/conversations/c-general/messages")
        .header("content-type", "application/json")
        .body(Body::from(r#"{"authorId":"ghost","text":"hi"}"#))
        .unwrap();
    let response = app.oneshot(ghost).await.unwrap();
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn unknown_route_returns_404() {
    let response = test_app()
        .oneshot(Request::get("/nope").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::NOT_FOUND);
}

#[tokio::test]
async fn posts_to_dm_conversations() {
    let app = test_app();
    let post = Request::post("/api/conversations/dm-ana/messages")
        .header("content-type", "application/json")
        .body(Body::from(r#"{"authorId":"u-me","text":"dm hi"}"#))
        .unwrap();
    let response = app.oneshot(post).await.unwrap();
    assert_eq!(response.status(), StatusCode::CREATED);
    assert_eq!(json_body(response).await["conversationId"], "dm-ana");
}

#[tokio::test]
async fn messages_support_limit_and_before() {
    let app = test_app();
    let response = app
        .clone()
        .oneshot(
            Request::get("/api/conversations/c-general/messages?limit=1")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let messages = json_body(response).await;
    assert_eq!(messages.as_array().unwrap().len(), 1);
    // limit=1 returns the newest message.
    assert_eq!(messages[0]["id"], "m-5");

    let newest_ts = messages[0]["ts"].as_i64().unwrap();
    let response = app
        .oneshot(
            Request::get(format!(
                "/api/conversations/c-general/messages?before={newest_ts}"
            ))
            .body(Body::empty())
            .unwrap(),
        )
        .await
        .unwrap();
    let older = json_body(response).await;
    assert!(
        older
            .as_array()
            .unwrap()
            .iter()
            .all(|m| m["ts"].as_i64().unwrap() < newest_ts)
    );
}

#[tokio::test]
async fn active_call_returns_null_then_snapshot() {
    let store = Store::in_memory().unwrap();
    let state = AppState::new(store);
    let app = app(state.clone(), None);

    let response = app
        .clone()
        .oneshot(
            Request::get("/api/conversations/c-general/call")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(json_body(response).await, serde_json::Value::Null);

    // Unknown conversation → 404.
    let response = app
        .clone()
        .oneshot(
            Request::get("/api/conversations/nope/call")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::NOT_FOUND);

    // Start a call directly in the registry → snapshot appears.
    state
        .calls
        .lock()
        .unwrap()
        .start("c-general", "u-me", 1)
        .unwrap();
    let response = app
        .oneshot(
            Request::get("/api/conversations/c-general/call")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let call = json_body(response).await;
    assert_eq!(call["conversationId"], "c-general");
    assert_eq!(call["participants"], serde_json::json!(["u-me"]));
}

#[tokio::test]
async fn poisoned_store_returns_500_error_shape() {
    let state = AppState::new(Store::in_memory().unwrap());
    // Poison the store mutex.
    let _ = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        let _guard = state.store.lock().unwrap();
        panic!("boom");
    }));
    assert!(state.store.lock().is_err());

    let app = app(state, None);
    let response = app
        .oneshot(Request::get("/api/bootstrap").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::INTERNAL_SERVER_ERROR);
    let body = json_body(response).await;
    assert_eq!(body["error"], "store poisoned");
}

#[tokio::test]
async fn serves_static_export_when_configured() {
    let dir = tempfile::tempdir().unwrap();
    std::fs::write(dir.path().join("index.html"), "<h1>chat</h1>").unwrap();
    let state = AppState::new(Store::in_memory().unwrap());
    let app = app(state, Some(dir.path().to_path_buf()));

    let response = app
        .clone()
        .oneshot(Request::get("/").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let bytes = axum::body::to_bytes(response.into_body(), usize::MAX)
        .await
        .unwrap();
    assert!(String::from_utf8_lossy(&bytes).contains("<h1>chat</h1>"));

    // Unknown static path → ServeDir 404 (not the JSON not_found handler).
    let response = app
        .oneshot(Request::get("/missing.txt").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::NOT_FOUND);
}
