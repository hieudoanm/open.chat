use axum::body::Body;
use axum::http::{Request, StatusCode};
use chat_server::app_with_store;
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
