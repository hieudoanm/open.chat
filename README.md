# Open Chat

A clean-room, open-source team chat application inspired by modern workplace
chat tools. It includes a Rust self-hosting backend and a rich Slack-style
product frontend, implemented from scratch without proprietary code, assets or
trademarks.

## Structure

- `crates/` — Rust backend: `chat-core` (domain types), `chat-store`
  (SQLite + seed), `chat-server` (axum JSON API + optional static hosting),
  and `chat` (thin binary). `cargo run -p chat -- serve` starts the API on
  `:8080`.
- `packages/app` (`@open-chat/app`) — the richer self-hostable product
  frontend: channels, direct messages, threads, reactions, pins, saved items,
  workspace search, import/export, responsive navigation and light/dark themes.
  It is currently local-first and persists workspace state in browser
  `localStorage` so it can be evaluated as a static export.
- `packages/landing` (`@open-chat/landing`) — lightweight static demo and
  GitHub Pages site (`basePath: "/open.chat"` in production).

## Commands

```bash
pnpm install
pnpm dev            # turbo dev — landing on :3000 and product app on :3300
pnpm build          # turbo build — static exports for both packages
pnpm typecheck
pnpm lint
pnpm test
pnpm format

cargo fmt --all
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings
cargo run -p chat -- serve   # API on :8080 (CHAT_DB, CHAT_STATIC_DIR)
```

Useful package-scoped commands:

```bash
pnpm --filter @open-chat/app dev       # product frontend on :3300
pnpm --filter @open-chat/app build     # static export to packages/app/out
pnpm --filter @open-chat/landing dev   # landing/demo on :3000
```

## Self-hosting

The Rust API can be run with:

```bash
cargo run -p chat -- serve
```

`CHAT_DB` selects the SQLite file and `CHAT_STATIC_DIR` points the server at a
built static frontend. The richer `packages/app` frontend is intentionally
local-first in the current frontend milestone; wiring it to the Rust API is a
separate integration step.

To evaluate the product frontend as a static app:

```bash
pnpm install
pnpm --filter @open-chat/app build
```

Then serve `packages/app/out` with any static web server. Workspace data lives
in each browser's local storage and can be exported or restored as JSON from
workspace settings.

## Validation

`pnpm typecheck && pnpm lint && pnpm test && pnpm build` from the repository
root, plus `cargo fmt --all -- --check`,
`cargo clippy --workspace --all-targets -- -D warnings` and
`cargo test --workspace` for backend changes.
