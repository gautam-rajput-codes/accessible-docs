# axum::middleware::from_fn and from_fn_with_state

> **In this page:** Learn how to build custom asynchronous middleware in Axum using `axum::middleware::from_fn` and `axum::middleware::from_fn_with_state`. Discover how to inspect requests, manage shared state, handle authorization headers, and seamlessly compose middleware onto routes and routers.

## Understanding Function-Based Middleware

In Axum, middleware allows you to intercept incoming requests before they reach your handlers and post-process outgoing responses. While Tower layers provide low-level flexibility, Axum's `axum::middleware::from_fn` enables you to write clean, idiomatic asynchronous functions as middleware without implementing boilerplate `Service` and `Layer` traits manually.

Function-based middleware receives the incoming `Request`, passes control to the next handler using `Next`, and returns an `impl IntoResponse`.

## Using `from_fn` for Stateless Middleware

Stateless middleware is ideal for cross-cutting concerns that do not require access to application state, such as request timing, logging, or custom header injection.

```rust
use axum::{
    extract::Request,
    middleware::Next,
    response::IntoResponse,
};
use std::time::Instant;

async fn request_timer_middleware(req: Request, next: Next) -> impl IntoResponse {
    let start = Instant::now();
    let uri = req.uri().clone();
    
    // Pass control to the next middleware or handler
    let response = next.run(req).await;
    
    let duration = start.elapsed();
    println!("Request to {} took {:?}, status: {}", uri, duration, response.status());
    
    response
}
```

## Using `from_fn_with_state` for State-Aware Middleware

When your middleware needs access to application state—such as database connection pools, configuration settings, or JWT validation secrets—use `axum::middleware::from_fn_with_state`. 

The state is extracted as the first argument, followed by the request and the `Next` handle.

```rust
use axum::{
    extract::{Request, State},
    http::{StatusCode, header::AUTHORIZATION},
    middleware::Next,
    response::IntoResponse,
};

#[derive(Clone)]
struct AppState {
    api_secret: String,
}

async fn auth_middleware(
    State(state): State<AppState>,
    req: Request,
    next: Next,
) -> Result<impl IntoResponse, StatusCode> {
    let auth_header = req.headers()
        .get(AUTHORIZATION)
        .and_then(|h| h.to_str().ok());

    match auth_header {
        Some(token) if token == format!("Bearer {}", state.api_secret) => {
            Ok(next.run(req).await)
        }
        _ => Err(StatusCode::UNAUTHORIZED),
    }
}
```

## Applying Middleware to Routes

You can attach function-based middleware to individual routes using `.route_layer()` or to entire routers using `.layer()`. When using state-aware middleware, pass the state via `.with_state()`.

```rust
use axum::{
    routing::get,
    middleware,
    Router,
};

async fn protected_handler() -> &'static str {
    "Access granted: secret data."
}

pub fn create_router(state: AppState) -> Router {
    Router::new()
        .route("/secret", get(protected_handler))
        .route_layer(middleware::from_fn_with_state(
            state.clone(),
            auth_middleware,
        ))
        .layer(middleware::from_fn(request_timer_middleware))
        .with_state(state)
}
```

## Common Pitfalls

1. **Borrowing Request Body**: `Request` body consumption requires caution. If middleware consumes the body (e.g., buffering or deserializing), downstream handlers won't be able to read it unless re-inserted.
2. **State Mismatch**: Ensure the state type passed to `from_fn_with_state` matches the router state or is explicitly provided.
3. **Middleware Ordering**: Middleware executes in reverse order of attachment when using `.layer()` on routers, or in registration order depending on wrapping. Be mindful of execution sequence.

## Open-Source References

- **[Tokio Axum Repository](https://github.com/tokio-rs/axum)**: Official GitHub repository containing middleware documentation and source code.
- **[Axum Middleware Module Docs](https://docs.rs/axum/latest/axum/middleware/index.html)**: Comprehensive API reference for `from_fn` and `from_fn_with_state`.
- **[Tower Service Trait](https://github.com/tower-rs/tower)**: Underlying asynchronous middleware abstractions powering Axum.
