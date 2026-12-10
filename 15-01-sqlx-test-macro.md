# Testing Database Code with #[sqlx::test]

> **In this page:** Learn how to write robust, isolated, and high-performance database integration tests in Rust using SQLx's built-in `#[sqlx::test]` macro, automatically managing database migrations and test transactions.

When building backend services in Rust with [SQLx](https://github.com/launchbadge/sqlx) (MIT/Apache-2.0), testing database-backed code traditionally requires tedious boilerplate: manually spinning up test databases, applying schema migrations, cleaning up state between tests, and avoiding test pollution in parallel runs. 

SQLx provides an elegant solution with the `#[sqlx::test]` macro. It automatically creates an isolated database (or uses SQLite in-memory), runs your migration files, injects a connection or pool directly into your test function, and rolls back or drops the database when the test completes.

---

## Setting Up SQLx Tests

To use `#[sqlx::test]`, you need `sqlx` with the appropriate database driver features enabled (e.g., `postgres` or `sqlite`), along with `sqlx-macro` or runtime features.

### Cargo.toml Configuration

```toml
[package]
name = "my_backend"
version = "0.1.0"
edition = "2021"

[dependencies]
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "macros"] }
tokio = { version = "1.0", features = ["full"] }

[dev-dependencies]
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "macros", "offline"] }
```

### Directory Structure for Migrations

SQLx expects migration files to be located in a `migrations/` directory at the root of your crate by default:

```text
my_backend/
├── Cargo.toml
├── migrations/
│   └── 20261210000001_init.sql
└── src/
    └── lib.rs
```

---

## Writing Your First `#[sqlx::test]`

Here is how you write a test using `#[sqlx::test]`. The macro can accept a `Pool<Postgres>` or `SqlitePool` directly as an argument.

```rust
use sqlx::{Pool, Postgres, Row};

// Assume migrations/ contains your table creation scripts
#[sqlx::test]
async fn test_create_and_fetch_user(pool: Pool<Postgres>) -> Result<(), sqlx::Error> {
    // Insert a test user
    sqlx::query(
        "INSERT INTO users (id, username, email) VALUES ($1, $2, $3)"
    )
    .bind(1_i64)
    .bind("ferris")
    .bind("ferris@rust-lang.org")
    .execute(&pool)
    .await?;

    // Fetch the user back
    let username: String = sqlx::query_scalar(
        "SELECT username FROM users WHERE id = $1"
    )
    .bind(1_i64)
    .fetch_one(&pool)
    .await?;

    assert_eq!(username, "ferris");

    Ok(())
}
```

---

## How `#[sqlx::test]` Works Under the Hood

1. **Database Provisioning**: For PostgreSQL or MySQL, SQLx connects to a default maintenance database (specified via `DATABASE_URL` environment variable or `.env` file) and creates a unique, isolated temporary database for each test function.
2. **Migration Runner**: SQLx automatically discovers files in your `migrations/` folder and applies them sequentially to the newly created test database.
3. **Execution**: Your test function runs, receiving a fully configured connection pool pointing to the isolated database.
4. **Cleanup**: Once the test completes (whether it passes or fails), the temporary database is dropped, guaranteeing absolute test isolation and preventing race conditions during parallel execution (`cargo test`).

---

## Customizing the Test Macro

You can pass configuration arguments to the `#[sqlx::test]` attribute to tailor its behavior:

```rust
#[sqlx::test(
    migrations = "./custom_migrations",
    fixtures("users_seed", "posts_seed")
)]
async fn test_with_fixtures(pool: Pool<Postgres>) {
    // Migrations from `./custom_migrations` are run, 
    // followed by SQL script fixtures `users_seed.sql` and `posts_seed.sql`.
    let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM users")
        .fetch_one(&pool)
        .await
        .unwrap();

    assert!(count > 0);
}
```

---

## Common Pitfalls

- **Missing `DATABASE_URL`**: Running `#[sqlx::test]` with Postgres/MySQL requires a reachable database server and a valid `DATABASE_URL` set in your environment or `.env` file so SQLx can create test databases.
- **Hardcoded Primary Keys / Unique Constraints**: Because tests run concurrently or repeatedly, avoid hardcoding conflicting unique values across different test files unless the test database isolation completely separates them.
- **Offline Mode Limitations**: If you use `sqlx-data.json` for compile-time query checking (`SQLX_OFFLINE=true`), ensure your offline metadata is up-to-date (`cargo sqlx prepare`) before running CI pipelines.

---

## Open-Source References

- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx) (MIT/Apache-2.0)
- [SQLx Testing Documentation](https://docs.rs/sqlx/latest/sqlx/attr.test.html)
- [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio) (MIT)
