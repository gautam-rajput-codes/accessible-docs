# Sharing State with State<T> and Arc

> **In this page:** Learn how to share application state safely across asynchronous request handlers in Axum using `State<T>` and `Arc<T>`, manage thread-safe concurrency, and avoid common cloning pitfalls in Rust backends.

When building web servers, HTTP handlers frequently need access to shared resources such as database connection pools, configuration structs, or caching clients. Because Axum handlers are spawned concurrently across multiple threads via Tokio, any shared data structure must be thread-safe (`Send + Sync`) and cheaply clonable.

In Axum and the broader Rust ecosystem, this is achieved by combining Rust's atomic reference-counted pointer (`std::sync::Arc`) with Axum's built-in extractor: `axum::extract::State`.

---

## 1. The Concurrency Challenge: Ownership Across Handlers

In Rust, variables have single owners. When an incoming HTTP request spawns an asynchronous handler, Rust's strict ownership model prevents multiple handlers from directly mutating or borrowing the same local variable unless it is wrapped in shared ownership types.

- **`&str` or local references:** Do not live long enough across asynchronous boundaries (`'static` lifetime requirements of Tokio).
- **Mutable references (`&mut T`):** Infeasible in multi-threaded asynchronous runtimes where multiple requests execute in parallel.

To share state safely across threads, we need:
1. **Thread-safe reference counting** (`Arc<T>`) to allow multiple owners.
2. **Interior mutability** (`Mutex<T>`, `RwLock<T>`, or atomic types) if the state needs to be modified during runtime.

---

## 2. Using `Arc<T>` for Shared Ownership

`std::sync::Arc<T>` (Atomically Reference Counted) allocates data on the heap and allows multiple threads to hold shared ownership. Cloning an `Arc` is extremely cheap—it only increments an atomic reference counter rather than cloning the underlying data.

```rust
use std::sync::Arc;

struct AppState {
    db_pool: String, // Placeholder for a database pool
    max_connections: usize,
}

fn create_state() -> Arc<AppState> {
    Arc::new(AppState {
        db_pool: "sqlite://data.db".to_string(),
        max_connections: 10,
    })
}
```

---

## 3. Integrating with Axum via `State<T>`

Axum provides the `State<T>` extractor to inject shared state directly into handler functions. When you configure your router using `.with_state(state)`, Axum automatically clones the state (typically wrapped in an `Arc`) and passes it into handlers requesting `State<T>`.

### Complete Example

```rust
use axum::{
    extract::State,
    routing::get,
    Router,
};
rust
use std::sync::Arc;
use tokio::net::TcpListener;

// 1. Define your application state
#[derive(Clone)]
struct AppState {
    app_name: String,
    counter: Arc<tokio::sync::Mutex<u64>>,
}

#[tokio::main]
async fn main() {
    // 2. Initialize state inside an Arc
    let state = AppState {
        app_name: "Accessible Rust API".to_string(),
        counter: Arc::new(tokio::sync::Mutex::new(0)),
    };

    // 3. Build router and attach state
    let app = Router::new()
        .route("/", get(handler))
        .with_state(state);

    // 4. Run server using Tokio
    let listener = TcpListener::bind("127.0.0.1:3000").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}

// 5. Access state via State<T> extractor
async fn handler(State(state): State<AppState>) -> String {
    let mut count = state.counter.lock().await;
    *count += 1;
    format!("Welcome to {}! Visit count: {}", state.app_name, *count)
}
```

---

## 4. Common Pitfalls

- **Forgetting `Clone` on the State struct:** Axum requires the state type passed to `.with_state()` to implement `Clone`. If your state contains non-clonable fields, wrap them in an `Arc`.
- **Heavy Mutex Contention:** Wrapping your entire state in a single `Mutex` can create bottlenecks under heavy concurrent load. Prefer fine-grained locking or thread-safe primitives like connection pools (`sqlx::SqlitePool`) which manage internal concurrency.
- **Deadlocks with Async Locks:** Never hold a `tokio::sync::Mutex` guard across an `.await` point if another task attempts to acquire the same lock in a conflicting order.

---

## Open-Source References

- [Axum State Documentation](https://docs.rs/axum/latest/axum/extract/struct.State.html)
- [Tokio Rust async runtime](https://github.com/tokio-rs/tokio)
- [Tower Middleware Ecosystem](https://github.com/tower-rs/tower)
