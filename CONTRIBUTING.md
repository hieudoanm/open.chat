# Contributing to Open Chat

Thanks for contributing to Open Chat — a clean-room, open-source team chat app.

## Repository layout

- `packages/landing` — Next.js static-export application deployed to GitHub
  Pages; the entire product lives here.
- `packages/landing/src/data` — seed workspace (users, channels, DMs,
  messages).
- `packages/landing/src/components/chat` — sidebar, message list, composer,
  and avatar components.
- `packages/landing/src/lib` — domain types, time formatting, and the
  `useChat` state hook.
- `docs/` — product and engineering specification.
- `assets/` — canonical branding SVGs; `assets/svg-to-png.sh` and
  `assets/sync-assets.sh` regenerate PNG/ICO files and sync them into
  `packages/landing/public/`.
- `.github/` — community files, issue/PR templates, and CI/Pages automation.

## Ground rules

- Keep the product static and client-side; do not add accounts, servers,
  analytics, telemetry, or client-side network fetching.
- This is a **clean-room** implementation: never copy Slack code, copy,
  icons, or trade dress. All UI must be original.
- Keep domain logic in `src/lib`/`src/data`; components stay thin and
  presentational.
- Preserve the keyboard-first composer (Enter sends, Shift+Enter newline).
- Update the relevant numbered document in `docs/` when product behavior,
  architecture, or operations change.

## Development

```bash
pnpm install
pnpm dev
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

After a production build, validate the static export with:

```bash
pnpm --filter @open-chat/landing e2e:screenshots
```

Regenerate branding with:

```bash
./assets/svg-to-png.sh
./assets/sync-assets.sh
```

Git hooks (Husky + lint-staged + commitlint) enforce Conventional Commits and
Prettier formatting on commit.
