//! In-memory registry of active calls. One call per conversation; participants
//! are user ids. Call state is ephemeral — it lives only as long as someone is
//! in the call.

use chat_core::signaling::ActiveCall;
use std::collections::{BTreeSet, HashMap};
use thiserror::Error;

#[derive(Debug, Error, PartialEq, Eq)]
pub enum CallError {
    #[error("a call is already active in this conversation")]
    AlreadyActive,
    #[error("call not found: {0}")]
    NotFound(String),
    #[error("user is not a participant of call: {0}")]
    NotParticipant(String),
    #[error("target user is not a participant of call: {0}")]
    TargetNotParticipant(String),
}

pub type CallResult<T> = std::result::Result<T, CallError>;

/// Result of removing a participant from a call.
#[derive(Debug, PartialEq, Eq)]
pub struct LeaveOutcome {
    pub call_id: String,
    pub conversation_id: String,
    /// Updated roster; `None` when the call ended.
    pub snapshot: Option<ActiveCall>,
    pub ended: bool,
}

struct Call {
    id: String,
    conversation_id: String,
    host_id: String,
    participants: BTreeSet<String>,
    created_ts: i64,
}

#[derive(Default)]
pub struct CallRegistry {
    calls: HashMap<String, Call>,
    /// conversation id → call id (enforces one active call per conversation).
    by_conversation: HashMap<String, String>,
}

impl CallRegistry {
    pub fn new() -> Self {
        Self::default()
    }

    /// Start a call in `conversation_id` hosted by `user_id`.
    pub fn start(
        &mut self,
        conversation_id: &str,
        user_id: &str,
        now_ms: i64,
    ) -> CallResult<ActiveCall> {
        if self.by_conversation.contains_key(conversation_id) {
            return Err(CallError::AlreadyActive);
        }
        let call = Call {
            id: format!("call-{}", uuid::Uuid::new_v4().simple()),
            conversation_id: conversation_id.to_string(),
            host_id: user_id.to_string(),
            participants: BTreeSet::from([user_id.to_string()]),
            created_ts: now_ms,
        };
        let snapshot = call.snapshot();
        self.by_conversation
            .insert(conversation_id.to_string(), call.id.clone());
        self.calls.insert(call.id.clone(), call);
        Ok(snapshot)
    }

    /// Join `call_id` as `user_id`. Returns the updated snapshot.
    pub fn join(&mut self, call_id: &str, user_id: &str) -> CallResult<ActiveCall> {
        let call = self
            .calls
            .get_mut(call_id)
            .ok_or_else(|| CallError::NotFound(call_id.to_string()))?;
        call.participants.insert(user_id.to_string());
        Ok(call.snapshot())
    }

    /// Remove `user_id` from `call_id`. Ends the call when the last
    /// participant leaves.
    pub fn leave(&mut self, call_id: &str, user_id: &str) -> CallResult<LeaveOutcome> {
        let outcome = {
            let call = self
                .calls
                .get_mut(call_id)
                .ok_or_else(|| CallError::NotFound(call_id.to_string()))?;
            if !call.participants.remove(user_id) {
                return Err(CallError::NotParticipant(user_id.to_string()));
            }
            LeaveOutcome {
                call_id: call_id.to_string(),
                conversation_id: call.conversation_id.clone(),
                snapshot: (!call.participants.is_empty()).then(|| call.snapshot()),
                ended: call.participants.is_empty(),
            }
        };
        if outcome.ended {
            let call = self.calls.remove(call_id).unwrap();
            self.by_conversation.remove(&call.conversation_id);
        }
        Ok(outcome)
    }

    pub fn active_in_conversation(&self, conversation_id: &str) -> Option<ActiveCall> {
        let call_id = self.by_conversation.get(conversation_id)?;
        self.calls.get(call_id).map(Call::snapshot)
    }

    pub fn get(&self, call_id: &str) -> Option<ActiveCall> {
        self.calls.get(call_id).map(Call::snapshot)
    }

    pub fn is_participant(&self, call_id: &str, user_id: &str) -> bool {
        self.calls
            .get(call_id)
            .is_some_and(|call| call.participants.contains(user_id))
    }

