# Configuring DATABASE_URL and .env Safely

> **In this page:** Learn how to securely configure and load database connection URLs using `DATABASE_URL`, `.env` files, and `dotenvy` in an idiomatic Rust backend with SQLx.

---

When building a robust Rust backend with asynchronous database drivers like [launchbadge/sqlx](https://github.com/launchbadge/sqlx), connection strings are conventionally supplied via the `DATABASE_URL` environment variable. Managing this configuration securely across local development, testing, and production environments is crucial for preventing credential leaks and ensuring predictable runtime behavior.

## The Role of `DATABASE_URL`

SQLx supports compile-time query checking via macros like `sqlx::query!` and `sqlx::query_as!`. During compilation, SQLx reads the `DATABASE_URL` environment variable to connect to a live database schema, validate queries, and verify column types.

At runtime, SQLx reads the same environment variable to establish connection pools:

```rust
use sqlx::postgres::PgPoolOptions;
use std::env;

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    // Read DATABASE_URL from the environment
    let database_url = env::var("DATABASE_URL")
        .expect("DATABASE_URL environment variable must be set");

    let pool = PgPoolOptions::new()
        .max_connections(5)
        .connect(&database_url)
        .await?;

    println!("Successfully connected to PostgreSQL database!");
    Ok(())
}
```

## Using `.env` Files with `dotenvy`

In local development, hardcoding or manually exporting environment variables in every terminal session is cumbersome. The standard practice is storing connection strings in a local `.env` file at the root of your cargo workspace, and loading them at startup using the [dotenvy](https://github.com/allan2/dotenvy) crate (a maintained fork of the original `dotenv` crate).

### 1. Add Dependencies to `Cargo.toml`

```toml
[dependencies]
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "macros"] }
tokio = { version = "1.0", features = ["full"] }
dotenvy = "0.15"
```

### 2. Create a Local `.env` File

Create a `.env` file in your project root. **Never commit this file to version control.**

```env
# .env
DATABASE_URL=postgres://app_user:secure_password@localhost:5432/my_app_db
RUST_LOG=info
```

### 3. Add `.env` to `.gitignore`

Always protect your credentials by adding `.env` to your `.gitignore`:

```gitignore
# .gitignore
/target
.env
.env.*
```

### 4. Load Environment Variables in Code

Initialize `dotenvy` at the entry point of your application (`main.rs`):

```rust
fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Load .env file if present; ignore error if missing (e.g. in production)
    dotenvy::dotenv().ok();

    let database_url = std::env::var("DATABASE_URL")
        .expect("DATABASE_URL must be set in environment or .env file");

    // Proceed with setting up Tokio runtime and SQLx pool...
    Ok(())
}
```

## Common Pitfalls

- **Committing `.env` to Git:** Accidentally checking in database credentials exposes your development or staging database. Always verify `.gitignore`.
- **Missing Compile-Time URL:** If running `cargo build` without `DATABASE_URL` set and using compile-time checked SQLx macros, compilation will fail. Provide a dummy local fallback or ensure `.env` is populated before building.
- **Special Characters in Passwords:** Passwords containing special characters (like `@`, `:`, `/`) must be URL-encoded when placed inside a connection string URI.

## Open-Source References

- [launchbadge/sqlx GitHub Repository](https://github.com/launchbadge/sqlx)
- [allan2/dotenvy GitHub Repository](https://github.com/allan2/dotenvy)
- [PostgreSQL Connection URIs Documentation](https://www.postgresql.org/docs/current/libpq-connect.s.html#LIBPQ-CONNSTRING)
