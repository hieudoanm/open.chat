# 12 — Operations

## Commands

```bash
pnpm install                 # workspace install (also installs husky hooks)
pnpm dev                     # turbo dev — Next.js on :3000
pnpm build                   # turbo build — static export to packages/landing/out
pnpm typecheck               # tsc --noEmit
pnpm lint                    # eslint
pnpm test                    # vitest + coverage (80% thresholds)
pnpm format                  # prettier --write
pnpm --filter @open-chat/landing e2e:screenshots   # Playwright smoke shot

./assets/svg-to-png.sh       # branding SVG -> PNG
./assets/sync-assets.sh      # branding -> packages/landing/public/
```

## Local checks before pushing

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

## Troubleshooting

| Symptom                                 | Cause / fix                                                             |
| --------------------------------------- | ----------------------------------------------------------------------- |
| `Cannot find module '@/…'`              | `@/*` maps to `packages/landing/src/*` — check path                     |
| Hydration mismatch on timestamps        | Seed `ts` must stay fixed constants, not `Date.now()`                   |
| `react-hooks/purity` lint error         | No `Date.now()`/`Math.random()` during render — derive from props/state |
| Coverage threshold failure              | Add tests or adjust `vitest.config.mts` thresholds deliberately         |
| `export const dynamic` error on sitemap | Keep `export const dynamic = 'force-static'` in `sitemap.ts`            |
| Stale `public/` assets                  | Re-run `assets/sync-assets.sh` after editing SVGs                       |
| `pnpm test` DOM leakage between tests   | Ensure `afterEach(cleanup)` in RTL test files                           |

## Conventions

- Conventional Commits enforced by commitlint; husky runs lint-staged
  (prettier) + commit-msg checks.
- Renovate manages deps (`renovate.json`, pinned ranges).
- Keep files small and functions focused; components presentational.
- Update `docs/` when behavior, architecture, or operations change.
