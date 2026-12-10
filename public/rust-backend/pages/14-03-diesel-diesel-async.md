# Getting Started with diesel & diesel-async

> **In this page:** Learn how to configure and use Diesel with `diesel-async` for high-performance, asynchronous SQLite database operations in Rust backend applications.

---

## Introduction to Diesel and Async Integration

[Diesel](https://diesel.rs/) is a safe, extensible ORM and query builder for Rust. Traditionally, Diesel was designed around synchronous blocking database operations. However, modern asynchronous Rust web frameworks (like Axum or Tokio-based servers) benefit greatly from non-blocking database pools. 

The [`diesel-async`](https://github.com/weiznich/diesel-async) crate bridges this gap, enabling fully asynchronous query execution using Tokio and connection pools (such as `bb8`), while keeping Diesel's compile-time query safety guarantees intact.

---

## Cargo.toml Dependencies

To set up Diesel with SQLite and `diesel-async`, add the required dependencies to your `Cargo.toml`. We use `bb8` for connection pooling alongside `tokio` and `diesel`.

```toml
[dependencies]
tokio = { version = "1.38", features = ["full"] }
diesel = { version = "2.2", features = ["sqlite", "r2d2"] }
diesel-async = { version = "0.5", features = ["sqlite", "bb8", "tokio"] }
bb8 = "0.8"
serde = { version = "1.0", features = ["derive"] }
```

---

## Configuring Connection Pools

With `diesel-async`, you configure an asynchronous connection manager. For SQLite, `diesel-async` provides `AsyncSqliteConnection`.

```rust
use diesel_async::pooled_connection::AsyncDieselConnectionManager;
use diesel_async::pooled_connection::bb8::Pool;
use diesel_async::AsyncSqliteConnection;

pub type DbPool = Pool<AsyncSqliteConnection>;

pub async fn establish_connection(database_url: &str) -> DbPool {
    let config = AsyncDieselConnectionManager::<AsyncSqliteConnection>::new(database_url);
    Pool::builder()
        .build(config)
        .await
        .expect("Failed to create connection pool.")
}
```

---

## Defining Schemas and Models

Diesel uses procedural macros to map database tables to Rust structs. Define your table schema and corresponding models.

```rust
// src/schema.rs
diesel::table! {
    users (id) {
        id -> Integer,
        name -> Text,
        email -> Text,
    }
}
```

Create your structs with Diesel derives:

```rust
// src/models.rs
use diesel::{Queryable, Selectable, Insertable};
use serde::{Deserialize, Serialize};
use crate::schema::users;

#[derive(Queryable, Selectable, Serialize, Deserialize, Debug)]
#[diesel(table_name = users)]
#[diesel(check_for_backend(diesel::sqlite::Sqlite))]
pub struct User {
    pub id: i32,
    pub name: String,
    pub email: String,
}

#[derive(Insertable, Deserialize)]
#[diesel(table_name = users)]
pub struct NewUser<'a> {
    pub name: &'a str,
    pub email: &'a str,
}
```

---

## Executing Asynchronous Queries

To run queries asynchronously, use `.load_async()` or `.execute_async()` with a mutable reference to an async connection obtained from the pool.

```rust
use diesel_async::RunQueryDsl;
use crate::models::{User, NewUser};
use crate::schema::users::dsl::*;
use crate::DbPool;

pub async fn get_all_users(pool: &DbPool) -> Result<Vec<User>, diesel::result::Error> {
    let mut conn = pool.get().await.map_err(|e| {
        diesel::result::Error::DatabaseError(
            diesel::result::DatabaseErrorKind::Unknown,
            Box::new(e.to_string()),
        )
    })?;

    users.load::<User>(&mut conn).await
}

pub async fn insert_user(pool: &DbPool, new_name: &str, new_email: &str) -> Result<usize, diesel::result::Error> {
    let mut conn = pool.get().await.map_err(|e| {
        diesel::result::Error::DatabaseError(
            diesel::result::DatabaseErrorKind::Unknown,
            Box::new(e.to_string()),
        )
    })?;

    let new_user = NewUser { name: new_name, email: new_email };

    diesel::insert_into(users)
        .values(&new_user)
        .execute(&mut conn)
        .await
}
```

---

## Common Pitfalls

1. **Mixing Sync and Async Traits:** Do not call synchronous Diesel `RunQueryDsl` methods inside an async function expecting `diesel-async` extension traits (`.await`). Ensure you import `diesel_async::RunQueryDsl` instead of synchronous traits.
2. **SQLite Concurrency & WAL Mode:** SQLite supports high read concurrency, but write locks can cause bottlenecks. Enable Write-Ahead Logging (WAL mode) via PRAGMA statements when initializing your connection pool to improve concurrent write throughput.
3. **Mismatched Crate Features:** Verify that feature flags in `Cargo.toml` for `diesel` and `diesel-async` match your database backend (`sqlite`) and connection pool manager (`bb8`).

---

## Open-Source References

- [Diesel Official Repository](https://github.com/diesel-rs/diesel) (MIT / Apache-2.0)
- [diesel-async Repository](https://github.com/weiznich/diesel-async) (MIT / Apache-2.0)
- [Diesel Documentation](https://docs.diesel.rs/)
- [Tokio Asynchronous Runtime](https://tokio.rs/) (MIT)
