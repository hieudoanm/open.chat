# 03 — User Stories

## US-1 — Browse channels

As a team member, I want to see all channels and DMs in a sidebar so I can
pick a conversation at a glance.

_Acceptance:_ sidebar lists every seeded channel (lock icon on private) and
DM with avatar; clicking one switches the main pane.

## US-2 — Read history

As a team member, I want messages grouped by day with authors and times so I
can follow the conversation.

_Acceptance:_ the active conversation shows day dividers, avatar + name +
time per message, and scrolls to the newest message.

## US-3 — Send a message

As a team member, I want to type a message and send it with Enter so I can
reply without reaching for the mouse.

_Acceptance:_ Enter appends my message (as "You") to the active
conversation and clears the draft; Shift+Enter keeps the draft multiline;
blank drafts are ignored.

## US-4 — Switch conversation context

As a team member, I want the header to show the channel name and topic so I
always know where I am.

_Acceptance:_ header shows `#name`/DM name plus topic; private channels are
visually marked in the sidebar.

## US-5 — Personalize appearance

As a user, I want a dark theme option persisted across reloads.

_Acceptance:_ `data-theme` switches between `open-chat-light` and
`open-chat-dark`; choice is stored in `localStorage` (init script in
`layout.tsx`).
