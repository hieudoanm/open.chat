//! CLI integration tests: spawn the real `chat` binary and exercise its
//! argument handling and server bootstrap.

use std::io::{Read, Write};
use std::net::TcpStream;
use std::process::{Child, Command, Output, Stdio};
use std::time::{Duration, Instant};

fn chat(args: &[&str]) -> Output {
    Command::new(env!("CARGO_BIN_EXE_chat"))
        .args(args)
        .output()
        .expect("failed to spawn chat")
}

fn stdout(output: &Output) -> String {
    String::from_utf8_lossy(&output.stdout).into_owned()
}

fn stderr(output: &Output) -> String {
    String::from_utf8_lossy(&output.stderr).into_owned()
}

#[test]
fn help_prints_usage() {
    for flag in ["--help", "-h"] {
        let output = chat(&[flag]);
        assert!(output.status.success());
        assert!(stdout(&output).contains("Open Chat"));
        assert!(stdout(&output).contains("chat serve"));
    }
}

#[test]
fn version_prints_version() {
    for flag in ["--version", "-V"] {
        let output = chat(&[flag]);
        assert!(output.status.success());
        assert_eq!(
            stdout(&output).trim(),
            format!("chat {}", env!("CARGO_PKG_VERSION"))
        );
    }
}

#[test]
fn bare_invocation_shows_usage_and_exits_2() {
    let output = chat(&["bogus-command"]);
    assert_eq!(output.status.code(), Some(2));
    assert!(stderr(&output).contains("Open Chat"));
}

#[test]
fn extra_args_after_serve_show_usage() {
    let output = chat(&["serve", "extra"]);
    assert_eq!(output.status.code(), Some(2));
}

/// Minimal HTTP/1.0 GET — enough to smoke-test the server without a client
/// dependency.
fn http_get(port: u16, path: &str) -> String {
    let mut stream = TcpStream::connect(("127.0.0.1", port)).expect("connect");
    stream
        .write_all(
            format!("GET {path} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n")
                .as_bytes(),
        )
        .unwrap();
    let mut response = String::new();
    stream.read_to_string(&mut response).unwrap();
    response
}

fn free_port() -> u16 {
    std::net::TcpListener::bind("127.0.0.1:0")
        .unwrap()
        .local_addr()
        .unwrap()
        .port()
}

struct ServerGuard(Child);

impl Drop for ServerGuard {
    fn drop(&mut self) {
        let _ = self.0.kill();
        let _ = self.0.wait();
    }
}

#[test]
fn serve_starts_and_answers_health() {
    let port = free_port();
    let dir = tempfile::tempdir().unwrap();
    let db = dir.path().join("test.db");

    let child = Command::new(env!("CARGO_BIN_EXE_chat"))
        .arg("serve")
        .env("PORT", port.to_string())
        .env("CHAT_DB", &db)
        .env("RUST_LOG", "error")
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .expect("spawn chat serve");
    let _guard = ServerGuard(child);

    // Wait for the listener to accept connections.
    let deadline = Instant::now() + Duration::from_secs(15);
    loop {
        if TcpStream::connect(("127.0.0.1", port)).is_ok() {
            break;
        }
        assert!(Instant::now() < deadline, "server did not start");
        std::thread::sleep(Duration::from_millis(100));
    }

    let response = http_get(port, "/api/health");
    assert!(response.starts_with("HTTP/1.1 200"), "{response}");
    assert!(response.contains(r#"{"ok":true}"#), "{response}");

    // The database file was created and seeded.
    assert!(db.exists());
}

#[test]
fn serve_honours_port_env_only() {
    // `chat` with no args also serves (same code path as `serve`).
    let port = free_port();
    let dir = tempfile::tempdir().unwrap();
    let child = Command::new(env!("CARGO_BIN_EXE_chat"))
        .env("PORT", port.to_string())
        .env("CHAT_DB", dir.path().join("bare.db"))
        .env("RUST_LOG", "error")
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .expect("spawn chat");
    let _guard = ServerGuard(child);

    let deadline = Instant::now() + Duration::from_secs(15);
    loop {
        if TcpStream::connect(("127.0.0.1", port)).is_ok() {
            break;
        }
        assert!(Instant::now() < deadline, "server did not start");
        std::thread::sleep(Duration::from_millis(100));
    }
    let response = http_get(port, "/api/bootstrap");
    assert!(response.contains("c-general"), "{response}");
}

#[test]
fn serve_with_static_dir_serves_the_export() {
    let port = free_port();
    let dir = tempfile::tempdir().unwrap();
    let web = dir.path().join("web");
    std::fs::create_dir_all(&web).unwrap();
    std::fs::write(web.join("index.html"), "<h1>static chat</h1>").unwrap();

    let child = Command::new(env!("CARGO_BIN_EXE_chat"))
        .arg("serve")
        .env("PORT", port.to_string())
        .env("CHAT_DB", dir.path().join("static.db"))
        .env("CHAT_STATIC_DIR", &web)
        .env("RUST_LOG", "error")
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .expect("spawn chat serve");
    let _guard = ServerGuard(child);

    let deadline = Instant::now() + Duration::from_secs(15);
    loop {
        if TcpStream::connect(("127.0.0.1", port)).is_ok() {
            break;
        }
        assert!(Instant::now() < deadline, "server did not start");
        std::thread::sleep(Duration::from_millis(100));
    }

    // API still works and the static export answers non-API routes.
    assert!(http_get(port, "/api/health").contains(r#"{"ok":true}"#));
    let page = http_get(port, "/");
    assert!(page.contains("<h1>static chat</h1>"), "{page}");
}

#[test]
fn serve_defaults_to_port_8080_when_port_unset() {
    // Skip when something already occupies the default port.
    if TcpStream::connect(("127.0.0.1", 8080)).is_ok() {
        return;
    }
    let dir = tempfile::tempdir().unwrap();
    let child = Command::new(env!("CARGO_BIN_EXE_chat"))
        .arg("serve")
        .env("CHAT_DB", dir.path().join("default-port.db"))
        .env("RUST_LOG", "error")
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .expect("spawn chat serve");
    let _guard = ServerGuard(child);

    let deadline = Instant::now() + Duration::from_secs(15);
    loop {
        if TcpStream::connect(("127.0.0.1", 8080)).is_ok() {
            break;
        }
        assert!(Instant::now() < deadline, "server did not start");
        std::thread::sleep(Duration::from_millis(100));
    }
    assert!(http_get(8080, "/api/health").contains(r#"{"ok":true}"#));
}
