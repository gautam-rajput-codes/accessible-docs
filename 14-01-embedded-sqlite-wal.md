# Embedded SQLite with sqlx (WAL Mode & Pragmas)

> **In this page:** Configure SQLite using `sqlx` in Write-Ahead Logging (WAL) mode with robust synchronous pragmas for production-ready, highly concurrent embedded Rust applications.

---

SQLite is a powerful, self-contained, serverless embedded database engine. When paired with `sqlx`, it offers compile-time checked queries and async-native execution without requiring an external database daemon. However, SQLite's default configuration prioritizes extreme backward compatibility over concurrent write performance. By explicitly configuring Write-Ahead Logging (WAL) mode and appropriate connection pragmas, you can dramatically improve concurrency and prevent database lock errors in web backends.

## 1. Cargo Dependencies

To use SQLite asynchronously with `sqlx`, enable the `sqlite` and `runtime-tokio` feature flags in your `Cargo.toml`:

```toml
[dependencies]
tokio = { version = "1.0", features = ["full"] }
sqlx = { version = "0.8", features = ["sqlite", "runtime-tokio", "tls-rustls", "macros"] }
serde = { version = "1.0", features = ["derive"] }
```

## 2. Configuring WAL Mode and Pragmas in `sqlx`

By default, SQLite uses rollback journal mode, which allows only a single writer while readers are blocked or blocking. Switching to **WAL mode** allows multiple concurrent readers while a write operation is underway. 

When establishing a SQLite connection pool with `sqlx`, use `SqliteConnectOptions` to apply critical performance and reliability pragmas:

```rust
use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqliteSynchronous};
use sqlx::SqlitePool;
use std::str::FromStr;

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    let db_path = "sqlite://data.db?mode=rwc";

    // Configure connection options with WAL mode and pragmas
    let options = SqliteConnectOptions::from_str(db_path)?
        .journal_mode(SqliteJournalMode::Wal)
        .synchronous(SqliteSynchronous::Normal)
        .foreign_keys(true)
        .busy_timeout(std::time::Duration::from_secs(5));

    let pool = SqlitePool::connect unfounded options.to_url_str()? // or pool_with options

    println!("SQLite connection pool initialized in WAL mode successfully!");
    Ok(())
}
```

Wait, `SqliteConnectOptions` can be used directly with `SqlitePoolOptions`:

```rust
use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqliteSynchronous};
use sqlx::sqlite::SqlitePoolOptions;
use std::str::FromStr;

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    let connect_options = SqliteConnectOptions::from_str("sqlite:data.db")?
        .create_if_missing(true)
        .journal_mode(SqliteJournalMode::Wal)
        .synchronous(SqliteSynchronous::Normal)
        .foreign_keys(true)
        .busy_timeout(std::time::Duration::from_secs(5));

    let pool = SqlitePoolOptions::new()
        .max_connections(5)
        .connect_with(connect_options)
        .await?;

    sqlx::query("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL)")
        .execute(&pool)
        .await?;

    Ok(())
}
```

## 3. Essential SQLite Pragmas Explained

- **`journal_mode = WAL`**: Separates database reads and writes into a write-ahead log file (`-wal`), allowing concurrent reads during writes.
- **`synchronous = NORMAL`**: Balances durability and performance by syncing less frequently than `FULL`, while remaining fully safe in WAL mode against application crashes.
- **`foreign_keys = ON`**: Ensures SQLite enforces referential integrity constraints (disabled by default for legacy compatibility).
- **`busy_timeout = 5000`**: Tells SQLite to automatically wait up to 5 seconds when encountering a locked database instead of instantly returning a `SQLITE_BUSY` error.

## 4. Common Pitfalls

- **Exceeding Connection Pool Size**: Unlike client-server databases like PostgreSQL, SQLite handles heavy multi-threading best with a small pool size (e.g., `max_connections(5)` or even `1` for write-heavy single-file setups) to avoid lock contention.
- **Network Filesystems**: WAL mode relies on shared memory files (`-shm`). Avoid hosting SQLite databases on NFS, SMB, or unsupported network shares where file locking semantics fail.

## Open-Source References

- [launchbadge/sqlx GitHub Repository](https://github.com/launchbadge/sqlx)
- [SQLite WAL Mode Documentation](https://www.sqlite.org/wal.html)
- [SQLite Pragmas Documentation](https://www.sqlite.org/pragma.html)
- [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio)
