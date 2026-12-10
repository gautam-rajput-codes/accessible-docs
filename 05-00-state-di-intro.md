# State & Dependency Injection

> **In this page:** Understand how Rust backend frameworks manage application state, share resources safely across asynchronous threads using thread-safe reference counting, and implement ergonomic dependency injection without heavy runtime containers.

---

In asynchronous Rust backends like **Axum** or **Actix-web**, handling HTTP requests concurrently means multiple worker threads or tasks frequently need access to shared resources: database connection pools, configuration settings, HTTP clients, or authentication caches. 

Because Rust enforces strict ownership and borrowing rules at compile time, sharing mutable or immutable state across asynchronous boundaries requires explicit synchronization primitives. This chapter explores how to manage application state and implement clean, testable dependency injection (DI) using solely idiomatic, open-source Rust patterns.

---

## The Core Primitive: `Arc` and `Send + Sync`

Rust's concurrency model relies on two primary traits:
- **`Send`**: Indicates that ownership of a type can be transferred safely across thread boundaries.
- **`Sync`**: Indicates that it is safe for multiple threads to reference the same value concurrently (i.e., `&T` is `Send`).

To share read-only or internally synchronized state across asynchronous request handlers running on a Tokio multi-thread runtime, we wrap our data structures in **`std::sync::Arc`** (Atomically Reference Counted).

### Example: Basic Application State

```rust
use std::sync::Arc;
use sqlx::SqlitePool;

/// Shared application state container
pub struct AppState {
    pub db_pool: SqlitePool,
    pub app_name: String,
    pub max_upload_size: usize,
}

/// Type alias for shared state wrapped in Arc
pub type SharedState = Arc<AppState>;
```

---

## State Management in Axum

Axum natively integrates with state sharing through the `.with_state()` router method. Handlers extract state using the `State<T>` extractor. Axum automatically clones the `Arc` reference for each request handler invocation, ensuring zero-cost cloning of the reference pointer.

### Example: Injecting State into Handlers

```rust
use axum::{
    extract::State,
    routing::get,
    Router, Json, http::StatusCode,
};
use serde::Serialize;
use std::sync::Arc;

#[derive(Serialize)]
pub struct StatusResponse {
    app: String,
    status: String,
}

async fn health_check(
    State(state): State<SharedState>,
) -> Result<Json<StatusResponse>, StatusCode> {
    // Access configuration or connection pool from state
    Ok(Json(StatusResponse {
        app: state.app_name.clone(),
        status: "healthy".to_string(),
    }))
}

pub fn create_router(state: SharedState) -> Router {
    Router::new()
        .route("/health", get(health_check))
        .with_state(state)
}
```

---

## Dependency Injection: Manual vs. Automated

Unlike dynamic languages or heavy framework containers (like Spring or NestJS), Rust backends generally favor **explicit manual dependency injection** or trait-based abstractions. This keeps compilation fast, avoids magic reflection, and makes unit testing trivial.

### Trait-Based Services for Testability

To decouple handlers from concrete database implementations or external APIs, define repository and service traits.

```rust
use async_trait::async_trait;

#[async_trait]
pub trait UserRepository: Send + Sync {
    async fn find_user_by_id(&self, id: i64) -> Result<Option<String>, sqlx::Error>;
}

pub struct SqliteUserRepository {
    pool: sqlx::SqlitePool,
}

#[async_trait]
impl UserRepository for SqliteUserRepository {
    async fn find_user_by_id(&self, id: i64) -> Result<Option<String>, sqlx::Error> {
        let row: Option<(String,)> = sqlx::query_as(
            "SELECT username FROM users WHERE id = ?"
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(|r| r.0))
    }
}
```

By storing dynamic trait objects (`Arc<dyn UserRepository>`) or concrete service structs inside `AppState`, handlers can invoke business logic cleanly without knowing whether they are interacting with a real database or a mock implementation during tests.

---

## Common Pitfalls

1. **Deadlocks with `std::sync::Mutex` across `.await` points**: Never hold a standard synchronous mutex guard across an asynchronous `.await` boundary, as it can block the underlying Tokio worker thread. Use `tokio::sync::Mutex` if locking must span across await points.
2. **Unbounded Cloning**: While cloning `Arc` is cheap, avoid cloning large internal data structures or strings unnecessarily inside tight loops.
3. **Missing `Send + Sync` bounds**: When adding custom types to shared state, ensure all fields implement `Send + Sync` so Axum or Tokio can compile across multi-threaded runtimes.

---

## Open-Source References

- [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio) (MIT)
- [Axum Web Framework State Documentation](https://github.com/tokio-rs/axum) (MIT)
- [SQLx Rust SQL Toolkit](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
- [Tower Service Abstraction](https://github.com/tower-rs/tower) (MIT)
