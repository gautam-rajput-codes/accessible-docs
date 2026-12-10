# Middleware & Tower Architecture

> **In this page:** Understand the foundational architecture of Tower services, layers, and Axum middleware, and learn how to compose decoupled cross-cutting concerns like logging, timeouts, and rate limiting.

---

In modern Rust web backends, handling cross-cutting concerns—such as request logging, tracing, authentication, CORS, rate limiting, and timeouts—requires clean architectural abstractions. In the **[Tokio](https://github.com/tokio-rs/tokio)** ecosystem, this architecture is powered by **[Tower](https://github.com/tower-rs/tower)**: a modular library of reusable components for building robust networking clients and servers.

**[Axum](https://github.com/tokio-rs/axum)** is built directly on top of Tower services and layers, allowing you to seamlessly integrate any Tower-compatible middleware into your web application.

---

## 1. The Core Abstractions: `Service` and `Layer`

Tower is built around two foundational traits: `Service` and `Layer`. Understanding these traits reveals why Rust middleware is both extremely fast and type-safe.

### The `Service` Trait
A `Service` is an asynchronous function taking a request and returning a `Result<Response, Error>` via a future. Conceptually, it is asynchronous middleware or a handler:

```rust
use std::future::Future;
use std::pin::Pin;

pub trait Service<Request> {
    type Response;
    type Error;
    type Future: Future<Output = Result<Self::Response, Self::Error>>;

    fn call(&mut self, req: Request) -> Self::Future;
}
```

### The `Layer` Trait
A `Layer` is a decorator or factory pattern. It wraps an existing `Service` and returns a *new* `Service` with added behavior (e.g., timing execution or injecting headers).

```rust
pub trait Layer<S> {
    type Service;

    fn layer(&self, inner: S) -> Self::Service;
}
```

---

## 2. Tower vs Axum Middleware

Tower middleware operates at the raw HTTP request/response level (`http::Request` and `http::Response`), whereas Axum also provides handler-level extractors and extensions. 

Tower layers can be applied to entire Axum routers using `.layer()`:

```rust
use axum::{routing::get, Router};
use tower_http::{
    compression::CompressionLayer,
    trace::TraceLayer,
};
use std::time::Duration;

pub fn app_router() -> Router {
    Router::new()
        .route("/health", get(|| async { "OK" }))
        // Apply Tower middleware layers (executed from bottom to top)
        .layer(CompressionLayer::new())
        .layer(TraceLayer::new_for_http())
}
```

---

## 3. Common Pitfalls

1. **Layer Order Matters**: Middleware execute in reverse order of how they are wrapped or stacked (`.layer()` appends layers such that the last layer applied runs first on incoming requests). Ensure authentication layers wrap authorization and routing correctly.
2. **State & Type Erasure**: Applying complex Tower middleware can drastically change the router type (`Router<S>`). Use `.layer()` judiciously or box services (`axum::middleware::from_fn`) when returning dynamic routes.
3. **Blocking Operations**: Never run synchronous blocking I/O or heavy computations inside a Tower middleware without dispatching via `tokio::task::spawn_blocking`.

---

## Open-Source References

- **[Tower GitHub Repository](https://github.com/tower-rs/tower)** — Modular and reusable components for robust networking clients and servers.
- **[Axum GitHub Repository](https://github.com/tokio-rs/axum)** — Ergonomic and modular web framework built with Tower.
- **[Tower HTTP Crate](https://github.com/tower-rs/tower-http)** — HTTP-specific middleware and utilities (CORS, trace, compression, timeout).
- **[Tokio Crate](https://github.com/tokio-rs/tokio)** — Asynchronous runtime for Rust.
