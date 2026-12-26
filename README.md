# Open Chat

A clean-room, open-source team chat application inspired by modern workplace
chat tools. It includes a Rust self-hosting backend and a rich Slack-style
product frontend, implemented from scratch without proprietary code, assets or
trademarks.

## Screenshots

![OpenChat demo — switching channels, posting messages and direct messages](assets/demo/chat-demo.gif)

| Desktop                                                                                                                                                                                                                                                 | Mobile                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="packages/landing/screenshots/desktop/02-dark.png"><img alt="OpenChat desktop — channels, message history and composer" src="packages/landing/screenshots/desktop/01-light.png"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="packages/landing/screenshots/mobile/02-dark.png"><img alt="OpenChat mobile" src="packages/landing/screenshots/mobile/01-light.png"></picture> |

## Structure

- `crates/` — Rust backend: `chat-core` (domain types), `chat-store`
  (SQLite + seed), `chat-server` (axum JSON API + optional static hosting),
  and `chat` (thin binary). `cargo run -p chat -- serve` starts the API on
  `:8080`.
- `packages/apps/desktop/tauri` (`@open-chat/app`) — the richer self-hostable product
  frontend: channels, direct messages, threads, reactions, pins, saved items,
  workspace search, import/export, responsive navigation and light/dark themes.
  It is currently local-first and persists workspace state in browser/webview
  `localStorage` so it can be evaluated as a static export.
- `packages/apps/desktop/tauri/src-tauri` — Tauri desktop/mobile shell for the product
  frontend. It uses the Next.js dev server in development and embeds the static
  `out/` export in production bundles.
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
pnpm dev:desktop     # Tauri shell + Next.js dev server
pnpm build:desktop   # static export + native desktop bundle

cargo fmt --all
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings
cargo run -p chat -- serve   # API on :8080 (CHAT_DB, CHAT_STATIC_DIR)
```

Useful package-scoped commands:

```bash
pnpm --filter @open-chat/app dev       # product frontend on :3300
pnpm --filter @open-chat/app build     # static export to packages/apps/desktop/tauri/out
pnpm --filter @open-chat/app dev:desktop
pnpm --filter @open-chat/app build:desktop
pnpm --filter @open-chat/landing dev   # landing/demo on :3000
```

## Self-hosting

The Rust API can be run with:

```bash
cargo run -p chat -- serve
```

`CHAT_DB` selects the SQLite file and `CHAT_STATIC_DIR` points the server at a
built static frontend. The richer `packages/apps/desktop/tauri` frontend is intentionally
local-first in the current frontend milestone; wiring it to the Rust API is a
separate integration step.

To evaluate the product frontend as a static app:

```bash
pnpm install
pnpm --filter @open-chat/app build
```

Then serve `packages/apps/desktop/tauri/out` with any static web server. Workspace data lives
in each browser's local storage and can be exported or restored as JSON from
workspace settings.

### Container / Kubernetes

A multi-stage `Dockerfile` bundles the `chat` binary with the `packages/apps/desktop/tauri`
static export into one image:

```bash
docker build -t open-chat:local .
docker compose up -d --build   # or: docker run -p 8080:8080 -v open-chat-data:/data open-chat:local
```

The API, WebSocket signaling and frontend are served together on `:8080`;
SQLite data persists on the `/data` volume. Kubernetes manifests live in
`deploy/k8s/` (`kubectl apply -k deploy/k8s`). See `docs/11-deployment.md`.

## Desktop and mobile applications

The Tauri shell uses the same local-first frontend:

```bash
pnpm install
pnpm dev:desktop
```

`pnpm dev:desktop` starts the Next.js development server on `:3300` and opens
the native window. `pnpm build:desktop` first creates `packages/apps/desktop/tauri/out` and
then compiles/bundles the desktop application under
`packages/apps/desktop/tauri/src-tauri/target/release`. The Rust crate in `src-tauri` is an
independent Cargo workspace so backend `cargo * --workspace` commands do not
build the desktop dependency tree.

Generated Android and iOS projects live under `packages/apps/desktop/tauri/src-tauri/gen`.
`.github/workflows/ci-release.yaml` builds macOS, Linux, Windows, Android and iOS
packages and uploads them to a GitHub release when manually dispatched or when
an `app-v<version>` tag is pushed. See `docs/11-deployment.md` for the release
and signing-secret model.

## Validation

`pnpm typecheck && pnpm lint && pnpm test && pnpm build` from the repository
root, plus `cargo fmt --all -- --check`,
`cargo clippy --workspace --all-targets -- -D warnings` and
`cargo test --workspace` for backend changes.
