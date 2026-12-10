# Alternative Stacks: SQLite, Diesel & SeaORM

> **In this page:** Explore alternative database and ORM stacks in the Rust ecosystem—comparing **[SQLite](https://www.sqlite.org/)**, **[Diesel](https://github.com/diesel-rs/diesel)** (compile-time safe ORM), and **[SeaORM](https://github.com/SeaQL/sea-orm)** (async dynamic ORM) alongside **[Axum](https://github.com/tokio-rs/axum)** and **[Tokio](https://github.com/tokio-rs/tokio)**.

---

While PostgreSQL and **[SQLx](https://github.com/launchbadge/sqlx)** form a powerful, default stack for many enterprise backend services, Rust's rich ecosystem provides alternative architectural patterns suited for embedded deployments, strict compile-time query verification, or high-level async domain modeling.

---

## 1. Comparing Ecosystem Choices

Choosing the right database backend and query layer depends on your application constraints:

| Stack / Tool | Primary Database | Query Paradigm | Compile-Time Safety | Async Support |
| :--- | :--- | :--- | :--- | :--- |
| **SQLx + Postgres** | PostgreSQL | Raw SQL / Macros | High (requires DB connection) | Native Async (`tokio`) |
| **SQLx + SQLite** | SQLite (Embedded) | Raw SQL / Macros | High (requires DB file) | Native Async (`tokio`) |
| **Diesel** | Postgres, MySQL, SQLite | DSL / Query Builder | Absolute (pure type-checking) | Synchronous (blocking pool) / Async extensions |
| **SeaORM** | Postgres, MySQL, SQLite | Entity-based ORM | Moderate (Rust type system) | Native Async (`tokio`) |

---

## 2. When to Choose SQLite

**[SQLite](https://www.sqlite.org/)** is an embeddable, serverless SQL database engine. It excels in:
- **Edge computing & CLI tools:** Single-file databases require zero administrative overhead or daemon processes.
- **Local testing & development:** Fast in-memory or file-backed databases streamline integration tests.
- **Low-resource environments:** Minimal memory footprint makes it ideal for IoT and micro-services.

Using SQLite with **[SQLx](https://github.com/launchbadge/sqlx)** is seamless:
```rust
use sqlx::SqlitePool;

pub async fn init_sqlite() -> Result<SqlitePool, sqlx::Error> {
    SqlitePool::connect("sqlite:data.db").await
}
```

---

## 3. When to Choose Diesel

**[Diesel](https://github.com/diesel-rs/diesel)** is Rust's premier safe data mapper and query builder. Unlike SQLx (which checks raw SQL strings against a live database), Diesel guarantees at compile time that your queries are 100% syntactically and semantically valid against your schema.

```rust
use diesel::prelude::*;

pub fn find_user_by_email(conn: &mut SqliteConnection, search_email: &str) -> QueryResult<User> {
    use crate::schema::users::dsl::*;
    users.filter(email.eq(search_email)).first(conn)
}
```

> [!NOTE]
> Diesel historically operates synchronously. When integrating Diesel with **[Axum](https://github.com/tokio-rs/axum)** and **[Tokio](https://github.com/tokio-rs/tokio)**, database operations should be offloaded using `tokio::task::spawn_blocking` to avoid blocking asynchronous worker threads.

---

## 4. When to Choose SeaORM

**[SeaORM](https://github.com/SeaQL/sea-orm)** is an async relational ORM built on top of **[SQLx](https://github.com/launchbadge/sqlx)**. It provides dynamic entity models, relationships (`HasMany`, `BelongsTo`), and pagination out of the box, making it exceptionally productive for rapid CRUD application development.

```rust
use sea_orm::*;

pub async fn find_active_users(db: &DatabaseConnection) -> Result<Vec<post::Model>, DbErr> {
    Post::find()
        .filter(post::Column::Active.eq(true))
        .all(db)
        .await
}
```

---

## 5. Common Pitfalls

- **Blocking the Tokio Runtime:** Running synchronous Diesel queries directly inside async Axum handlers will stall worker threads. Always use `tokio::task::spawn_blocking`.
- **SQLite Concurrency Limits:** SQLite serializes write transactions. High-concurrency write-heavy web applications should prefer PostgreSQL or MySQL.
- **Migration Tooling Mismatch:** Ensure you use the correct CLI tool (`sqlx-cli` or `diesel_migrations`) corresponding to your chosen database driver.

---

## Open-Source References

- **Diesel ORM:** [github.com/diesel-rs/diesel](https://github.com/diesel-rs/diesel) (MIT / Apache-2.0)
- **SeaORM:** [github.com/SeaQL/sea-orm](https://github.com/SeaQL/sea-orm) (MIT)
- **SQLx:** [github.com/launchbadge/sqlx](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
- **SQLite:** [sqlite.org](https://www.sqlite.org/) (Public Domain)
