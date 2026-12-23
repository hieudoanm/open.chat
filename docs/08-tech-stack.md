# 08 — Tech Stack

## Runtime / framework

| Layer    | Choice                                               |
| -------- | ---------------------------------------------------- |
| Language | TypeScript 6.0.3 (strict)                            |
| UI       | React 19.3.1, Next.js 16.5.3 (App Router)            |
| Styling  | Tailwind CSS 4.3.5 + daisyUI 5.8.3                   |
| Icons    | react-icons 5.7.0 (Phosphor `pi` set)                |
| Fonts    | Inter via `next/font/google`                         |
| Native   | Tauri 2.12 (`packages/apps/desktop/tauri/src-tauri`) |

## Build / workspace

- pnpm 12.30.1 workspaces + Turborepo 2.11 (`turbo.json` task graph)
- Node `v26.15.1` (`.nvmrc` + `engines`)
- `output: 'export'` static export; `basePath`/`assetPrefix` `/open.chat` in
  production only; Turbopack CSS via `@tailwindcss/turbopack`

## Quality tooling

- ESLint 10 + `eslint-config-next` (core-web-vitals + typescript)
- Prettier 3.10 + `prettier-plugin-tailwindcss` (class sorting)
- Vitest 5.1 + jsdom + Testing Library; v8 coverage, 80% thresholds
- Playwright 1.66 — screenshot smoke only (`e2e/screenshots.mjs`)
- Husky 9 + lint-staged + commitlint (Conventional Commits)
- Renovate (`config:recommended`, pinned ranges)

## Key constraints

- No server runtime, API routes, or client-side fetching — the app must work
  from `file://`-equivalent static hosting.
- Seed timestamps are fixed constants (hydration safety).
- React Compiler-era lint rules apply: no impure calls (`Date.now()`,
  `Math.random()`) during render — derive from props/state instead.
