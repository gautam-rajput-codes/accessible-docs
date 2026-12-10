# Configuration Management with Environment Variables

> **In this page:** Learn how to manage configuration robustly in Rust backend applications using environment variables, parse configuration structs with popular open-source crates like `dotenvy` and `config`, and integrate settings seamlessly into `axum` application state.

## Why Centralized Configuration?

In production backend systems, hardcoding database URLs, server ports, or API keys is an anti-pattern. Configuration should be injected via environment variables or configuration files, allowing the same binary to run across development, staging, and production environments without recompilation.

In the modern Rust backend ecosystem, configuration management is typically handled using trusted open-source crates:
- **[Dotenvy](https://github.com/allan2/dotenvy)**: A pure-Rust implementation of dotenv for loading environment variables from `.env` files.
- **[Config-rs](https://github.com/config-rs/config-rs)**: A feature-rich configuration loading library supporting layering from files, environment variables, and strings.

## Loading Environment Variables with Dotenvy

During local development, applications commonly load configuration from a `.env` file at startup. The `dotenvy` crate makes this straightforward while failing gracefully if the file is absent in production environments.

Add `dotenvy` and `serde` to your `Cargo.toml`:

```toml
[dependencies]
tokio = { version = "1.38", features = ["full"] }
axum = "0.7"
serde = { version = "1.0", features = ["derive"] }
dotenvy = "0.15"
```

Create a `.env` file in your project root:

```env
SERVER_HOST=127.0.0.1:3000
DATABASE_URL=sqlite://data.db
RUST_LOG=info
```

## Structuring Type-Safe Configuration

Instead of reading raw environment variables scattered across handlers, define a strongly-typed `Config` struct. Using `serde` and standard parsing ensures misconfigurations are caught immediately when the server boots up.

```rust
use std::env;

#[derive(Clone, Debug)]
pub struct Config {
    pub server_host: String,
    pub database_url: String,
}

impl Config {
    pub fn from_env() -> Result<Self, dotenvy::Error> {
        // Load .env file if present (ignored if missing in production)
        dotenvy::dotenv().ok();

        let server_host = env::var("SERVER_HOST")
            .unwrap_or_else(|_| "127.0.0.1:3000".to_string());
        
        let database_url = env::var("DATABASE_URL")
            .expect("DATABASE_URL environment variable must be set");

        Ok(Config {
            server_host,
            database_url,
        })
    }
}
```

## Integrating Configuration into Axum State

Once parsed, wrap your configuration in an `Arc` so it can be shared safely across asynchronous `axum` request handlers using state extractors.

```rust
use axum::{extract::State, routing::get, Router};
use std::sync::Arc;

#[derive(Clone)]
struct AppState {
    config: Arc<Config>,
}

#[tokio::main]
async fn main() {
    let cfg = Config::from_env().expect("Failed to load configuration");
    let state = AppState {
        config: Arc::new(cfg),
    };

    let app = Router::new()
        .route("/health", get(health_check))
        .with_state(state.clone());

    let listener = tokio::net::TcpListener::bind(&state.config.server_host)
        .await
        .unwrap();
    
    println!("Server starting on http://{}", state.config.server_host);
    axum::serve(listener, app).await.unwrap();
}

async fn health_check(State(state): State<AppState>) -> String {
    format!("Healthy! Connected to DB at: {}", state.config.database_url)
}
```

## Common Pitfalls

1. **Panicking Late in Request Handling**: Failing to validate environment variables at startup can cause runtime panics deep inside incoming request handlers instead of a clean, immediate startup failure.
2. **Exposing Secrets in Logs**: Accidentally logging entire configuration structs containing database passwords, JWT secrets, or API keys. Always redact or omit sensitive fields in custom `Debug` implementations.
3. **Hardcoding Environment Fallbacks**: Relying on fallback defaults for critical variables like `DATABASE_URL` in production can mask missing configuration deployments.

## Open-Source References

- [Dotenvy GitHub Repository](https://github.com/allan2/dotenvy)
- [Config-rs Repository](https://github.com/config-rs/config-rs)
- [Axum Web Framework](https://github.com/tokio-rs/axum)
- [Tokio Runtime](https://github.com/tokio-rs/tokio)
- [Serde Serialization Framework](https://github.com/serde-rs/serde)
