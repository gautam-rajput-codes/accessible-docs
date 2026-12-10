# Managing Shared Clients & Background Tasks

> **In this page:** Learn how to share application-wide clients (such as HTTP clients, database pools, and caches) safely across Axum handlers using State extraction, and how to spawn and manage non-blocking background tasks using Tokio.

In modern backend architectures, web handlers frequently need access to shared resources: database connection pools, third-party HTTP API clients, Redis caches, and configuration registries. In Rust, Axum and Tokio make managing shared state and background operations type-safe, concurrent, and fearlessly concurrent without garbage collection.

---

## Sharing Clients via Axum `State`

Axum provides built-in dependency injection through the `State` extractor. By wrapping shared clients in an `Arc` (or using types like `sqlx::PgPool` and `reqwest::Client` which are internally reference-counted handles), multiple handler threads can access the same resource concurrently.

### Defining Shared Application State

```rust
use axum::{
    extract::State,
    http::StatusCode,
    routing::get,
    Json, Router,
};
use sqlx::PgPool;
use std::sync::Arc;

#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    pub http_client: reqwest::Client,
    pub config: Arc<AppConfig>,
}

pub struct AppConfig {
    pub api_timeout_secs: u64,
}

async fn check_health(
    State(state): State<AppState>,
) -> Result<Json<serde_json::Value>, StatusCode> {
    // Perform a quick database ping using the shared pool
    sqlx::query("SELECT 1")
        .execute(&state.db)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    Ok(Json(serde_json::json!({
        "status": "healthy",
        "database": "connected"
    })))
}
```

---

## Spawning Background Tasks with Tokio

Web requests often trigger asynchronous side effects—such as sending welcome emails, dispatching webhook notifications, or recording analytics—that should not block the HTTP response sent back to the client. 

Tokio provides `tokio::spawn` to run background tasks concurrently on the multi-threaded work-stealing runtime.

### Spawning a Periodic Cleanup Task

During server initialization, you can spawn detached background tasks that run for the lifetime of the application.

```rust
use tokio::time::{self, Duration};
use tracing::{error, info};

pub fn start_background_janitor(db: PgPool) {
    tokio::spawn(async move {
        let mut interval = time::interval(Duration::from_secs(300)); // Every 5 minutes

        loop {
            interval.tick().await;
            info!("Running background cache cleanup job...");

            let result = sqlx::query("DELETE FROM expired_sessions WHERE expires_at < NOW()")
                .execute(&db)
                .await;

            match result {
                Ok(res) => {
                    info!(rows_affected = res.rows_affected(), "Cleanup completed successfully");
                }
                Err(err) => {
                    error!(error = %err, "Failed to execute background cleanup task");
                }
            }
        }
    });
}
```

### Wiring State and Background Tasks in `main`

```rust
#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Initialize tracing subscriber for observability
    tracing_subscriber::fmt::init();

    // Establish database pool
    let database_url = std::env::var("DATABASE_URL").expect("DATABASE_URL must be set");
    let db = PgPool::connect(&database_url).await?;

    // Spawn background worker
    start_background_janitor(db.clone());

    // Build shared state
    let state = AppState {
        db,
        http_client: reqwest::Client::new(),
        config: Arc::new(AppConfig { api_timeout_secs: 10 }),
    };

    // Build router and attach state
    let app = Router::new()
        .route("/health", get(check_health))
        .with_state(state);

    // Bind and serve
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
    info!("Server listening on http://127.0.0.1:3000");
    axum::serve(listener, app).await?;

    Ok(())
}
```

---

## Common Pitfalls

1. **Holding `std::sync::MutexGuard` Across `.await` Points:** Standard library mutexes are not async-aware. Holding a `std::sync::Mutex` guard across an `.await` boundary can cause deadlocks or compiler errors (`Future` is not `Send`). Use `tokio::sync::Mutex` if locking across async boundaries is strictly required, or restructure your code to avoid holding locks during I/O.
2. **Orphaned Background Tasks Without Error Handling:** Background tasks spawned via `tokio::spawn` run independently. If a background task panics or fails without proper error logging (`tracing` or `log`), failures remain invisible. Always handle `Result` types inside spawned tasks explicitly.
3. **Unbounded Channels in Background Workers:** When communicating between HTTP handlers and background workers using channels (`tokio::sync::mpsc`), always use bounded channels (`mpsc::channel(capacity)`) to prevent runaway memory consumption if producers outpace consumers.

---

## Open-Source References

* [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio) (MIT License)
* [Axum Web Framework](https://github.com/tokio-rs/axum) (MIT License)
* [SQLx Async SQL Toolkit](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
* [Reqwest HTTP Client](https://github.com/seanmonstar/reqwest) (MIT / Apache-2.0)
