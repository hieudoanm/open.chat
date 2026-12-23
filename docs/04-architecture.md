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
│   ├── app/                      # @open-chat/app — richer product frontend
│   │   ├── src/                  # workspace UI, domain helpers and tests
│   │   └── src-tauri/            # Tauri native shell (independent Cargo workspace)
│   └── landing/                  # @open-chat/landing — lightweight demo site
│       ├── src/app/              # routes, layout, globals.css, sitemap
│       ├── src/components/chat/  # ChatApp, Sidebar, MessageList, Composer, Avatar
│       ├── src/data/workspace.ts # seed workspace + lookup helpers
│       ├── src/lib/              # types.ts, time.ts, useChat.ts, paths.ts
│       ├── public/               # favicon, robots, humans, llms (generated assets synced)
│       └── e2e/screenshots.mjs   # Playwright smoke capture
├── assets/                       # canonical branding SVG/PNG + sync scripts
├── docs/                         # this specification
└── .github/workflows/            # CI/Pages + native release automation
```

## Native shell

`packages/apps/desktop/tauri/src-tauri` is a minimal Tauri v2 shell. Development loads
`http://localhost:3300` from the Next.js dev server; production embeds the
static `packages/apps/desktop/tauri/out/` export. The crate is deliberately independent from
the backend Cargo workspace so routine backend checks do not compile the large
WebView dependency graph. Its restrictive CSP allows local application assets
and Tauri IPC only.

The generated Android Gradle project and Apple Xcode project are committed in
`src-tauri/gen/android` and `src-tauri/gen/apple`. `.github/workflows/ci-release.yaml`
builds them alongside the macOS, Linux and Windows desktop bundles and uploads
the artifacts to GitHub Releases.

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

Frontend state is React state seeded from static data and upgraded to the
backend on mount: `src/lib/api.ts` resolves the base URL
(`NEXT_PUBLIC_CHAT_API_URL`, `http://localhost:8080` in development, disabled
otherwise), `useChat` fetches `/api/bootstrap` + per-conversation messages and
posts new messages via `POST` (optimistic local echo swapped for the server
copy). When the backend is unreachable the app silently stays on seed data —
the static Pages deployment needs no backend. Calls layer on top via
`src/lib/signaling.ts` (`/api/ws`), `src/lib/webrtc.ts` (mesh peer
connections) and `useCall`/`CallPanel`.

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
