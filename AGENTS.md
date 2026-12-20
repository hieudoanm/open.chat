# AGENTS.md — open.chat

Open Chat is a self-hosted team chat monorepo. The backend is Rust + axum +
SQLite (`crates/`); the UI is `packages/landing`, a Next.js static-export site
that renders a Slack-style workspace — channel sidebar, direct messages,
message history, and a composer — entirely client-side.

## Structure

| Path                                   | Contents                                                        |
| -------------------------------------- | --------------------------------------------------------------- |
| `crates/chat-core`                     | Shared domain models, request types, constants (camelCase JSON) |
| `crates/chat-store`                    | SQLite schema, seed data, repositories                          |
| `crates/chat-server`                   | axum router, handlers, CORS, static landing hosting             |
| `crates/chat`                          | Thin `chat` executable; argument/env parsing only               |
| `packages/landing`                     | `@open-chat/landing` — Next.js 16 static export → GitHub Pages  |
| `packages/landing/src/app`             | App Router routes, metadata, global Tailwind/daisyUI styles     |
| `packages/landing/src/components/chat` | Sidebar, message list, composer, avatars (client components)    |
| `packages/landing/src/data`            | Seed workspace: users, channels, DMs, messages                  |
| `packages/landing/src/lib`             | Types, time formatting, `useChat` state hook                    |
| `docs/`                                | Numbered spec series                                            |
| `.github/workflows/ci.yaml`            | CI: Rust quality + landing typecheck/lint/test/build + Pages    |

## Commands

```bash
cargo fmt --all
cargo build --workspace
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings
cargo run -p chat -- serve        # API + optional static export on :8080

pnpm install
pnpm dev            # turbo dev — Next.js dev server on :3000
pnpm build          # turbo build — static export to packages/landing/out
pnpm typecheck      # tsc --noEmit per package
pnpm lint           # eslint per package
pnpm test           # vitest unit tests (80% coverage thresholds)
pnpm format         # prettier
pnpm --filter @open-chat/landing e2e:screenshots   # Playwright smoke shot of out/
```

The API runs on `:8080` (`PORT` to override). `CHAT_DB` selects the SQLite
file (default `chat.db`); `CHAT_STATIC_DIR` points at `packages/landing/out`
to serve the built UI alongside the API. Browser API access defaults to
same-origin; override with `NEXT_PUBLIC_CHAT_API_URL` when the frontend moves
to the backend.

## Conventions

- pnpm workspace + Turborepo; JS packages scoped `@open-chat/*`.
- **Static export only** — `output: 'export'` must stay; `basePath`/
  `assetPrefix` are `/open.chat` in production only. No API routes or server
  runtime inside `packages/landing`; all HTTP lives in `crates/`.
- React + Tailwind CSS v4 + daisyUI 5; arrow-function `FC` components; `@/*`
  path alias; strict TypeScript.
- Keep domain logic in `src/lib`/`src/data`; components stay presentational.
- Rust 2024 edition; dependency versions are pinned exactly in workspace or
  crate manifests. Keep `chat-core` small and free of feature logic.
  `chat-store` owns all SQL. `chat-server` owns HTTP. The dependency graph
  must stay acyclic.
- The `chat` binary should remain thin; behavior belongs in library crates.
- API errors use the `{ "error": "..." }` JSON shape.
- Seed data in `crates/chat-store/src/seed.rs` must stay in sync with
  `packages/landing/src/data/workspace.ts` so the API and static frontend
  start from the same workspace.
- Vitest unit tests with enforced 80% coverage thresholds; Playwright only for
  screenshot smoke (`e2e/screenshots.mjs`), not a spec suite yet.
- Conventional Commits (commitlint); husky + lint-staged on commit.
- Renovate pinned ranges (`renovate.json`).

## Clean-room note

This is a from-scratch implementation inspired by workplace chat UX. Do not
copy Slack code, copy, icons, or trade dress — the UI must remain original.

## Validation

- `pnpm typecheck`, `pnpm lint`, `pnpm test` (coverage ≥ 80%) pass
- `pnpm build` produces `packages/landing/out/`
- Docs updated when structure, commands, or behaviour change
