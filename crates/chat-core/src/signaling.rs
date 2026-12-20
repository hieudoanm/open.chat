//! WebSocket signaling protocol for calls and conversation presence.
//!
//! Messages are JSON objects discriminated by a `type` field. Client → server
//! messages are [`ClientMessage`]; server → client messages are
//! [`ServerMessage`]. Media itself flows over WebRTC peer connections; this
//! protocol only carries join/leave lifecycle events and SDP/ICE signaling.

use serde::{Deserialize, Serialize};

/// Kind of WebRTC signaling payload carried inside a `signal` message.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum SignalKind {
    Offer,
    Answer,
    Ice,
}

/// Messages sent by the client over `/api/ws`.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum ClientMessage {
    /// Subscribe this connection to a conversation's signaling channel.
    Join { conversation_id: String },
    /// Unsubscribe from a conversation.
    Leave { conversation_id: String },
    /// Start a call in a conversation. Fails if one is already active.
    CallStart { conversation_id: String },
    /// Join an existing call as a participant.
    CallJoin { call_id: String },
    /// Leave a call (also sent implicitly on disconnect).
    CallLeave { call_id: String },
    /// Route a WebRTC signal to one participant (`to`) or, when omitted, to
    /// every other participant of the call (mesh broadcast).
    Signal {
        call_id: String,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        to: Option<String>,
        kind: SignalKind,
        payload: serde_json::Value,
    },
}

/// Messages sent by the server over `/api/ws`.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum ServerMessage {
    /// Protocol or state error (unknown conversation, not a participant, …).
    Error { message: String },
    /// Confirms a `join` subscription.
    Joined { conversation_id: String },
    /// A call was started in a subscribed conversation.
    CallStarted {
        call_id: String,
        conversation_id: String,
        by: String,
    },
    /// A participant joined a call; carries the full roster.
    CallJoined {
        call_id: String,
        user_id: String,
        participants: Vec<String>,
    },
    /// A participant left a call voluntarily.
    CallLeft { call_id: String, user_id: String },
    /// The call ended because its last participant left.
    CallEnded { call_id: String },
    /// A WebRTC signal forwarded from another participant.
    Signal {
        call_id: String,
        from: String,
        /// Present when the signal was addressed to a single user.
        #[serde(skip_serializing_if = "Option::is_none")]
        to: Option<String>,
        kind: SignalKind,
        payload: serde_json::Value,
    },
}

/// Active call snapshot returned by `GET /api/conversations/{id}/call`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ActiveCall {
    pub call_id: String,
    pub conversation_id: String,
    pub host_id: String,
    pub participants: Vec<String>,
    /// Epoch milliseconds when the call started.
    pub created_ts: i64,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn client_message_round_trips_tagged() {
        let json = r#"{"type":"callStart","conversationId":"c-general"}"#;
        let parsed: ClientMessage = serde_json::from_str(json).unwrap();
        assert!(matches!(
            &parsed,
            ClientMessage::CallStart {
                conversation_id
            } if conversation_id == "c-general"
        ));
        let out = serde_json::to_value(&parsed).unwrap();
        assert_eq!(out["type"], "callStart");
        assert_eq!(out["conversationId"], "c-general");
    }

    #[test]
    fn signal_message_parses_optional_target() {
        let direct = r#"{"type":"signal","callId":"call-1","to":"u-ben","kind":"offer","payload":{"sdp":"x"}}"#;
        let parsed: ClientMessage = serde_json::from_str(direct).unwrap();
        match parsed {
            ClientMessage::Signal { to, kind, .. } => {
                assert_eq!(to.as_deref(), Some("u-ben"));
                assert_eq!(kind, SignalKind::Offer);
            }
            other => panic!("unexpected message: {other:?}"),
        }

        let broadcast =
            r#"{"type":"signal","callId":"call-1","kind":"ice","payload":{"candidate":"c"}}"#;
        let parsed: ClientMessage = serde_json::from_str(broadcast).unwrap();
        match parsed {
            ClientMessage::Signal { to, .. } => assert_eq!(to, None),
            other => panic!("unexpected message: {other:?}"),
        }
    }

    #[test]
    fn server_message_serializes_camel_case() {
        let msg = ServerMessage::CallJoined {
            call_id: "call-1".into(),
            user_id: "u-me".into(),
            participants: vec!["u-me".into(), "u-ana".into()],
        };
        let json = serde_json::to_value(&msg).unwrap();
        assert_eq!(json["type"], "callJoined");
        assert_eq!(json["participants"][1], "u-ana");
    }

    #[test]
    fn active_call_serializes_camel_case() {
        let call = ActiveCall {
            call_id: "call-1".into(),
            conversation_id: "c-general".into(),
            host_id: "u-me".into(),
            participants: vec!["u-me".into()],
            created_ts: 1_700_000_000_000,
        };
        let json = serde_json::to_value(&call).unwrap();
        assert_eq!(json["callId"], "call-1");
        assert_eq!(json["hostId"], "u-me");
    }
}
