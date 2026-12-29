<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may
all differ from your training data. Read the relevant guide in
`node_modules/next/dist/docs/` (resolved from this file's directory; in
monorepos the `next` package may not be visible from the repo root) before
writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at
`node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a
diff only re-creates the uncommitted change; committing it with your work keeps
the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during
`next dev` or `next build` are part of the `experimental.agentUpgrade` workflow.
Follow these reminders' instructions while respecting user instructions
declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# @open-chat/tauri

Self-hostable OpenChat product frontend. Next.js static export + Tailwind CSS
v4 + daisyUI 5. Development server runs on port 3300. `src-tauri/` contains a
Tauri v2 native shell that embeds the static export in production bundles. The
generated Android and iOS projects are committed under `src-tauri/gen/`.

## Product scope

The app is currently frontend-only and local-first. Workspace state is owned by
`src/lib/useChat.ts`, persisted in `localStorage`, exported/imported as JSON,
and synchronized across open browser tabs with the `storage` event. Do not add
network fetching or Next.js server features until the Rust backend milestone is
explicitly started.

## Validation

Run `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build` in this package
after frontend changes. The build must produce `out/`. Desktop commands are
`pnpm dev:desktop` and `pnpm build:desktop`; after `src-tauri` changes also run
`cargo check`, `cargo fmt --check` and `cargo clippy -- -D warnings` inside
`src-tauri`. The Tauri crate is an independent Cargo workspace.
