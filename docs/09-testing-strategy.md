# 09 — Testing Strategy

## Unit tests (Vitest + Testing Library)

Located next to sources; run with `pnpm --filter @open-chat/landing test`.

| Suite                                         | Covers                                                                                                                    |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/__tests__/time.test.ts`              | `formatClock`, `formatDayLabel` (today/yesterday/date)                                                                    |
| `src/data/__tests__/workspace.test.ts`        | seed integrity: unique ids, referential integrity, titles, fallbacks                                                      |
| `src/app/__tests__/pages.test.tsx`            | route rendering via `renderToStaticMarkup`, metadata, sitemap, error/not-found                                            |
| `src/components/chat/__tests__/chat.test.tsx` | RTL: default channel, conversation switching (channel/DM/private), send via Enter, Shift+Enter newline, blank-draft guard |

## Coverage

v8 provider, `all: true` over `src/**/*.{ts,tsx}`; thresholds **80%** for
statements, branches, functions, and lines. Current baseline ≈ 98% stmts /
83% branches.

## Conventions

- `afterEach(cleanup)` is required in RTL test files — vitest does not
  auto-cleanup without `globals: true`.
- Query by role/label (`getByRole('heading')`, `getByPlaceholderText`), not
  brittle text where duplicates are likely.
- `next/font/google` is mocked in route tests.

## E2E / smoke

`pnpm --filter @open-chat/landing e2e:screenshots` runs
`e2e/screenshots.mjs` (Playwright/Chromium) against the dev server and writes
`screenshots/home.png`. There is no browser spec suite yet.

## CI

`.github/workflows/ci.yaml` runs typecheck → lint → test (with coverage) →
build on every push/PR; failures block the Pages deploy.
