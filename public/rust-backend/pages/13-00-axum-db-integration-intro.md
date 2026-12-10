# Integrating Databases with Axum

> **In this page:** Learn how to connect your Axum web application to asynchronous databases using SQLx and connection pooling, manage shared database state safely across threads using Axum's `State` extractor, and handle database integration idiomatically.

## Architectural Overview

Building a robust backend with Axum requires decoupling your HTTP routing layer from your persistence layer. Because Axum handles requests asynchronously across multiple threads spawned by Tokio, your database connection must be thread-safe, non-blocking, and shareable across handlers. 

The standard approach in the Axum ecosystem uses SQLx with a managed connection pool (`sqlx::Pool`). By wrapping the pool in an `Arc` (which `sqlx::Pool` already is internally) and injecting it via Axum's `State` extractor, every HTTP handler can safely check out database connections concurrently without blocking the async runtime or creating connection bottlenecks.

```mermaid
flowchart LR
    Client["HTTP Client"] -->|Request| Axum["Axum Router"]
    Axum -->|State Extractor| Handler["Route Handler"]
    Handler -->|Connection Pool| SQLx["SQLx Pool"]
    SQLx -->|Async I/O| DB[(PostgreSQL / SQLite)]
```

## Setting Up Dependencies

To begin, configure your `Cargo.toml` with `axum`, `tokio`, `sqlx`, and serialization utilities. We enable the runtime and TLS features for SQLx to support asynchronous PostgreSQL interactions.

```toml
[package]
name = "axum-db-guide"
version = "0.1.0"
edition = "2021"

[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "chrono"] }
serde = { version = "1.0", features = ["derive"] }
```

## Initializing and Sharing Connection State

In your `main.rs`, establish the connection pool during application startup and pass it to the Axum router using `.with_state()`. Handlers can then access the pool via `State<AppState>`.

```rust
use axum::{
    extract::State,
    routing::get,
    Router,
};
use sqlx::PgPool;

#[derive(Clone)]
struct AppState {
    db: PgPool,
}

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    // Establish a connection pool to PostgreSQL
    let database_url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://postgres:password@localhost/mydb".to_string());
    
    let db = PgPool::connect(&database_url).await?;
    let state = AppState { db };

    // Build router and inject state
    let app = Router::new()
        .route("/health", get(health_check))
        .with_state(state);

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    println!("Server running on http://127.0.0.1:3000");
    axum::serve(listener, app).await.unwrap();

    Ok(())
}

async fn health_check(State(state): State<AppState>) -> &'static str {
    // Quick connectivity query check
    match sqlx::query("SELECT 1").execute(&state.db).await {
        Ok(_) => "Database is healthy",
        Err(_) => "Database connection failed",
    }
}
```

## Common Pitfalls

1. **Blocking the Tokio Runtime:** Never use synchronous database drivers (like traditional synchronous Diesel connection pools without async wrappers) inside async Axum handlers without `tokio::task::spawn_blocking`. Always prefer native asynchronous drivers like SQLx or SeaORM.
2. **Exhausting Connection Pools:** Opening a new database connection per incoming HTTP request will quickly exhaust your database server's max connection limit. Always share a single application-wide `Pool` instance via `State`.
3. **Ignoring Compile-Time SQL Verification:** SQLx offers compile-time query verification macros (`sqlx::query!`) that check queries against live database schemas. Neglecting query checks can result in unexpected runtime panics due to schema drift.

## Open-Source References

- [Tokio Axum GitHub Repository](https://github.com/tokio-rs/axum)
- [SQLx Asynchronous SQL Toolkit](https://github.com/launchbadge/sqlx)
- [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio)
- [SeaORM ORM built on SQLx](https://github.com/SeaQL/sea-orm)
