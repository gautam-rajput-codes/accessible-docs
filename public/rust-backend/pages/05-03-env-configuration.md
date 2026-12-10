# Configuration Management with Environment Variables

> **In this page:** Learn how to load, validate, and manage application configuration in Rust backend services using environment variables, `dotenvy`, and strongly-typed structs.

Robust backend applications require flexible configuration that adapts across different environments (development, testing, and production) without recompiling. In the Rust ecosystem, the standard practice is to read configuration from environment variables at startup and map them into a strongly-typed configuration struct.

## Why Environment Variables?

The Twelve-Factor App methodology advocates storing configuration in environment variables (`env vars`). They are easy to scale across containerized environments (Docker, Kubernetes) and keep secrets out of source control. In Rust, combining `std::env` with crates like `dotenvy` and `serde` provides type safety and compile-time guarantees.

## Defining the Configuration Struct

Using `serde` and standard environment parsing, we can define a clean configuration layout. Here is a standard pattern using `dotenvy` for local `.env` loading and `std::env::var` for parsing:

```toml
# Cargo.toml
[dependencies]
tokio = { version = "1.0", features = ["full"] }
axum = "0.7"
serde = { version = "1.0", features = ["derive"] }
dotenvy = "0.15"
```

Create a `.env` file for local development:

```env
HOST=127.0.0.1
PORT=8080
DATABASE_URL=postgres://user:password@localhost/mydb
RUST_LOG=info
```

## Parsing and Validating Configuration

In your `main.rs`, load the `.env` file (if present) and map the environment variables into a validated configuration struct before starting your Axum server:

```rust
use dotenvy::dotenv;
use std::env;

#[derive(Clone, Debug)]
pub struct Config {
    pub host: String,
    pub port: u16,
    pub database_url: String,
}

impl Config {
    pub fn from_env() -> Result<Self, String> {
        dotenv().ok(); // Load .env file if available (ignores error in production)

        let host = env::var("HOST").unwrap_or_else(|_| "127.0.0.1".into());
        let port = env::var("PORT")
            .unwrap_or_else(|_| "8080".into())
            .parse::<u16>()
            .map_err(|e| format!("Invalid PORT variable: {e}"))?;

        let database_url = env::var("DATABASE_URL")
            .map_err(|_| "DATABASE_URL environment variable is required".to_string())?;

        Ok(Self { host, port, database_url })
    }
}
```

## Integrating with Axum State

Once parsed, wrap your configuration in an `Arc` or pass it directly into Axum's state sharing mechanism so handlers can access database connection strings or settings:

```rust
use axum::{routing::get, Router};
use std::sync::Arc;

#[derive(Clone)]
struct AppState {
    config: Arc<Config>,
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let config = Arc::new(Config::from_env()?);
    let state = AppState { config: config.clone() };

    let app = Router::new()
        .route("/health", get(|| async { "OK" }))
        .with_state(state);

    let addr = format!("{}:{}", config.host, config.port);
    let listener = tokio::net::TcpListener::bind(&addr).await?;
    println!("Server running on http://{}", addr);
    
    axum::serve(listener, app).await?;
    Ok(())
}
```

## Common Pitfalls

- **Panicking Late:** Avoid reading `env::var` deep inside request handlers. Parse and validate all configuration at application startup (`main`) so failures happen immediately.
- **Leaking Secrets:** Ensure `.env` files are added to `.gitignore` to prevent accidental credential leaks.
- **Type Mismatches:** Always handle parsing errors for numeric ports or timeouts gracefully rather than using unhandled `.unwrap()` calls.

## Open-Source References

- [dotenvy repository](https://github.com/allan2/dotenvy) - MIT License
- [Tokio asynchronous runtime](https://github.com/tokio-rs/tokio) - MIT License
- [Axum web framework](https://github.com/tokio-rs/axum) - MIT License
- [Serde serialization framework](https://github.com/serde-rs/serde) - MIT / Apache-2.0 License
