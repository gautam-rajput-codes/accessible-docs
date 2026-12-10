# Running Embedded Migrations on Startup

> **In this page:** Learn how to embed database migration files directly into your Rust binary using SQLx macro utilities and run them automatically upon application startup for robust, zero-downtime schema management.

## Why Embed Migrations?

In production environments, deploying a backend application often involves coordinating binary releases with separate database migration scripts. This separation introduces risks: missing migration files on remote servers, version mismatches, or human error during manual script execution. 

By embedding SQL migration files directly into your compiled Rust executable via compile-time macros, your application becomes self-contained and resilient. When the server boots up, it automatically inspects the database schema version table (`_sqlx_migrations`) and safely applies any pending migrations before accepting incoming traffic.

---

## Setting Up Migration Files

First, organize your database migrations in a standard `migrations/` directory at the root of your crate. Each migration file must follow a numeric timestamp prefix convention followed by a descriptive name:

```sql
-- migrations/20260101000000_init_users.sql
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(64) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## Configuring Cargo.toml Dependencies

Ensure your `Cargo.toml` includes `sqlx` along with the appropriate database driver and runtime features:

```toml
[dependencies]
tokio = { version = "1.38", features = ["full"] }
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "macros"] }
dotenvy = "0.15"
```

---

## Executing Migrations on Startup

Use the `sqlx::migrate!()` macro to load migrations from the filesystem at compile time. Then, call `.run(&pool).await` during your application's initialization sequence before starting your web server framework (such as Axum or Actix-web).

```rust
use sqlx::PgPool;
use std::error::Error;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    // Load environment variables from .env if present
    dotenvy::dotenv().ok();

    let database_url = std::env::var("DATABASE_URL")
        .expect("DATABASE_URL environment variable must be set");
    
    // Establish the database connection pool
    let pool = PgPool::connect(&database_url).await?;

    println!("Checking and applying database migrations...");

    // Embed and run migrations automatically on startup
    sqlx::migrate!()
        .run(&pool)
        .await
        .map_err(|e| format!("Failed to run database migrations: {}", e))?;

    println!("Database migrations completed successfully.");

    // Proceed with starting your HTTP server or background workers
    Ok(())
}
```

---

## Common Pitfalls

1. **Compile-Time Directory Path**: The `sqlx::migrate!()` macro resolves the `migrations/` directory relative to the directory containing `Cargo.toml` during compilation. If you structure your project as a workspace, ensure paths align correctly.
2. **Database Privileges**: Ensure the database user connecting on startup has sufficient administrative privileges (e.g., permission to create tables and modify schema tracking tables like `_sqlx_migrations`).
3. **Initialization Order**: Always run migrations before spawning background worker pools or starting HTTP listeners that rely on the new schema structure.

---

## Open-Source References

- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx) - Official async SQL crate with compile-time safety and embedded migration support (MIT/Apache-2.0).
- [Tokio Runtime](https://github.com/tokio-rs/tokio) - Asynchronous runtime for concurrent Rust applications (MIT).
