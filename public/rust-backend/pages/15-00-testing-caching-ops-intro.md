# Testing, Caching & Operations

> **In this page:** Master the foundational practices for testing robust Axum and SQLx backends, implementing performant caching with Redis or in-memory layers, and deploying production-ready Rust services securely.

---

## Introduction to Production Readiness

Writing a resilient Rust backend goes beyond compiling successfully. In this chapter, we explore the lifecycle of a production service: comprehensive unit and integration testing of HTTP routes and databases, lowering latency via efficient caching strategies, and orchestrating robust operational practices like structured logging, metrics, and containerized deployments.

---

## 1. Testing Axum Endpoints & Databases

Testing asynchronous web services requires setting up isolated test environments. Using `sqlx` with SQLite in-memory or ephemeral PostgreSQL containers allows us to run fast, deterministic database tests.

```rust
// Cargo.toml dependencies (dev-dependencies)
// [dev-dependencies]
// tokio = { version = "1.0", features = ["full"] }
// axum = "0.7"
// sqlx = { version = "0.8", features = ["sqlite", "runtime-tokio", "macros"] }

use axum::{
    routing::get,
    Router,
};
use sqlx::SqlitePool;

async fn health_check(sqlx::extract::State(pool): sqlx::extract::State<SqlitePool>) -> &'static str {
    // Perform a lightweight query to verify DB connectivity
    let _ = sqlx::query("SELECT 1").execute(&pool).await;
    "OK"
}

pub fn app(pool: SqlitePool) -> Router {
    Router::new()
        .route("/health", get(health_check))
        .with_state(pool)
}

#[tokio::test]
async fn test_health_check() {
    let pool = SqlitePool::connect("sqlite::memory:").await.unwrap();
    sqlx::migrate!("./migrations").run(&pool).await.unwrap();

    let app = app(pool);
    // Use tower::ServiceExt or axum-test utilities for integration testing
}
```

---

## 2. Caching Strategies with Tower & Redis

To protect databases from high-traffic spikes, caching frequent read queries or implementing rate-limiting layers using `tower` middleware and `redis` prevents resource exhaustion.

```rust
use std::time::Duration;
use tower_governor::{governor::GovernorConfigBuilder, GovernorLayer};

// Example setup of rate limiting middleware using tower-governor
pub fn rate_limit_layer() -> GovernorLayer<
    tower_governor::key_extractor::PeerIpKeyExtractor,
    tower_governor::middleware::NoOpMiddleware,
> {
    let governor_conf = GovernorConfigBuilder::default()
        .per_second(2)
        .burst_size(5)
        .finish()
        .unwrap();

    GovernorLayer {
        config: std::sync::Arc::new(governor_conf),
    }
}
```

---

## Common Pitfalls

- **Shared State in Tests:** Running parallel tests against a shared database instance without proper transaction rollbacks or isolated schemas leads to race conditions and flaky test suites.
- **Ignoring Connection Pool Limits:** Unbounded connection pools in production can overwhelm database servers under high load; always configure appropriate `max_connections` and acquire timeouts.

---

## Open-Source References

- [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio)
- [Axum Web Framework](https://github.com/tokio-rs/axum)
- [Tower Middleware Ecosystem](https://github.com/tower-rs/tower)
- [SQLx SQL Toolkit](https://github.com/launchbadge/sqlx)
- [Tower Governor Rate Limiter](https://github.com/DavidB2/tower-governor)
