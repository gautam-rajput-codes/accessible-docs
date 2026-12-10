# Integrating Databases with Axum

> **In this page:** Learn how to wire up asynchronous database connection pools (using **[SQLx](https://github.com/launchbadge/sqlx)**, **[Diesel](https://github.com/diesel-rs/diesel)**, or **[SeaORM](https://github.com/SeaQL/sea-orm)**) into **[Axum](https://github.com/tokio-rs/axum)** application state for seamless request-scoped data access.

---

Connecting your web server to a database is one of the most critical phases in backend development. In an **[Axum](https://github.com/tokio-rs/axum)** application built on **[Tokio](https://github.com/tokio-rs/tokio)**, database connection pools are typically shared globally across all incoming HTTP requests via Axum's built-in state extraction mechanism (`State<T>`).

---

## 1. Sharing the Connection Pool via AppState

To make a database connection pool accessible inside your handler functions without locking or global state anti-patterns, wrap your pool in an application state struct. **[SQLx](https://github.com/launchbadge/sqlx)** pools are internally thread-safe (`Send + Sync`) and cheap to clone because they wrap an `Arc` pointer.

```rust
use axum::{
    extract::State,
    http::StatusCode,
    routing::get,
    Router,
};
use sqlx::{Pool, Postgres, PgPool};
use std::sync::Arc;

#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
}

pub async fn create_router(db: PgPool) -> Router {
    let state = AppState { db };

    Router::new()
        .route("/users", get(list_users))
        .with_state(state)
}

async fn list_users(
    State(state): State<AppState>,
) -> Result<String, StatusCode> {
    // Querying the database using the shared pool
    let count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM users")
        .fetch_one(&state.db)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    Ok(format!("Total users: {}", count.0))
}
```

---

## 2. Handler-Level Queries & Error Mapping

Handlers receive the pool via `State`, acquire connections or execute queries directly on the pool reference, and map database errors into proper HTTP responses using Axum's `IntoResponse` trait.

```rust
use axum::response::{IntoResponse, Response};

pub enum AppError {
    Sqlx(sqlx::Error),
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        match self {
            AppError::Sqlx(_) => StatusCode::INTERNAL_SERVER_ERROR.into_response(),
        }
    }
}
```

---

## 3. Common Pitfalls

1. **Not Sharing the Pool**: Attempting to create a new database connection per request will quickly exhaust database socket limits and severely degrade latency. Always use a shared connection pool (`PgPool`, `SqlitePool`, etc.).
2. **Blocking the Tokio Runtime**: If using synchronous database drivers (like older synchronous configurations), ensure blocking calls are wrapped in `tokio::task::spawn_blocking` to avoid starving async worker threads.
3. **Leaning on Unbounded Connections**: Configure `.max_connections()` on your pool to match your database server limits and expected concurrency load.

---

## ## Open-Source References

- **[Axum Repository](https://github.com/tokio-rs/axum)**: Modular web framework built with Tower and Tokio.
- **[SQLx Repository](https://github.com/launchbadge/sqlx)**: Async, pure-Rust SQL crate with compile-time query checking.
- **[Tokio Repository](https://github.com/tokio-rs/tokio)**: Asynchronous runtime for the Rust programming language.
