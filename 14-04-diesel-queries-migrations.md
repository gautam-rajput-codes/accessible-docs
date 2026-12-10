# Type-Safe Queries & Migrations with Diesel

> **In this page:** Learn how to implement compile-time type-safe database interactions and schema migrations using **[Diesel](https://github.com/diesel-rs/diesel)** with SQLite, ensuring robust data integrity and compile-time query validation.

---

When building robust Rust backends, runtime SQL syntax errors can cause frustrating production outages. **[Diesel](https://github.com/diesel-rs/diesel)** is a safe, extensible ORM and query builder for Rust that prevents invalid queries at compile time by leveraging Rust's powerful type system.

---

## 1. Setting Up Diesel with SQLite

To use **[Diesel](https://github.com/diesel-rs/diesel)** with SQLite, configure your `Cargo.toml` with the `sqlite` feature and the `diesel_migrations` crate for schema management:

```toml
[dependencies]
diesel = { version = "2.2", features = ["sqlite", "r2d2"] }
diesel_migrations = "2.2"
dotenvy = "0.15"
serde = { version = "1.0", features = ["derive"] }
tokio = { version = "1.0", features = ["full"] }
```

Initialize your database configuration in a `.env` file at your workspace root:

```env
DATABASE_URL=sqlite://app.db
```

---

## 2. Defining Schema and Migrations

Diesel manages schema evolution through structured SQL migration files. Create a migration using the Diesel CLI or manually under `migrations/`:

```sql
-- migrations/2026-03-10-000000_create_users/up.sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- migrations/2026-03-10-000000_create_users/down.sql
DROP TABLE users;
```

Run embedded migrations automatically on application startup to ensure your SQLite file has the correct schema applied:

```rust
use diesel_migrations::{embed_migrations, EmbeddedMigrations, MigrationHarness};
use diesel::sqlite::SqliteConnection;
use diesel::Connection;

pub const MIGRATIONS: EmbeddedMigrations = embed_migrations!("migrations");

pub fn run_migrations(conn: &mut SqliteConnection) -> Result<(), Box<dyn std::error::Error>> {
    conn.run_pending_migrations(MIGRATIONS)?;
    Ok(())
}
```

---

## 3. Type-Safe Queries with Diesel DSL

Diesel generates Rust types corresponding to your database tables using the `table!` macro (usually written to a `schema.rs` file):

```rust
diesel::table! {
    users (id) {
        id -> Integer,
        username -> Text,
        email -> Text,
        created_at -> Timestamp,
    }
}

#[derive(Queryable, Selectable, Insertable, Debug)]
#[diesel(table_name = users)]
#[diesel(check_for_backend(diesel::sqlite::Sqlite))]
pub struct User {
    pub id: i32,
    pub username: String,
    pub email: String,
    pub created_at: chrono::NaiveDateTime,
}

#[derive(Insertable)]
#[diesel(table_name = users)]
pub struct NewUser<'a> {
    pub username: &'a str,
    pub email: &'a str,
}
```

Executing type-safe insertions and queries uses Diesel's expressive DSL:

```rust
use diesel::prelude::*;

pub fn insert_user(conn: &mut SqliteConnection, new_username: &str, new_email: &str) -> QueryResult<User> {
    use crate::users::dsl::*;

    let new_record = NewUser {
        username: new_username,
        email: new_email,
    };

    diesel::insert_into(users)
        .values(&new_record)
        .get_result(conn)
}

pub fn list_users(conn: &mut SqliteConnection) -> QueryResult<Vec<User>> {
    users.load::<User>(conn)
}
```

---

## 4. Common Pitfalls

- **Blocking Calls in Async Runtimes:** Diesel's connection and query methods are synchronous (`std::io`). When integrating Diesel with async frameworks like **[Axum](https://github.com/tokio-rs/axum)**, always wrap database operations using `tokio::task::spawn_blocking` to avoid blocking the event loop.
- **Mismatched Schema Types:** Ensure Rust types match SQLite column affinities (e.g., SQLite `INTEGER` maps to Rust `i32` or `i64`).

---

## ## Open-Source References

- **[Diesel GitHub Repository](https://github.com/diesel-rs/diesel)**: Official repository for the Diesel ORM.
- **[Diesel Documentation](https://docs.rs/diesel)**: Comprehensive API reference and guides.
- **[Sqlite Documentation](https://www.sqlite.org/docs.html)**: Reference documentation for SQLite database engine.
