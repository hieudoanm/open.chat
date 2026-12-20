# AGENTS.md — chat-core

Pure domain types for Open Chat. No I/O, no feature logic, no SQL, no HTTP.

## Rules

- Field names must stay camelCase on the wire (`#[serde(rename_all =
"camelCase")]`); the frontend types in `packages/landing/src/lib/types.ts`
  are the contract.
- Signaling message enums are internally tagged (`type` field) with
  `rename_all_fields = "camelCase"` — both are required; `rename_all` alone
  only renames variants.
- Keep dependencies minimal (`serde`, `serde_json` only).
- Changes here ripple to `chat-store`, `chat-server`, and the TypeScript
  client — update `docs/06-api-specification.md` when shapes change.

## Validation

`cargo test -p chat-core` and `cargo clippy -p chat-core --all-targets --
-D warnings`.
