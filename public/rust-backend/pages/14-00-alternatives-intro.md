# Alternative Stacks: SQLite, Diesel & SeaORM

> **In this page:** Explore alternative database backends and ORMs in Rust—specifically embedding SQLite with Diesel's compile-time safety and SeaORM's async ecosystem—providing a lightweight, high-performance stack for local-first or resource-constrained applications.

---

## Introduction to SQLite, Diesel, and SeaORM

While PostgreSQL paired with SQLx is a standard robust choice for large-scale web services, many applications benefit from embedded databases and alternative abstraction layers. **SQLite** offers an ultra-lightweight, zero-configuration, file-based relational database engine that runs locally in-process. 

To interact with SQLite in Rust, developers typically choose between two prominent ORMs:
1. **Diesel**: A synchronous, type-safe ORM and query builder that catches SQL syntax and type errors at *compile time*.
2. **SeaORM**: An asynchronous, dynamic ORM built on top of SQLx, offering entity-based modeling and rich relationship management.

---

## Choosing Your Abstraction Layer

The choice between Diesel and SeaORM depends heavily on your async runtime requirements and schema management preferences:

| Feature | Diesel (SQLite) | SeaORM (SQLite via SQLx) |
| :--- | :--- | :--- |
| **Async Support** | Synchronous (blocking thread pool needed) | Fully asynchronous (`async`/`await`) |
| **Type Safety** | Compile-time query verification | Runtime/macro-based verification |
| **Migrations** | Built-in CLI (`diesel migration`) | Built-in CLI (`sea-orm-cli`) |
| **Best For** | Embedded tools, CLI apps, CPU-bound tasks | High-concurrency web servers, Axum backends |

---

## Cargo Configuration (`Cargo.toml`)

Depending on whether you choose Diesel or SeaORM, your dependencies will look like the examples below.

### Option A: Diesel with SQLite

```toml
[dependencies]
diesel = { version = "2.1", features = ["sqlite", "r2d2"] }
dotenvy = "0.15"
tokio = { version = "1.0", features = ["full"] }
```

### Option B: SeaORM with SQLite

```toml
[dependencies]
sea-orm = { version = "0.12", features = [ "sqlx-sqlite", "runtime-tokio-rustls", "macros" ] }
tokio = { version = "1.0", features = ["full"] }
serde = { version = "1.0", features = ["derive"] }
```

---

## Practical Code Examples

### Defining a Model and Querying with Diesel

Diesel uses macros to map Rust structs directly to database tables, ensuring strict type safety.

```rust
// src/models.rs
use diesel::prelude::*;

#[derive(Queryable, Selectable, Insertable)]
#[diesel(table_name = crate::schema::users)]
#[diesel(check_for_backend(diesel::sqlite::Sqlite))]
pub struct User {
    pub id: i32,
    pub name: String,
    pub email: String,
}

// Querying users synchronously
pub fn get_active_users(conn: &mut SqliteConnection) -> Result<Vec<User>, diesel::result::Error> {
    use crate::schema::users::dsl::*;
    users.load(conn)
}
```

### Defining an Entity and Querying with SeaORM

SeaORM provides an async, ergonomic API inspired by modern dynamic language ORMs while retaining Rust's memory safety guarantees.

```rust
// src/entities/user.rs
use sea_orm::entity::prelude::*;

#[derive(Clone, Debug, PartialEq, DeriveEntityModel, Eq)]
#[sea_orm(table_name = "users")]
pub struct Model {
    #[sea_orm(primary_key)]
    pub id: i32,
    pub name: String,
    pub email: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
```

---

## Common Pitfalls

1. **Blocking the Async Runtime with Diesel:** Since Diesel is synchronous, running queries directly inside an asynchronous Axum handler without `tokio::task::spawn_blocking` will block the worker thread and degrade throughput.
2. **SQLite Concurrency Limitations:** SQLite supports multiple concurrent readers, but only one writer at a time. Enable WAL (Write-Ahead Logging) mode (`PRAGMA journal_mode=WAL;`) to significantly improve concurrency in high-traffic applications.
3. **Schema Drift:** Always use migration tools (`diesel migration run` or `sea-orm-cli migrate`) rather than manually altering database files to keep your Rust structs synchronized with the database schema.

---

## Open-Source References

- [Diesel Official Documentation](https://diesel.rs/)
- [SeaORM Documentation](https://www.sea-ql.org/SeaORM/)
- [SQLite Documentation](https://www.sqlite.org/docs.html)
- [Tokio Asynchronous Runtime](https://tokio.rs/)
