# Choosing a Database: PostgreSQL vs SQLite vs MySQL

> **In this page:** Compare PostgreSQL, SQLite, and MySQL for Rust backend architectures, evaluate connection pooling and async drivers (`sqlx`, `diesel`), and learn how to select the right persistence layer for your application requirements.

## Overview of Database Options in Rust

Choosing the right database is one of the most foundational architecture decisions for a Rust backend. The Rust ecosystem offers exceptional open-source drivers and ORMs that integrate seamlessly with async runtimes like **[Tokio](https://github.com/tokio-rs/tokio)** via libraries such as **[SQLx](https://github.com/launchbadge/sqlx)** and **[Diesel](https://github.com/diesel-rs/diesel)**.

```mermaid
flowchart TD
    A[Database Selection] --> B[Embedded / Local]
    A --> C[Client-Server / Relational]
    B --> D[SQLite: Zero-config, file-based, ideal for edge & testing]
    C --> E[PostgreSQL: Advanced types, JSON, concurrency, robust OSS standard]
    C --> F[MySQL / MariaDB: High read throughput, widespread hosting support]
```

---

## 1. SQLite: Zero-Config & Embedded

**[SQLite](https://www.sqlite.org/)** is an in-process, serverless, self-contained SQL database engine. In Rust backends, SQLite is unmatched for local development, testing, CLI tools, and single-instance or edge deployments.

- **Pros:** Zero configuration, incredibly fast for local reads/writes, stores data in a single file, and requires no external database daemon.
- **Cons:** Limited concurrent write scalability (database-level locking during writes), lacks advanced enterprise features like native replication out of the box.

### Connecting SQLite with SQLx

```rust
use sqlx::SqlitePool;

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    // Create an in-memory or file-based SQLite connection pool
    let pool = SqlitePool::connect("sqlite::memory:").await?;

    sqlx::query("CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT)")
        .execute(&pool)
        .await?;

    println!("SQLite connection pool initialized successfully!");
    Ok(())
}
```

---

## 2. PostgreSQL: The Feature-Rich Enterprise Standard

**[PostgreSQL](https://www.postgresql.org/)** is an advanced open-source object-relational database renowned for its robustness, extensibility, and standards compliance. It is the default choice for modern production Rust web services.

- **Pros:** Exceptional concurrency (MVCC), rich data types (JSONB, Arrays, UUID, geometric types), robust indexing, and strong ecosystem support.
- **Cons:** Requires a dedicated server process, heavier resource footprint compared to SQLite, and requires careful connection pool tuning.

### Connecting PostgreSQL with SQLx

```rust
use sqlx::PgPool;

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    // Connect to PostgreSQL using environment variables
    let database_url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://postgres:password@localhost/mydb".to_string());
    
    let pool = PgPool::connect(&database_url).await?;
    println!("PostgreSQL connection pool active!");
    Ok(())
}
```

---

## 3. MySQL / MariaDB: High Throughput & Web Ecosystems

**[MySQL](https://www.mysql.com/)** (and its drop-in fork **[MariaDB](https://mariadb.org/)**) powers a vast portion of the traditional web. It offers high read performance and broad hosting provider support.

- **Pros:** Fast read performance, simple replication setup, ubiquitous hosting compatibility.
- **Cons:** Historically strict type conversions compared to PostgreSQL, licensing nuances (MySQL vs MariaDB), and fewer advanced native data structures (though JSON support has matured).

### Dependency Setup (`Cargo.toml`)

To support your chosen database(s) with compile-time query verification in SQLx, configure your `Cargo.toml` features:

```toml
[dependencies]
tokio = { version = "1.38", features = ["full"] }
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "sqlite", "mysql", "macros"] }
serde = { version = "1.0", features = ["derive"] }
dotenvy = "0.15"
```

---

## Common Pitfalls

1. **Exhausting Connection Pools:** Forgetting to share a single `Pool<Sqlite>` or `Pool<Postgres>` via `Arc` (or passing pools directly) can lead to socket exhaustion. Always use connection pooling (`sqlx::Pool`).
2. **Blocking the Tokio Runtime:** Executing heavy synchronous database queries on the main async thread can stall the Tokio reactor. Ensure async drivers (`sqlx`) or thread pools (`diesel` with `deadpool`) are utilized correctly.
3. **Hardcoding Connection Strings:** Always load database URLs from environment variables (`DATABASE_URL`) rather than hardcoding credentials into source code.

---

## Open-Source References

- **[SQLx GitHub Repository](https://github.com/launchbadge/sqlx)**
- **[Diesel ORM Repository](https://github.com/diesel-rs/diesel)**
- **[Tokio Async Runtime](https://github.com/tokio-rs/tokio)**
- **[SQLite Documentation](https://www.sqlite.org/docs.html)**
- **[PostgreSQL Documentation](https://www.postgresql.org/docs/)**
