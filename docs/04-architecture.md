# 04 — Architecture

## Repository layout

```text
open.chat/
├── package.json / pnpm-workspace.yaml / turbo.json   # workspace root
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
└── .github/workflows/ci.yaml     # CI + GitHub Pages deploy
```

## Data flow

```text
src/data/workspace.ts (seed)
        │
        ▼
useChat()  ── state: activeId, messages{convId → Message[]}
        │
        ├──▶ Sidebar      (channels, DMs, setActive)
        ├──▶ MessageList  (groups by day via lib/time)
        └──▶ Composer     (sendMessage → append + sort)
```

Everything is client-side React state seeded once from static data. There is
no store, no persistence layer, and no network I/O.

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
