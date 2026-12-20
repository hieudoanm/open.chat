# 00 — Overview

## What this is

Open Chat is a **clean-room** team chat application: a Slack-style workspace
UI — channel sidebar, direct messages, message history, and a
keyboard-first composer — implemented entirely from scratch. It is inspired
by modern workplace chat tools but shares no code, assets, or trade dress
with them.

The product has two halves: `packages/landing` is a Next.js 16 static export
deployed to GitHub Pages, and `crates/` is a Rust backend (axum + SQLite)
that serves a JSON API mirroring the same seed workspace and can host the
static export. All frontend state still lives in the browser by default;
there is no account system or real-time sync yet.

## Scope (current)

- One workspace ("OpenChat HQ") with seeded users, channels, and DMs
- Channel and DM conversation switching
- Day-grouped message history with avatars and timestamps
- Composer: Enter sends, Shift+Enter inserts a newline
- Light/dark daisyUI themes

## Non-goals (for now)

- Real accounts, authentication, or multi-user sync
- Message persistence beyond the session (the Rust backend persists to
  SQLite; the static frontend does not yet call it)
- Threads, reactions, file uploads, search, notifications
- WebSockets / real-time delivery

## Stack at a glance

pnpm + Turborepo + Cargo workspace · Next.js 16 (`output: 'export'`) ·
React 19 · Tailwind CSS v4 · daisyUI 5 · TypeScript strict · Vitest (80%
coverage thresholds) · Playwright (screenshot smoke only) · Rust 2024 ·
axum · rusqlite (bundled SQLite).

## Repository layout

See `04-architecture.md`. In short: `crates/` holds the Rust backend
(`chat-core` types, `chat-store` SQLite + seed, `chat-server` axum API,
`chat` binary); `packages/landing` holds the app; `assets/` holds canonical
branding; `docs/` is this specification.
