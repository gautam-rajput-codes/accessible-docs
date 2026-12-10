# Schema Migrations & Modeling

> **In this page:** Discover how to manage database schema evolution safely in Rust using version-controlled migrations and map your relational data models effectively into idiomatic Rust structs.

---

## Why Schema Migrations Matter

In modern backend development, applications evolve rapidly. Hardcoding database creation scripts or modifying live databases directly leads to inconsistent environments, broken deployments, and data corruption. **Schema migrations** provide a deterministic, version-controlled history of your database schema changes over time.

When building Rust backends with asynchronous runtimes like **Tokio**, robust toolsets such as **SQLx**, **Diesel**, or **SeaORM** allow you to integrate migrations directly into your application startup or CI/CD pipelines.

---

## Setting Up Migrations with SQLx

SQLx provides compile-time checked queries and built-in migration support using plain SQL files. First, include `sqlx` in your `Cargo.toml`:

```toml
[dependencies]
tokio = { version = "1.0", features = ["full"] }
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "sqlite", "macros"] }
```

### Creating a Migration File

Migrations are typically stored in a `migrations/` directory. Each migration consists of an upward script (`.sql`) to apply changes and optionally a downward script to revert them.

```sql
-- migrations/20261210000001_create_users.sql
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

To run migrations programmatically at startup:

```rust
use sqlx::sqlite::SqlitePool;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let pool = SqlitePool::connect("sqlite::memory:").await?;

    // Run pending migrations from the ./migrations folder
    sqlx::migrate!("./migrations").run(&pool).await?;

    println!("Database migrated successfully!");
    Ok(())
}
```

---

## Data Modeling: Mapping SQL to Rust Structs

Once your schema is defined, you map database rows to strongly-typed Rust structs using derive macros:

```rust
use sqlx::FromRow;
use chrono::{DateTime, Utc};

#[derive(FromRow, Debug, Clone)]
pub struct User {
    pub id: i64,
    pub username: String,
    pub email: String,
    pub created_at: DateTime<Utc>,
}
```

This guarantees type safety: if a column type in your SQL schema changes (e.g., from `TEXT` to `INTEGER`), SQLx's compile-time verification catches the mismatch before runtime.

---

## Common Pitfalls

1. **Destructive Migrations Without Backups:** Renaming columns or dropping tables without a backward-compatible migration strategy will fail in production.
2. **Mixing Schema Changes and Data Logic:** Keep structural DDL statements (`CREATE TABLE`, `ALTER TABLE`) separate from data manipulation DML (`INSERT`, `UPDATE`).
3. **Ignoring Concurrency:** Ensure migration runners acquire proper database locks to prevent race conditions when multiple app instances start simultaneously.

---

## Open-Source References

- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
- [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio) (MIT)
- [Diesel ORM & Query Builder](https://github.com/diesel-rs/diesel) (MIT / Apache-2.0)
- [SeaORM Async ORM](https://github.com/SeaQL/sea-orm) (MIT / Apache-2.0)
