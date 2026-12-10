# Sharing State with State<T> and Arc

> **In this page:** Learn how to share application state across multiple asynchronous handlers in Axum using `State<T>` and `Arc<T>`, enabling safe concurrent access to database pools and configuration.

When building web servers with **Axum** and **Tokio**, handlers often need access to shared resources like database connection pools (`sqlx::PgPool`), configuration settings, or caching clients (`redis::Client`). Because Axum handlers can be executed concurrently across multiple threads in the Tokio runtime, shared data must be thread-safe (`Send + Sync`) and cheaply cloneable.

## The Role of `Arc<T>` and Axum's `State<T>`

Rust's ownership model prevents multiple variables from mutating data simultaneously without synchronization. To share read-only or internally synchronized state across request handlers, we wrap our data in an `std::sync::Arc<T>` (Atomic Reference Counted pointer). 

Axum simplifies dependency injection via the `State<T>` extractor. When you attach state to your router using `.with_state(state)`, Axum automatically injects `State(state)` into any handler requesting it as an argument.

## Practical Example: Sharing a Database Pool

Here is how to set up an Axum application that shares an `sqlx::PgPool` and custom application configuration across handlers using `Arc` and `State`:

```rust
use axum::{
    extract::State,
    http::StatusCode,
    routing::get,
    Router,
};
use std::sync::Arc;
use sqlx::PgPool;

// Define your shared application state struct
#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    pub config: Arc<AppConfig>,
}

pub struct AppConfig {
    pub environment: String,
    pub max_connections: u32,
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // 1. Initialize database pool and configuration
    let database_url = std::env::var("DATABASE_URL").unwrap_or_else(|_| "postgres://localhost/mydb".into());
    let db = PgPool::connect(&database_url).await?;
    
    let config = Arc::new(AppConfig {
        environment: "production".into(),
        max_connections: 10,
    });

    // 2. Wrap state into AppState
    let state = AppState { db, config };

    // 3. Build router and attach state
    let app = Router::new()
        .route("/health", get(health_check_handler))
        .with_state(state);

    // 4. Run server with Tokio
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
    println!("Server running on http://127.0.0.1:3000");
    axum::serve(listener, app).await?;

    Ok(())
}

// Handler utilizing State extractor
async fn health_check_handler(
    State(state): State<AppState>,
) -> Result<String, StatusCode> {
    // sqlx::PgPool already implements internal Arc cloning, so it's cheap to clone
    let _row: (i64,) = sqlx::query_as("SELECT 1")
        .fetch_one(&state.db)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    Ok(format!("Database connected! Environment: {}", state.config.environment))
}
```

## Why `PgPool` Doesn't Always Need Explicit `Arc`

Many popular Rust ecosystem crates—such as `sqlx::PgPool`, `reqwest::Client`, and `redis::Client`—already encapsulate reference counting internally. You can clone them cheaply without wrapping them in an explicit `std::sync::Arc`. However, custom configuration structs or shared mutable state (`tokio::sync::Mutex` or `RwLock`) do require explicit wrapping.

## Common Pitfalls

1. **Forgetting `Clone` on State**: Axum's `with_state` and handler extractors require your state struct to implement `Clone`. If your state contains types that are not easily cloneable, wrap them in `Arc`.
2. **Blocking the Runtime**: Performing heavy synchronous computations inside state handlers can starve the Tokio worker threads. Use `tokio::task::spawn_blocking` for CPU-bound tasks.
3. **Deadlocks with Mutexes**: If using `tokio::sync::Mutex` inside shared state across await points, be mindful of lock contention and hold durations.

## Open-Source References

- [Tokio RS / Axum GitHub Repository](https://github.com/tokio-rs/axum)
- [Tokio Asynchronous Runtime Documentation](https://tokio.rs/)
- [SQLx SQL Toolkit Documentation](https://github.com/launchbadge/sqlx)
