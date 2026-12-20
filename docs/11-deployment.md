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
The GitHub Pages site is currently the only published artifact.

## Desktop application

The product frontend also has a Tauri desktop shell in
`packages/app/src-tauri`. Local development uses:

```bash
pnpm dev:desktop
```

A native bundle is produced locally with:

```bash
pnpm build:desktop
```

The command runs the static Next.js export first, then compiles and bundles
under `packages/app/src-tauri/target/release`. Desktop release automation is
not yet part of CI.

Mobile targets are scaffolded via `pnpm --filter @open-chat/app tauri ios
init` and `tauri android init`, which generate `src-tauri/gen/apple`
(Xcode project + Podfile) and `src-tauri/gen/android` (Gradle project).
Building them requires the platform toolchains: Xcode + a signing team for
iOS (`APPLE_DEVELOPMENT_TEAM` or `bundle.iOS.developmentTeam`), and the
Android SDK with NDK 29.0.13846066 + platform android-36 for Android.

## Self-hosted container

The root `Dockerfile` builds a single self-contained image: the Rust `chat`
binary (API + WebSocket signaling + static file fallback) plus the
`packages/app` static export. Multi-stage build — `rust:1-bookworm` compiles
`chat --release`, `node:26-bookworm-slim` produces `packages/app/out`, and a
`debian:bookworm-slim` runtime runs as the non-root `openchat` user (uid/gid
10001).

```bash
docker build -t open-chat:local .
docker run -p 8080:8080 -v open-chat-data:/data open-chat:local
```

`docker-compose.yml` wraps the same image with a named volume and
`restart: unless-stopped`:

```bash
docker compose up -d --build
```

The server listens on `:8080` and serves the API, `/api/ws` signaling, and the
product frontend from `CHAT_STATIC_DIR=/opt/open-chat/web`. Workspace data
lives in SQLite at `CHAT_DB=/data/chat.db` on the mounted volume — back up the
volume to preserve messages.

## Kubernetes

`deploy/k8s/` contains a kustomize manifest set: `pvc.yaml` (1 GiB SQLite
volume), `deployment.yaml` (single replica — SQLite is single-writer),
`service.yaml` (ClusterIP 80 → 8080), and `kustomization.yaml`.

```bash
# Build and push the image to your registry first, then point the
# deployment image at it (default: open-chat:local).
kubectl apply -k deploy/k8s
kubectl -n default port-forward svc/open-chat 8080:80
```

The deployment includes `/api/health` readiness/liveness probes and resource
requests/limits. For production ingress, front the Service with your cluster's
Ingress controller or a load balancer; TLS termination is left to that layer.
