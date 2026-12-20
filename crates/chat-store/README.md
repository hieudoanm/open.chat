# chat-store

SQLite persistence for Open Chat: schema, seed data, and repositories. This
crate owns all SQL — nothing above it should know about tables.

## Contents

- `Store` — opened via `Store::open(path)` (`":memory:"` for tests);
  creates the schema idempotently and seeds the demo workspace when empty.
- `seed` — mirrors `packages/landing/src/data/workspace.ts` exactly: same
  user/channel/DM/message ids and the same fixed `BASE_TS` so API and static
  frontend start from the same workspace.
- Repositories — `users`, `channels`, `dms`, `messages(conversation_id,
limit, before)` with cursor pagination, `post_message` with validation
  (known conversation, known author, non-empty text).

## Schema

`users`, `channels`, `dms`, `messages` (+ `idx_messages_conversation_ts`).
`is_private` is stored as `INTEGER`; everything else is `TEXT`/`INTEGER`.

## Conventions

- Errors are `StoreError` (`thiserror`); map to HTTP in `chat-server`.
- `post_message` timestamps use wall-clock `SystemTime` — seed data keeps
  fixed timestamps for determinism.
- Never delete or reset user data implicitly; schema changes must be
  idempotent and preserve existing rows.

## Commands

```bash
cargo test -p chat-store
cargo clippy -p chat-store --all-targets -- -D warnings
```
