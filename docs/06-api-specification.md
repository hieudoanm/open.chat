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
| GET    | `/api/conversations/{id}/call`     | Active call snapshot or `null`                                                                   |
| GET    | `/api/ws?userId={id}`              | WebSocket upgrade — signaling channel                                                            |

Conversation ids are channel ids (`c-*`) or DM ids (`dm-*`). Unknown
conversations → `404`; unknown author or empty text → `400`; server faults →
`500`. Unknown `userId` on the WebSocket upgrade → `400`.

## WebSocket signaling (`/api/ws`)

JSON text frames discriminated by `type` (camelCase fields). Call media is
WebRTC peer-to-peer; this channel carries only lifecycle events and SDP/ICE
signaling. One active call per conversation; call state is in-memory and
ends when the last participant leaves or disconnects.

Client → server (`ClientMessage`):

| `type`      | Fields                                                              | Effect                                                                     |
| ----------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `join`      | `conversationId`                                                    | Subscribe to a conversation's events                                       |
| `leave`     | `conversationId`                                                    | Unsubscribe                                                                |
| `callStart` | `conversationId`                                                    | Start a call (error if one is active)                                      |
| `callJoin`  | `callId`                                                            | Join a call                                                                |
| `callLeave` | `callId`                                                            | Leave a call                                                               |
| `signal`    | `callId`, `kind` (`offer`/`answer`/`ice`), `payload`, optional `to` | Route a WebRTC signal; `to` omitted = mesh broadcast to other participants |

Server → client (`ServerMessage`):

| `type`        | Fields                                             | Meaning                                    |
| ------------- | -------------------------------------------------- | ------------------------------------------ |
| `error`       | `message`                                          | Protocol/state error                       |
| `joined`      | `conversationId`                                   | Subscription confirmed                     |
| `callStarted` | `callId`, `conversationId`, `by`                   | Call started (to conversation subscribers) |
| `callJoined`  | `callId`, `userId`, `participants`                 | Participant joined (full roster)           |
| `callLeft`    | `callId`, `userId`                                 | Participant left                           |
| `callEnded`   | `callId`                                           | Last participant left                      |
| `signal`      | `callId`, `from`, `kind`, `payload`, optional `to` | Forwarded WebRTC signal                    |

Lifecycle events fan out to call participants (all their tabs) **and**
conversation subscribers, deduplicated per connection. Disconnecting a
socket implicitly leaves every call the user was in.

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
