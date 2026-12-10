# How tower::Service and Layer Work

> **In this page:** Understand the foundational `tower::Service` and `tower::Layer` traits that power asynchronous middleware composition in Axum and other Tokio ecosystem services.

---

The Tower ecosystem (`tower`, `tower-http`) provides a robust, modular pattern for building and composing asynchronous network services in Rust. Rather than monolithic middleware stacks, Tower defines a clean separation between the **service** (which processes requests asynchronously) and the **layer** (which decorates services with cross-cutting concerns like logging, timeouts, and authentication).

## 1. The `tower::Service` Trait

At the core of Tower is the `Service` trait. It is an asynchronous analog to standard functions or HTTP handlers, taking a request and returning a future that resolves to a response or an error.

```rust
use std::future::Future;
use std::pin::Pin;

pub trait Service<Request> {
    type Response;
    type Error;
    type Future: Future<Output = Result<Self::Response, Self::Error>>;

    // Check whether the service is ready to accept a new request (backpressure)
    fn poll_ready(
        &mut self,
        cx: &mut std::task::Context<'_>,
    ) -> std::task::Poll<Result<(), Self::Error>>;

    // Process the request and return a future response
    fn call(&mut self, req: Request) -> Self::Future;
}
```

- **`poll_ready`**: Implements load shedding and backpressure. If downstream services are saturated, `poll_ready` returns `Poll::Pending`, preventing overwhelming memory buffers.
- **`call`**: Once ready, `call` consumes the request and returns a future resolving to the response.

## 2. The `tower::Layer` Trait

A `Layer` is a blueprint or factory that wraps an existing `Service` to produce a *new* decorated `Service`. Layers allow middleware to be stacked modularly without modifying handler logic.

```rust
pub trait Layer<S> {
    type Service;

    fn layer(&self, inner: S) -> Self::Service;
}
```

By decoupling service instantiation (`Layer::layer`) from execution (`Service::call`), Tower enables elegant composition using combinators like `.layer()` in Axum.

## 3. Composing Middleware in Axum

In `axum`, middleware from `tower-http` (such as tracing, timeouts, or cors) are applied using `.layer()`:

```rust
use axum::{routing::get, Router};
use tower_http::timeout::TimeoutLayer;
use tower_http::trace::TraceLayer;
use std::time::Duration;

#[tokio::main]
async fn main() {
    let app = Router::new()
        .route("/", get(|| async { "Hello, Tower!" }))
        .layer(TraceLayer::new_for_http())
        .layer(TimeoutLayer::new(Duration::from_secs(5)));

    let listener = tokio::net::TcpListener::bind("127.0.0.1:38080").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
```

## 4. Common Pitfalls

- **Ignoring `poll_ready`:** Manually implementing `Service` without properly forwarding `poll_ready` to inner services can cause request drops or hangs.
- **Lifetime & Cloning Issues:** Because `Service` takes `&mut self` on `call`, services often need to implement `Clone` or wrap state in `Arc` so they can be duplicated per request.
- **Order of Layers:** Middleware execution order is *last applied, first executed* (onion model). Authentication layers must wrap logging and routing layers correctly.

---

## Open-Source References

- [Tower Documentation](https://docs.rs/tower)
- [Tower GitHub Repository](https://github.com/tower-rs/tower)
- [Axum Documentation](https://docs.rs/axum)
