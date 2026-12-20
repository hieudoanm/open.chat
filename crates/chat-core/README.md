# chat-core

Shared domain models for Open Chat. This crate is deliberately small and free
of I/O or feature logic — it only defines the serde types that cross crate
and wire boundaries.

## Contents

- `User`, `Channel`, `DirectMessage`, `Message` — workspace entities
- `NewMessage`, `Bootstrap` — API request/response shapes
- `signaling` — WebSocket call protocol: `ClientMessage`, `ServerMessage`,
  `SignalKind`, `ActiveCall`
- Constants: `ME_ID`, `WORKSPACE_NAME`, `DEFAULT_CONVERSATION_ID`

## Conventions

- All types serialize with `camelCase` JSON field names so the Rust API
  matches the TypeScript contracts in `packages/landing/src/lib/types.ts`.
- Signaling enums use internally-tagged JSON (`{ "type": "callStart", ... }`).
- No dependencies beyond `serde`/`serde_json`; keep it that way.

## Commands

```bash
cargo test -p chat-core
cargo clippy -p chat-core --all-targets -- -D warnings
```
