# CORS, Compression, and Body Limits (tower-http)

> **In this page:** Learn how to secure and optimize your Axum backend using `tower-http` middleware for Cross-Origin Resource Sharing (CORS), HTTP response compression (gzip/brotli), and strict request body size limiting to prevent denial-of-service attacks.

---

Production web applications must interact with browsers securely, minimize bandwidth usage over the network, and guard against resource exhaustion attacks such as oversized payload uploads. In the Rust web ecosystem, `tower-rs/tower-http` provides a robust, highly optimized suite of production-ready HTTP middleware built on top of the `tower` service abstraction.

In this guide, we will explore how to configure **CORS** for secure browser access, enable transparent **response compression**, and enforce **request body limits** in an `axum` web service.

---

## 1. Core Ecosystem Crates & Cargo.toml

To utilize these middleware layers, add `tower-http` with the appropriate feature flags along with `axum` and `tokio` to your `Cargo.toml`:

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
tower-http = { version = "0.5", features = ["cors", "compression-full", "limit"] }
```

- **`cors`**: Enables CORS header insertion and preflight request handling.
- **`compression-full`**: Enables gzip, deflate, and brotli response compression layers.
- **`limit`**: Enables request body size restriction layers.

---

## 2. Configuring CORS (Cross-Origin Resource Sharing)

Web browsers enforce the Same-Origin Policy by default. When a frontend application hosted on `https://app.example.com` communicates with a backend API hosted on `https://api.example.com`, the server must return explicit CORS headers allowing cross-origin requests.

Using `tower_http::cors::CorsLayer`:

```rust
use axum::{routing::get, Router};
use tower_http::cors::{CorsLayer, Any};
use http::{Method, HeaderValue};

fn create_router() -> Router {
    // Permissive CORS for development, or strict production configuration
    let cors = CorsLayer::new()
        .allow_origin("https://app.example.com".parse::<HeaderValue>().unwrap())
        .allow_methods([Method::GET, Method::POST, Method::PUT, Method::DELETE])
        .allow_headers(tower_http::cors::Any);

    Router::new()
        .route("/api/data", get(get_data))
        .layer(cors)
}

async fn get_data() -> &'static str {
    "Secure CORS-enabled response"
}
```

For robust multi-origin or public APIs, you can configure dynamic origin validation using `.allow_origin(AllowOrigin::predicate(...))`.

---

## 3. Response Compression (Gzip / Brotli)

Compressing HTTP responses reduces payload size over the wire, improving latency and bandwidth efficiency. `tower-http` provides `CompressionLayer` which automatically compresses response bodies using Gzip, Deflate, or Brotli based on the client's `Accept-Encoding` header.

```rust
use axum::{routing::get, Router};
use tower_http::compression::CompressionLayer;

fn create_router() -> Router {
    let compression = CompressionLayer::new()
        .gzip(true)
        .br(true)
        .deflate(true);

    Router::new()
        .route("/api/large-report", get(get_report))
        .layer(compression)
}

async fn get_report() -> String {
    // Large JSON or text payload...
    serde_json::json!({ "status": "success", "data": vec![1; 10000] }).to_string()
}
```

---

## 4. Request Body Limits

Unbounded request bodies expose your server to Denial-of-Service (DoS) attacks via memory exhaustion (e.g., uploading gigabytes of JSON or multipart form data). The `DefaultBodyLimit` or `RequestBodyLimitLayer` restricts the maximum allowed body size per request.

```rust
use axum::{
    routing::post,
    extract::Json,
    Router,
};
use tower_http::limit::RequestBodyLimitLayer;
use serde::Deserialize;

#[derive(Deserialize)]
struct Payload {
    message: String,
}

fn create_router() -> Router {
    // Limit request body to 16 Kilobytes
    let body_limit = RequestBodyLimitLayer::new(16 * 1024);

    Router::new()
        .route("/api/upload", post(handle_upload))
        .layer(body_limit)
}

async fn handle_upload(Json(payload): Json<Payload>) -> String {
    format!("Received message: {}", payload.message)
}
```

If a client sends a body exceeding the configured limit, Axum automatically responds with a `413 Payload Too Large` status code.

---

## 5. Combining Multiple Middleware Layers

In Tower and Axum, middleware layers are applied from bottom to top (or wrapped iteratively). You can combine CORS, compression, and body limits cleanly:

```rust
use axum::{routing::post, Router};
use tower_http::{
    cors::CorsLayer,
    compression::CompressionLayer,
    limit::RequestBodyLimitLayer,
};

#[tokio::main]
async fn main() {
    let app = Router::new()
        .route("/api/submit", post(|| async { "Submitted!" }))
        .layer(CompressionLayer::new())
        .layer(RequestBodyLimitLayer::new(1024 * 64)) // 64 KB limit
        .layer(CorsLayer::permissive());

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
```

---

## 6. Common Pitfalls

1. **Middleware Ordering**: Layer ordering matters. Placing `RequestBodyLimitLayer` *after* decompression can lead to compression bombs (where a tiny compressed payload expands to gigabytes in memory before the limit check runs). Always apply body limits close to the transport layer.
2. **Wildcard CORS with Credentials**: Setting `.allow_origin(Any)` combined with `.allow_credentials(true)` is rejected by modern browsers due to security specifications. Specify explicit origins when credentials (cookies/tokens) are required.
3. **Compressing Tiny Payloads**: Compressing very small responses adds CPU overhead without meaningful network savings. `tower-http` handles sensible defaults, but custom threshold tuning may be needed for ultra-low-latency APIs.

---

## Open-Source References

- [tower-rs/tower-http Repository](https://github.com/tower-rs/tower-http) (MIT License)
- [tokio-rs/axum Repository](https://github.com/tokio-rs/axum) (MIT License)
- [tower-rs/tower Repository](https://github.com/tokio-rs/tower) (MIT License)
