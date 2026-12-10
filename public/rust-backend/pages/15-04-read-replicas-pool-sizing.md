# Read Replicas & Connection Pool Sizing

> **In this page:** Configuring master-replica routing with SQLx and calculating optimal connection pool sizes to prevent database connection exhaustion under high concurrent async load.

---

## Architecture: Master vs. Read Replicas

In high-throughput Rust backend applications, database bottlenecks often surface as connection exhaustion or CPU saturation on the primary database instance. By separating write traffic (INSERT, UPDATE, DELETE) to a primary master database and read traffic (SELECT) to one or more read replicas, horizontal read scalability is achieved.

Libraries like `sqlx` and `sea-orm` support configuring multiple connection pools. Routing queries explicitly ensures that heavy analytical queries or high-frequency reads do not starve transaction execution.

---

## Connection Pool Sizing in Async Rust

Unlike synchronous threaded servers, Tokio-based async runtimes multiplex thousands of concurrent tasks over a small number of OS threads. However, database servers (like PostgreSQL or SQLite) have strict limits on concurrent connections (`max_connections`) and consume memory per connection.

### The Pool Sizing Formula

A robust baseline formula for connection pool sizing in async web services is:

$$\text{Pool Size} = (\text{CPU Cores} \times 2) + \text{Effective Spindles}$$

For cloud-hosted SSD storage, the effective spindle count is typically treated as `1` or omitted. In practice, pools are also bounded by the database server's `max_connections` limit divided by the number of application instances.

---

## Code Example: Dual-Pool Setup with SQLx

Below is an idiomatic Rust example using `sqlx` to configure separate primary (write) and replica (read) connection pools, injecting them into shared application state via `axum`.

```rust
use sqlx::{PgPool, Pool, Postgres};
use std::sync::Arc;

#[derive(Clone)]
pub struct DatabaseState {
    pub write_pool: Pool<Postgres>,
    pub read_pool: Pool<Postgres>,
}

pub async fn create_pools() -> Result<DatabaseState, sqlx::Error> {
    // Primary pool for writes (restricted size)
    let write_pool = PgPool::connect_with(
        sqlx::postgres::PgConnectOptions::new()
            .host("primary.db.internal")
            .database("app_prod")
            .username("app_user")
            .password("secret")
            .max_connections(10), // strict limit on writes
    ).await?;

    // Replica pool for reads (larger capacity for high concurrency)
    let read_pool = PgPool::connect_with(
        sqlx::postgres::PgConnectOptions::new()
            .host("replica.db.internal")
            .database("app_prod")
            .username("app_user")
            .password("secret")
            .max_connections(50), // higher capacity for reads
    ).await?;

    Ok(DatabaseState { write_pool, read_pool })
}
```

---

## Common Pitfalls

1. **Routing Writes to Replicas:** Accidentally executing state-modifying queries against read replicas results in replication lag errors or integrity violations. Use distinct repository traits or explicit pool selection.
2. **Oversizing the Pool:** Setting `max_connections` too high causes database context-switching overhead, memory bloating, and lock contention on the database server.
3. **Ignoring Replication Lag:** Read replicas lag behind the primary by milliseconds or seconds. After a critical write (e.g., user profile update), immediate reads should bypass the replica or use session-consistency tokens.
4. **Deadlocks in Tokio:** Sharing a single small pool across blocking tasks or heavy CPU-bound computations can starve connection acquisition, resulting in HTTP gateway timeouts.

---

## Open-Source References

- [sqlx GitHub Repository](https://github.com/launchbadge/sqlx) - Rust SQL toolkit and connection pool manager.
- [Sea-ORM Documentation](https://www.sea-ql.org/SeaORM/) - Async relational ORM for Rust with built-in multi-database replication support.
- [Tokio Crate Documentation](https://docs.rs/tokio) - Asynchronous runtime for the Rust programming language.
- [PostgreSQL Documentation](https://www.postgresql.org/docs/) - Official PostgreSQL administrative guidelines on connection management.
