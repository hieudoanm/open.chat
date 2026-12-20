# AGENTS.md — chat

Thin binary crate. Argument parsing and delegation only — no product logic.

## Rules

- Keep `main.rs` small: parse args/env, initialize tracing, call
  `chat_server::serve`.
- New commands must delegate to library crates; behavior belongs in
  `chat-server`, `chat-store`, or `chat-core`.
- Environment variables are the configuration surface (`PORT`, `CHAT_DB`,
  `CHAT_STATIC_DIR`); document new ones in `README.md` and `docs/12-operations.md`.

## Validation

`cargo test -p chat` (CLI integration tests spawn the real binary) and
`cargo clippy -p chat --all-targets -- -D warnings`.
