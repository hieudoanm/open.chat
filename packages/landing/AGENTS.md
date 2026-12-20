# @open-chat/landing

Next.js 16 App Router static export + Tailwind CSS v4 + daisyUI 5. A clean-room
team chat app — channels, direct messages, message history, and a composer —
deployed to GitHub Pages at `https://hieudoanm.github.io/open.chat/` with
production `basePath` set to `/open.chat`.

## Commands

```bash
pnpm install
pnpm run dev        # development server on :3000
pnpm run build      # static export → out/
pnpm run lint
pnpm run typecheck
pnpm run test       # vitest unit tests with enforced v8 coverage
pnpm run e2e:screenshots  # Playwright smoke screenshot; run build/dev first
```

## Structure

- `src/app/` — metadata, routes, global styles, sitemap.
- `src/components/chat/` — `ChatApp` shell plus `Sidebar`, `MessageList`,
  `Composer`, `Avatar` client components.
- `src/data/workspace.ts` — seed workspace (users, channels, DMs, messages).
- `src/lib/` — domain types, `time.ts` formatting, `useChat` state hook.
- `e2e/screenshots.mjs` — production static-export screenshot smoke test.

## Conventions

- Keep `output: 'export'`; no server features, API routes, or client network
  fetching. All state is in-memory React state via `useChat`.
- Use Tailwind/daisyUI for all UI; `open-chat-light`/`open-chat-dark` themes
  live in `src/app/globals.css`.
- Domain logic stays in `src/lib` and `src/data`; components stay thin and
  presentational.
- Vitest coverage must stay at or above 80% for statements, branches, functions,
  and lines.

## Validation

`pnpm run typecheck` + `pnpm run lint` + `pnpm run test` + `pnpm run build`. The
production build must produce `out/`.
