//! End-to-end signaling tests over a real TCP socket: two clients join a
//! conversation, start/join a call, exchange SDP/ICE signals, and leave.

use chat_server::app_with_store;
use chat_store::Store;
use futures_util::{SinkExt, StreamExt};
use serde_json::{Value, json};
use std::time::Duration;
use tokio_tungstenite::tungstenite::Message;
use tokio_tungstenite::{WebSocketStream, connect_async};

const TIMEOUT: Duration = Duration::from_secs(5);

async fn serve() -> String {
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = app_with_store(Store::in_memory().unwrap());
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });
    format!("ws://{addr}/api/ws")
}

type Socket = WebSocketStream<tokio_tungstenite::MaybeTlsStream<tokio::net::TcpStream>>;

async fn connect(base: &str, user_id: &str) -> Socket {
    let (socket, _) = connect_async(format!("{base}?userId={user_id}"))
        .await
        .expect("websocket connect failed");
    socket
}

async fn send(socket: &mut Socket, message: Value) {
    socket
        .send(Message::Text(message.to_string().into()))
        .await
        .unwrap();
}

/// Read frames until a JSON text message arrives; pings/pongs are skipped.
async fn recv(socket: &mut Socket) -> Value {
    loop {
        let frame = tokio::time::timeout(TIMEOUT, socket.next())
            .await
            .expect("timed out waiting for message")
            .expect("stream ended")
            .expect("socket error");
        if let Message::Text(text) = frame {
            return serde_json::from_str(text.as_str()).unwrap();
        }
    }
}

#[tokio::test]
async fn rejects_unknown_user() {
    let base = serve().await;
    let result = connect_async(format!("{base}?userId=ghost")).await;
    assert!(result.is_err());
}

#[tokio::test]
async fn full_call_lifecycle() {
    let base = serve().await;
    let mut ana = connect(&base, "u-ana").await;
    let mut me = connect(&base, "u-me").await;

    // Both subscribe to the conversation.
    send(&mut me, json!({"type":"join","conversationId":"c-general"})).await;
    assert_eq!(recv(&mut me).await["type"], json!("joined"));
    send(
        &mut ana,
        json!({"type":"join","conversationId":"c-general"}),
    )
    .await;
    assert_eq!(recv(&mut ana).await["type"], json!("joined"));

    // u-me starts the call; both subscribers see callStarted.
    send(
        &mut me,
        json!({"type":"callStart","conversationId":"c-general"}),
    )
    .await;
    let mut call_id = String::new();
    for socket in [&mut me, &mut ana] {
        let msg = recv(socket).await;
        assert_eq!(msg["type"], json!("callStarted"));
        assert_eq!(msg["by"], json!("u-me"));
        call_id = msg["callId"].as_str().unwrap().to_string();
        assert!(call_id.starts_with("call-"));
    }

    // A second callStart in the same conversation is rejected.
    send(
        &mut ana,
        json!({"type":"callStart","conversationId":"c-general"}),
    )
    .await;
    let msg = recv(&mut ana).await;
    assert_eq!(msg["type"], json!("error"));

    // u-ana joins; everyone observes callJoined with the full roster.
    send(&mut ana, json!({"type":"callJoin","callId":call_id})).await;
    for socket in [&mut me, &mut ana] {
        let msg = recv(socket).await;
        assert_eq!(msg["type"], json!("callJoined"));
        assert_eq!(msg["userId"], json!("u-ana"));
        assert_eq!(msg["participants"], json!(["u-ana", "u-me"]));
    }

    // Direct offer from u-me → only u-ana receives it.
    send(
        &mut me,
        json!({"type":"signal","callId":call_id,"to":"u-ana","kind":"offer","payload":{"sdp":"v=0 offer"}}),
    )
    .await;
    let msg = recv(&mut ana).await;
    assert_eq!(msg["type"], json!("signal"));
    assert_eq!(msg["from"], json!("u-me"));
    assert_eq!(msg["to"], json!("u-ana"));
    assert_eq!(msg["kind"], json!("offer"));
    assert_eq!(msg["payload"]["sdp"], json!("v=0 offer"));

    // Broadcast ICE from u-ana reaches u-me (sender does not get its own).
    send(
        &mut ana,
        json!({"type":"signal","callId":call_id,"kind":"ice","payload":{"candidate":"c1"}}),
    )
    .await;
    let msg = recv(&mut me).await;
    assert_eq!(msg["type"], json!("signal"));
    assert_eq!(msg["from"], json!("u-ana"));
    assert!(msg.get("to").is_none());

    // u-me leaves; u-ana sees callLeft. u-me is still subscribed to the
    // conversation, so its own socket also observes the leave event.
    send(&mut me, json!({"type":"callLeave","callId":call_id})).await;
    let msg = recv(&mut ana).await;
    assert_eq!(msg["type"], json!("callLeft"));
    assert_eq!(msg["userId"], json!("u-me"));
    let msg = recv(&mut me).await;
    assert_eq!(msg["type"], json!("callLeft"));

    // u-ana's socket drops; the call ends and u-me (still subscribed) sees
    // callEnded even though it is no longer a participant.
    drop(ana);
    let msg = recv(&mut me).await;
    assert_eq!(msg["type"], json!("callEnded"));
}

