# chat

Thin `chat` executable — argument and environment parsing only. All product
behavior lives in `chat-server`/`chat-store`/`chat-core` so it can be embedded
and tested independently.

## Usage

```text
chat              Start the HTTP server (API + static landing export)
chat serve        Same as above
chat --help       Show usage
chat --version    Show version
```

Environment:

| Variable          | Default   | Purpose                              |
| ----------------- | --------- | ------------------------------------ |
| `PORT`            | `8080`    | HTTP port                            |
| `CHAT_DB`         | `chat.db` | SQLite database path                 |
| `CHAT_STATIC_DIR` | unset     | Directory with `index.html` to serve |
| `RUST_LOG`        | `info`    | `tracing-subscriber` env filter      |

## Commands

```bash
cargo run -p chat -- serve
cargo test -p chat
```
