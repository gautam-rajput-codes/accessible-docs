# Litestream & Production SQLite Backups

> **In this page:** Discover how to run SQLite reliably in production using Litestream for continuous, real-time streaming backups to cloud object storage, and configure your Rust backend with SQLx or Diesel for high-concurrency WAL mode operations.

---

SQLite is increasingly chosen for modern Rust backends due to its blazing-fast local performance, simplicity, and zero-configuration operational footprint. However, running SQLite in production requires a robust backup and disaster recovery strategy. **Litestream** is an open-source streaming replication tool for SQLite that runs as a lightweight sidecar process, continuously backing up SQLite databases to object storage without locking or interrupting your application.

## Understanding SQLite WAL Mode & Litestream

By default, SQLite uses a rollback journal. To achieve concurrent reads and writes, SQLite must be configured in **Write-Ahead Logging (WAL)** mode. Litestream leverages WAL mode by monitoring the `.db-wal` file, reading newly committed frames in real-time, and asynchronously uploading them to cloud object storage (such as Amazon S3, Google Cloud Storage, or Backblaze B2).

```toml
# litestream.yml
dbs:
  - path: /data/app.db
    replicas:
      - url: s3://my-sqlite-backups-bucket/app.db
        sync-interval: 1s
```

## Configuring Your Rust Backend for Production SQLite

When pairing Litestream with a Rust backend using **SQLx** or **Diesel**, ensure your connection string explicitly enables WAL mode and sets appropriate busy timeouts to handle concurrent write contention smoothly.

### SQLx Connection Pool Configuration

```rust
use sqlx::sqlite::SqlitePoolOptions;
use std::time::Duration;

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    let pool = SqlitePoolOptions::new()
        .max_connections(5)
        .acquire_timeout(Duration::from_secs(3))
        .connect("sqlite:/data/app.db?mode=rwc&journal_mode=WAL&busy_timeout=5000")
        .await?;

    sqlx::query("CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY, title TEXT)")
        .execute(&pool)
        .await?;

    println!("Database initialized successfully in WAL mode.");
    Ok(())
}
```

### Diesel Connection Setup

For Diesel, configure WAL mode upon establishing the connection or via SQLite pragmas:

```rust
use diesel::sqlite::SqliteConnection;
use diesel::Connection;

fn establish_connection(database_url: &str) -> SqliteConnection {
    let mut conn = SqliteConnection::establish(database_url)
        .unwrap_or_else(|_| panic!("Error connecting to {}", database_url));
    
    // Ensure WAL mode and busy timeout are set
    diesel::sql_query("PRAGMA journal_mode = WAL;")
        .execute(&mut conn)
        .expect("Failed to set WAL mode");
    diesel::sql_query("PRAGMA busy_timeout = 5000;")
        .execute(&mut conn)
        .expect("Failed to set busy timeout");

    conn
}
```

## Running Litestream in Docker / Kubernetes

Litestream can run as a standalone binary, a Docker sidecar container, or an init process (`litestream replicate`). Using `litestream replicate` as the entrypoint container wrapper allows automatic database restoration from object storage if the local volume is empty before starting your Rust web server:

```bash
# Dockerfile snippet
COPY --from=litestream/litestream:latest /usr/local/bin/litestream /usr/local/bin/litestream
COPY litestream.yml /etc/litestream.yml

ENTRYPOINT ["litestream", "replicate", "-exec", "./my-rust-backend"]
```

## Common Pitfalls

- **Forgetting WAL Mode:** If your Rust backend connects without setting `journal_mode=WAL`, SQLite uses rollback journaling, causing Litestream to miss fine-grained incremental frame replication.
- **Inadequate Busy Timeouts:** High concurrency can lead to `SQLITE_BUSY` errors if `busy_timeout` is not configured (e.g., 5000ms).
- **Missing Checkpoints:** Ensure SQLite checkpointing is allowed to run; excessive WAL file growth can consume disk space before Litestream syncs and truncates.
- **Incorrect File Permissions:** Ensure the user running Litestream has read permissions on both the SQLite database file and its parent directory (needed to monitor WAL frames).

## Open-Source References

- [benbjohnson/litestream (MIT)](https://github.com/benbjohnson/litestream) - Continuous streaming replication for SQLite.
- [SQLite WAL Documentation](https://www.sqlite.org/wal.html) - Official design and guarantees of Write-Ahead Logging.
- [launchbadge/sqlx (MIT/Apache-2.0)](https://github.com/launchbadge/sqlx) - Async SQL crate with robust SQLite support.
- [diesel-rs/diesel (MIT/Apache-2.0)](https://github.com/diesel-rs/diesel) - Safe, extensible ORM and query builder for Rust.
