# Fallback Handlers & 404 Responses

> **In this page:** Learn how to handle unmatched routes in Axum by configuring custom 404 Not Found fallback handlers, returning custom error bodies, and routing unhandled HTTP methods correctly.

When building robust web applications with Axum, clients will inevitably request paths or use HTTP methods that your router does not define. By default, Axum responds with a standard `404 Not Found` status code and an empty body. Production applications require tailored error responses—such as JSON payloads, structured HTML error pages, or detailed diagnostic logs. 

Axum provides `.fallback()` on `Router` to catch any requests that fail to match standard routes.

---

## Configuring a Basic Fallback Handler

To attach a fallback handler to an Axum router, use the `.fallback()` method. Fallback handlers are regular Axum handlers and can accept extractors such as `Uri`, `Method`, or `State`.

```rust
use axum::{
    handler::Handler,
    http::{Method, StatusCode, Uri},
    response::{IntoResponse, Json},
    routing::get,
    Router,
};
use serde_json::json;

#[tokio::main]
async fn main() {
    let app = Router::new()
        .route("/", get(|| async { "Welcome Home!" }))
        .fallback(handler_404);

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000")
        .await
        .unwrap();
    
    axum::serve(listener, app).await.unwrap();
}

async fn handler_404(method: Method, uri: Uri) -> impl IntoResponse {
    (
        StatusCode::NOT_FOUND,
        Json(json!({
            "error": "Not Found",
            "message": format!("The {} route '{}' does not exist.", method, uri),
            "status_code": 404
        })),
    )
}
```

---

## Fallback Handlers with State and Extractors

Because fallbacks are standard handlers, you can extract shared application state, headers, or extensions to log missing routes or track metrics.

```rust
use axum::{
    extract::{State},
    http::Uri,
    response::IntoResponse,
    Router,
};
use std::sync::Arc;

struct AppState {
    environment: String,
}

async fn detailed_fallback(
    State(state): State<Arc<AppState>>,
    uri: Uri,
) -> impl IntoResponse {
    eprintln!("[{}] 404 Not Found: {}", state.environment, uri);
    (axum::http::StatusCode::NOT_FOUND, "Custom 404: Resource missing.")
}
```

---

## Common Pitfalls

1. **Method Mismatch vs. Route Missing**: A fallback handler catches requests when *no route matches the path*, or when a route matches the path but *not the HTTP method* (unless explicit handlers are registered for other methods). If a route exists for `GET /users`, a `POST /users` request will trigger the fallback unless a `post` handler is also defined.
2. **Order of Router Composition**: Ensure `.fallback()` is chained correctly on your router builder. If you nest routers using `.nest()`, you can attach fallback handlers scoped specifically to those nested routers or at the root level.

---

## Open-Source References

- [Axum Repository (tokio-rs/axum)](https://github.com/tokio-rs/axum)
- [Axum Router Documentation](https://docs.rs/axum/latest/axum/routing/struct.Router.html#method.fallback)
- [Tokio Asynchronous Runtime](https://tokio.rs/)
