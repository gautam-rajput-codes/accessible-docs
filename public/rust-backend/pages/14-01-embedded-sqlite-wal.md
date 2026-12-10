# Embedded SQLite with sqlx (WAL Mode & Pragmas)

> **In this page:** Learn how to configure and optimize embedded SQLite with SQLx in Rust, enabling Write-Ahead Logging (WAL) mode, tuning PRAGMAs for performance and concurrency, and handling connection pool options correctly.

---

SQLite is a powerful, self-contained, serverless embedded database engine. When paired with `sqlx` in an asynchronous Rust backend, SQLite delivers exceptional performance—provided it is configured correctly. By default, SQLite opens databases in rollback journal mode, which serializes concurrent reads and writes. Enabling **Write-Ahead Logging (WAL)** mode and tuning connection PRAGMAs unlocks high-concurrency read operations while ensuring data durability and integrity.

## Configuring SQLx with SQLite

To use SQLite with `sqlx` in your Rust project, add the dependencies to your `Cargo.toml` with features for runtime support and SQLite:

```toml
[dependencies]
tokio = { version = "1.38", features = ["full"] }
sqlx = { version = "0.8", features = ["sqlite", "runtime-tokio", "tls-native-tls"] }
```

## Establishing a Connection Pool with WAL and Pragmas

SQLite requires specific connection settings to perform well under concurrent loads. You can configure PRAGMAs either by appending connection query parameters or by registering connection options using `SqliteConnectOptions`.

```rust
use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqliteSynchronous};
use sqlx::SqlitePool;
use std::str::FromStr;

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    // Parse connection options from string or build programmatically
    let options = SqliteConnectOptions::from_str("sqlite://mydb.sqlite?mode=rwc")?
        .journal_mode(SqliteJournalMode::Wal)
        .synchronous(SqliteSynchronous::Normal)
        .foreign_keys(true)
        .busy_timeout(std::time::Duration::from_secs(5));

    let pool = SqlitePool::connect_with(options).await?;

    // Verify WAL mode is active
    let row: (String,) = sqlx::query_as("PRAGMA journal_mode;")
        .fetch_one(&pool)
        .await?;
    println!("Current journal mode: {}", row.0);

    Ok(())
}
```

## Essential SQLite PRAGMAs for Backend Applications

When building robust backends, several PRAGMAs are critical for correctness and performance:

1. **`journal_mode = WAL`**: Switches from rollback journaling to Write-Ahead Logging. Multiple readers can access the database concurrently while a write is underway.
2. **`synchronous = NORMAL`**: Balances safety and speed in WAL mode. It ensures durability on disk without forcing an expensive fsync on every single transaction commit.
3. **`foreign_keys = ON`**: SQLite disables foreign key constraint enforcement by default for backwards compatibility. Explicitly enabling this ensures relational integrity.
4. **`busy_timeout = 5000`**: Tells SQLite to wait up to 5000 milliseconds (5 seconds) when the database is locked before returning a `SQLITE_BUSY` error.

```sql
-- Manual PRAGMA configuration example
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;
```

## Common Pitfalls

- **Ignoring `busy_timeout`**: Without a busy timeout, concurrent web requests writing to SQLite will immediately fail with `database is locked` errors under load.
- **Over-pooling Connections**: SQLite handles writes sequentially at the file system level. Creating large connection pools (e.g., 50+ connections) increases contention without increasing write throughput. Keep connection pools small (typically 1–5 connections for lightweight apps).
- **Forgetting Foreign Keys**: Assuming foreign keys are enforced by default can lead to orphaned records and silent constraint violations in your application logic.

## Open-Source References

- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx) - Official asynchronous SQL toolkit for Rust.
- [SQLite WAL Documentation](https://www.sqlite.org/wal.html) - In-depth guide on Write-Ahead Logging architecture.
- [SQLite Pragma Reference](https://www.sqlite.org/pragma.html) - Comprehensive list of pragmas for tuning SQLite.
