# Timeouts, Rate Limiting, and Concurrency Limits

> **In this page:** Protect your backend services from cascading failures, resource exhaustion, and denial-of-service attacks by applying robust Tower middleware for timeouts, rate limiting, and concurrency control in Axum.

---

Production backend services must handle unpredictable traffic spikes, slow clients, and downstream bottlenecks without crashing. In the [Tower](https://github.com/tower-rs/tower) ecosystem, cross-cutting concerns like timeouts, rate limiting, and concurrency throttling are implemented as composable middleware layers (`tower::Service`). Because Axum routes and services implement `tower::Service`, you can stack these protective wrappers directly onto your application router.

## 1. Timeout Middleware (`tower::timeout`)

Slow clients or hung database queries can tie up server connection pools indefinitely. The `Timeout` layer enforces a strict time budget on incoming requests. If a handler does not finish within the specified duration, the request is aborted and a `408 Request Timeout` (or custom error) is returned.

```rust
use axum::{routing::get, Router};
use std::time::Duration;
use tower_http::timeout::TimeoutLayer;

#[tokio::main]
async fn main() {
    let app = Router::new()
        .route("/api/data", get(|| async { "Hello, world!" }))
        // Apply a global 5-second timeout to all routes
        .layer(TimeoutLayer::new(Duration::from_secs(5)));

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
```

## 2. Concurrency Limiting (`tower::limit::ConcurrencyLimit`)

Unbounded concurrency allows a sudden surge of requests to exhaust system resources, file descriptors, or memory. The concurrency limit middleware restricts the number of requests processed simultaneously across the service layer.

```rust
use axum::{routing::get, Router};
use tower::limit::ConcurrencyLimitLayer;

let app = Router::new()
    .route("/heavy", get(|| async { "Processing heavy computation" }))
    // Allow at most 100 concurrent requests globally
    .layer(ConcurrencyLimitLayer::new(100));
```

Excess requests beyond the concurrency limit are held in a queue or rejected immediately depending on how the layer is configured and composed.

## 3. Rate Limiting (`tower::limit::RateLimit`)

To protect APIs against scraping, brute-force attacks, or noisy neighbors, rate limiting restricts how many requests a client can make within a given time window (e.g., 100 requests per second).

```rust
use axum::{routing::get, Router};
use std::time::Duration;
use tower::limit::RateLimitLayer;

let app = Router::new()
    .route("/api/limited", get(|| async { "Rate limited endpoint" }))
    // Allow 5 requests per second per service instance
    .layer(RateLimitLayer::new(5, Duration::from_secs(1)));
```

> [!NOTE]
> `tower::limit::RateLimitLayer` applies globally to the service instance. For per-IP or per-user rate limiting, custom middleware or stateful extractors backed by Redis are typically employed.

## Common Pitfalls

- **Layer Ordering Matters:** Placing `TimeoutLayer` *outside* (above) a rate limiter or retry layer means the timeout applies to the total time including waiting in queues. Placing it *inside* applies it only to execution time.
- **Shared vs Per-Route Limits:** Global middleware affects every route equally. Use `.route_layer()` instead of `.layer()` if you want timeouts or rate limits applied only to specific sensitive endpoints (e.g., `/api/login`).

## Open-Source References

- [Tower GitHub Repository](https://github.com/tower-rs/tower)
- [Axum GitHub Repository](https://github.com/tokio-rs/axum)
- [Tower HTTP Middleware Crate](https://github.com/tower-rs/tower-http)
