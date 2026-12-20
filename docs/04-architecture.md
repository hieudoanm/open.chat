# 04 — Architecture

## Repository layout

```text
open.chat/
├── Cargo.toml                     # Rust workspace (chat-*, release profile)
├── crates/
│   ├── chat-core/                 # domain models + request types (camelCase JSON)
│   ├── chat-store/                # SQLite schema, seed, repositories
│   ├── chat-server/               # axum router, handlers, static hosting
│   └── chat/                      # thin `chat` executable
├── package.json / pnpm-workspace.yaml / turbo.json   # JS workspace root
├── packages/
│   └── landing/                  # @open-chat/landing — the whole app
│       ├── src/app/              # routes, layout, globals.css, sitemap
│       ├── src/components/chat/  # ChatApp, Sidebar, MessageList, Composer, Avatar
│       ├── src/data/workspace.ts # seed workspace + lookup helpers
│       ├── src/lib/              # types.ts, time.ts, useChat.ts, paths.ts
│       ├── public/               # favicon, robots, humans, llms (generated assets synced)
│       └── e2e/screenshots.mjs   # Playwright smoke capture
├── assets/                       # canonical branding SVG/PNG + sync scripts
├── docs/                         # this specification
└── .github/workflows/ci.yaml     # CI: Rust quality + Pages deploy
```

## Backend architecture

The Rust workspace mirrors the frontend seed data so both start from the
same workspace:

- **`chat-core`** — serde types (`User`, `Channel`, `DirectMessage`,
  `Message`, `NewMessage`, `Bootstrap`) with `camelCase` JSON so the API
  matches the TypeScript contracts. No I/O, no feature logic.
- **`chat-store`** — owns all SQL. `Store::open(path)` creates the schema
  (`users`, `channels`, `dms`, `messages`), seeds the demo workspace when
  empty (mirroring `src/data/workspace.ts`, including the fixed
  `BASE_TS`), and exposes repositories for users/channels/dms/messages
  with cursor pagination (`before` timestamp).
- **`chat-server`** — axum router: `GET /api/health`, `GET /api/bootstrap`,
  `GET|POST /api/conversations/{id}/messages`. CORS open for development;
  `ServeDir` fallback serves `CHAT_STATIC_DIR` (the landing `out/` export)
  when present. Errors return `{ "error": "..." }`.
- **`chat`** — thin binary: `chat serve` (default), env-driven
  (`PORT`, `CHAT_DB`, `CHAT_STATIC_DIR`).

## Data flow

```text
seed (chat-store seed.rs ≡ src/data/workspace.ts)
        │
        ▼
useChat()  ── state: activeId, messages{convId → Message[]}
        │
        ├──▶ Sidebar      (channels, DMs, setActive)
        ├──▶ MessageList  (groups by day via lib/time)
        └──▶ Composer     (sendMessage → append + sort)
```

Frontend state is in-memory React state seeded once from static data. The
backend persists the same shape to SQLite and exposes it over `/api`; the
frontend does not call the API yet (static export has no runtime fetch).

## Key flows

- **Conversation switch** — `setActive(id)` updates `activeId`; `MessageList`
  re-derives day groups and scrolls to bottom.
- **Send message** — `Composer.submit()` → `sendMessage(conversationId,
text)` trims, ignores blanks, appends a `Message` authored by `ME_ID` with
  `Date.now()`, re-sorts the conversation's messages.
- **Day grouping** — `groupByDay` buckets sorted messages by
  `formatDayLabel(ts, latestTs)`; `latestTs` is the newest message timestamp
  so SSR and client renders agree (React purity rule — no `Date.now()` in
  render).

## Rendering model

Next.js App Router with `output: 'export'`; the single route `/` renders
`ChatApp` (a client component). `error.tsx`/`not-found.tsx` cover failure
and unknown-route states; `sitemap.ts` is `force-static`.
