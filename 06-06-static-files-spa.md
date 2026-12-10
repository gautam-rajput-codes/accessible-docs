# Serving Static Files & Single Page Applications

> **In this page:** Learn how to serve static assets (CSS, JS, images) and handle Single Page Applications (SPAs) with client-side routing using `axum` and `tower-http`.

## Serving Static Assets with `tower-http`

When building modern web applications in Rust, you often need to serve static files such as stylesheets, JavaScript bundles, images, or WebAssembly binaries alongside your API endpoints. The `tower-http` crate provides `ServeDir`, a robust middleware and service that maps HTTP requests directly to files on disk.

To use `ServeDir`, add `tower-http` with the `fs` feature to your `Cargo.toml`:

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
tower-http = { version = "0.5", features = ["fs", "trace"] }
```

### Basic Static File Routing

In `axum`, you can attach `ServeDir` to a route using `.nest_service` or `.fallback_service`. Here is how to serve a `dist` or `assets` directory:

```rust
use axum::{
    routing::get,
    Router,
};
use tower_http::services::ServeDir;

#[tokio::main]
async fn main() {
    // Serve files from the "public" directory under the "/static" path
    let static_service = ServeDir::new("public");

    let app = Router::new()
        .route("/api/health", get(|| async { "OK" }))
        .nest_service("/static", static_service);

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
```

## Supporting Single Page Applications (SPAs)

Single Page Applications (built with React, Vue, Svelte, Leptos, etc.) rely on client-side routers (e.g., React Router) to handle URL navigation. When a user refreshes `/dashboard`, the browser sends a GET request to the server for `/dashboard`. If no matching API route exists, standard file servers return a `404 Not Found` error.

To solve this, we use `fallback` combined with `ServeDir` and `ServeFile` to serve `index.html` for any unmatched routes, allowing the client-side router to take over.

```rust
use axum::{
    routing::get,
    Router,
};
use tower_http::services::{ServeDir, ServeFile};

#[tokio::main]
async fn main() {
    // Serve assets and fall back to index.html for client-side routing
    let serve_dir = ServeDir::new("dist")
        .not_found_service(ServeFile::new("dist/index.html"));

    let app = Router::new()
        .route("/api/data", get(|| async { "{\"status\":\"active\"}" }))
        .fallback_service(serve_dir);

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
```

## Common Pitfalls

1. **Incorrect Working Directory:** `ServeDir::new("dist")` resolves paths relative to the process's current working directory when executed. Running cargo run from a subdirectory will fail to locate assets. Use absolute paths or robust environment configurations in production.
2. **Path Traversal Vulnerabilities:** `ServeDir` safely handles path sanitization against directory traversal attacks (like `../`), but ensure you do not manually strip or concatenate unsanitized user inputs before passing them to file services.
3. **MIME Type Mismatch:** `tower-http` automatically detects MIME types using extension sniffing. Ensure your build output has correct file extensions (`.js`, `.css`, `.wasm`).

## Open-Source References

- [`tower-http` GitHub Repository](https://github.com/tower-rs/tower-http)
- [`axum` GitHub Repository](https://github.com/tokio-rs/axum)
- [`tower` Documentation](https://docs.rs/tower)
