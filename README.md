# Open Chat

A clean-room, open-source team chat application — channels, direct messages,
and a keyboard-first composer — inspired by modern workplace chat tools but
implemented entirely from scratch. No proprietary code, assets, or trademarks
are used.

## Structure

- `packages/landing` (`@open-chat/landing`) — Next.js 16 static export →
  GitHub Pages (`basePath: "/open.chat"` in production). The whole app lives
  here: a Slack-style workspace UI with channels, DMs, message history, and a
  composer. All state is client-side; there is no backend.

## Commands

```bash
pnpm install
pnpm dev            # turbo dev — Next.js dev server on :3000
pnpm build          # turbo build — static export to packages/landing/out
pnpm typecheck      # tsc --noEmit
pnpm lint           # eslint
pnpm test           # vitest unit tests with coverage
pnpm format         # prettier
```

## Conventions

- pnpm + Turborepo; JS packages scoped `@open-chat/*`.
- The landing is a **static export only** — `output: 'export'` must stay; no
  API routes, no server runtime, no client-side network fetching.
- Keep the UI framework-light: React + Tailwind CSS v4 + daisyUI 5.
- Domain data lives in `src/data/` (seed workspace), pure helpers in
  `src/lib/`; components stay thin.
- Conventional Commits (commitlint); git hooks via husky + lint-staged
  (prettier). Renovate manages dependency updates (`renovate.json`).

## Validation

`pnpm typecheck && pnpm lint && pnpm test && pnpm build` from the repo root.
CI (`.github/workflows/ci.yaml`) runs the same checks and deploys the static
export to GitHub Pages on `master`.
