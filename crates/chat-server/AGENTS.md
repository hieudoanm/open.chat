# AGENTS.md — chat-server

Owns all HTTP/WebSocket behavior for Open Chat. `chat-core` holds types,
`chat-store` owns SQL, `chat` is the thin binary — keep the graph acyclic.

## Rules

- API errors return `{ "error": "..." }` via `ApiError`; map `StoreError`
  and `CallError` into it, don't leak internals.
- Route handlers stay thin: validate → call store/registry → serialize.
- WebSocket protocol types live in `chat-core::signaling`; do not invent
  parallel shapes here.
- One active call per conversation is enforced by `CallRegistry`; signal
  routing must verify call participation before forwarding.
- Call lifecycle broadcasts go through `Hub::notify_call` (deduplicated per
  connection) — don't hand-roll participant+subscriber fan-out.
- Mutexes: `AppState` holds `Arc<Mutex<…>>`; keep critical sections short
  and never call back into the hub while holding the calls lock in reverse
  order.

## Validation

`cargo test -p chat-server` (includes real-socket WS tests) and
`cargo clippy -p chat-server --all-targets -- -D warnings`.