    /// All participant user ids of a call, for signal fan-out.
    pub fn participants(&self, call_id: &str) -> Vec<String> {
        self.calls
            .get(call_id)
            .map(|call| call.participants.iter().cloned().collect())
            .unwrap_or_default()
    }

    /// Remove `user_id` from every call they are in (disconnect cleanup).
    pub fn remove_user_everywhere(&mut self, user_id: &str) -> Vec<LeaveOutcome> {
        let call_ids: Vec<String> = self
            .calls
            .iter()
            .filter(|(_, call)| call.participants.contains(user_id))
            .map(|(id, _)| id.clone())
            .collect();
        call_ids
            .into_iter()
            .filter_map(|id| self.leave(&id, user_id).ok())
            .collect()
    }
}

impl Call {
    fn snapshot(&self) -> ActiveCall {
        ActiveCall {
            call_id: self.id.clone(),
            conversation_id: self.conversation_id.clone(),
            host_id: self.host_id.clone(),
            participants: self.participants.iter().cloned().collect(),
            created_ts: self.created_ts,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use chat_core::ME_ID;

    #[test]
    fn start_join_leave_lifecycle() {
        let mut registry = CallRegistry::new();
        let call = registry.start("c-general", "u-me", 1000).unwrap();
        assert_eq!(call.participants, vec!["u-me"]);
        assert_eq!(call.host_id, "u-me");

        let updated = registry.join(&call.call_id, "u-ana").unwrap();
        assert_eq!(updated.participants, vec!["u-ana", "u-me"]);

        let outcome = registry.leave(&call.call_id, "u-me").unwrap();
        assert!(!outcome.ended);
        assert_eq!(outcome.snapshot.unwrap().participants, vec!["u-ana"]);
        assert_eq!(outcome.conversation_id, "c-general");

        let outcome = registry.leave(&call.call_id, "u-ana").unwrap();
        assert!(outcome.snapshot.is_none());
        assert!(outcome.ended);
        assert!(registry.get(&call.call_id).is_none());
        assert!(registry.active_in_conversation("c-general").is_none());
    }

    #[test]
    fn one_call_per_conversation() {
        let mut registry = CallRegistry::new();
        registry.start("c-general", "u-me", 1).unwrap();
        assert_eq!(
            registry.start("c-general", "u-ana", 2),
            Err(CallError::AlreadyActive)
        );
        // A different conversation is unaffected.
        registry.start("c-random", ME_ID, 3).unwrap();
    }

    #[test]
    fn unknown_call_and_non_participant_errors() {
        let mut registry = CallRegistry::new();
        assert_eq!(
            registry.join("nope", "u-me"),
            Err(CallError::NotFound("nope".into()))
        );
        let call = registry.start("c-general", "u-me", 1).unwrap();
        assert!(!registry.is_participant(&call.call_id, "u-ana"));
        assert_eq!(
            registry.leave(&call.call_id, "u-ana"),
            Err(CallError::NotParticipant("u-ana".into()))
        );
    }

    #[test]
    fn remove_user_everywhere_ends_empty_calls() {
        let mut registry = CallRegistry::new();
        let solo = registry.start("c-general", "u-me", 1).unwrap();
        let group = registry.start("c-random", ME_ID, 1).unwrap();
        registry.join(&group.call_id, "u-ana").unwrap();

        let removed = registry.remove_user_everywhere("u-me");
        assert!(removed.iter().any(|o| o.call_id == solo.call_id && o.ended));
        assert!(
            removed
                .iter()
                .any(|o| o.call_id == group.call_id && !o.ended)
        );
        assert!(registry.is_participant(&group.call_id, "u-ana"));
    }

    #[test]
    fn participants_lists_roster() {
        let mut registry = CallRegistry::new();
        let call = registry.start("c-general", "u-me", 1).unwrap();
        registry.join(&call.call_id, "u-ana").unwrap();
        assert_eq!(
            registry.participants(&call.call_id),
            vec!["u-ana".to_string(), "u-me".to_string()]
        );
        assert!(registry.participants("nope").is_empty());
    }
}
