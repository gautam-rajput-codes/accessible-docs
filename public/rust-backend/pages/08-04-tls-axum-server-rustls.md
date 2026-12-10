# TLS/HTTPS with axum-server and rustls

> **In this page:** Learn how to secure an Axum web backend in Rust using `axum-server` and `rustls` for pure-Rust, memory-safe TLS/HTTPS termination without external OpenSSL dependencies.

Production web applications require encrypted transport layer security (TLS/HTTPS). While many Rust applications rely on reverse proxies like Nginx or Caddy for TLS termination, you can also terminate TLS directly inside your Rust service using `axum-server` paired with `rustls`—a modern, memory-safe TLS library written entirely in Rust.

## Why `axum-server` and `rustls`?

- **Pure Rust Stack:** Eliminates reliance on system-level OpenSSL, simplifying cross-compilation, Docker container builds, and static linking.
- **Memory Safety:** `rustls` is designed to prevent buffer overflows, dangling pointers, and memory leaks common in C-based TLS libraries.
- **Native Axum Integration:** `axum-server` provides first-class support for `tokio` and HTTP/1.1 or HTTP/2 without needing complex Tower middleware layers for basic binding.

---

## 1. Cargo Dependencies

Add the necessary crates to your `Cargo.toml`. We use `axum-server` with the `tls-rustls` feature enabled, along with `rustls-pemfile` to parse PEM-encoded certificates and private keys.

```toml
[dependencies]
axum = "0.7"
axum-server = { version = "0.7", features = ["tls-rustls"] }
tokio = { version = "1.0", features = ["full"] }
rustls-pemfile = "2.1"
tower = "0.5"
```

---

## 2. Implementing TLS in `main.rs`

Below is a complete, idiomatic example of configuring an Axum server with TLS certificates loaded from disk.

```rust
use axum::{routing::get, Router};
use axum_server::tls_rustls::RustlsConfig;
use std::net::SocketAddr;

#[tokio::main]
async fn main() {
    // Build the Axum router
    let app = Router::new().route("/", get(|| async { "Hello, Secure Rust World!" }));

    // Configure TLS with certificate and private key paths
    let config = RustlsConfig::from_pem_file(
        "certs/cert.pem",
        "certs/key.pem",
    )
    .await
    .expect("Failed to load TLS configuration");

    let addr = SocketAddr::from(([0, 0, 0, 0], 443));
    println!("Starting HTTPS server on https://{}", addr);

    // Run the server using axum-server
    axum_server::bind_rustls(addr, config)
        .serve(app.into_make_service())
        .await
        .unwrap();
}
```

---

## 3. Common Pitfalls

1. **Incorrect File Permissions:** Ensure your private key (`key.pem`) has restricted read permissions (`chmod 600`) so unprivileged users cannot read it.
2. **PEM Chain Order:** When using intermediate certificates from authorities like Let's Encrypt, ensure `cert.pem` contains the full certificate chain ordered from leaf to root.
3. **Privileged Ports:** Binding to port `443` on Unix systems typically requires root privileges or explicit capability granting (e.g., `setcap cap_net_bind_service=+ep`). During local development, developers frequently bind to port `8443` instead.

---

## ## Open-Source References

- [`axum-server` Repository](https://github.com/hyperium/axum-server) — MIT License
- [`rustls` Official Documentation](https://github.com/rustls/rustls) — ISC / Apache-2.0 / MIT License
- [`axum` Framework](https://github.com/tokio-rs/axum) — MIT License
- [`tokio` Asynchronous Runtime](https://github.com/tokio-rs/tokio) — MIT License
