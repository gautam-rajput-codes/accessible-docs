# Choosing Between sqlx, diesel, and SeaORM

> **In this page:** A practical architectural comparison of SQLx, Diesel, and SeaORM for SQLite and relational databases in Rust, helping you choose the right abstraction level for your async backend.

---

When building a Rust backend with SQLite (or PostgreSQL/MySQL), choosing the right database crate defines your architecture, development workflow, and compile-time guarantees. The Rust ecosystem offers three prominent, open-source production-grade database libraries: **SQLx**, **Diesel**, and **SeaORM**.

## 1. Architectural Overview

```
+-------------------------------------------------------+
|                       SeaORM                          |  (Async ORM, Entity & Active Record)
+-------------------------------------------------------+
                           |
                           v
+-------------------------------------------------------+
|                        SQLx                           |  (Async, Compile-time Checked Raw SQL)
+-------------------------------------------------------+
                           ^
                           |
+-------------------------------------------------------+
|                       Diesel                          |  (Type-safe Query Builder & Strict Schema)
+-------------------------------------------------------+
```

### SQLx (`launchbadge/sqlx`)
SQLx is an async, pure-Rust SQL crate that does not hide SQL. It communicates directly with the database driver and uses macros (`sqlx::query!`) to verify your SQL syntax and column types **at compile time** against a live database instance or offline schema cache.
- **Paradigm:** Raw SQL with compile-time verification.
- **Async Support:** Native `async/await` built on Tokio from the ground up.
- **Best For:** Developers who want full control over hand-written SQL queries with strong type safety.

### Diesel (`diesel-rs/diesel`)
Diesel is the most mature ORM and query builder in Rust, enforcing safety invariants at compile time through a sophisticated type system. If a query compiles in Diesel, it is mathematically guaranteed to be free of syntax errors and schema mismatches.
- **Paradigm:** Type-safe query builder and ORM.
- **Async Support:** Historically synchronous, with async support added via modern ecosystem features or companion wrappers.
- **Best For:** Complex query composition, strict compile-time schema guarantees, and robust database migrations.

### SeaORM (`SeaQL/sea-orm`)
SeaORM is a relational ORM built on top of SQLx. It provides an entity-relationship abstraction model, letting you define models as Rust structs and perform CRUD operations without writing raw SQL.
- **Paradigm:** Entity / Active Record pattern.
- **Async Support:** Native `async/await` via SQLx integration.
- **Best For:** Rapid application development, enterprise CRUD apps, and developers preferring object-relational mapping over raw SQL.

---

## 2. Comparative Feature Matrix

| Feature | SQLx | Diesel | SeaORM |
| :--- | :--- | :--- | :--- |
| **Paradigm** | Raw SQL / Macros | Type-safe Query Builder | Entity ORM / Active Record |
| **Async / Await** | Native (Tokio) | Synchronous (Async features available) | Native (Tokio via SQLx) |
| **Compile-Time Safety** | SQL syntax & types (`query!`) | Entire query structure | Entity & relation mapping |
| **Schema Migrations** | Built-in CLI (`sqlx-cli`) | Built-in CLI (`diesel_migrations`) | Built-in migration crate |
| **Ecosystem Ecosystem** | Lightweight, highly modular | Mature, comprehensive ecosystem | Higher-level abstraction on SQLx |

---

## 3. Code Comparison: Selecting Users

### SQLx Example (Raw SQL with Compile-Time Check)
```rust
use sqlx::SqlitePool;

#[derive(sqlx::FromRow)]
struct User {
    id: i64,
    username: String,
}

async fn get_active_users(pool: &SqlitePool) -> Result<Vec<User>, sqlx::Error> {
    let users = sqlx::query_as!(
        User,
        "SELECT id, username FROM users WHERE active = 1"
    )
    .fetch_all(pool)
    .await?;

    Ok(users)
}
```

### Diesel Example (Type-Safe Query Builder)
```rust
use diesel::prelude::*;
use crate::schema::users::dsl::*;

fn get_active_users(conn: &mut SqliteConnection) -> Result<Vec<User>, diesel::result::Error> {
    users
        .filter(active.eq(true))
        .select((id, username))
        .load::<User>(conn)
}
```

### SeaORM Example (Entity Model Query)
```rust
use sea_orm::*;
use crate::entities::{prelude::*, users};

async fn get_active_users(db: &DatabaseConnection) -> Result<Vec<users::Model>, DbErr> {
    users::Entity::find()
        .filter(users::Column::Active.eq(true))
        .all(db)
        .await
}
```

---

## 4. Common Pitfalls

1. **SQLx Offline Compilation Failures:** 
   SQLx compile-time checks (`sqlx::query!`) require a live database URL set in `DATABASE_URL` during compilation. In CI/CD pipelines without a live database, use `cargo sqlx prepare` to generate a `.sqlx/query-metadata.json` cache file and compile in offline mode (`SQLX_OFFLINE=true`).
2. **Diesel Async Bottlenecks:**
   Because Diesel's core execution model is synchronous, running queries directly inside high-concurrency Tokio async handlers without a dedicated blocking pool (`tokio::task::spawn_blocking` or `deadpool`) can starve the async event loop.
3. **Over-Abstraction in SeaORM:**
   While SeaORM accelerates CRUD development, highly specialized or complex window functions and recursive Common Table Expressions (CTEs) can become cumbersome to express through the ORM API, requiring fallback to raw SQLx expressions.

---

## 5. Open-Source References

- **SQLx Repository:** [https://github.com/launchbadge/sqlx](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
- **Diesel Repository:** [https://github.com/diesel-rs/diesel](https://github.com/diesel-rs/diesel) (MIT / Apache-2.0)
- **SeaORM Repository:** [https://github.com/SeaQL/sea-orm](https://github.com/SeaQL/sea-orm) (MIT / Apache-2.0)
- **Tokio Async Runtime:** [https://github.com/tokio-rs/tokio](https://github.com/tokio-rs/tokio) (MIT)
