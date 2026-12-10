# Managing Shared Clients & Background Tasks

> **In this page:** Learn how to share connection pools, HTTP clients, and run concurrent background workers using Axum state and Tokio task spawning safely.

---

## Introduction to Shared State & Lifetimes

In modern web backends, handlers frequently need access to shared resources such as database connection pools (`sqlx::PgPool`), HTTP clients (`reqwest::Client`), or configuration caches. In Rust, sharing these resources across asynchronous request handlers requires cheap cloning and thread-safe ownership. 

Axum simplifies this via `State<T>`, which relies on `Arc` internally or expects your shared state struct to wrap handles in `Arc` or be cheaply cloneable. Because Tokio futures can move across threads, any shared state must satisfy `Send + Sync + 'static`.

---

## Sharing HTTP Clients & Connection Pools in Axum

To share multiple clients (like a database pool and an external API client), bundle them into an application state struct.

```rust
use axum::{
    extract::State,
    routing::get,
    Router,
};
use std::sync::Arc;

#[derive(Clone)]
pub struct AppState {
    pub db: sqlx::PgPool,
    pub http_client: reqwest::Client,
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let db = sqlx::PgPool::connect("postgres://user:pass@localhost/db").await?;
    let http_client = reqwest::Client::new();

    let state = AppState { db, http_client };

    let app = Router::new()
        .route("/health", get(health_check))
        .with_state(state);

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
    axum::serve(listener, app).await?;
    Ok(())
}

async fn health_check(State(state): State<AppState>) -> &'static str {
    // Both state.db and state.http_client are ready for use
    "OK"
}
```

---

## Spawning Background Tasks with Tokio

Sometimes handlers need to trigger background work (e.g., sending emails, metrics aggregation, or webhook dispatching) without blocking the HTTP response. You can spawn detached asynchronous tasks using `tokio::spawn` by cloning the necessary state handles.

```rust
use axum::{
    extract::State,
    routing::post,
    Json, Router,
};
use serde::Deserialize;

#[derive(Clone)]
struct AppState {
    db: sqlx::PgPool,
}

#[derive(Deserialize)]
struct SignupPayload {
    email: String,
}

async fn signup_handler(
    State(state): State<AppState>,
    Json(payload): Json<SignupPayload>,
) -> &'static str {
    // Clone state handles for the background task
    let db = state.db.clone();
    let email = payload.email.clone();

    // Spawn background task so HTTP response returns immediately
    tokio::spawn(async move {
        if let Err(err) = send_welcome_email(&db, &email).await {
            eprintln!("Failed to send welcome email to {}: {}", email, err);
        }
    });

    "User registered successfully"
}

async fn send_welcome_email(db: &sqlx::PgPool, email: &str) -> Result<(), sqlx::Error> {
    // Simulate background database logging or email dispatch
    tokio::time::sleep(std::time::Duration::from_secs(1)).await;
    Ok(())
}
```

---

## Common Pitfalls

1. **Unbounded Task Spawning:** Spawning an unconstrained number of background tasks via `tokio::spawn` under high traffic can exhaust system file descriptors or memory. Use channels (`tokio::sync::mpsc`) or worker pools when processing heavy workloads.
2. **Missing `Send + Sync` Bounds:** If you include a non-thread-safe type (like `std::cell::RefCell`) inside your shared state struct, the compiler will reject it when attempting to share across Tokio worker threads. Always use thread-safe primitives like `std::sync::Arc`, `tokio::sync::Mutex`, or atomic types.
3. **Forgetting to Clone State Handles:** Passing fields out of `State` into a spawned future without `.clone()` will cause lifetime and ownership errors because the future outlives the request scope.

---

## Open-Source References

- **Axum:** [tokio-rs/axum (MIT)](https://github.com/tokio-rs/axum)
- **Tokio:** [tokio-rs/tokio (MIT)](https://github.com/tokio-rs/tokio)
- **SQLx:** [launchbadge/sqlx (MIT / Apache-2.0)](https://github.com/launchbadge/sqlx)
- **Reqwest:** [seanmonstar/reqwest (MIT / Apache-2.0)](https://github.com/seanmonstar/reqwest)
