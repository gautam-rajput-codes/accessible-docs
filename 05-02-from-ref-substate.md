# FromRef for Sub-State Extraction

> **In this page:** Learn how Axum’s `FromRef` trait enables modular application design by extracting specialized sub-states (like database pools or configuration) from a monolithic global application state, improving testability and code reusability.

---

In medium-to-large Axum backend applications, handlers often require access to shared resources such as database connection pools, configuration structs, or Redis clients. Passing the entire global application state (`AppState`) to every handler can couple handlers too tightly to unrelated resources. 

Axum's `FromRef` trait solves this by allowing extractors (and thus handler arguments) to pull out a specific *sub-state* from the root state.

## Why Use Sub-State Extraction?

1. **Modularity:** Domain-specific routers and handlers only depend on the state they actually need (e.g., an auth service state instead of the full app server state).
2. **Reusability & Testing:** Handlers and middleware become easier to unit test and mock when they accept narrow trait bounds or small state structs rather than the complete application state.
3. **Encapsulation:** Internal structural changes to the root state do not break handlers as long as `FromRef` implementations continue to yield the required sub-states.

---

## Implementing `FromRef`

Axum provides the `FromRef` trait in `axum::extract::FromRef`. You can implement it manually or derive it automatically using the `macros` feature in `axum`.

### Example: Defining Root State and Sub-States

```rust
use axum::{
    extract::{FromRef, State},
    routing::get,
    Router,
};
use sqlx::PgPool;
use std::sync::Arc;

// 1. Define distinct configuration and service structures
#[derive(Clone, Debug)]
pub struct AppConfig {
    pub api_key: String,
}

#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    pub config: Arc<AppConfig>,
}

// 2. Implement FromRef manually for individual sub-states
impl FromRef<AppState> for PgPool {
    fn from_ref(state: &AppState) -> Self {
        state.db.clone()
    }
}

impl FromRef<AppState> for Arc<AppConfig> {
    fn from_ref(state: &AppState) -> Self {
        state.config.clone()
    }
}
```

### Using Sub-States in Handlers

When a handler specifies `State<PgPool>` or `State<Arc<AppConfig>>` instead of `State<AppState>`, Axum automatically invokes `FromRef::from_ref` to extract the requested sub-state from the router's root `AppState`.

```rust
async fn get_config_handler(
    State(config): State<Arc<AppConfig>>,
) -> String {
    format!("Loaded API Key suffix: ...{}", &config.api_key[config.api_key.len().saturating_sub(4)..])
}

async fn health_check_handler(
    State(db): State<PgPool>,
) -> String {
    // Perform health check logic or query
    format!("Database pool status: connected (max size: {})", db.options().get_max_connections())
}

pub fn create_router(state: AppState) -> Router {
    Router::new()
        .route("/config", get(get_config_handler))
        .route("/health", get(health_check_handler))
        .with_state(state)
}
```

---

## Using the `#[derive(FromRef)]` Macro

Writing manual `FromRef` implementations for large state structs with many fields can become tedious. Axum provides a derive macro when the `macros` feature is enabled.

```toml
[dependencies]
axum = { version = "0.7", features = ["macros"] }
sqlx = { version = "0.8", features = ["postgres", "runtime-tokio-native-tls"] }
tokio = { version = "1.0", features = ["full"] }
```

With the derive macro, you can annotate fields in your root state directly:

```rust
use axum::extract::FromRef;
use sqlx::PgPool;

#[derive(Clone, FromRef)]
pub struct AppState {
    // Axum automatically generates FromRef<AppState> for PgPool
    pub db: PgPool,
    // Generates FromRef<AppState> for AppConfig
    pub config: AppConfig,
}

#[derive(Clone, FromRef)]
pub struct AppConfig {
    pub max_connections: u32,
}
```

---

## Common Pitfalls

- **State Type Mismatch:** Ensure that the type inside `State<T>` matches a type for which `FromRef<RootState>` is implemented. A common compiler error occurs when trying to extract a type directly without implementing or deriving `FromRef`.
- **Cloning Overhead:** `FromRef` extraction happens on every request where the extractor is invoked. Ensure that fields in your state are cheaply cloneable (such as `sqlx::PgPool`, `Arc<T>`, or connection handles). Avoid storing large un-shared data structures directly in state.
- **Nested State Hierarchies:** When nesting routers with `.nest()` or `.with_state()`, ensure sub-routers either inherit the root state correctly or have valid `FromRef` bridges defined between parent and child state types.

---

## Open-Source References

- [Tokio Axum Repository](https://github.com/tokio-rs/axum)
- [Axum `FromRef` Documentation](https://docs.rs/axum/latest/axum/extract/trait.FromRef.html)
- [SQLx Rust SQL Toolkit](https://github.com/launchbadge/sqlx)
