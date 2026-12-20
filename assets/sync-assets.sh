#!/usr/bin/env bash
# Sync canonical branding into packages/landing/public/.
#
#   branding/svg/logo.svg    -> public/logo.svg + public/logo.png (512)
#   branding/svg/favicon.svg -> public/favicon.svg + public/favicon.ico
#   branding/svg/og.svg      -> public/og.svg + public/og.png (1200x630)
#
# Requires rsvg-convert (librsvg); ImageMagick (magick) for favicon.ico.

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BRANDING_SVG="$REPO_ROOT/assets/branding/svg"
PUBLIC_DIR="$REPO_ROOT/packages/landing/public"

if [ ! -d "$PUBLIC_DIR" ]; then
  echo "no packages/landing/public — nothing to sync"
  exit 0
fi

command -v rsvg-convert >/dev/null 2>&1 || {
  echo "rsvg-convert is required but not installed" >&2
  echo "  macOS:  brew install librsvg" >&2
  exit 1
}

mkdir -p "$PUBLIC_DIR"

if [ -f "$BRANDING_SVG/logo.svg" ]; then
  cp "$BRANDING_SVG/logo.svg" "$PUBLIC_DIR/logo.svg"
  rsvg-convert -w 512 -h 512 -o "$PUBLIC_DIR/logo.png" "$BRANDING_SVG/logo.svg"
  echo "synced logo.svg + logo.png"
fi

if [ -f "$BRANDING_SVG/favicon.svg" ]; then
  cp "$BRANDING_SVG/favicon.svg" "$PUBLIC_DIR/favicon.svg"
  echo "synced favicon.svg"
fi

if [ -f "$BRANDING_SVG/og.svg" ]; then
  cp "$BRANDING_SVG/og.svg" "$PUBLIC_DIR/og.svg"
  rsvg-convert -w 1200 -h 630 -o "$PUBLIC_DIR/og.png" "$BRANDING_SVG/og.svg"
  echo "synced og.svg + og.png"
fi

if command -v magick >/dev/null 2>&1 && [ -f "$BRANDING_SVG/favicon.svg" ]; then
  tmp="$(mktemp "${TMPDIR:-/tmp}/open-chat-favicon.XXXXXX.png")"
  trap 'rm -f "$tmp"' EXIT
  rsvg-convert -w 512 -h 512 -o "$tmp" "$BRANDING_SVG/favicon.svg"
  magick "$tmp" -define icon:auto-resize=16,32,48,64,256 "$PUBLIC_DIR/favicon.ico"
  echo "rendered favicon.ico (16/32/48/64/256)"
elif [ -f "$BRANDING_SVG/favicon.svg" ]; then
  echo "note: 'magick' not found — favicon.ico left unchanged" >&2
fi
