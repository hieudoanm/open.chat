# 00 — Overview

## What this is

Open Chat is a **clean-room** team chat application: a Slack-style workspace
UI — channel sidebar, direct messages, message history, and a
keyboard-first composer — implemented entirely from scratch. It is inspired
by modern workplace chat tools but shares no code, assets, or trade dress
with them.

The whole product is a static web app: `packages/landing` is a Next.js 16
static export deployed to GitHub Pages. All state lives in the browser; there
is no backend, account system, or network dependency.

## Scope (current)

- One workspace ("OpenChat HQ") with seeded users, channels, and DMs
- Channel and DM conversation switching
- Day-grouped message history with avatars and timestamps
- Composer: Enter sends, Shift+Enter inserts a newline
- Light/dark daisyUI themes

## Non-goals (for now)

- Real accounts, authentication, or multi-user sync
- Message persistence beyond the session
- Threads, reactions, file uploads, search, notifications
- Any server or API

## Stack at a glance

pnpm + Turborepo monorepo · Next.js 16 (`output: 'export'`) · React 19 ·
Tailwind CSS v4 · daisyUI 5 · TypeScript strict · Vitest (80% coverage
thresholds) · Playwright (screenshot smoke only).

## Repository layout

See `04-architecture.md`. In short: `packages/landing` holds the app;
`assets/` holds canonical branding; `docs/` is this specification.
