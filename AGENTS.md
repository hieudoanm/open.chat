# AGENTS.md — open.chat

Open Chat is a self-hosted team chat monorepo. The backend is Rust + axum +
SQLite (`crates/`). The richer product frontend is `packages/apps/desktop/tauri`, currently a
local-first Next.js static export. `packages/landing` is the lightweight static
demo/GitHub Pages site.

## Structure

| Path                                         | Contents                                                        |
| -------------------------------------------- | --------------------------------------------------------------- |
| `crates/chat-core`                           | Shared domain models, request types, constants (camelCase JSON) |
| `crates/chat-store`                          | SQLite schema, seed data, repositories                          |
| `crates/chat-server`                         | axum router, handlers, CORS, static hosting                     |
| `crates/chat`                                | Thin `chat` executable; argument/env parsing only               |
| `packages/apps/desktop/tauri`                | `@open-chat/app` — richer self-hostable product frontend        |
| `packages/apps/desktop/tauri/src-tauri`      | Tauri native shell crate/config; independent Cargo workspace    |
| `packages/apps/desktop/tauri/src/components` | Workspace shell, sidebar, message list, composer and dialogs    |
| `packages/apps/desktop/tauri/src/lib`        | Types, pure chat helpers, seed data and `useChat` state hook    |
| `packages/landing`                           | `@open-chat/landing` — lightweight static demo → GitHub Pages   |
| `packages/landing/src/app`                   | App Router routes, metadata, global Tailwind/daisyUI styles     |
| `packages/landing/src/components/chat`       | Sidebar, message list, composer, avatars (client components)    |
| `packages/landing/src/data`                  | Seed workspace: users, channels, DMs, messages                  |
| `packages/landing/src/lib`                   | Types, time formatting, `useChat` state hook                    |
| `.github/workflows/ci.yaml`                  | CI: Rust quality + frontend checks + Pages deployment           |
| `.github/workflows/ci-release.yaml`          | Native desktop/mobile builds + GitHub Releases                  |

## Commands

```bash
cargo fmt --all
cargo build --workspace
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings
cargo run -p chat -- serve        # API + optional static export on :8080

pnpm install
pnpm dev            # turbo dev — landing on :3000 and product app on :3300
pnpm build          # turbo build — static exports for both packages
pnpm typecheck      # tsc --noEmit per package
pnpm lint           # eslint per package
pnpm test           # vitest unit tests
pnpm format         # prettier
pnpm dev:desktop    # Tauri shell + product frontend dev server
pnpm build:desktop  # static export + native desktop bundle
```

The API runs on `:8080` (`PORT` to override). `CHAT_DB` selects the SQLite
file (default `chat.db`); `CHAT_STATIC_DIR` points at a built static export to
serve the UI alongside the API.

## Conventions

- pnpm workspace + Turborepo; JS packages scoped `@open-chat/*`.
- Both frontend packages are **static exports**. Do not add Next.js API routes
  or server runtime inside `packages/*`; all HTTP belongs in `crates/`.
- `packages/apps/desktop/tauri` currently persists state in browser/webview `localStorage`
  and must keep working without network access until frontend/backend
  integration is an explicit task. Preserve its local-first behavior and
  hydration loading gate. `packages/apps/desktop/tauri/src-tauri` is an independent Cargo
  workspace; do not add it to the backend workspace unless the compile-time
  cost is explicitly accepted.
- `packages/landing` is the lightweight demo. No client-side network fetching
  unless integration is explicitly requested.
- React + Tailwind CSS v4 + daisyUI 5; strict TypeScript; `@/*` path alias.
- Keep frontend domain logic in `src/lib`/`src/data`; components stay thin and
  presentational where practical.
- Rust 2024 edition; dependency versions are pinned exactly in workspace or
  crate manifests. Keep `chat-core` small and free of feature logic.
  `chat-store` owns all SQL. `chat-server` owns HTTP. The dependency graph
  must stay acyclic.
- The `chat` binary should remain thin; behavior belongs in library crates.
- API errors use the `{ "error": "..." }` JSON shape.
- Seed data in `crates/chat-store/src/seed.rs` should stay conceptually in
  sync with frontend seed data.
- Vitest unit tests with enforced 80% coverage thresholds in
  `packages/landing`; add meaningful tests for product behavior in
  `packages/apps/desktop/tauri`.
- Conventional Commits (commitlint); husky + lint-staged on commit.
- Renovate pinned ranges (`renovate.json`).

## Clean-room note

This is a from-scratch implementation inspired by workplace chat UX. Do not
copy Slack code, copy, icons or trade dress — the UI must remain original.

## Validation

- `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build` pass from the
  repository root.
- For backend changes, additionally run `cargo fmt --all -- --check`,
  `cargo clippy --workspace --all-targets -- -D warnings` and
  `cargo test --workspace`.
- `packages/apps/desktop/tauri/out/` and `packages/landing/out/` are generated successfully.
- For desktop shell changes, run `cargo check`, `cargo fmt --check` and
  `cargo clippy -- -D warnings` inside `packages/apps/desktop/tauri/src-tauri`.
- Update documentation when structure, commands or behavior change.
