//! Thin `chat` executable. Product behavior lives in the library crates so it
//! can be embedded, tested and reused independently of command-line parsing.

mod figlet;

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

use std::path::PathBuf;

struct ServeConfig {
    port: u16,
    db_path: String,
    static_dir: Option<PathBuf>,
}

fn serve_config(env: impl Fn(&str) -> Option<String>) -> ServeConfig {
    ServeConfig {
        port: env("PORT")
            .and_then(|value| value.parse().ok())
            .unwrap_or(8080),
        db_path: env("CHAT_DB").unwrap_or_else(|| "chat.db".into()),
        static_dir: env("CHAT_STATIC_DIR").map(PathBuf::from),
    }
}

#[tokio::main]
async fn main() {
    eprintln!("{}", figlet::self_banner());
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
            let config = serve_config(|key| std::env::var(key).ok());
            chat_server::serve(&config.db_path, config.static_dir, config.port).await;
        }
        _ => {
            eprintln!("{USAGE}");
            std::process::exit(2);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn env<'a>(pairs: &'a [(&'a str, &'a str)]) -> impl Fn(&str) -> Option<String> + 'a {
        move |key| {
            pairs
                .iter()
                .find(|(name, _)| *name == key)
                .map(|(_, value)| (*value).to_string())
        }
    }

    #[test]
    fn serve_config_defaults() {
        let config = serve_config(env(&[]));
        assert_eq!(config.port, 8080);
        assert_eq!(config.db_path, "chat.db");
        assert!(config.static_dir.is_none());
    }

    #[test]
    fn serve_config_reads_environment() {
        let config = serve_config(env(&[
            ("PORT", "9090"),
            ("CHAT_DB", "/tmp/chat.db"),
            ("CHAT_STATIC_DIR", "/tmp/out"),
        ]));
        assert_eq!(config.port, 9090);
        assert_eq!(config.db_path, "/tmp/chat.db");
        assert_eq!(config.static_dir, Some(PathBuf::from("/tmp/out")));
    }

    #[test]
    fn serve_config_ignores_invalid_port() {
        let config = serve_config(env(&[("PORT", "not-a-port")]));
        assert_eq!(config.port, 8080);
    }
}
