# assets/

Canonical branding media for Open Chat.

## Layout

```text
assets/
├── branding/
│   ├── svg/           # canonical sources (logo, favicon, square, og)
│   └── png/           # generated output — never edit
├── svg-to-png.sh      # svg/* -> png/* via rsvg-convert
└── sync-assets.sh     # branding -> packages/landing/public/
```

## Regenerating

```bash
./assets/svg-to-png.sh   # requires rsvg-convert (brew install librsvg)
./assets/sync-assets.sh  # copies SVGs, renders og/logo PNGs and favicon.ico
```

`sync-assets.sh` uses ImageMagick (`magick`) when available to render the
multi-size favicon.

The mark is an original chat-bubble glyph — do not use Slack trade dress.
