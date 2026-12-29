# packages/apps/desktop — OpenChat desktop app

`@open-chat/tauri` — the OpenChat product frontend packaged as a desktop app:
Tauri 2 shell + Next.js 16 static export (`output: 'export'` → `out/`).
Channels, direct messages, threads, reactions, pins and saved items over the
self-hosted Rust backend (`cargo run -p chat -- serve` on `:8080`). See
`tauri/AGENTS.md` for details.

## Layout

- `tauri/` — the app:
  - `src/` — Next.js app (`@/*` → `src/*`)
  - `src-tauri/` — Rust shell (`openchat-desktop`), owns native integration only
    — business logic stays in the frontend/backend crates

## Commands

Run inside `tauri/`:

```bash
pnpm install
pnpm dev              # Next.js dev server on :3300
pnpm build            # static export -> out/
pnpm lint && pnpm typecheck && pnpm test   # vitest coverage thresholds
pnpm dev:desktop      # Tauri shell against the dev server
pnpm build:desktop    # bundled desktop build
```

## Conventions

- This is a clean-room implementation — no proprietary code, assets or
  trademarks from workplace chat tools.
- The frontend talks to the `chat-server` API; keep API contracts in sync with
  `crates/chat-*`.
- Preserve the generated Next.js agent-rules block in `tauri/AGENTS.md` when
  editing that file.
