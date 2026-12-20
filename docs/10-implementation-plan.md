# 10 — Implementation Plan

## Done

- [x] pnpm + Turborepo workspace scaffold (root configs, turbo, commitlint,
      renovate, husky, lint-staged)
- [x] `packages/landing` Next.js 16 static export (`/open.chat` basePath)
- [x] Chat workspace UI: sidebar, message list, composer, avatars
- [x] Seed data model + `useChat` state hook
- [x] daisyUI light/dark themes + metadata/sitemap/robots/humans/llms.txt
- [x] Unit + route tests with 80% coverage enforcement (≈98% stmts)
- [x] Branding pipeline (`assets/` SVG masters → PNG/ICO → `public/`)
- [x] `.github` community files + CI workflow with Pages deploy
- [x] `docs/` specification series

## In progress / next

- [ ] **Persistence** — localStorage (or IndexedDB) so sent messages and the
      active conversation survive reloads
- [ ] **Threads** — per-message reply threads
- [ ] **Reactions & emoji picker** — replace the decorative emoji button
- [ ] **Search** — wire the sidebar search input to filter conversations
      and messages
- [ ] **Channel management** — create/rename/archive channels, DM by handle
- [ ] **Markdown-lite rendering** — bold/code/links in message bodies
- [ ] **Keyboard shortcuts** — quick-switcher (Ctrl+K), up-arrow edit
- [ ] **E2E spec suite** — Playwright tests beyond the screenshot smoke
- [ ] **PWA manifest** — installable offline app shell
- [ ] Optional: `packages/server` or WASM sync engine if multi-user ever
      becomes a goal (currently a non-goal)

## Explicit non-goals

Accounts/auth, real-time sync, file uploads, notifications, analytics.
