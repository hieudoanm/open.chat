# 06 — API Specification

Open Chat exposes a small JSON API from `chat-server` (axum), plus internal
module surfaces on both sides. Errors use `{ "error": "..." }`.

## HTTP API (`chat-server`)

Base URL: `http://localhost:8080` by default (`PORT` overrides). JSON field
names are camelCase.

| Method | Path                               | Description                                                                                      |
| ------ | ---------------------------------- | ------------------------------------------------------------------------------------------------ |
| GET    | `/api/health`                      | `{ "ok": true }`                                                                                 |
| GET    | `/api/bootstrap`                   | `{ users, channels, dms }` seed aggregates                                                       |
| GET    | `/api/conversations/{id}/messages` | Messages ascending by `ts`; query `limit` (default 100, max 500), `before` (exclusive ts cursor) |
| POST   | `/api/conversations/{id}/messages` | Body `{ "authorId", "text" }` → `201` + `Message`                                                |

Conversation ids are channel ids (`c-*`) or DM ids (`dm-*`). Unknown
conversations → `404`; unknown author or empty text → `400`; server faults →
`500`.

Static hosting: when `CHAT_STATIC_DIR` points at a directory containing
`index.html`, all non-API routes fall through to `ServeDir`; otherwise
unknown routes return `404`.

## `crates/chat-core` types

Serde mirrors of the TypeScript contracts: `User`, `Channel`,
`DirectMessage`, `Message`, `NewMessage`, `Bootstrap`. Constants `ME_ID`,
`WORKSPACE_NAME`, `DEFAULT_CONVERSATION_ID`.

## `src/lib/types.ts`

Type-only module: `User`, `Channel`, `DirectMessage`, `Message`,
`ConversationKind`, `ConversationRef`.

## `src/data/workspace.ts`

| Export                    | Signature                                    | Notes                                  |
| ------------------------- | -------------------------------------------- | -------------------------------------- |
| `ME_ID`                   | `string`                                     | `'u-me'`                               |
| `WORKSPACE_NAME`          | `string`                                     | `'OpenChat HQ'`                        |
| `USERS`                   | `User[]`                                     | 5 entries                              |
| `CHANNELS`                | `Channel[]`                                  | 5 entries                              |
| `DMS`                     | `DirectMessage[]`                            | 3 entries                              |
| `SEED_MESSAGES`           | `Message[]`                                  | 18 entries, fixed `ts`                 |
| `DEFAULT_CONVERSATION_ID` | `string`                                     | `'c-general'`                          |
| `userById`                | `(id: string) => User`                       | falls back to `USERS[0]`               |
| `channelById`             | `(id: string) => Channel \| undefined`       |                                        |
| `dmById`                  | `(id: string) => DirectMessage \| undefined` |                                        |
| `conversationTitle`       | `(id: string) => string`                     | `#name`, `🔒 name`, DM name, or raw id |

## `src/lib/time.ts`

| Function         | Signature                              | Notes                                      |
| ---------------- | -------------------------------------- | ------------------------------------------ |
| `formatClock`    | `(ts: number) => string`               | locale `HH:MM` (may include AM/PM)         |
| `formatDayLabel` | `(ts: number, now?: number) => string` | `Today` / `Yesterday` / `Weekday, Month D` |

## `src/lib/useChat.ts`

`useChat(): ChatState` — React hook owning `activeId` and the per-conversation
message map. `sendMessage` trims input, ignores blanks, appends a message
authored by `ME_ID` with `Date.now()`, and keeps each conversation sorted by
`ts`. State is in-memory only.

## `src/lib/paths.ts`

`BASE` — `'/open.chat'` in production, `''` otherwise; used for metadata
asset URLs.
