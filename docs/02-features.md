# 02 — Features

## Workspace sidebar (`Sidebar.tsx`)

- Workspace badge ("OC") + workspace name + active conversation subtitle
- Conversation search input (presentational filter placeholder)
- **Channels** section: public channels with `#` icon, private channels with
  lock icon, active state highlight, "Add channel" affordance
- **Direct messages** section: DM entries with avatar + name
- Footer: current user card with avatar, handle, and presence dot

## Conversation header + message list (`MessageList.tsx`)

- Header: conversation title (`#name` or DM name) + topic line
- Messages grouped under day dividers (`Today` / `Yesterday` / date)
- Each message: colored-initials avatar, author name, localized time,
  `whitespace-pre-wrap` body
- Auto-scroll to bottom on conversation change or new message
- Empty-state copy for conversations without messages

## Composer (`Composer.tsx`)

- Auto-growing textarea (single row), emoji button (decorative)
- Enter sends; Shift+Enter newline; send button disabled for blank drafts
- Helper line documenting the keybindings

## Seed data (`src/data/workspace.ts`)

- `USERS` — 5 users including `ME_ID` ("You")
- `CHANNELS` — `general`, `random`, `engineering`, `design`, `leads-private`
- `DMS` — direct messages with Ana, Ben, Dev
- `SEED_MESSAGES` — 18 messages across conversations, timestamps anchored to
  a fixed base (`Date.UTC(2026, 11, 20, 12:00)`)
- Helpers: `userById`, `channelById`, `dmById`, `conversationTitle`

## Themes

`open-chat-light` (default) and `open-chat-dark` daisyUI themes in
`globals.css`; theme choice persists via `localStorage('open-chat-theme')`
through the inline init script in `layout.tsx`.
