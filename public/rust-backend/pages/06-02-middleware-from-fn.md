# axum::middleware::from_fn and from_fn_with_state

> **In this page:** Learn how to write lightweight, function-based middleware in Axum using `from_fn` and `from_fn_with_state`, enabling request interception, modification, and state injection without manually implementing the `tower::Layer` and `tower::Service` traits.

---

## Overview

Writing custom middleware in Tower traditionally requires implementing both `tower::Layer` and `tower::Service`, which involves boilerplate associated with future types and service bounds. Axum simplifies this with `axum::middleware::from_fn` and `axum::middleware::from_fn_with_state`. 

These helpers allow you to write standard asynchronous Rust functions that act as middleware, wrapping inner handlers and controlling request flow.

---

## 1. Stateless Middleware with `from_fn`

The `from_fn` function wraps an async function that accepts an `axum::extract::Request` and a `axum::middleware::Next` instance. 

- **`Request`**: The incoming HTTP request. You can inspect headers, extensions, or modify the request before passing it forward.
- **`Next`**: Represents the remaining middleware stack and final handler. Call `next.run(req).await` to yield control downstream and obtain a `Response`.

### Basic Example

```rust
use axum::{
    body::Body,
    http::{Request, StatusCode},
    middleware::{self, Next},
    response::Response,
    routing::get,
    Router,
};

async fn auth_middleware(
    request: Request<Body>,
    next: Next,
) -> Result<Response, StatusCode> {
    let auth_header = request
        .headers()
        .get(axum::http::header::AUTHORIZATION)
        .and_then(|val| val.to_str().ok());

    match auth_header {
        Some(token) if token == "Bearer secret-token" => {
            Ok(next.run(request).await)
        }
        _ => Err(StatusCode::UNAUTHORIZED),
    }
}

pub fn app() -> Router {
    Router::new()
        .route("/protected", get(|| async { "Welcome!" }))
        .route_layer(middleware::from_fn(auth_middleware))
}
```

---

## 2. Stateful Middleware with `from_fn_with_state`

When your middleware needs access to shared application state (such as database pools, configuration structs, or caches), `from_fn_with_state` allows you to inject state as the first argument, identical to Axum extractors.

### Stateful Example

```rust
use axum::{
    body::Body,
    extract::State,
    http::{Request, StatusCode},
    middleware::{self, Next},
    response::Response,
    routing::get,
    Router,
};
use std::sync::Arc;

#[derive(Clone)]
struct AppState {
    api_key: String,
}

async fn api_key_middleware(
    State(state): State<AppState>,
    request: Request<Body>,
    next: Next,
) -> Result<Response, StatusCode> {
    let query = request.uri().query().unwrap_or_default();
    if query.contains(&format!("key={}", state.api_key)) {
        Ok(next.run(request).await)
    } else {
        Err(StatusCode::FORBIDDEN)
    }
}

pub fn app_with_state(state: AppState) -> Router {
    Router::new()
        .route("/data", get(|| async { "Secret Data" }))
        .route_layer(middleware::from_fn_with_state(state, api_key_middleware))
}
```

---

## Common Pitfalls

1. **Body Consumption**: Calling `axum::body::to_bytes` on the request body within middleware consumes the body. If you read the body, you must reconstruct the request with a new body before calling `next.run(request).await`.
2. **Layer Ordering**: Middleware applied via `.route_layer()` executes closer to the handler, while `.layer()` on the main `Router` executes globally. Order matters when combining logging, authentication, and timeouts.
3. **State Cloning**: The state passed to `from_fn_with_state` must implement `Clone`, as it is cloned per-request or per-service instantiation.

---

## Open-Source References

- [Axum Repository & Middleware Docs](https://github.com/tokio-rs/axum)
- [Tower Crate Documentation](https://github.com/tower-rs/tower)
