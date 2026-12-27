# crates/ — open.chat Rust workspace

The Rust workspace behind open.chat — the local-first chat server, storage layer
and client protocol.

Members of the root Cargo workspace. Clients (CLI, desktop, extensions, landing)
never reimplement shared logic — they consume these crates.

| Crate                         | Kind            | Purpose                                    |
| ----------------------------- | --------------- | ------------------------------------------ |
| [`chat`](chat/)               | binary (`chat`) | Open Chat self-hosted chat server          |
| [`chat-core`](chat-core/)     | library         | Open Chat shared domain models             |
| [`chat-server`](chat-server/) | library         | Open Chat HTTP API server                  |
| [`chat-store`](chat-store/)   | library         | Open Chat SQLite persistence and seed data |

## Commands

```bash
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings
cargo fmt --all -- --check
cargo run -p chat           # start the server
```
