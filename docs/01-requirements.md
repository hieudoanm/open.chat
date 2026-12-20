# 01 — Requirements

## Functional requirements

- **FR-1** Display a workspace sidebar listing channels and direct messages.
- **FR-2** Switch the active conversation by clicking sidebar entries.
- **FR-3** Render messages grouped by day with author avatar, name, and
  timestamp.
- **FR-4** Send a message from the composer; it appears at the bottom of the
  active conversation.
- **FR-5** Enter submits; Shift+Enter inserts a newline; empty/whitespace
  drafts are not sent.
- **FR-6** Auto-scroll the message list to the newest message on
  conversation switch or new message.
- **FR-7** Show channel topic in the conversation header; mark private
  channels.
- **FR-8** Support light and dark themes via daisyUI `data-theme`.
- **FR-9** Provide error and not-found routes.

## Non-functional requirements

- **NFR-1** `packages/landing` is a static export only — no API routes or
  server runtime inside the Next.js app. All HTTP lives in `crates/`; the
  frontend must work without the backend.
- **NFR-2** Deterministic seed data: fixed timestamps so SSR and client
  renders agree (no hydration mismatch).
- **NFR-3** Keyboard accessible: all actions reachable by keyboard with
  visible focus states.
- **NFR-4** Responsive down to mobile widths; no horizontal overflow.
- **NFR-5** Clean-room originality: no Slack code, copy, icons, or trade
  dress anywhere in the repo.
- **NFR-6** Reproducible builds: `pnpm install --frozen-lockfile` then
  `pnpm build` produces `out/` with no network data dependencies.
