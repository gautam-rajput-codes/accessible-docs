# Database Health Checks & Graceful Pool Shutdown

> **In this page:** Learn how to implement reliable database health checks (`/health/ready`) in Axum using SQLx, and ensure zero-downtime graceful shutdowns by cleanly draining and closing connection pools.

---

## Overview

In production backend applications, monitoring database connectivity and ensuring clean application termination are critical. Kubernetes and container orchestrators rely on **liveness** and **readiness** probes to restart failing pods or route traffic away from draining instances. When shutting down an Axum server, abruptly terminating active database connections can corrupt in-flight transactions or cause abrupt connection resets. 

Using **Axum**, **Tokio**, and **SQLx**, we can build robust health checks and coordinate graceful connection pool shutdowns.

---

## 1. Implementing Database Health Checks

A readiness probe verifies that the application can successfully communicate with its underlying PostgreSQL or SQLite database. We can define an Axum handler that executes a lightweight query (`SELECT 1`) against the shared `sqlx::Pool`.

```rust
use axum::{
    extract::State,
    http::StatusCode,
    routing::get,
    Router,
};
use sqlx::{PgPool, Pool, Postgres};
use std::sync::Arc;

#[derive(Clone)]
struct AppState {
    db: PgPool,
}

pub fn create_router(db: PgPool) -> Router {
    let state = AppState { db };
    Router::new()
        .route("/health/live", get(liveness_probe))
        .route("/health/ready", get(readiness_probe))
        .with_state(state)
}

async fn liveness_probe() -> StatusCode {
    // Basic server up check
    StatusCode::OK
}

async fn readiness_probe(State(state): State<AppState>) -> Result<StatusCode, StatusCode> {
    // Execute a fast, low-overhead query to verify DB connection pool health
    sqlx::query("SELECT 1")
        .execute(&state.db)
        .await
        .map(|_| StatusCode::OK)
        .map_err(|err| {
            eprintln!("Database health check failed: {err}");
            StatusCode::SERVICE_UNAVAILABLE
        })
}
```

---

## 2. Graceful Pool Shutdown with Tokio

When receiving a shutdown signal (`SIGTERM` or `SIGINT`), Axum's `with_graceful_shutdown` allows in-flight HTTP requests to complete. However, we must also ensure that the SQLx connection pool is explicitly closed via `pool.close().await`, allowing active queries to finish and releasing socket connections gracefully.

```rust
use tokio::signal;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // 1. Establish database connection pool
    let database_url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://user:pass@localhost/mydb".into());
    
    let db_pool = PgPool::connect(&database_url).await?;

    // 2. Build Axum router
    let app = create_router(db_pool.clone());

    // 3. Bind listener
    let listener = tokio::net::TcpListener::bind("0.0.0.0:8080").await?;
    println!("Server running on http://0.0.0.0:8080");

    // 4. Run server with graceful shutdown coordination
    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal(db_pool))
        .await?;

    Ok(())
}

async fn shutdown_signal(db_pool: PgPool) {
    let ctrl_c = async {
        signal::ctrl_c()
            .await
            .expect("failed to install Ctrl+C handler");
    };

    #[cfg(unix)]
    let terminate = async {
        signal::unix::signal(signal::unix::SignalKind::terminate())
            .expect("failed to install signal handler")
            .recv()
            .await;
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }

    println!("Shutdown signal received, draining connection pool...");
    
    // Close the SQLx pool gracefully (waits for active connections to check in/finish)
    db_pool.close().await;
    println!("Database connection pool closed successfully.");
}
```

---

## Common Pitfalls

1. **Heavy Queries in Health Checks:** Avoid running complex queries (e.g., querying large indexed tables or heavy joins) inside `/health/ready`. Stick to `SELECT 1` or `SELECT version()`.
2. **Forgetting Pool Closure:** If you omit `db_pool.close().await`, background worker tasks or open driver connections may linger or drop abruptly during container termination.
3. **Infinite Hangs on Shutdown:** Ensure your `pool.close().await` is not blocked indefinitely by hanging transactions; configure appropriate statement and acquisition timeouts on your SQLx pool settings.

---

## Open-Source References

- [Tokio Axum Repository](https://github.com/tokio-rs/axum) — Modular, type-safe web framework for building fast web servers.
- [SQLx Repository](https://github.com/launchbadge/sqlx) — Async, pure-Rust SQL crate featuring compile-time checked queries.
- [Tokio Async Runtime](https://github.com/tokio-rs/tokio) — Asynchronous runtime for the Rust programming language.
