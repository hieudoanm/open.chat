//! Domain types for Open Chat. Field names serialize to camelCase JSON so the
//! Rust backend can serve the existing TypeScript landing unchanged.

pub mod signaling;

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct User {
    pub id: String,
    pub name: String,
    pub handle: String,
    pub color: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Channel {
    pub id: String,
    pub name: String,
    pub topic: String,
    pub is_private: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DirectMessage {
    pub id: String,
    /// The peer user's id; the DM is implicitly between that user and the
    /// current user (`chat-core` ME_ID equivalent is a server concern).
    pub user_id: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Message {
    pub id: String,
    /// Channel id (`c-*`) or DM id (`dm-*`).
    pub conversation_id: String,
    pub author_id: String,
    pub text: String,
    /// Epoch milliseconds.
    pub ts: i64,
}

/// Request body for posting a message.
#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewMessage {
    pub author_id: String,
    pub text: String,
}

/// Aggregate returned by the bootstrap endpoint.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Bootstrap {
    pub users: Vec<User>,
    pub channels: Vec<Channel>,
    pub dms: Vec<DirectMessage>,
}

pub const ME_ID: &str = "u-me";
pub const WORKSPACE_NAME: &str = "OpenChat HQ";
pub const DEFAULT_CONVERSATION_ID: &str = "c-general";

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn message_serializes_camel_case() {
        let message = Message {
            id: "m-1".into(),
            conversation_id: "c-general".into(),
            author_id: "u-me".into(),
            text: "hi".into(),
            ts: 1_700_000_000_000,
        };
        let json = serde_json::to_value(&message).unwrap();
        assert_eq!(json["conversationId"], "c-general");
        assert_eq!(json["authorId"], "u-me");
        assert_eq!(json["ts"], 1_700_000_000_000i64);
    }

    #[test]
    fn new_message_deserializes_camel_case() {
        let body = r#"{"authorId":"u-me","text":"hello"}"#;
        let parsed: NewMessage = serde_json::from_str(body).unwrap();
        assert_eq!(parsed.author_id, "u-me");
        assert_eq!(parsed.text, "hello");
    }
}
