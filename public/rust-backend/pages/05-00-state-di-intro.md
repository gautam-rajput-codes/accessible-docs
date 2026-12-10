# State & Dependency Injection

> **In this page:** Learn how to share application state, database connection pools, and configuration across HTTP handlers in Axum using `State` extractors and clean dependency injection patterns.

---

## The Need for Shared State

In a real-world backend application, HTTP handlers rarely operate in a vacuum. They need access to:
- A database connection pool (e.g., SQLx `PgPool`)
- Application configuration (e.g., environment variables, feature flags)
- External service clients (e.g., Redis, SMTP, third-party HTTP clients)

In Rust web frameworks like **Axum** (built on **Tokio** and **Tower**), sharing state safely across asynchronous worker threads requires leveraging Rust's concurrency guarantees: `Send`, `Sync`, and thread-safe reference counting via `std::sync::Arc`.

---

## Defining and Injecting State

Axum makes state injection straightforward through the `State` extractor. First, define an application state struct containing your shared resources wrapped in thread-safe wrappers where appropriate.

```rust
use sqlx::PgPool;
use std::sync::Arc;

#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    pub config: Arc<AppConfig>,
}

pub struct AppConfig {
    pub max_upload_size: usize,
    pub environment: String,
}
```

Notice that `AppState` itself must implement `Clone` because Axum clones the state reference for each incoming request handler that requests it. `PgPool` and `Arc` are both cheap to clone.

---

## Wiring State into the Router

Once your state struct is defined, you attach it to your Axum router using `.with_state()`.

```rust
use axum::{
    extract::State,
    routing::get,
    Router,
};
use std::sync::Arc;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // 1. Initialize database pool
    let db = PgPool::connect("postgres://user:pass@localhost/db").await?;
    
    // 2. Build configuration
    let config = Arc::new(AppConfig {
        max_upload_size: 1024 * 1024 * 5,
        environment: "development".into(),
    });

    let state = AppState { db, config };

    // 3. Build router and attach state
    let app = Router::new()
        .route("/health", get(health_check))
        .with_state(state);

    // 4. Run listener with Tokio
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3080").await?;
    axum::serve(listener, app).await?;

    Ok(())
}

async fn health_check(State(state): State<AppState>) -> &'static str {
    // Access database or config via state
    if state.config.environment == "development" {
        "Healthy (Dev Mode)"
    } else {
        "Healthy"
    }
}
```

---

## Dependency Injection & Testability

For robust testing, avoid tightly coupling handlers to concrete global state. Instead, use traits or modular state structs so you can substitute mock database pools or service clients during unit and integration tests.

---

## Common Pitfalls

1. **Forgetting `.clone()` on State Fields:** If your state contains custom types that do not implement `Clone`, `.with_state()` compilation will fail. Ensure all fields implement `Clone` or use `Arc`.
2. **Blocking the Tokio Runtime:** Performing synchronous blocking I/O or heavy computation inside handlers accessing state will stall the Tokio worker threads. Use `tokio::task::spawn_blocking` for CPU-bound tasks.
3. **Circular Dependencies in Arc:** Creating cyclic references with `Arc` and `Mutex` will leak memory and cause deadlocks. Keep your state DAG strictly acyclic.

---

## Open-Source References

- [tokio-rs/axum](https://github.com/tokio-rs/axum) - Ergonomic and modular web framework for Rust
- [tokio-rs/tokio](https://github.com/tokio-rs/tokio) - Asynchronous runtime for Rust
- [launchbadge/sqlx](https://github.com/launchbadge/sqlx) - Async, pure-Rust SQL toolkit for PostgreSQL, MySQL, and SQLite
