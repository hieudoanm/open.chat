# AGENTS.md — chat-store

Owns all SQL for Open Chat. `chat-core` holds types; `chat-server` owns HTTP;
this crate sits between them and must stay free of both.

## Rules

- All database access goes through `Store`; no raw `rusqlite` outside this
  crate.
- Schema changes must be idempotent (`CREATE TABLE IF NOT EXISTS`) and must
  never destroy existing self-hosted data.
- `seed.rs` must stay in sync with
  `packages/landing/src/data/workspace.ts` — same ids, topics, and message
  timestamps (`BASE_TS = 1_797_768_000_000`).
- Message ids are `m-<uuid-simple>`; timestamps are epoch milliseconds.
- Keep `chat-store` dependency-light (`rusqlite`, `uuid`, `thiserror`,
  `chat-core`).

## Validation

`cargo test -p chat-store` and `cargo clippy -p chat-store --all-targets --
-D warnings`.
