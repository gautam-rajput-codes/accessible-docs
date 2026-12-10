# Configuring DATABASE_URL and .env Safely

> **In this page:** Learn how to securely manage and configure PostgreSQL connection strings using environment variables and the `dotenvy` crate in Rust SQLx applications, while avoiding hardcoded secrets and compile-time surprises.

---

## Understanding DATABASE_URL in SQLx

The `sqlx` crate relies heavily on the `DATABASE_URL` environment variable for two primary purposes:
1. **Compile-time query verification:** Macros like `query!` and `query_as!` connect to your running database during compilation to verify SQL syntax, column types, and schema safety.
2. **Runtime connection pooling:** When your application starts, it reads `DATABASE_URL` to initialize connection pools via `PgPool::connect`.

Properly configuring and isolating this variable ensures that your credentials remain secure and your builds remain reproducible across different environments.

---

## Adding Dependencies

To load environment variables from a local `.env` file during development without exposing them in production code, include `sqlx` and `dotenvy` in your `Cargo.toml`:

```toml
[package]
name = "rust-backend-demo"
version = "0.1.0"
edition = "2021"

[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
sqlx = { version = "0.8", features = ["postgres", "runtime-tokio", "tls-rustls", "macros"] }
dotenvy = "0.15"
```

---

## Creating a Secure `.env` File

Place your `.env` file in the root directory of your project (next to `Cargo.toml`). Never commit this file to version control.

```bash
# .env
DATABASE_URL=postgres://app_user:secure_password_123@localhost:5432/app_db
SERVER_HOST=127.0.0.1:8080
```

Ensure your `.gitignore` file includes `.env`:

```gitignore
# .gitignore
/target
.env
```

---

## Loading and Connecting in Rust

In your application entry point (`src/main.rs`), initialize `dotenvy` before establishing your database connection pool:

```rust
use sqlx::PgPool;
use std::env;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Load .env file if present (ignored gracefully if missing in production)
    dotenvy::dotenv().ok();

    // Retrieve DATABASE_URL with a clear error message if absent
    let database_url = env::var("DATABASE_URL")
        .expect("DATABASE_URL environment variable must be set");

    // Create the connection pool
    let pool = PgPool::connect(&database_url).await?;

    println!("Successfully connected to PostgreSQL database!");

    // Run migrations automatically if desired
    sqlx::migrations!("./migrations").run(&pool).await?;

    Ok(())
}
```

---

## Common Pitfalls

- **Hardcoding Credentials:** Embedding database URLs directly in source files risks leaking secrets if the repository is made public. Always use `std::env::var`.
- **Missing Compile-Time `DATABASE_URL`:** If you use SQLx compile-time macros (`query!`), ensure `DATABASE_URL` is exported in your shell session (`export DATABASE_URL=...`) before running `cargo build`, or use a `.env` file read by the SQLx offline mode (`SQLX_OFFLINE=true`).
- **Leaking Secrets in Logs:** Never print the full `DATABASE_URL` string to standard output or logs, as it contains plain-text passwords.

---

## Open-Source References

- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx) - Official asynchronous SQL crate for Rust supporting PostgreSQL, MySQL, and SQLite.
- [Dotenvy GitHub Repository](https://github.com/allonhadaya/dotenvy) - A clean, maintenance-friendly port of the dotenv gem for Rust.
- [Tokio Documentation](https://tokio.rs/) - Asynchronous runtime for building reliable networking applications in Rust.
