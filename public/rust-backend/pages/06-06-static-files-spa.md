# Serving Static Files & Single Page Applications

> **In this page:** Learn how to serve static assets (CSS, JS, images) and configure fallback routing for Single Page Applications (SPAs) using `axum`, `tower-http::services::ServeDir`, and fallback handlers.

---

## Introduction to Static File Serving

Modern web applications often combine a Rust backend API with a frontend single-page application (SPA) built using frameworks like React, Vue, Svelte, or Leptos. Tower HTTP provides robust, high-performance middleware and services via `ServeDir` and `ServeFile` to serve static assets directly from your filesystem or embedded binary resources.

In Axum, services implemented using Tower can be integrated seamlessly into your routing tree using `.nest_service()` or `.fallback_service()`.

---

## Serving Static Assets with `tower-http`

To serve a directory of static files (e.g., `dist/` or `public/`), add `tower-http` with the `fs` feature enabled to your `Cargo.toml`:

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
tower-http = { version = "0.5", features = ["fs"] }
```

Here is how you wire up `ServeDir` in an Axum application:

```rust
use axum::Router;
use tower_http::services::ServeDir;

#[tokio::main]
async fn main() {
    // Serve files from the "public" directory under the "/assets" path
    let static_service = ServeDir::new("public");

    let app = Router::new()
        .nest_service("/assets", static_service);

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000")
        .await
        .unwrap();
    axum::serve(listener, app).await.unwrap();
}
```

---

## Configuring Single Page Application (SPA) Fallbacks

SPAs rely on client-side routing (e.g., React Router, Vue Router). When a user refreshes `/dashboard`, the browser sends a request to the server for `/dashboard`. Without proper fallback configuration, the server returns a `404 Not Found`.

To solve this, configure a fallback route that serves `index.html` for any unmatched path, while ensuring API routes take precedence:

```rust
use axum::{routing::get, Router};
use tower_http::services::ServeDir;

#[tokio::main]
async fn main() {
    // Define your API router
    let api_router = Router::new()
        .route("/health", get(|| async { "OK" }));

    // Serve static frontend build files with a fallback to index.html for SPA routing
    let serve_dir = ServeDir::new("dist")
        .fallback(tower_http::services::ServeFile::new("dist/index.html"));

    let app = Router::new()
        .nest("/api", api_router)
        .fallback_service(serve_dir);

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000")
        .await
        .unwrap();
    axum::serve(listener, app).await.unwrap();
}
```

---

## Common Pitfalls

1. **Incorrect Relative Paths**: `ServeDir::new("dist")` resolves relative to the current working directory where the binary is executed, not where the source code lives. Always ensure your deployment script places assets in the expected relative path or embed them using `rust-embed`.
2. **Precedence Collisions**: Placing `.fallback_service()` before defining specific API routes can accidentally intercept your API endpoints. Always register API routes or nested routers before applying catch-all fallbacks.
3. **Missing Compression**: Raw static files can be large. Pair `ServeDir` with `tower-http` compression middleware (`CompressionLayer`) for production readiness.

---

## Open-Source References

- [tokio-rs/axum GitHub Repository](https://github.com/tokio-rs/axum)
- [tower-rs/tower-http FS Documentation](https://docs.rs/tower-http/latest/tower_http/services/fs/index.html)
- [Tokio Asynchronous Runtime](https://tokio.rs/)
