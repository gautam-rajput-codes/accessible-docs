# Choosing a Database: PostgreSQL vs SQLite vs MySQL

> **In this page:** Compare PostgreSQL, SQLite, and MySQL for Rust backend applications. Learn when to choose each database based on concurrency, deployment footprint, ecosystem compatibility (SQLx, Diesel, SeaORM), and license terms.

## Overview of Open-Source Databases in Rust

When designing a Rust backend with frameworks like Axum or Actix-web, choosing the right database is one of the most critical architectural decisions. All three major relational databases—**PostgreSQL**, **SQLite**, and **MySQL**—enjoy first-class support in the Rust ecosystem through robust open-source libraries such as `sqlx`, `diesel`, and `sea-orm`.

However, they have fundamentally different performance profiles, deployment models, and feature sets.

## Feature & Architecture Comparison

| Feature | PostgreSQL | SQLite | MySQL |
| :--- | :--- | :--- | :--- |
| **Architecture** | Client-Server | Embedded (In-Process) | Client-Server |
| **License** | PostgreSQL License (Permissive) | Public Domain / CC0 | GPLv2 / Commercial |
| **Concurrency** | High (MVCC, row-level locking) | Moderate (Write-serialization) | High (InnoDB MVCC) |
| **Deployment** | Separate daemon/service | Single file on disk | Separate daemon/service |
| **Best Used For** | Web apps, complex queries, scale | CLI tools, testing, embedded | Legacy stacks, high read workloads |

## Rust Ecosystem & Driver Integration

Choosing a database also impacts your `Cargo.toml` dependencies and connection pooling strategy. Here is how you configure `sqlx` for different database backends:

```toml
[dependencies]
tokio = { version = "1.0", features = ["full"] }
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres"] }
```

When initializing a connection pool in Rust, the pattern remains uniform across drivers thanks to SQLx's unified asynchronous abstraction:

```rust
use sqlx::postgres::PgPoolOptions;

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    let database_url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://user:password@localhost/mydb".to_string());

    let pool = PgPoolOptions::new()
        .max_connections(5)
        .connect(&database_url)
        .await?;

    println!("Successfully connected to database pool!");
    Ok(())
}
```

## Common Pitfalls

1. **Using SQLite with High Concurrent Writes:** SQLite locks the database file during write operations. Under heavy concurrent write loads from multiple web workers, this can lead to `SQLITE_BUSY` errors. Use PostgreSQL or MySQL if your workload is write-heavy and distributed.
2. **Ignoring Licensing Implications:** MySQL uses the GPLv2 license, which may carry copyleft obligations if distributed commercially. PostgreSQL and SQLite use permissive open-source licenses (PostgreSQL License and Public Domain, respectively).
3. **Hardcoding Connection Strings:** Always load your database configuration from environment variables or secure secret managers rather than hardcoding credentials in your Rust codebase.

## Open-Source References

- **SQLx (Async SQL crate):** [https://github.com/launchbadge/sqlx](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
- **Diesel (ORM and Query Builder):** [https://github.com/diesel-rs/diesel](https://github.com/diesel-rs/diesel) (MIT / Apache-2.0)
- **SeaORM (Async ORM):** [https://github.com/SeaQL/sea-orm](https://github.com/SeaQL/sea-orm) (MIT)
- **PostgreSQL Official Documentation:** [https://www.postgresql.org/docs/](https://www.postgresql.org/docs/)
- **SQLite Official Documentation:** [https://www.sqlite.org/docs.html](https://www.sqlite.org/docs.html)
