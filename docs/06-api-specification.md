# 06 — API Specification

Open Chat has no server API. Its contracts are the internal module surfaces.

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
