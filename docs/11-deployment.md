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

The landing site is a rolling deploy on every `master` push. Native application
releases are built by `.github/workflows/ci-release.yaml`, either manually with
**Run workflow** or by pushing a tag named `app-v<version>`. The tag must match
`packages/apps/desktop/tauri/src-tauri/tauri.conf.json`; for version `0.1.0` the tag is
`app-v0.1.0`.

The release workflow builds:

- macOS Apple Silicon and Intel bundles
- Linux x64 bundles
- Windows x64 installers
- Android universal APK and AAB artifacts
- an iOS device IPA

All bundles are uploaded both as workflow artifacts and to the GitHub release
named `OpenChat v<version>`.

## Desktop and mobile applications

The product frontend also has a Tauri shell in `packages/apps/desktop/tauri/src-tauri`. Local
desktop development uses:

```bash
pnpm dev:desktop
```

A native desktop bundle is produced locally with:

```bash
pnpm build:desktop
```

The command runs the static Next.js export first, then compiles and bundles
under `packages/apps/desktop/tauri/src-tauri/target/release`.

The generated mobile projects are committed at `src-tauri/gen/apple` (Xcode
project + Podfile) and `src-tauri/gen/android` (Gradle project). Building them
locally requires the platform toolchains: Xcode and the `aarch64-apple-ios`
Rust target for iOS, plus the Android SDK, Android platform `android-37.0`,
build-tools `37.0.0`, NDK r29 and the four Android Rust targets for Android.

## Native signing secrets

The workflow is intentionally usable before signing credentials are configured.
Without secrets it still verifies every platform, but macOS uses ad-hoc signing,
Windows installers are unsigned, Android APKs/AABs are unsigned, and the iOS
IPA is unsigned. Linux packages do not use an equivalent platform signing
scheme. Unsigned mobile packages are not directly installable on consumer
devices; they primarily prove the build and can be resigned later.

For production-signable mobile artifacts and trusted desktop installers,
configure these repository secrets:

- macOS signing: `APPLE_CERTIFICATE` (base64 `.p12`) and
  `APPLE_CERTIFICATE_PASSWORD`
- Optional macOS notarization: `APPLE_ID`, `APPLE_PASSWORD` (app-specific
  password) and `APPLE_TEAM_ID` — set all three or none
- Android signing: `ANDROID_KEY_BASE64` (base64 keystore), `ANDROID_KEY_ALIAS`
  and `ANDROID_KEY_PASSWORD` — set all three or none
- Preferred iOS automatic signing: `APPLE_API_ISSUER`, `APPLE_API_KEY_ID`,
  `APPLE_API_PRIVATE_KEY` (the raw multiline `.p8` contents) and
  `APPLE_DEVELOPMENT_TEAM` — set all four or none
- Alternative iOS manual signing: `IOS_CERTIFICATE` (base64 `.p12`),
  `IOS_CERTIFICATE_PASSWORD` and `IOS_MOBILE_PROVISION` (base64 provisioning
  profile) — set all three or none, and do not combine them with the automatic
  iOS secrets

Windows code signing is not configured yet. macOS notarization currently uses
the Apple ID flow; App Store Connect API notarization for macOS can be added
later if needed.

## Self-hosted container

The root `Dockerfile` builds a single self-contained image: the Rust `chat`
binary (API + WebSocket signaling + static file fallback) plus the
`packages/apps/desktop/tauri` static export. Multi-stage build — `rust:1-bookworm` compiles
`chat --release`, `node:26-bookworm-slim` produces `packages/apps/desktop/tauri/out`, and a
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
