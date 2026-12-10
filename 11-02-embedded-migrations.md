# Running Embedded Migrations on Startup

> **In this page:** Learn how to embed SQL migration files directly into your compiled Rust binary using SQLx (`launchbadge/sqlx`) and execute them automatically when your backend application starts up in production.

---

## 1. Why Embed Migrations?

In production deployments, keeping database schema migrations synchronized with your application code is critical. While running `sqlx migrate run` via CLI during a CI/CD pipeline is common, embedding migrations directly into the binary offers several robust advantages:
- **Self-Contained Deployments:** Your Docker container or single compiled binary contains everything needed to initialize, verify, or update the database schema without needing external files or a separate CLI installation.
- **Zero Drift:** Prevents runtime errors and version mismatches where application code expects a new table or column that hasn't been migrated yet.
- **Simplified Startup Sequence:** The backend verifies and applies pending database migrations asynchronously right before binding to its TCP port and starting the HTTP server (e.g., Axum).

---

## 2. Cargo Dependencies and Configuration

To use compile-time embedded migrations with SQLx, ensure your `Cargo.toml` includes the `migrate` feature alongside your chosen database driver (such as `postgres` or `sqlite`).

```toml
[package]
name = "rust_backend_app"
version = "0.1.0"
edition = "2021"

[dependencies]
tokio = { version = "1.38", features = ["full"] }
axum = "0.7"
sqlx = { version = "0.8", features = ["runtime-tokio-rustls", "postgres", "migrate"] }
dotenvy = "0.15"
tracing = "0.1"
tracing-subscriber = "0.3"
```

---

## 3. Organizing Migration Files

SQLx expects migrations to be placed in a `migrations/` directory at the root of your crate. Each file must be named with a numeric timestamp prefix followed by an underscore and a descriptive name.

```text
rust_backend_app/
├── Cargo.toml
├── .env
├── migrations/
│   ├── 20260101000001_init_users.sql
│   └── 20260101000002_add_posts.sql
└── src/
    └── main.rs
```

Each migration file contains standard SQL statements:

```sql
-- migrations/20260101000001_init_users.sql
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 4. Implementing Embedded Migrations in Rust

Using the `sqlx::migrate!()` macro, SQLx embeds all files in the `./migrations` folder into your executable at compile time. At startup, you pass your `Pool<Postgres>` to `sqlx::migrate!().run(&pool).await`.

```rust
use sqlx::PgPool;
use std::env;
use tracing::{info, error};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Initialize subscriber for structured logging
    tracing_subscriber::fmt::init();

    // Load environment variables from .env if present
    dotenvy::dotenv().ok();
    let database_url = env::var("DATABASE_URL")
        .expect("DATABASE_URL environment variable must be set");

    info!("Connecting to PostgreSQL database pool...");
    let pool = PgPool::connect(&database_url).await?;

    info!("Running embedded database migrations automatically...");
    // The migrate! macro embeds files from ./migrations into the binary at compile time
    sqlx::migrate!("./migrations")
        .run(&pool)
        .await
        .map_err(|e| {
            error!("Failed to execute database migrations: {}", e);
            e
        })?;

    info!("All database migrations applied successfully. Starting HTTP server...");

    // Example Axum router setup can be initialized here
    // let app = axum::Router::new().route("/", axum::routing::get(|| async { "Hello, Rust!" }));
    // let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    // axum::serve(listener, app).await.unwrap();

    Ok(())
}
```

---

## 5. Common Pitfalls & Best Practices

- **Incorrect Relative Path in Macro:** `sqlx::migrate!()` resolves paths relative to `CARGO_MANIFEST_DIR` at compile time. If your `migrations/` folder is located in a workspace root or subcrate, specify the correct relative path or use `sqlx::migrate!()` without arguments if migrations are adjacent to `Cargo.toml`.
- **Concurrent Startup Race Conditions:** In horizontally scaled cloud deployments (e.g., Kubernetes with multiple replicas starting simultaneously), multiple backend instances might attempt to apply migrations concurrently. SQLx uses advisory locks internally for PostgreSQL to prevent race conditions, but ensure your database user has sufficient DDL privileges.
- **Irreversible Production Errors:** Embedded migrations applied on startup cannot be easily rolled back automatically if a migration fails halfway. Always test migrations thoroughly in staging environments before deploying updates to production.

---

## ## Open-Source References

- [launchbadge/sqlx GitHub Repository](https://github.com/launchbadge/sqlx)
- [SQLx Migration Documentation & API Reference](https://docs.rs/sqlx/latest/sqlx/migrate/index.html)
- [Tokio Asynchronous Runtime Documentation](https://tokio.rs/)
