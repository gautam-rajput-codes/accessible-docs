# CORS, Compression, and Body Limits (tower-http)

> **In this page:** Learn how to secure and optimize your Axum and Tower backend services using `tower-http` middleware layers for Cross-Origin Resource Sharing (CORS), response compression (gzip/brotli), and request body size limiting.

---

## Overview of `tower-http`

The [`tower-http`](https://github.com/tower-rs/tower-http) crate provides HTTP-focused middleware and utility types built on top of the [`tower`](https://github.com/tower-rs/tower) ecosystem. When building web applications with [`axum`](https://github.com/tokio-rs/axum), `tower-http` layers are easily attached using `.layer()`, protecting endpoints, improving performance, and hardening security.

---

## 1. Cross-Origin Resource Sharing (CORS)

Modern web browsers enforce the Same-Origin Policy, restricting web applications from making requests to a different domain unless explicitly allowed. The `CorsLayer` configures HTTP headers like `Access-Control-Allow-Origin` to securely share resources.

### Cargo Dependencies

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
tower-http = { version = "0.5", features = ["cors"] }
http = "1.0"
```

### Example: Configuring CORS in Axum

```rust
use axum::{routing::get, Router};
use tower_http::cors::CorsLayer;
use http::Method;

#[tokio::main]
async fn main() {
    // Configure permissive or restricted CORS
    let cors = CorsLayer::new()
        .allow_origin("https://example.com".parse::<http::HeaderValue>().unwrap())
        .allow_methods([Method::GET, Method::POST])
        .allow_headers(tower_http::cors::Any);

    let app = Router::new()
        .route("/api/data", get(|| async { "Hello, CORS!" }))
        .layer(cors);

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
```

---

## 2. Response Compression

Transferring large JSON payloads over the network increases latency. `CompressionLayer` automatically compresses responses using algorithms like gzip, deflate, or brotli when the client sends an appropriate `Accept-Encoding` header.

### Cargo Dependencies

```toml
[dependencies]
tower-http = { version = "0.5", features = ["compression-full"] }
```

### Example: Adding Compression

```rust
use axum::{routing::get, Router};
use tower_http::compression::CompressionLayer;

#[tokio::main]
async fn main() {
    let app = Router::new()
        .route("/large-json", get(|| async { "{ \"data\": [1, 2, 3, 4] }" }))
        .layer(CompressionLayer::new());

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
```

---

## 3. Request Body Size Limits

To prevent denial-of-service (DoS) attacks via memory exhaustion (e.g., uploading multi-gigabyte payloads), `RequestBodyLimitLayer` restricts incoming request body sizes.

### Cargo Dependencies

```toml
[dependencies]
tower-http = { version = "0.5", features = ["limit"] }
```

### Example: Restricting Payload Size

```rust
use axum::{routing::post, Router};
use tower_http::limit::RequestBodyLimitLayer;

#[tokio::main]
async fn main() {
    // Limit request body to 16 KB
    let app = Router::new()
        .route("/upload", post(|| async { "Uploaded successfully" }))
        .layer(RequestBodyLimitLayer::new(16 * 1024));

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
```

---

## Common Pitfalls

- **Layer Ordering:** Middleware executes in reverse order of attachment. Place panic recovery and tracing layers outermost, followed by CORS and compression, and specific guards innermost.
- **Overly Permissive CORS:** Using `.allow_origin(Any)` with credentialed requests (`allow_credentials(true)`) is invalid according to W3C specifications and poses severe security risks.
- **Unbounded Buffers:** Failing to limit body sizes on public endpoints leaves servers vulnerable to memory exhaustion and buffer bloat attacks.

---

## Open-Source References

- [`tower-http` Repository](https://github.com/tower-rs/tower-http)
- [`tower` Repository](https://github.com/tower-rs/tower)
- [`axum` Repository](https://github.com/tokio-rs/axum)
- [`tokio` Asynchronous Runtime](https://tokio.rs)
