# Type-Safe Queries & Migrations with Diesel

> **In this page:** Learn how Diesel brings compile-time type safety to SQLite queries and schema migrations, preventing SQL syntax errors and type mismatches before your code even compiles.

## Introduction to Diesel and SQLite

Diesel is a safe, extensible ORM and Query Builder for Rust. Unlike dynamic query builders or runtime-checked ORMs, Diesel leverages Rust's powerful type system to verify your SQL queries at compile time. When paired with SQLite, Diesel provides a robust, lightweight, zero-configuration database layer for modern Rust backends.

## Cargo Configuration & Dependencies

To use Diesel with SQLite, add `diesel` and related crates to your `Cargo.toml`. The `sqlite` feature enables SQLite support, and `r2d2` provides connection pooling.

```toml
[dependencies]
diesel = { version = "2.1", features = ["sqlite", "r2d2"] }
dotenvy = "0.15"
tokio = { version = "1.0", features = ["full"] }
serde = { version = "1.0", features = ["derive"] }
```

## Setting Up Migrations

Diesel CLI manages schema evolution through reproducible migrations. Initialize Diesel in your project workspace:

```bash
cargo install diesel_cli --no-default-features --features sqlite
diesel setup
```

This creates a `migrations/` directory and a `diesel.toml` configuration file. Create a new migration for a `users` table:

```bash
diesel migration generate create_users
```

Edit `up.sql` inside your migration folder to define the SQLite schema:

```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);
```

And the corresponding `down.sql` for rollback:

```sql
DROP TABLE users;
```

Run the migration to apply it to your local SQLite file:

```bash
diesel migration run
```

## Defining Schemas & Models

Diesel automatically generates schema definitions in `src/schema.rs` when running migrations. You define Rust structs corresponding to your tables using Diesel derive macros:

```rust
use diesel::prelude::*;

#[derive(Queryable, Selectable, Identifiable, Debug)]
#[diesel(table_name = crate::schema::users)]
#[diesel(check_for_backend(diesel::sqlite::Sqlite))]
pub struct User {
    pub id: i32,
    pub username: String,
    pub email: String,
    pub created_at: String,
}

#[derive(Insertable)]
#[diesel(table_name = crate::schema::users)]
pub struct NewUser<'a> {
    pub username: &'a str,
    pub email: &'a str,
}
```

## Executing Type-Safe Queries

Diesel query builder syntax mirrors SQL closely while guaranteeing safety against SQL injection and type mismatches:

```rust
use diesel::prelude::*;
use crate::schema::users::dsl::*;

pub fn find_user_by_email(conn: &mut SqliteConnection, search_email: &str) -> QueryResult<User> {
    users
        .filter(email.eq(search_email))
        .select(User::as_select())
        .first(conn)
}

pub fn insert_user(conn: &mut SqliteConnection, new_username: &str, new_email: &str) -> QueryResult<usize> {
    let new_user = NewUser {
        username: new_username,
        email: new_email,
    };

    diesel::insert_into(users)
        .values(&new_user)
        .execute(conn)
}
```

## Common Pitfalls

- **Blocking Operations**: Diesel performs synchronous I/O. Always offload Diesel database operations to a blocking thread pool (e.g., `tokio::task::spawn_blocking`) when integrating with async web frameworks like Axum.
- **Schema Mismatches**: Manually editing `src/schema.rs` is discouraged. Let Diesel regenerate it automatically during migrations to prevent runtime deserialization panics.
- **SQLite Concurrency**: SQLite handles multiple concurrent readers efficiently, but single-writer concurrency requires proper connection pooling and busy timeout configurations via `r2d2`.

## Open-Source References

- [Diesel Official Repository](https://github.com/diesel-rs/diesel) (MIT / Apache-2.0)
- [Diesel Documentation & Guides](https://diesel.rs/) (MIT / Apache-2.0)
- [SQLite Documentation](https://www.sqlite.org/docs.html) (Public Domain)
