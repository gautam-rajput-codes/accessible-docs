# Timeouts, Rate Limiting, and Concurrency Limits
> **In this page:** Protecting production Rust backends against runaway requests, resource exhaustion, and denial-of-service vectors using Tower middleware layers in Axum.

## Introduction to Resilience Middleware
In distributed systems and high-throughput web backends, unbounded concurrency, slow clients, and malicious actors can quickly exhaust server file descriptors, memory pools, and database connection pools. Tower—the modular middleware and asynchronous service abstraction layer underlying Axum—provides composable, battle-tested layers to enforce strict operational boundaries.

## 1. Concurrency Limits (`ConcurrencyLimitLayer`)
Concurrency limiting caps the maximum number of simultaneous requests being processed across your application at any given time. Excess requests are queued or rejected immediately, preventing thread starvation and memory exhaustion.

```rust
use axum::{routing::get, Router};
use tower::limit::ConcurrencyLimitLayer;

let app = Router::new()
    .route("/", get(|| async { "Hello, resilient world!" }))
    .layer(ConcurrencyLimitLayer::new(100)); // Max 100 concurrent requests
```

## 2. Timeouts (`TimeoutLayer`)
Timeouts prevent request handlers from hanging indefinitely due to slow database queries, blocked async tasks, or stalled upstream dependencies. If a request exceeds the allotted duration, Tower terminates processing and returns an error response.

```rust
use axum::{routing::get, Router};
use std::time::Duration;
use tower_http::timeout::TimeoutLayer;

let app = Router::new()
    .route("/slow", get(|| async {
        tokio::time::sleep(Duration::from_secs(5)).await;
        "Done"
    }))
    .layer(TimeoutLayer::new(Duration::from_secs(2))); // Timeout after 2 seconds
```

## 3. Rate Limiting (`RateLimitLayer`)
Rate limiting controls request frequency over defined time windows (e.g., 5 requests per second) to mitigate brute-force attacks, scraping, and service degradation.

```rust
use axum::{routing::get, Router};
use std::time::Duration;
use tower::limit::RateLimitLayer;

let app = Router::new()
    .route("/api", get(|| async { "Rate limited response" }))
    .layer(RateLimitLayer::new(5, Duration::from_secs(1))); // 5 requests per second max
```

## Composing Layers with Tower
Tower's `ServiceBuilder` allows stacking multiple resilience layers cleanly. Note that the order of layers determines execution flow (outermost layers run first).

```rust
use axum::{routing::get, Router};
use std::time::Duration;
use tower::ServiceBuilder;
use tower::limit::{ConcurrencyLimitLayer, RateLimitLayer};
use tower_http::timeout::TimeoutLayer;

let middleware = ServiceBuilder::new()
    .layer(TimeoutLayer::new(Duration::from_secs(10)))
    .layer(ConcurrencyLimitLayer::new(50))
    .layer(RateLimitLayer::new(10, Duration::from_secs(1)));

let app = Router::new()
    .route("/", get(|| async { "Stacked resilience middleware" }))
    .layer(middleware);
```

## Common Pitfalls
- **Global vs. Per-IP Rate Limiting**: Standard Tower `RateLimitLayer` enforces a *global* limit across all incoming clients. For per-client or per-IP rate limiting, use custom stateful middleware backed by Redis or token-bucket algorithms.
- **Ignoring Cancellation**: A timeout layer aborts the future returned by the service, but if inner tasks do not cooperate with cancellation tokens or drop futures cleanly, background DB queries may continue executing uselessly.

## Open-Source References
- [Tower Repository & Documentation](https://github.com/tower-rs/tower) (MIT License)
- [Tower-HTTP Repository & Documentation](https://github.com/tower-rs/tower-http) (MIT License)
- [Axum Web Framework](https://github.com/tokio-rs/axum) (MIT License)
- [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio) (MIT License)
