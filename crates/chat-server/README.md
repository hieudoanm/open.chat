# chat-server

HTTP + WebSocket server for Open Chat (axum). Serves the JSON API under
`/api`, the signaling socket at `/api/ws`, and optionally the built landing
export as static files.

## Contents

- `lib.rs` — router assembly, CORS, `ServeDir` fallback, `serve()` bootstrap
- `handlers.rs` — REST handlers: health, bootstrap, messages, active call
- `state.rs` — `AppState` (store + call registry + connection hub), `ApiError`
  (`{ "error": "..." }` shape)
- `calls.rs` — in-memory call registry: one call per conversation, rosters,
  leave/end outcomes
- `hub.rs` — WebSocket connection registry: per-user fan-out, conversation
  subscriptions, deduplicated call-lifecycle broadcast
- `ws.rs` — `/api/ws` handler: join/leave subscriptions, call lifecycle,
  mesh SDP/ICE routing, disconnect cleanup
- `tests/` — REST integration (`api.rs`) and real-socket signaling tests
  (`ws.rs`, `tokio-tungstenite`)

## API surface

| Route                                       | Purpose                              |
| ------------------------------------------- | ------------------------------------ |
| `GET /api/health`                           | Liveness                             |
| `GET /api/bootstrap`                        | Users, channels, DMs                 |
| `GET/POST /api/conversations/{id}/messages` | List (limit/before) / post a message |
| `GET /api/conversations/{id}/call`          | Active call snapshot or `null`       |
| `GET /api/ws?userId={id}`                   | Signaling WebSocket                  |

## Conventions

- All SQL lives in `chat-store`; this crate only calls `Store` methods.
- Call state is in-memory and ephemeral — it ends when the last participant
  leaves or disconnects.
- Lock order is always store → calls → hub; never hold one mutex while
  acquiring another in the opposite order.
- Signaling payloads (`offer`/`answer`/`ice`) are opaque JSON forwarded
  verbatim — the server does not interpret SDP.

## Commands

```bash
cargo test -p chat-server
cargo clippy -p chat-server --all-targets -- -D warnings
```
