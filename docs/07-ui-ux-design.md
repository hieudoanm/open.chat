# 07 — UI/UX Design

## Routes

| Route                         | Content                                 |
| ----------------------------- | --------------------------------------- |
| `/`                           | The chat workspace (`ChatApp`)          |
| —                             | `error.tsx`, `not-found.tsx` boundaries |
| `/sitemap.xml`, `/robots.txt` | metadata routes                         |

Single-page app: conversation switching is in-component state, not routing.

## Layout

```text
┌────────────┬──────────────────────────────────┐
│ Sidebar    │ Header (#channel · topic)        │
│  w-64      ├──────────────────────────────────┤
│  channels  │                                  │
│  DMs       │   MessageList (scroll area)      │
│            │                                  │
│  user card ├──────────────────────────────────┤
│            │ Composer (textarea + send)       │
└────────────┴──────────────────────────────────┘
```

`h-dvh` flex layout; sidebar `bg-base-200` with right border; main column
flexes.

## Components

- **`Avatar`** — colored circle with initials; `sm` (sidebar) / `md` (messages)
- **`Sidebar`** — workspace header, search field, Channels nav, DMs nav,
  current-user footer
- **`MessageList`** — day dividers (`daisyUI divider`), message rows,
  auto-scroll via ref
- **`Composer`** — bordered input row, emoji affordance, circular primary
  send button, keybinding hint
- **`ChatApp`** — client component composing the three panes via `useChat`

## Visual system

- daisyUI themes `open-chat-light` (default) / `open-chat-dark` defined in
  `globals.css` with `@plugin 'daisyui/theme'` blocks
- Inter (next/font) for all text
- Palette: indigo/violet primary (`#4f46e5` family), cyan secondary accents;
  brand assets in `assets/branding/` use the same hues
- Status: `status-success` dot for online presence

## Accessibility

- Semantic `nav`/`aside`/`main`/`header`/`form` elements
- `aria-label` on icon-only buttons (emoji, send) and the composer textarea
- `aria-current` on the active sidebar conversation
- Keyboard: sidebar buttons are native `<button>`s; composer Enter/Shift+Enter
