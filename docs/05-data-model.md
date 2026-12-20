# 05 — Data Model

All domain types live in `packages/landing/src/lib/types.ts`.

## Types

```ts
interface User {
  id: string; // 'u-me' | 'u-ana' | ...
  name: string; // display name
  handle: string; // '@handle'
  color: string; // avatar background (hex)
}

interface Channel {
  id: string; // 'c-*'
  name: string; // channel slug, no '#'
  topic: string;
  isPrivate: boolean;
}

interface DirectMessage {
  id: string; // 'dm-*'
  userId: string;
}

interface Message {
  id: string;
  conversationId: string; // channel id or dm id
  authorId: string; // user id
  text: string;
  ts: number; // epoch ms
}
```

## Seed data (`src/data/workspace.ts`)

| Export                    | Contents                                                                           |
| ------------------------- | ---------------------------------------------------------------------------------- |
| `ME_ID`                   | `'u-me'` — the current user                                                        |
| `WORKSPACE_NAME`          | `'OpenChat HQ'`                                                                    |
| `USERS`                   | 5 users (You, Ana Souza, Ben Okafor, Chi Nguyen, Dev Patel)                        |
| `CHANNELS`                | 5 channels: general, random, engineering, design, leads-private                    |
| `DMS`                     | 3 DMs keyed by peer user id                                                        |
| `SEED_MESSAGES`           | 18 messages; `ts` anchored to `BASE_TS = Date.UTC(2026,11,20,12:00)` minus offsets |
| `DEFAULT_CONVERSATION_ID` | `'c-general'`                                                                      |

### Invariants (enforced by tests)

- All ids unique across users/channels/DMs
- Every message's `conversationId` resolves to a channel or DM
- Every message's `authorId` resolves to a user
- `DEFAULT_CONVERSATION_ID` is an existing channel

## Runtime state (`useChat`)

```ts
interface ChatState {
  users;
  channels;
  dms;
  meId; // static seed data
  activeId: string; // current conversation
  messages: Record<string, Message[]>; // per-conversation, ts-sorted
  setActive(id): void;
  sendMessage(conversationId, text): void;
}
```

Messages are held in memory only — a page reload restores the seed state.
