# 11 — Deployment

## Pipeline

`.github/workflows/ci.yaml` on `push`/`pull_request` to `master`:

1. Checkout → pnpm 12.30.1 → Node from `.nvmrc` (26.15.1) →
   `pnpm install --frozen-lockfile`
2. `packages/landing`: `typecheck` → `lint` → `test` (coverage) → `build`
3. On `master` push only: `actions/upload-pages-artifact` of
   `packages/landing/out` → `actions/deploy-pages`

## Output

`next build` with `output: 'export'` produces `packages/landing/out/` —
fully static HTML/CSS/JS. Production `basePath`/`assetPrefix` are
`/open.chat`, so the site serves at
`https://hieudoanm.github.io/open.chat/`.

## Prerequisites (one-time, repo settings)

- GitHub Pages source: **GitHub Actions** (Settings → Pages)
- Workflow permissions already declared (`pages: write`, `id-token: write`)
  on the deploy job

## Release model

Rolling deploy on every `master` push — no version tags, no release assets.
The site is the product; there is nothing else to publish.