#[tokio::test]
async fn join_unknown_conversation_and_invalid_json_error() {
    let base = serve().await;
    let mut me = connect(&base, "u-me").await;

    send(&mut me, json!({"type":"join","conversationId":"nope"})).await;
    let msg = recv(&mut me).await;
    assert_eq!(msg["type"], json!("error"));
    assert!(msg["message"].as_str().unwrap().contains("nope"));

    // Raw invalid frame.
    me.send(Message::Text("not json".into())).await.unwrap();
    let msg = recv(&mut me).await;
    assert_eq!(msg["type"], json!("error"));
    assert_eq!(msg["message"], json!("invalid message"));
}

#[tokio::test]
async fn call_join_and_leave_errors_for_bad_targets() {
    let base = serve().await;
    let mut me = connect(&base, "u-me").await;
    let mut ana = connect(&base, "u-ana").await;

    // Joining a nonexistent call errors.
    send(&mut me, json!({"type":"callJoin","callId":"call-nope"})).await;
    let msg = recv(&mut me).await;
    assert_eq!(msg["type"], json!("error"));

    // Leaving a call you're not in errors.
    send(&mut ana, json!({"type":"callLeave","callId":"call-nope"})).await;
    let msg = recv(&mut ana).await;
    assert_eq!(msg["type"], json!("error"));

    // Start a real call, then signal to a non-participant target.
    send(
        &mut me,
        json!({"type":"callStart","conversationId":"c-general"}),
    )
    .await;
    let started = recv(&mut me).await;
    let call_id = started["callId"].as_str().unwrap().to_string();

    send(
        &mut me,
        json!({"type":"signal","callId":call_id,"to":"u-ben","kind":"offer","payload":{}}),
    )
    .await;
    let msg = recv(&mut me).await;
    assert_eq!(msg["type"], json!("error"));
    assert!(msg["message"].as_str().unwrap().contains("u-ben"));

    // Signaling your own user id is also rejected.
    send(
        &mut me,
        json!({"type":"signal","callId":call_id,"to":"u-me","kind":"ice","payload":{}}),
    )
    .await;
    let msg = recv(&mut me).await;
    assert_eq!(msg["type"], json!("error"));
}

#[tokio::test]
async fn leave_unsubscribes_from_call_events() {
    let base = serve().await;
    let mut me = connect(&base, "u-me").await;
    let mut ana = connect(&base, "u-ana").await;

    send(&mut me, json!({"type":"join","conversationId":"c-general"})).await;
    assert_eq!(recv(&mut me).await["type"], json!("joined"));
    send(
        &mut ana,
        json!({"type":"join","conversationId":"c-general"}),
    )
    .await;
    assert_eq!(recv(&mut ana).await["type"], json!("joined"));

    // Unsubscribe, then a call starts — me should NOT see callStarted.
    send(
        &mut me,
        json!({"type":"leave","conversationId":"c-general"}),
    )
    .await;
    send(
        &mut ana,
        json!({"type":"callStart","conversationId":"c-general"}),
    )
    .await;
    let msg = recv(&mut ana).await;
    assert_eq!(msg["type"], json!("callStarted"));

    // me's socket should stay silent.
    let silent = tokio::time::timeout(Duration::from_millis(300), me.next()).await;
    assert!(silent.is_err(), "expected no message after unsubscribe");
}

#[tokio::test]
async fn signals_rejected_for_non_participants() {
    let base = serve().await;
    let mut me = connect(&base, "u-me").await;
    let mut dev = connect(&base, "u-dev").await;

    send(&mut me, json!({"type":"join","conversationId":"c-general"})).await;
    assert_eq!(recv(&mut me).await["type"], json!("joined"));
    send(
        &mut me,
        json!({"type":"callStart","conversationId":"c-general"}),
    )
    .await;
    let started = recv(&mut me).await;
    let call_id = started["callId"].as_str().unwrap().to_string();

    // u-dev never joined the call — signaling is rejected.
    send(
        &mut dev,
        json!({"type":"signal","callId":call_id,"kind":"offer","payload":{}}),
    )
    .await;
    let msg = recv(&mut dev).await;
    assert_eq!(msg["type"], json!("error"));
}
