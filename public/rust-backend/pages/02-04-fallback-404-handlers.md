# Fallback Handlers & 404 Responses

> **In this page:** Learn how to configure custom fallback handlers in Axum to gracefully catch unmatched routes, return standard 404 Not Found responses with proper status codes and JSON/text payloads, and handle method-not-allowed scenarios.

---

When building web applications and REST APIs, clients will inevitably request endpoints that do not exist, or send requests to valid paths using unsupported HTTP methods (e.g., sending a `POST` request to a route that only implements `GET`). 

By default, Axum's `Router` responds to unmatched routes with a plain text `404 Not Found` status. However, production-grade applications require custom error responses, structured JSON payloads, centralized logging for missing routes, and custom headers. Axum provides the `.fallback()` method on the `Router` to handle any request that does not match the explicitly defined routes.

---

## Configuring a Fallback Handler

The `.fallback()` method accepts any asynchronous function or handler that satisfies Axum's trait bounds for handlers. Like standard handlers, fallback handlers can extract state, request headers, query parameters, and the URI.

### Basic Text Fallback Example

Here is a complete, minimal example demonstrating how to attach a fallback handler to an Axum router:

```rust
use axum::{
    handler::Handler,
    http::{StatusCode, Uri},
    routing::get,
    Router,
};
use std::net::SocketAddr;

#[tokio::main]
async fn main() {
    // Build our application with a single route and a fallback handler
    let app = Router::new()
        .route("/", get(|| async { "Welcome to the home page!" }))
        .fallback(handler_404);

    // Bind listener to localhost:3000
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000")
        .await
        .unwrap();
    
    println!("Server running on http://127.0.0.1:3000");
    axum::serve(listener, app).await.unwrap();
}

/// Custom fallback handler capturing the requested URI
async fn handler_404(uri: Uri) -> (StatusCode, String) {
    (
        StatusCode::NOT_FOUND,
        format!("No route found for the requested URI: '{}'", uri),
    )
}
```

---

## Returning Structured JSON Responses

For modern APIs, clients typically expect JSON-formatted error responses rather than plain text. You can extract the `Uri` and return `axum::Json` along with `StatusCode::NOT_FOUND`:

```rust
use axum::{
    http::{StatusCode, Uri},
    response::IntoResponse,
    Json,
};
use serde_json::json;

async fn json_fallback(uri: Uri) -> impl IntoResponse {
    let payload = json!({
        "error": "Not Found",
        "message": format!("The requested endpoint '{}' does not exist.", uri),
        "status_code": 404
    });

    (StatusCode::NOT_FOUND, Json(payload))
}
```

---

## Combining Fallbacks with Nested Routers

When your application grows, you often split routers using `.nest("/api", api_router)`. It is important to understand how fallbacks behave in nested routing contexts:

1. **Nested Routers:** If a request matches `/api/v1/invalid`, and the nested `api_router` defines a fallback, that specific nested fallback handles the request.
2. **Top-Level Fallback:** If no nested fallback matches, the request bubbles up to the top-level router's fallback handler.

```rust
use axum::{routing::get, Router};

let api_routes = Router::new()
    .route("/users", get(|| async { "List of users" }))
    .fallback(|| async { "API route not found" });

let app = Router::new()
    .nest("/api", api_routes)
    .fallback(|| async { "Global 404: Page not found" });
```

---

## Common Pitfalls

> [!WARNING]
> **Method Not Allowed vs. Route Not Found:**
> By default, if a path exists (e.g., `/users` has a `GET` handler) but the client sends a `POST` request, Axum returns a `405 Method Not Allowed` response instead of triggering the `.fallback()` handler. Fallbacks exclusively catch paths that fail to match any registered route pattern.

> [!CAUTION]
> **State Extraction in Fallbacks:**
> If your application uses `AppState` via `.with_state(state)`, your fallback handler must also be able to extract that state if it needs access to database pools, configuration, or loggers. Ensure your state type matches or use `State<T>` extraction correctly.

---

## Open-Source References

- **Axum Repository:** [tokio-rs/axum (MIT License)](https://github.5com/tokio-rs/axum)
- **Axum Routing Documentation:** [Docs.rs - axum::routing::Router](https://docs.rs/axum/latest/axum/routing/struct.Router.html)
- **Tokio Runtime:** [tokio-rs/tokio (MIT License)](https://github.com/tokio-rs/tokio)
- **Tower Service Ecosystem:** [tower-rs/tower (MIT License)](https://github.com/tower-rs/tower)
