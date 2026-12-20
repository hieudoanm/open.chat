//! Thin `chat` executable. Product behavior lives in the library crates so it
//! can be embedded, tested and reused independently of command-line parsing.

const USAGE: &str = "\
Open Chat — self-hosted team chat

Usage:
  chat              Start the HTTP server (API + static landing export)
  chat serve        Start the HTTP server
  chat --help       Show this message
  chat --version    Show the version

Environment:
  PORT               HTTP port (default 8080)
  CHAT_DB            SQLite database path (default chat.db)
  CHAT_STATIC_DIR    Static landing export directory (optional)";

#[tokio::main]
async fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.iter().any(|arg| arg == "--help" || arg == "-h") {
        println!("{USAGE}");
        return;
    }
    if args.iter().any(|arg| arg == "--version" || arg == "-V") {
        println!("chat {}", env!("CARGO_PKG_VERSION"));
        return;
    }
    match args.first().map(String::as_str) {
        None | Some("serve") if args.len() <= 1 => {
            tracing_subscriber::fmt()
                .with_env_filter(
                    tracing_subscriber::EnvFilter::try_from_default_env()
                        .unwrap_or_else(|_| "info".into()),
                )
                .init();
            let port: u16 = std::env::var("PORT")
                .ok()
                .and_then(|value| value.parse().ok())
                .unwrap_or(8080);
            let db_path = std::env::var("CHAT_DB").unwrap_or_else(|_| "chat.db".into());
            let static_dir = std::env::var("CHAT_STATIC_DIR")
                .ok()
                .map(std::path::PathBuf::from);
            chat_server::serve(&db_path, static_dir, port).await;
        }
        _ => {
            eprintln!("{USAGE}");
            std::process::exit(2);
        }
    }
}
