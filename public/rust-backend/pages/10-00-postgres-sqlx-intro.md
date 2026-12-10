# PostgreSQL & SQLx Fundamentals

> **In this page:** Discover how to connect your Rust backend to a PostgreSQL database using SQLx, execute compile-time checked queries, manage connection pools, and handle asynchronous database operations safely and efficiently.

## Introduction to SQLx

`sqlx` is an async, pure-Rust SQL gem that features compile-time checked queries without a DSL (Domain Specific Language). Unlike traditional ORMs, SQLx lets you write standard SQL while verifying correctness against a live database during compilation. This gives you the performance and flexibility of raw SQL combined with the safety guarantees of Rust's type system.

## Adding Dependencies

To get started with `sqlx` and `tokio`, add the required dependencies to your `Cargo.toml`. We enable the `postgres`, `runtime-tokio-native-tls`, and `macros` features for async PostgreSQL support and compile-time verification macros.

```toml
[dependencies]
tokio = { version = "1.38", features = ["full"] }
sqlx = { version = "0.8", features = ["postgres", "runtime-tokio-native-tls", "macros", "chrono"] }
dotenvy = "0.15"
```

## Database Setup & Schema

Before writing Rust code, configure your database connection URL in a `.env` file at the root of your workspace:

```env
DATABASE_URL=postgres://postgres:password@localhost:5432/myapp_db
```

Create a sample users table using standard SQL:

```sql
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

## Connecting and Querying with Rust

Below is a complete, idiomatic example demonstrating how to initialize a connection pool, insert a record, and query records back using `sqlx::query` and `sqlx::query_as`.

```rust
use sqlx::{PgPool, FromRow};
use chrono::{DateTime, Utc};

#[derive(FromRow, Debug)]
struct User {
    id: i32,
    username: String,
    email: String,
    created_at: DateTime<Utc>,
}

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    // Load .env variables
    dotenvy::dotenv().ok();
    let database_url = std::env::var("DATABASE_URL")
        .expect("DATABASE_URL must be set in .env");

    // Create a connection pool
    let pool = PgPool::connect(&database_url).await?;

    // Insert a new user using bind parameters to prevent SQL injection
    let username = "rust_developer";
    let email = "dev@rust-lang.org";

    let insert_result = sqlx::query(
        "INSERT INTO users (username, email) VALUES ($1, $2) ON CONFLICT (username) DO NOTHING"
    )
    .bind(username)
    .bind(email)
    .execute(&pool)
    .await?;

    println!("Rows affected: {}", insert_result.rows_affected());

    // Query users back into strongly-typed structs using query_as
    let users: Vec<User> = sqlx::query_as::<_, User>(
        "SELECT id, username, email, created_at FROM users ORDER BY id DESC LIMIT 5"
    )
    .fetch_all(&pool)
    .await?;

    for user in users {
        println!("Found user: {} ({}) registered at {}", user.username, user.email, user.created_at);
    }

    Ok(())
}
```

## Common Pitfalls

1. **Missing `DATABASE_URL` during offline builds:** SQLx's compile-time macros (`query!`, `query_as!`) require an active database connection to verify SQL syntax and types. If building in CI/CD without a live database, use `sqlx-data.json` and enable offline mode (`SQLX_OFFLINE=true`).
2. **Connection Pool Exhaustion:** Always share a single `PgPool` instance across your application (wrapped in an `Arc` or passed via Axum state). Never create a new pool per request.
3. **Type Mismatches:** Ensure PostgreSQL column types correspond correctly to Rust types (e.g., `TIMESTAMPTZ` maps to `chrono::DateTime<Utc>` or `time::OffsetDateTime` when features are enabled).

## Open-Source References

- [launchbadge/sqlx Repository](https://github.com/launchbadge/sqlx)
- [SQLx Official Documentation](https://docs.rs/sqlx)
- [Tokio Asynchronous Runtime](https://tokio.rs)
- [PostgreSQL Official Documentation](https://www.postgresql.org/docs/)
