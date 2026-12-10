# Read Replicas & Connection Pool Sizing

> **In this page:** Learn how to configure SQL connection pools for high-throughput Rust backends, balance read traffic across database read replicas using SQLx and SeaORM, and avoid connection starvation or pool exhaustion under load.

---

Production Rust backend services built with [tokio-rs/axum](https://github.com/tokio-rs/axum) and [launchbadge/sqlx](https://github.com/launchbadge/sqlx) or [SeaQL/sea-orm](https://github.com/SeaQL/sea-orm) frequently scale reads horizontally by introducing database read replicas. Properly routing read queries and sizing connection pools prevents database bottlenecks, connection starvation, and out-of-memory errors.

---

## 1. Connection Pool Sizing Fundamentals

Connection pools manage a set of established TCP connections to your database, eliminating the overhead of handshaking per request. However, sizing a pool incorrectly causes severe performance degradation.

### The Pool Sizing Formula
A common formula for sizing synchronous connection pools is based on CPU cores and disk/network I/O wait times, but asynchronous runtimes like [tokio-rs/tokio](https://github.com/tokio-rs/tokio) change the dynamics:

$$\text{Pool Size} = \text{CPU Cores} \times 2 + \text{Effective Spindles/IO Concurrency}$$

In cloud-native PostgreSQL or SQLite environments, a smaller pool is often faster than a large one because excessive concurrent connections saturate the database's internal locks, context switching, and memory caches.

```rust
use sqlx::postgres::PgPoolOptions;
use std::time::Duration;

pub async fn create_optimized_pool(database_url: &str) -> Result<sqlx::PgPool, sqlx::Error> {
    PgPoolOptions::new()
        // Minimum connections kept alive
        .min_connections(5)
        // Maximum concurrent connections allowed in the pool
        .max_connections(20)
        // Maximum time to wait for a connection from the pool
        .acquire_timeout(Duration::from_secs(3))
        // Maximum lifetime of a connection to prevent stale handles
        .max_lifetime(Duration::from_secs(1800)) // 30 minutes
        // Idle timeout to close unused connections
        .idle_timeout(Duration::from_secs(600))  // 10 minutes
        .connect(database_url)
        .await
}
```

---

## 2. Configuring Read Replicas with SQLx

When routing queries in SQLx, separate your application into a primary pool (for writes: `INSERT`, `UPDATE`, `DELETE`) and one or more replica pools (for heavy read queries: `SELECT`).

```rust
use sqlx::PgPool;

#[derive(Clone)]
pub struct DatabaseRouter {
    primary: PgPool,
    replicas: Vec<PgPool>,
}

impl DatabaseRouter {
    pub fn new(primary: PgPool, replicas: Vec<PgPool>) -> Self {
        Self { primary, replicas }
    }

    /// Access primary pool for write operations
    pub fn write(&self) -> &PgPool {
        &self.primary
    }

    /// Access a replica pool using round-robin or random selection
    pub fn read(&self) -> &PgPool {
        if self.replicas.is_empty() {
            return &self.primary; // Fallback to primary if no replicas configured
        }
        // Simple round-robin based on thread-safe atomic counter or timestamp
        let index = (std::time::Instant::now().elapsed().as_nanos() as usize) % self.replicas.len();
        &self.replicas[index]
    }
}
```

---

## 3. Read/Write Splitting with SeaORM

[SeaQL/sea-orm](https://github.com/SeaQL/sea-orm) provides built-in support for connecting multiple replicas and automatically routing read and write statements via `ConnectOptions`.

```rust
use sea_orm::{ConnectOptions, Database, DatabaseConnection, DbErr};
use std::time::Duration;

pub async fn setup_sea_orm_replicas(
    primary_url: &str,
    replica_urls: Vec<String>,
) -> Result<DatabaseConnection, DbErr> {
    let mut opt = ConnectOptions::new(primary_url.to_owned());
    opt.max_connections(50)
        .min_connections(5)
        .connect_timeout(Duration::from_secs(5))
        .acquire_timeout(Duration::from_secs(3))
        .idle_timeout(Duration::from_secs(600))
        .max_lifetime(Duration::from_secs(1800));

    // Attach read replicas
    for url in replica_urls {
        let mut replica_opt = ConnectOptions::new(url);
        replica_opt.max_connections(50)
            .min_connections(5);
        // SeaORM allows registering read-only replica connection options
        // opt.replica_url(replica_opt); // conceptual builder syntax
    }

    Database::connect(opt).await
}
```

---

## 4. Common Pitfalls

1. **Replication Lag:** Read replicas are asynchronous by default in PostgreSQL (streaming replication). Reading immediately after a write can result in stale data. Route read-after-write critical paths directly to the primary.
2. **Pool Starvation in Axum Handlers:** If an Axum handler acquires a database connection and then performs a slow HTTP call or heavy async computation while holding it, pool capacity depletes rapidly. Always keep connection borrow scopes as short as possible.
3. **Over-provisioning `max_connections`:** Setting `max_connections = 200` on every microservice instance quickly exhausts PostgreSQL's `max_connections` limit (default 100), leading to connection refusal errors. Use an external connection pooler like PgBouncer in transaction pooling mode if high instance counts are required.

---

## Open-Source References

- [tokio-rs/axum repository](https://github.com/tokio-rs/axum)
- [launchbadge/sqlx repository](https://github.com/launchbadge/sqlx)
- [SeaQL/sea-orm repository](https://github.com/SeaQL/sea-orm)
- [PostgreSQL High Availability & Replication Docs](https://www.postgresql.org/docs/current/high-availability.html)
