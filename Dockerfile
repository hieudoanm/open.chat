# syntax=docker/dockerfile:1

# ---- Rust API/build binary ----
FROM rust:1-bookworm AS backend
WORKDIR /src
COPY Cargo.toml Cargo.lock ./
COPY crates ./crates
RUN cargo build --release -p chat --locked

# ---- Static Next.js export (product frontend) ----
FROM node:26.15.1-bookworm-slim AS frontend
RUN corepack enable
WORKDIR /src
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY packages/apps/desktop/tauri/package.json packages/apps/desktop/tauri/package.json
COPY packages/landing/package.json packages/landing/package.json
RUN pnpm install --frozen-lockfile --filter @open-chat/app...
COPY packages/apps/desktop/tauri ./packages/apps/desktop/tauri
RUN pnpm --filter @open-chat/app build

# ---- Self-contained runtime ----
FROM debian:bookworm-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system --gid 10001 openchat \
    && useradd --system --uid 10001 --gid openchat --home-dir /data \
        --shell /usr/sbin/nologin openchat \
    && mkdir -p /data /opt/open-chat/web \
    && chown openchat:openchat /data

COPY --from=backend /src/target/release/chat /usr/local/bin/chat
COPY --from=frontend /src/packages/apps/desktop/tauri/out /opt/open-chat/web

ENV PORT=8080 \
    CHAT_DB=/data/chat.db \
    CHAT_STATIC_DIR=/opt/open-chat/web
VOLUME ["/data"]
EXPOSE 8080

USER openchat
CMD ["chat", "serve"]
