//! SQLite-backed store for Open Chat: schema, migrations, seed data, and
//! conversation/message repositories.

pub mod seed;

use chat_core::{Channel, DirectMessage, Message, User};
use rusqlite::{Connection, params};
use std::path::Path;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum StoreError {
    #[error("sqlite error: {0}")]
    Sqlite(#[from] rusqlite::Error),
    #[error("conversation not found: {0}")]
    ConversationNotFound(String),
    #[error("user not found: {0}")]
    UserNotFound(String),
    #[error("message text must not be empty")]
    EmptyMessage,
}

pub type Result<T> = std::result::Result<T, StoreError>;

const SCHEMA: &str = r#"
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    handle TEXT NOT NULL UNIQUE,
    color TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS channels (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    topic TEXT NOT NULL,
    is_private INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS dms (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL,
    author_id TEXT NOT NULL REFERENCES users(id),
    text TEXT NOT NULL,
    ts INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_ts
    ON messages(conversation_id, ts);
"#;

pub struct Store {
    conn: Connection,
}

impl Store {
    /// Open (or create) the database at `path`, run migrations, and seed when
    /// empty. Pass `":memory:"` for tests.
    pub fn open(path: impl AsRef<Path>) -> Result<Self> {
        let conn = Connection::open(path)?;
        conn.execute_batch(SCHEMA)?;
        let store = Self { conn };
        store.seed_if_empty()?;
        Ok(store)
    }

    pub fn in_memory() -> Result<Self> {
        Self::open(":memory:")
    }

    fn seed_if_empty(&self) -> Result<()> {
        let count: i64 = self
            .conn
            .query_row("SELECT COUNT(*) FROM users", [], |row| row.get(0))?;
        if count > 0 {
            return Ok(());
        }
        seed::seed(&self.conn)?;
        Ok(())
    }

    // -- users -----------------------------------------------------------

    pub fn users(&self) -> Result<Vec<User>> {
        let mut stmt = self
            .conn
            .prepare("SELECT id, name, handle, color FROM users ORDER BY name")?;
        let rows = stmt.query_map([], |row| {
            Ok(User {
                id: row.get(0)?,
                name: row.get(1)?,
                handle: row.get(2)?,
                color: row.get(3)?,
            })
        })?;
        rows.collect::<std::result::Result<_, _>>()
            .map_err(Into::into)
    }

    pub fn user_exists(&self, id: &str) -> Result<bool> {
        let exists: bool = self.conn.query_row(
            "SELECT EXISTS(SELECT 1 FROM users WHERE id = ?1)",
            params![id],
            |row| row.get(0),
        )?;
        Ok(exists)
    }

    // -- channels --------------------------------------------------------

    pub fn channels(&self) -> Result<Vec<Channel>> {
        let mut stmt = self
            .conn
            .prepare("SELECT id, name, topic, is_private FROM channels ORDER BY name")?;
        let rows = stmt.query_map([], |row| {
            Ok(Channel {
                id: row.get(0)?,
                name: row.get(1)?,
                topic: row.get(2)?,
                is_private: row.get::<_, i64>(3)? != 0,
            })
        })?;
        rows.collect::<std::result::Result<_, _>>()
            .map_err(Into::into)
    }

    pub fn channel_exists(&self, id: &str) -> Result<bool> {
        let exists: bool = self.conn.query_row(
            "SELECT EXISTS(SELECT 1 FROM channels WHERE id = ?1)",
            params![id],
            |row| row.get(0),
        )?;
        Ok(exists)
    }

    // -- dms -------------------------------------------------------------

    pub fn dms(&self) -> Result<Vec<DirectMessage>> {
        let mut stmt = self
            .conn
            .prepare("SELECT id, user_id FROM dms ORDER BY user_id")?;
        let rows = stmt.query_map([], |row| {
            Ok(DirectMessage {
                id: row.get(0)?,
                user_id: row.get(1)?,
            })
        })?;
        rows.collect::<std::result::Result<_, _>>()
            .map_err(Into::into)
    }

    pub fn dm_exists(&self, id: &str) -> Result<bool> {
        let exists: bool = self.conn.query_row(
            "SELECT EXISTS(SELECT 1 FROM dms WHERE id = ?1)",
            params![id],
            |row| row.get(0),
        )?;
        Ok(exists)
    }

    /// A conversation id is valid if it names a channel or a DM.
    pub fn conversation_exists(&self, id: &str) -> Result<bool> {
        Ok(self.channel_exists(id)? || self.dm_exists(id)?)
    }

    // -- messages --------------------------------------------------------

    fn message_from_row(row: &rusqlite::Row<'_>) -> rusqlite::Result<Message> {
        Ok(Message {
            id: row.get(0)?,
            conversation_id: row.get(1)?,
            author_id: row.get(2)?,
            text: row.get(3)?,
            ts: row.get(4)?,
        })
    }

    /// Messages for a conversation, ascending by `ts`. When `before` is set,
    /// only messages strictly older than that timestamp are returned.
    pub fn messages(
        &self,
        conversation_id: &str,
        limit: usize,
        before: Option<i64>,
    ) -> Result<Vec<Message>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, conversation_id, author_id, text, ts
             FROM messages
             WHERE conversation_id = ?1
               AND (?2 IS NULL OR ts < ?2)
             ORDER BY ts DESC, id DESC
             LIMIT ?3",
        )?;
        let rows = stmt.query_map(
            params![conversation_id, before, limit as i64],
            Self::message_from_row,
        )?;
        let mut messages: Vec<Message> = rows.collect::<std::result::Result<_, _>>()?;
        messages.reverse();
        Ok(messages)
    }

    /// Post a message. Validates the conversation, author, and non-empty text.
    pub fn post_message(
        &self,
        conversation_id: &str,
        author_id: &str,
        text: &str,
    ) -> Result<Message> {
        if !self.conversation_exists(conversation_id)? {
            return Err(StoreError::ConversationNotFound(conversation_id.into()));
        }
        if !self.user_exists(author_id)? {
            return Err(StoreError::UserNotFound(author_id.into()));
        }
        let text = text.trim();
        if text.is_empty() {
            return Err(StoreError::EmptyMessage);
        }
        let message = Message {
            id: format!("m-{}", uuid::Uuid::new_v4().simple()),
            conversation_id: conversation_id.to_string(),
            author_id: author_id.to_string(),
            text: text.to_string(),
            ts: now_ms(),
        };
        self.conn.execute(
            "INSERT INTO messages (id, conversation_id, author_id, text, ts)
             VALUES (?1, ?2, ?3, ?4, ?5)",
            params![
                message.id,
                message.conversation_id,
                message.author_id,
                message.text,
                message.ts
            ],
        )?;
        Ok(message)
    }
}

fn now_ms() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn seeds_expected_counts() {
        let store = Store::in_memory().unwrap();
        assert_eq!(store.users().unwrap().len(), 5);
        assert_eq!(store.channels().unwrap().len(), 5);
        assert_eq!(store.dms().unwrap().len(), 3);
        assert_eq!(store.messages("c-general", 100, None).unwrap().len(), 5);
    }

    #[test]
    fn posts_and_lists_messages_in_order() {
        let store = Store::in_memory().unwrap();
        let before = store.messages("c-general", 100, None).unwrap().len();
        store.post_message("c-general", "u-me", "first").unwrap();
        std::thread::sleep(std::time::Duration::from_millis(2));
        store.post_message("c-general", "u-me", "second").unwrap();
        let messages = store.messages("c-general", 100, None).unwrap();
        assert_eq!(messages.len(), before + 2);
        assert_eq!(messages[messages.len() - 2].text, "first");
        assert_eq!(messages[messages.len() - 1].text, "second");
    }

    #[test]
    fn rejects_invalid_conversation_author_and_empty_text() {
        let store = Store::in_memory().unwrap();
        assert!(matches!(
            store.post_message("nope", "u-me", "hi"),
            Err(StoreError::ConversationNotFound(_))
        ));
        assert!(matches!(
            store.post_message("c-general", "ghost", "hi"),
            Err(StoreError::UserNotFound(_))
        ));
        assert!(matches!(
            store.post_message("c-general", "u-me", "   "),
            Err(StoreError::EmptyMessage)
        ));
    }

    #[test]
    fn reopening_a_database_preserves_data_without_reseeding() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("chat.db");
        {
            let store = Store::open(&path).unwrap();
            store
                .post_message("c-general", "u-me", "persisted")
                .unwrap();
        }
        let store = Store::open(&path).unwrap();
        assert_eq!(store.users().unwrap().len(), 5);
        let messages = store.messages("c-general", 100, None).unwrap();
        assert!(messages.iter().any(|m| m.text == "persisted"));
    }

    #[test]
    fn messages_respects_limit_and_empty_conversations() {
        let store = Store::in_memory().unwrap();
        let newest_two = store.messages("c-general", 2, None).unwrap();
        assert_eq!(newest_two.len(), 2);
        assert_eq!(newest_two[0].id, "m-4");
        assert_eq!(newest_two[1].id, "m-5");
        assert!(store.messages("c-empty", 10, None).unwrap().is_empty());
    }

    #[test]
    fn before_cursor_paginates() {
        let store = Store::in_memory().unwrap();
        let all = store.messages("c-general", 100, None).unwrap();
        let newest_ts = all.last().unwrap().ts;
        let older = store.messages("c-general", 100, Some(newest_ts)).unwrap();
        assert!(older.iter().all(|m| m.ts < newest_ts));
        assert_eq!(older.len(), all.len() - 1);
    }
}
