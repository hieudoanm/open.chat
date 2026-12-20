# 10 — Implementation Plan

## Done

- [x] pnpm + Turborepo workspace scaffold (root configs, turbo, commitlint,
      renovate, husky, lint-staged)
- [x] Cargo workspace scaffold (`chat-core`, `chat-store`, `chat-server`,
      `chat` binary) mirroring the `open.pm` crate layout
- [x] SQLite schema + idempotent seed mirroring `src/data/workspace.ts`
      (same users/channels/DMs/messages, fixed `BASE_TS`)
- [x] axum JSON API: health, bootstrap, list/post messages with cursor
      pagination and `{ "error": ... }` shape; optional `ServeDir` static
      hosting of the landing export
- [x] Call signaling: `/api/ws` WebSocket + in-memory call registry —
      join/leave subscriptions, one call per conversation, mesh SDP/ICE
      routing, `GET .../call` active-call lookup, disconnect cleanup
- [x] `packages/landing` Next.js 16 static export (`/open.chat` basePath)
- [x] Chat workspace UI: sidebar, message list, composer, avatars
- [x] Seed data model + `useChat` state hook
- [x] daisyUI light/dark themes + metadata/sitemap/robots/humans/llms.txt
- [x] Unit + route tests with 80% coverage enforcement (≈98% stmts)
- [x] Branding pipeline (`assets/` SVG masters → PNG/ICO → `public/`)
- [x] `.github` community files + CI workflow with Pages deploy
- [x] `docs/` specification series
- [x] CI Rust quality job (fmt, clippy `-D warnings`, `cargo test`)

## In progress / next

- [x] **Frontend ↔ backend wiring** — `src/lib/api.ts` REST client,
      `useChat` loads `/api/bootstrap` + messages and posts via `POST`
      (optimistic echo swapped for the server copy), seed fallback when the
      backend is unreachable; `NEXT_PUBLIC_CHAT_API_URL` override
- [ ] **Persistence (frontend fallback)** — localStorage/IndexedDB for the
      purely-static Pages deployment path
- [ ] **Auth** — single-user token or accounts before multi-user use
- [ ] **Threads** — per-message reply threads
- [ ] **Reactions & emoji picker** — replace the decorative emoji button
- [ ] **Search** — wire the sidebar search input to filter conversations
      and messages
- [ ] **Channel management** — create/rename/archive channels, DM by handle
- [ ] **Markdown-lite rendering** — bold/code/links in message bodies
- [ ] **Keyboard shortcuts** — quick-switcher (Ctrl+K), up-arrow edit
- [ ] **E2E spec suite** — Playwright tests beyond the screenshot smoke
- [ ] **PWA manifest** — installable offline app shell
- [x] **WebRTC client** — `src/lib/signaling.ts` socket wrapper,
      `src/lib/webrtc.ts` mesh `MeshManager` (deterministic offerer =
      existing participant), `useCall` hook, `CallPanel` UI with
      mute/camera/leave controls
- [ ] **Group-call scalability** — SFU (LiveKit/mediasoup) if mesh exceeds
      ~4–6 participants
- [ ] **Call history** — persist call events alongside messages

## Explicit non-goals

Accounts/auth, real-time sync, file uploads, notifications, analytics.
