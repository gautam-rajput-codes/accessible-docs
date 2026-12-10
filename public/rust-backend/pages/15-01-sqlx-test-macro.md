# Testing Database Code with #[sqlx::test]

> **In this page:** Learn how to write robust, isolated, and async database integration tests in Rust using SQLx's built-in `#[sqlx::test]` macro, complete with automatic database creation, migrations, and rollbacks.

Writing integration tests for database-backed applications often introduces challenges: managing test database lifecycles, avoiding test pollution when tests run concurrently, and applying pending migrations. SQLx solves these challenges elegantly with the `#[sqlx::test]` macro, which provisions an isolated database instance per test function.

## Setting Up Dependencies

To use `#[sqlx::test]`, enable the `macros`, `runtime-tokio`, and database driver features (e.g., `postgres` or `sqlite`) in your `Cargo.toml`.

```toml
[package]
name = "my_backend"
version = "0.1.0"
edition = "2021"

[dependencies]
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "macros", "chrono"] }
tokio = { version = "1.0", features = ["full"] }
```

## Writing Your First Database Test

When you annotate an asynchronous test function with `#[sqlx::test]`, SQLx automatically creates a temporary database (for PostgreSQL) or an in-memory database (for SQLite), runs your project's migrations, and passes the connected pool to your test function.

```rust
use sqlx::{PgPool, Row};

#[sqlx::test]
async fn it_inserts_and_fetches_user(pool: PgPool) -> sqlx::Result<()> {
    // 1. Insert test data
    sqlx::query("INSERT INTO users (username) VALUES ($1)")
        .bind("ferris")
        .execute(&pool)
        .await?;

    // 2. Query data back
    let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM users WHERE username = $1")
        .bind("ferris")
        .fetch_one(&pool)
        .await?;

    assert_eq!(count, 1);
    Ok(())
}
```

## How Migrations are Handled

By default, `#[sqlx::test]` looks for a `migrations` directory at the root of your crate (next to `Cargo.toml`) and applies all pending migrations to the temporary test database before executing your test body. 

If your migration path differs or you want to customize behavior, you can pass arguments to the macro:

```rust
#[sqlx::test(migrations = "./db/migrations")]
async fn it_works_with_custom_migrations(pool: PgPool) {
    // Test logic using custom migration folder
}
```

## Common Pitfalls

1. **Missing Environment Variables**: For PostgreSQL tests, SQLx requires a `DATABASE_URL` environment variable at compile/test time (e.g., in a `.env` file) to connect to the database server and create test databases.
2. **Hardcoded IDs or Data**: Even though each test gets an isolated database, avoid relying on global state or shared external resources outside the provided pool.
3. **Forgetting Async Runtimes**: Ensure your test function signature is `async fn` and returns `()` or a `Result` type supported by SQLx.

## Open-Source References

- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
- [SQLx Testing Documentation](https://docs.rs/sqlx/latest/sqlx/attr.test.html)
