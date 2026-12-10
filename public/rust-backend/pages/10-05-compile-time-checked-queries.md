# Compile-Time Checked Queries (query! & query_as!)

> **In this page:** Learn how SQLx leverages compile-time verification with macros like `query!` and `query_as!` to catch SQL typos, type mismatches, and schema regressions before your code ever runs in production.

---

## Why Compile-Time Checking?

Standard dynamic queries (`sqlx::query`) defer SQL syntax and type validation to runtime. If a column is renamed or dropped, runtime queries fail only when executed. SQLx macros (`query!` and `query_as!`) inspect your live database schema during compilation, generating statically typed Rust code that guarantees safety and eliminates boilerplate mapping.

## Setup Requirements

To use compile-time checked queries, SQLx requires access to a running database instance during compilation or an offline query data cache (`sqlx-data.json`).

```toml
[dependencies]
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "macros"] }
tokio = { version = "1.0", features = ["full"] }
```

Ensure your `DATABASE_URL` environment variable is set in a `.env` file at the workspace root:

```bash
DATABASE_URL=postgres://postgres:password@localhost/my_database
```

---

## Using `sqlx::query!` (Anonymous Records)

The `query!` macro validates the query against the database and returns an anonymous struct where each selected column becomes a strongly typed field.

```rust
use sqlx::PgPool;

async fn get_user_email(pool: &PgPool, user_id: i32) -> Result<Option<String>, sqlx::Error> {
    // Validates at compile time against the 'users' table schema
    let rec = sqlx::query!(
        "SELECT email FROM users WHERE id = $1",
        user_id
    )
    .fetch_optional(pool)
    .await?;

    Ok(rec.map(|r| r.email))
}
```

---

## Using `sqlx::query_as!` (Mapped Structs)

When you need to deserialize rows into a custom struct, `query_as!` ensures that the query's selected columns match the target struct's fields and types. The struct must implement `sqlx::FromRow`.

```rust
use sqlx::{FromRow, PgPool};

#[derive(FromRow, Debug)]
struct User {
    id: i32,
    username: String,
    is_active: bool,
}

async fn fetch_active_users(pool: &PgPool) -> Result<Vec<User>, sqlx::Error> {
    // Ensures columns (id, username, is_active) align with the User struct fields
    let users = sqlx::query_as!(
        User,
        "SELECT id, username, is_active FROM users WHERE is_active = true"
    )
    .fetch_all(pool)
    .await?;

    Ok(users)
}
```

---

## Handling CI/CD and Offline Mode

In CI/CD environments where a live database is unavailable during compilation, SQLx supports offline mode. Generate or update the query cache file (`sqlx-data.json`) locally by running:

```bash
cargo sqlx prepare
```

Commit `sqlx-data.json` to version control. In your build pipeline, set:

```bash
cargo build --frozen
```

---

## Common Pitfalls

1. **Missing `DATABASE_URL`**: Compiling macros without a running database or `sqlx-data.json` results in compile errors.
2. **Type Mismatch in SQL Functions**: Using aggregate functions like `COUNT(*)` returns `BIGINT` (i64) in PostgreSQL, which might fail if mapped directly to an `i32` Rust field.
3. **Outdated Offline Cache**: Remember to rerun `cargo sqlx prepare` whenever your schema or queries change.

---

## Open-Source References

- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx)
- [SQLx Macros Documentation](https://docs.rs/sqlx/latest/sqlx/attr.query.html)
- [Tokio Asynchronous Runtime](https://tokio.rs/)
