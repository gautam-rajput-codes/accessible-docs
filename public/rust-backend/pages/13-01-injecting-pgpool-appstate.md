# Injecting PgPool into Axum AppState

> **In this page:** Learn how to instantiate a **[SQLx](https://github.com/launchbadge/sqlx)** PostgreSQL connection pool (`PgPool`) and inject it safely into **[Axum](https://github.com/tokio-rs/axum)** application state for asynchronous request handling across **[Tokio](https://github.com/tokio-rs/tokio)** worker threads.

---

When building a high-performance backend in Rust, sharing resources like database connection pools across HTTP handlers is a fundamental architecture requirement. In an **[Axum](https://github.com/tokio-rs/tokio)** web application, application state sharing is achieved using the `State` extractor combined with an `Arc`-backed or cheaply cloneable state container.

---

## 1. Setting Up Cargo Dependencies

To connect to PostgreSQL using **[SQLx](https://github.com/launchbadge/sqlx)** and serve requests with **[Axum](https://github.com/tokio-rs/axum)** on **[Tokio](https://github.com/tokio-rs/tokio)**, add the required crates to your `Cargo.toml`:

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "macros"] }
serde = { version = "1.0", features = ["derive"] }
dotenvy = "0.15"
```

---

## 2. Defining AppState and Initializing PgPool

Because **[SQLx](https://github.com/launchbadge/sqlx)**'s `PgPool` wraps an internal `Arc` pointer, it is naturally `Send + Sync` and very cheap to clone. We can embed it directly inside our application state struct.

```rust
use axum::{
    extract::State,
    http::StatusCode,
    routing::get,
    Router,
};
use sqlx::PgPool;

#[derive(Clone)]
pub struct AppState {
    pub pool: PgPool,
}

pub async fn build_router(pool: PgPool) -> Router {
    let state = AppState { pool };

    Router::new()
        .route("/health", get(health_check_handler))
        .with_state(state)
}

async fn health_check_handler(
    State(state): State<AppState>,
) -> Result<String, StatusCode> {
    sqlx::query("SELECT 1")
        .execute(&state.pool)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    Ok(String::from("Database connection healthy!"))
}
```

---

## 3. Connecting in `main.rs` and Starting the Server

In your application entry point, load environment variables, establish the database pool connection, and pass it into your router builder before serving via **[Tokio](https://github.com/tokio-rs/tokio)**.

```rust
#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    dotenvy::dotenv().ok();
    let database_url = std::env::var("DATABASE_URL")
        .expect("DATABASE_URL environment variable must be set");

    // Establish PostgreSQL connection pool
    let pool = PgPool::connect(&database_url).await?;

    // Build Axum router with injected state
    let app = build_router(pool).await;

    // Bind listener and run server
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
    println!("Server running on http://127.0.0.1:3000");
    axum::serve(listener, app).await?;

    Ok(())
}
```

---

## 4. Common Pitfalls

1. **Forgetting `#[derive(Clone)]` on AppState**: Axum's `with_state` requires the state type `T` to implement `Clone` because it clones the state handle for each thread/task route handler execution.
2. **Creating a Pool Per Request**: Never call `PgPool::connect()` inside an individual request handler. Doing so opens and closes TCP sockets on every request, exhausting database connections and tanking throughput.
3. **Ignoring Connection Pool Limits**: Default pool sizes might not match your database's `max_connections` setting. Configure `.max_connections(50)` explicitly on `PgPoolOptions` under heavy concurrent load.

---

## Open-Source References

- **[Axum Repository](https://github.com/tokio-rs/axum)**: Ergonomic, modular web framework built on Tower and Tokio.
- **[SQLx Repository](https://github.com/launchbadge/sqlx)**: Pure-Rust, async SQL toolkit with compile-time checked queries.
- **[Tokio Repository](https://github.com/tokio-rs/tokio)**: Asynchronous runtime for the Rust programming language.
