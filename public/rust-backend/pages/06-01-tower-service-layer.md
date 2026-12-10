# How tower::Service and Layer Work

> **In this page:** Demystifying the core abstractions of the Tower ecosystem—`tower::Service` and `tower::Layer`—to build composable, asynchronous middleware for modern Rust backends and web frameworks like Axum.

---

## The Core Abstraction: `tower::Service`

In asynchronous Rust backend development, middleware and servers are rarely monolithic functions. Instead, the [Tower](https://github.com/tower-rs/tower) ecosystem standardizes asynchronous request/response processing around a single trait: `tower::Service`. 

At its heart, `Service` is an asynchronous function generalization. It takes a request, performs asynchronous work, and returns a future resolving to a response or an error.

```rust
use std::future::Future;
use std::pin::Pin;

pub trait Service<Request> {
    type Response;
    type Error;
    type Future: Future<Output = Result<Self::Response, Self::Error>>;

    fn poll_ready(
        &mut self, 
        cx: &mut std::task::Context<'_>
    ) -> std::task::Poll<Result<(), Self::Error>>;

    fn call(&mut self, req: Request) -> Self::Future;
}
```

Unlike a standard async function `async fn(Req) -> Result<Res, Err>`, `Service` decouples **readiness** (`poll_ready`) from **execution** (`call`). This separation allows services to implement robust load shedding, backpressure, and connection pooling without blocking execution threads.

---

## The `poll_ready` and `call` Lifecycle

Every interaction with a `Service` follows a strict two-step protocol:

1. **Poll for Readiness (`poll_ready`)**: Before calling a service, callers must invoke `poll_ready`. If the service can accept a new request immediately, it returns `Poll::Ready(Ok(()))`. If it is overloaded, buffer-full, or establishing a connection, it returns `Poll::Pending` and registers the current task waker to be notified when ready.
2. **Execute (`call`)**: Once readiness is confirmed, `call` is invoked with the request, consuming `&mut self` and returning the response future.

> [!IMPORTANT]
> Calling `call` on a service without first ensuring it is ready via `poll_ready` (or using helper traits like `ServiceExt::ready`) violates the `Service` contract and can lead to panics or undefined behavior in underlying transports.

---

## Composing Middleware with `tower::Layer`

Writing individual services is powerful, but real-world applications require stacking cross-cutting concerns: logging, authentication, timeouts, compression, and rate limiting. This is where `tower::Layer` comes in.

A `Layer` is a blueprint that decorates an existing `Service`, wrapping it in a new service with additional behavior:

```rust
pub trait Layer<S> {
    type Service;

    fn layer(&self, inner: S) -> Self::Service;
}
```

By separating the *construction* of middleware (`Layer`) from the *execution* of the service (`Service`), frameworks like Axum can accept collections of layers and apply them cleanly to your routing trees at startup.

---

## Practical Example: Custom Timing Middleware

Below is a complete, idiomatic example of a custom Tower middleware that measures request duration and logs it.

```rust
use tower::{Layer, Service};
use std::task::{Context, Poll};
use std::pin::Pin;
use std::future::Future;
use std::time::Instant;

// 1. The Layer struct (configuration / factory)
#[derive(Clone, Default)]
pub struct TimingLayer;

// Implement Layer to wrap an inner service S
<S> Layer<S> for TimingLayer {
    type Service = TimingService<S>;

    fn layer(&self, inner: S) -> Self::Service {
        TimingService { inner }
    }
}

// 2. The Service struct
#[derive(Clone)]
pub struct TimingService<S> {
    inner: S,
}

// Implement Service for TimingService
impl<S, Request> Service<Request> for TimingService<S>
where
    S: Service<Request>,
    S::Future: 'static,
{
    type Response = S::Response;
    type Error = S::Error;
    type Future = Pin<Box<dyn Future<Output = Result<Self::Response, Self::Error>> + Send>>;

    fn poll_ready(&mut self, cx: &mut Context<'_>) -> Poll<Result<(), Self::Error>> {
        self.inner.poll_ready(cx)
    }

    fn call(&mut self, req: Request) -> Self::Future {
        let start = Instant::now();
        let fut = self.inner.call(req);

        Box::pin(async move {
            let res = fut.await;
            let duration = start.elapsed();
            println!("Request processed in {:?}", duration);
            res
        })
    }
}
```

---

## Common Pitfalls

* **Forgetting `poll_ready` in Manual Calls**: If you bypass higher-level helpers (`ServiceBuilder`) and invoke services manually, failing to poll readiness can cause deadlocks or dropped requests.
* **Unbounded Boxing / Allocations**: Overusing `Box::pin` in high-throughput hot paths can increase memory allocation pressure. Consider returning custom pinned futures or utilizing `tower::util` combinators where appropriate.
* **Mutably Borrowing State Incorrectly**: `Service::call` takes `&mut self`. If your service shares mutable state across clones without synchronization primitives (like `Arc<Mutex<T>>`), requests may experience contention or race conditions.

---

## Open-Source References

* [Tower GitHub Repository](https://github.com/tower-rs/tower) — Core modular middleware library for Rust.
* [Axum GitHub Repository](https://github.com/tokio-rs/axum) — Web application framework built directly on top of Tower services and layers.
* [Tokio Documentation](https://tokio.rs/) — Asynchronous runtime and ecosystem guides.
