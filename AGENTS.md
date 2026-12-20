# AGENTS.md — open.chat

Open Chat is a pnpm/Turborepo monorepo containing a clean-room team chat app.
The product is `packages/landing`: a Next.js static-export site that renders a
Slack-style workspace — channel sidebar, direct messages, message history, and
a composer — entirely client-side.

## Structure

| Path                      | Contents                                                        |
| ------------------------- | --------------------------------------------------------------- |
| `packages/landing`        | `@open-chat/landing` — Next.js 16 static export → GitHub Pages  |
| `packages/landing/src/app` | App Router routes, metadata, global Tailwind/daisyUI styles   |
| `packages/landing/src/components/chat` | Sidebar, message list, composer, avatars (client components) |
| `packages/landing/src/data` | Seed workspace: users, channels, DMs, messages                |
| `packages/landing/src/lib` | Types, time formatting, `useChat` state hook                  |
| `docs/`                   | (reserved for a numbered spec series)                           |
| `.github/workflows/ci.yaml` | CI: typecheck/lint/test/build + GitHub Pages deploy          |

## Commands

```bash
pnpm install
pnpm dev            # turbo dev — Next.js dev server on :3000
pnpm build          # turbo build — static export to packages/landing/out
pnpm typecheck      # tsc --noEmit per package
pnpm lint           # eslint per package
pnpm test           # vitest unit tests (80% coverage thresholds)
pnpm format         # prettier
pnpm --filter @open-chat/landing e2e:screenshots   # Playwright smoke shot of out/
```

## Conventions

- pnpm workspace + Turborepo; JS packages scoped `@open-chat/*`.
- **Static export only** — `output: 'export'` must stay; `basePath`/
  `assetPrefix` are `/open.chat` in production only. No API routes, no server
  runtime, no client-side fetching.
- React + Tailwind CSS v4 + daisyUI 5; arrow-function `FC` components; `@/*`
  path alias; strict TypeScript.
- Keep domain logic in `src/lib`/`src/data`; components stay presentational.
- Vitest unit tests with enforced 80% coverage thresholds; Playwright only for
  screenshot smoke (`e2e/screenshots.mjs`), not a spec suite yet.
- Conventional Commits (commitlint); husky + lint-staged on commit.
- Renovate pinned ranges (`renovate.json`).

## Clean-room note

This is a from-scratch implementation inspired by workplace chat UX. Do not
copy Slack code, copy, icons, or trade dress — the UI must remain original.

## Validation

- `pnpm typecheck`, `pnpm lint`, `pnpm test` (coverage ≥ 80%) pass
- `pnpm build` produces `packages/landing/out/`
- Docs updated when structure, commands, or behaviour change
