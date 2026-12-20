//! Connection hub: tracks open `/api/ws` connections per user, their
//! conversation subscriptions, and routes [`ServerMessage`]s to the right
//! sockets. One user may have several connections (tabs); broadcasts fan out
//! to all of them.

use chat_core::signaling::ServerMessage;
use std::collections::{HashMap, HashSet};
use tokio::sync::mpsc;

/// Outbound channel capacity per connection. Signaling traffic is tiny; a
/// modest buffer absorbs bursts without unbounded memory growth.
const CHANNEL_CAPACITY: usize = 64;

pub type MessageSender = mpsc::Sender<ServerMessage>;

struct Connection {
    user_id: String,
    sender: MessageSender,
    conversations: HashSet<String>,
}

#[derive(Default)]
pub struct Hub {
    connections: HashMap<String, Connection>,
}

/// Receiver half handed to the socket's writer task.
pub struct Outbound {
    pub receiver: mpsc::Receiver<ServerMessage>,
}

impl Hub {
    pub fn new() -> Self {
        Self::default()
    }

    /// Register a new connection for `user_id`. Returns the connection id and
    /// the receiver the caller must drain into the WebSocket sink.
    pub fn connect(&mut self, user_id: &str) -> (String, Outbound) {
        let conn_id = format!("conn-{}", uuid::Uuid::new_v4().simple());
        let (sender, receiver) = mpsc::channel(CHANNEL_CAPACITY);
        self.connections.insert(
            conn_id.clone(),
            Connection {
                user_id: user_id.to_string(),
                sender,
                conversations: HashSet::new(),
            },
        );
        (conn_id, Outbound { receiver })
    }

    /// Drop a connection and return the user id plus its subscriptions so the
    /// caller can clean up call participation.
    pub fn disconnect(&mut self, conn_id: &str) -> Option<(String, HashSet<String>)> {
        self.connections
            .remove(conn_id)
            .map(|conn| (conn.user_id, conn.conversations))
    }

    /// Subscribe a connection to a conversation's signaling channel.
    pub fn subscribe(&mut self, conn_id: &str, conversation_id: &str) {
        if let Some(conn) = self.connections.get_mut(conn_id) {
            conn.conversations.insert(conversation_id.to_string());
        }
    }

    pub fn unsubscribe(&mut self, conn_id: &str, conversation_id: &str) {
        if let Some(conn) = self.connections.get_mut(conn_id) {
            conn.conversations.remove(conversation_id);
        }
    }

    /// Send to every connection belonging to `user_id`.
    pub fn send_to_user(&self, user_id: &str, message: ServerMessage) {
        for conn in self.connections.values() {
            if conn.user_id == user_id {
                let _ = conn.sender.try_send(message.clone());
            }
        }
    }

    /// Broadcast to every connection subscribed to `conversation_id`,
    /// optionally skipping one user (typically the message author).
    pub fn broadcast_conversation(
        &self,
        conversation_id: &str,
        message: ServerMessage,
        except_user: Option<&str>,
    ) {
        for conn in self.connections.values() {
            if conn.conversations.contains(conversation_id)
                && except_user != Some(conn.user_id.as_str())
            {
                let _ = conn.sender.try_send(message.clone());
            }
        }
    }

    /// Call lifecycle fan-out: deliver once per connection to every
    /// participant (all their tabs) and every connection subscribed to the
    /// conversation. A user who is both gets exactly one copy.
    pub fn notify_call(
        &self,
        conversation_id: &str,
        participant_ids: &[String],
        message: ServerMessage,
    ) {
        for conn in self.connections.values() {
            let is_participant = participant_ids.iter().any(|id| id == &conn.user_id);
            if is_participant || conn.conversations.contains(conversation_id) {
                let _ = conn.sender.try_send(message.clone());
            }
        }
    }

    /// Deliver a message to a specific connection id.
    pub fn send_to_connection(&self, conn_id: &str, message: ServerMessage) {
        if let Some(conn) = self.connections.get(conn_id) {
            let _ = conn.sender.try_send(message);
        }
    }

    #[cfg(test)]
    pub fn connection_count(&self) -> usize {
        self.connections.len()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::Duration;

    fn msg(text: &str) -> ServerMessage {
        ServerMessage::Error {
            message: text.into(),
        }
    }

    #[tokio::test]
    async fn connect_disconnect_lifecycle() {
        let mut hub = Hub::new();
        let (conn_id, mut outbound) = hub.connect("u-me");
        assert_eq!(hub.connection_count(), 1);

        hub.subscribe(&conn_id, "c-general");
        hub.send_to_user("u-me", msg("hello"));
        let received = outbound.receiver.recv().await.unwrap();
        assert!(matches!(received, ServerMessage::Error { .. }));

        let (user_id, subs) = hub.disconnect(&conn_id).unwrap();
        assert_eq!(user_id, "u-me");
        assert!(subs.contains("c-general"));
        assert_eq!(hub.connection_count(), 0);
    }

    #[tokio::test]
    async fn broadcast_skips_except_user_and_unsubscribed() {
        let mut hub = Hub::new();
        let (a, mut a_rx) = hub.connect("u-me");
        let (b, mut b_rx) = hub.connect("u-ana");
        let (c, mut c_rx) = hub.connect("u-ben");
        hub.subscribe(&a, "c-general");
        hub.subscribe(&b, "c-general");
        hub.subscribe(&c, "c-random"); // different conversation

        hub.broadcast_conversation("c-general", msg("ping"), Some("u-me"));

        // u-me skipped, u-ana receives, u-ben not subscribed.
        assert!(a_rx.receiver.try_recv().is_err());
        assert!(matches!(
            b_rx.receiver.try_recv(),
            Ok(ServerMessage::Error { .. })
        ));
        assert!(c_rx.receiver.try_recv().is_err());

        // u-ana has two tabs-worth? Only one conn here; send_to_user hits all.
        hub.send_to_user("u-ana", msg("direct"));
        assert!(a_rx.receiver.try_recv().is_err());
        assert!(b_rx.receiver.try_recv().is_ok());
    }

    #[tokio::test]
    async fn send_to_user_reaches_every_connection_of_user() {
        let mut hub = Hub::new();
        let (_t1, mut rx1) = hub.connect("u-me");
        let (_t2, mut rx2) = hub.connect("u-me");
        let (_other, mut rx3) = hub.connect("u-ana");

        hub.send_to_user("u-me", msg("both"));
        assert!(rx1.receiver.try_recv().is_ok());
        assert!(rx2.receiver.try_recv().is_ok());
        assert!(rx3.receiver.try_recv().is_err());
    }

    #[tokio::test]
    async fn full_channel_drops_without_panicking() {
        let mut hub = Hub::new();
        let (conn_id, _rx) = hub.connect("u-me"); // receiver dropped → sends fail silently
        hub.subscribe(&conn_id, "c-general");
        for i in 0..CHANNEL_CAPACITY + 10 {
            hub.send_to_connection(
                &conn_id,
                ServerMessage::Error {
                    message: format!("m{i}"),
                },
            );
        }
        // Give the scheduler a moment; try_send on closed channel is a no-op.
        tokio::time::sleep(Duration::from_millis(10)).await;
    }
}
