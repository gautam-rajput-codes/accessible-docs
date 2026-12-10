# PostgreSQL & SQLx Fundamentals

> **In this page:** Learn how to connect Rust backend applications to PostgreSQL using SQLx—an async, pure-Rust SQL gem with compile-time query checking without a heavy DSL.

---

Rust offers exceptional type safety and performance for backend web services, making PostgreSQL the relational database of choice for high-throughput, ACID-compliant data storage. **SQLx** is an async, pure-Rust SQL crate built for safety and efficiency, supporting compile-time query checking via query macros against a live database without requiring a heavy ORM code generator.

## Why SQLx with PostgreSQL?

Unlike traditional ORMs, SQLx lets you write raw SQL while ensuring type safety at compile time. 

- **Compile-Time Safety**: Using macro queries like `sqlx::query!` or `sqlx::query_as!`, SQLx connects to a running database during compilation to verify that your SQL syntax is valid and matches your Rust types.
- **Pure-Rust & Async-Native**: Built natively on [Tokio](https://github.com/tokio-rs/tokio) and [Tower](https://github.com/tower-rs/tower), avoiding blocking threads and heavy C-bindings.
- **Connection Pooling**: Out-of-the-box robust connection pooling (`PgPool`) with automatic reconnection and health checks.

---

## Adding Dependencies

To get started with SQLx and PostgreSQL, add the following to your `Cargo.toml`:

```toml
[package]
name = "rust_pg_demo"
version = "0.1.0"
edition = "2021"

[dependencies]
tokio = { version = "1.38", features = ["full"] }
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "chrono", "uuid"] }
serde = { version = "1.0", features = ["derive"] }
dotenvy = { version = "0.15" }
```

---

## Establishing a Connection Pool

The `PgPool` struct manages a pool of database connections safely across async tasks. Always load your connection string from environment variables using `dotenvy`.

```rust
use sqlx::PgPool;
use std::env;

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    // Load .env file if present
    dotenvy::dotenv().ok();
    
    let database_url = env::var("DATABASE_URL")
        .expect("DATABASE_URL environment variable must be set");

    // Create the connection pool
    let pool = PgPool::connect(&database_url).await?;

    println!("Successfully connected to PostgreSQL!");

    // Ping or query simple test
    let row: (i64,) = sqlx::query_as("SELECT 1 + 1")
        .fetch_one(&pool)
        .await?;

    println!("Database test query result: {}", row.0);

    Ok(())
}
```

---

## Executing Compile-Time Checked Queries

SQLx provides macros that verify SQL syntax against your database schema during compilation. Set the `DATABASE_URL` environment variable during build time so SQLx can inspect the database schema.

```rust
use sqlx::FromRow;
use uuid::Uuid;

#[derive(FromRow, Debug)]
struct User {
    id: Uuid,
    username: String,
    email: String,
}

async fn find_user_by_email(pool: &PgPool, email: &str) -> Result<Option<User>, sqlx::Error> {
    // query_as! enforces SQL correctness and maps columns to the User struct at compile time
    let user = sqlx::query_as!(
        User,
        r#"
        SELECT id, username, email 
        FROM users 
        WHERE email = $1
        "#,
        email
    )
    .fetch_optional(pool)
    .await?;

    Ok(user)
}
```

---

## Common Pitfalls

1. **Missing `DATABASE_URL` during build**: Compile-time checked macros (`query!`, `query_as!`) require `DATABASE_URL` to be present in your environment when running `cargo build`. If offline, use `sqlx-data.json` cached queries.
2. **Connection Leakage**: Always pass `&PgPool` (which is cheaply clonable and internally reference-counted) instead of checking out individual connections unless performing explicit multi-statement transactions.
3. **Mismatched Nullability**: PostgreSQL nullable columns must map to `Option<T>` in Rust structs when using compile-time checked queries, or SQLx will fail compilation due to type mismatch.

---

## Open-Source References

- [launchbadge/sqlx GitHub Repository](https://github.com/launchbadge/sqlx)
- [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio)
- [PostgreSQL Official Documentation](https://www.postgresql.org/docs/)
- [Dotenvy Crate Documentation](https://docs.rs/dotenvy)
