# FromRef for Sub-State Extraction

> **In this page:** Learn how to use Axum’s `FromRef` trait to extract specific sub-states from your application state, promoting modularity, reusability, and clean dependency injection in handlers.

As web applications grow, passing the entire global application state (`AppState`) to every single handler creates tight coupling and makes sub-routers difficult to test or reuse in isolation. Axum provides the `FromRef` trait to solve this exact problem. 

With `FromRef`, handlers can declare that they only need a specific sub-state—such as a database connection pool, configuration settings, or an API client—rather than the monolithic application state.

---

## Understanding `FromRef`

The `FromRef` trait is implemented on your main application state for any sub-state you wish to extract. When a handler accepts `State<SubState>`, Axum uses `FromRef` behind the scenes to extract the sub-state from the full `State<AppState>` provided to the router.

### Defining State and Sub-States

Consider a typical application state containing a database pool and application configuration:

```rust
use axum::{
    extract::{FromRef, State},
    routing::get,
    Router,
};
use sqlx::PgPool;

#[derive(Clone)]
pub struct AppState {
    pub db_pool: PgPool,
    pub config: AppConfig,
}

#[derive(Clone)]
pub struct AppConfig {
    pub api_key: String,
    pub max_connections: u32,
}
```

### Implementing `FromRef` manually or via Derive

You can implement `FromRef` manually or use the `#[derive(FromRef)]` macro provided by Axum (`axum::extract::FromRef` feature or macro support depending on version, though manual implementation is extremely straightforward and robust):

```rust
impl FromRef<AppState> for PgPool {
    fn from_ref(state: &AppState) -> Self {
        state.db_pool.clone()
    }
}

impl FromRef<AppState> for AppConfig {
    fn from_ref(state: &AppState) -> Self {
        state.config.clone()
    }
}
```

### Using Sub-States in Handlers

Now, your handlers and modular routers can accept only the exact sub-state they need. This makes unit testing and router composition modular:

```rust
async fn get_user_handler(
    State(db): State<PgPool>,
) -> String {
    // Handler only knows about the database pool, not AppConfig or other state fields
    format!("Fetched user using pool connections successfully.")
}

async fn health_check_handler(
    State(config): State<AppConfig>,
) -> String {
    format!("Config loaded. Max connections: {}", config.max_connections)
}

pub fn app_router(state: AppState) -> Router {
    Router::new()
        .route("/users", get(get_user_handler))
        .route("/health", get(health_check_handler))
        .with_state(state)
}
```

---

## Why Use `FromRef`?

1. **Modularity & Reusability**: Sub-routers can be packaged into independent crates or modules that only require specific traits or sub-structs (e.g., `State<PgPool>`), rather than depending on the top-level application struct.
2. **Simplified Testing**: Handlers can be tested with mock or specific sub-states without constructing an entire complex `AppState` object.
3. **Encapsulation**: Handlers only access the data they are authorized or designed to consume.

---

## Common Pitfalls

- **Forgetting `.clone()`**: State types extracted via `FromRef` must implement `Clone` because Axum passes state references or cloned instances into extractors. Ensure your sub-state structs implement `Clone`.
- **Mismatched State Types**: If Axum fails to compile with an error stating that `FromRef` is not implemented for a given type, verify that you have explicitly implemented `FromRef<AppState> for SubState`.
- **Nesting States**: When nesting routers with `.with_state()`, ensure that sub-states can be correctly derived if states are layered hierarchically.

---

## Open-Source References

- [tokio-rs/axum GitHub Repository](https://github.com/tokio-rs/axum)
- [Axum `FromRef` API Documentation](https://docs.rs/axum/latest/axum/extract/trait.FromRef.html)
- [Tokio Asynchronous Runtime](https://tokio.rs/)
