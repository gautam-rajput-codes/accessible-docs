# TLS/HTTPS with axum-server and rustls

> **In this page:** Learn how to configure native TLS/HTTPS in an Axum web service using `axum-server` and `rustls`, load X.509 certificates and private keys securely, and set up HTTP to HTTPS redirection.

---

In production environments, encrypting data in transit using Transport Layer Security (TLS) is a non-negotiable security requirement. While reverse proxies like Nginx, Caddy, or cloud load balancers often terminate TLS at the edge, terminating TLS directly within your Rust backend application is essential for zero-trust internal networks, service meshes, or standalone deployments.

In the Rust ecosystem, `axum-server` provides a robust HTTP server built specifically for Axum and Tower, offering first-class TLS support powered by `rustls`—a modern, memory-safe TLS library written entirely in Rust.

---

## 1. Core Ecosystem Crates & Dependencies

To serve HTTPS traffic with Axum, you will use:
- **`axum-server`**: An HTTP server implementation designed for Axum that natively supports TLS via `rustls` or OpenSSL.
- **`rustls`**: A modern, secure, and fast TLS library written in Rust, avoiding common memory safety vulnerabilities found in C-based implementations like OpenSSL.

Add the required dependencies to your `Cargo.toml`:

```toml
[dependencies]
axum = "0.7"
axum-server = { version = "0.6", features = ["tls-rustls"] }
tokio = { version = "1.0", features = ["full"] }
tracing = "0.1"
tracing-subscriber = { version = "0.3", features = ["env-filter"] }
```

---

## 2. Generating Development Certificates

For local development and testing, you need a self-signed X.509 certificate and private key (`cert.pem` and `key.pem`). You can generate these using standard command-line tools like `openssl`:

```bash
openssl req -x509 -newkey rsa:4096 -nodes \
  -keyout key.pem -out cert.pem \
  -days 365 -subj "/CN=localhost"
```

> [!WARNING]
> Never use self-signed certificates in production. For production deployments, obtain trusted certificates via [Let's Encrypt](https://letsencrypt.org/) using ACME clients like `certbot` or automated certificate management libraries.

---

## 3. Configuring `axum-server` with `rustls`

Once you have your certificate (`cert.pem`) and private key (`key.pem`) files, configure `axum-server` using `RustlsConfig`:

```rust
use axum::{routing::get, Router};
use axum_server::tls_rustls::RustlsConfig;
use std::net::SocketAddr;
use tracing::info;

#[tokio::main]
async fn main() {
    // Initialize subscriber for logging
    tracing_subscriber::fmt::init();

    // Build the Axum router
    let app = Router::new().route("/", get(handler));

    // Configure TLS certificates from PEM files
    let config = RustlsConfig::from_pem_file("cert.pem", "key.pem")
        .await
        .expect("Failed to load TLS certificates");

    let addr = SocketAddr::from(([127, 0, 0, 1], 8443));
    info!("Secure server listening on https://{}", addr);

    // Run the server with TLS enabled
    axum_server::bind_rustls(addr, config)
        .serve(app.into_make_service())
        .await
        .unwrap();
}

async fn handler() -> &'static str {
    "Hello, secure world over HTTPS!"
}
```

---

## 4. HTTP to HTTPS Redirection

Clients frequently access your server via `http://` instead of `https://`. To ensure a seamless user experience, production applications often run a secondary listener on port 80 that redirects all HTTP traffic to port 443 (HTTPS).

```rust
use axum::{
    response::Redirect,
    routing::get,
    Router,
};
use std::net::SocketAddr;

fn spawn_http_redirection(http_addr: SocketAddr, https_port: u16) {
    tokio::spawn(async move {
        let app = Router::new().fallback(move |uri: axum::http::Uri| async move {
            let path_and_query = uri.path_and_query().map(|pq| pq.as_str()).unwrap_or("/");
            let https_uri = format!("https://localhost:{}{}", https_port, path_and_query);
            Redirect::permanent(&https_uri)
        });

        let listener = tokio::net::TcpListener::bind(&http_addr).await.unwrap();
        axum::serve(listener, app).await.unwrap();
    });
}
```

---

## 5. Common Pitfalls

1. **Incorrect File Paths for Certificates**: `RustlsConfig::from_pem_file` performs file I/O at startup. Ensure working directories are correctly configured when running via Docker or systemd services.
2. **Missing Intermediates**: In production, failing to include intermediate certificate authorities in `cert.pem` will cause validation errors in client browsers and HTTP clients.
3. **Hardcoding Ports**: Hardcoding privileged ports (< 1024, such as 443) requires root privileges. It is standard practice in containerized environments to bind to unprivileged ports (e.g., 8443) behind a container port mapper or load balancer.

---

## Open-Source References

- [tokio-rs/axum Repository](https://github.com/tokio-rs/axum) (MIT License)
- [axum-server Repository](https://github.com/axum-server/axum-server) (MIT License)
- [rustls/rustls Repository](https://github.com/rustls/rustls) (Apache-2.0 / ISC / MIT)
