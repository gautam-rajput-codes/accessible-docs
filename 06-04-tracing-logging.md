# Request Tracing & Structured Logging (tracing)

> **In this page:** Learn how to implement request tracing, span propagation, and high-performance structured logging in an Axum backend using the `tracing` ecosystem, `tower-http`, and subscriber layers.

---

Production backends require more than simple `println!` statements or unstructured string logs. When concurrent requests interleave across asynchronous Tokio tasks, tracking an individual request's lifecycle demands **structured logging** and **distributed tracing**. In the Rust ecosystem, `tokio-rs/tracing` provides a framework for instrumenting Rust programs to collect localized, context-aware diagnostic information.

In this guide, we will implement request tracing, trace context propagation across asynchronous boundaries, and structured HTTP access logging using `axum`, `tower-http`, and `tracing-subscriber`.

---

## 1. Core Ecosystem Crates

To set up robust tracing in a modern Rust web service, you will typically rely on the following open-source crates:

- **`tracing`**: Provides the APIs for creating spans and events (`info!`, `error!`, `span!`).
- **`tracing-subscriber`**: Utility library for collecting, filtering, and formatting traces (e.g., JSON formatting, environment-based filtering via `EnvFilter`).
- **`tower-http`**: Provides middleware layers such as `TraceLayer` for automatically instrumenting HTTP request and response lifecycles.

Add these dependencies to your `Cargo.toml`:

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
tower-http = { version = "0.5", features = ["trace"] }
tracing = "0.1"
tracing-subscriber = { version = "0.3", features = ["env-filter", "json"] }
```

---

## 2. Initializing the Tracing Subscriber

Before starting your Axum server, you must configure a global `Subscriber` to capture spans and events emitted by your application and its dependencies (like `axum` and `hyper`).

```rust
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

fn init_tracing() {
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "my_app=debug,tower_http=debug,axum::rejection=trace".into()),
        )
        .with(tracing_subscriber::fmt::layer().json()) // Or .pretty() for development
        .init();
}
```

- **`EnvFilter`**: Dynamically controls log verbosity via the `RUST_LOG` environment variable (e.g., `RUST_LOG=info,my_app=trace cargo run`).
- **`fmt::layer().json()`**: Emits logs in structured JSON format, ideal for ingestion by log aggregators like Datadog, Grafana Loki, or Elasticsearch.

---

## 3. Integrating `TraceLayer` in Axum

`tower-http` provides `TraceLayer`, which automatically creates a tracing span for every incoming HTTP request, recording its method, URI, status code, and latency.

```rust
use axum::{routing::get, Router};
use tower_http::trace::TraceLayer;
use tracing::info;

#[tokio::main]
async fn main() {
    // Initialize subscriber
    init_tracing();

    let app = Router::new()
        .route("/users/:id", get(get_user))
        .layer(TraceLayer::new_for_http());

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    info!("Server listening on {}", listener.local_addr().unwrap());
    
    axum::serve(listener, app).await.unwrap();
}

async fn get_user(axum::extract::Path(id: u64) -> String {
    info!(user_id = id, "Fetching user profile from database");
    format!("User {{ id: {} }}", id)
}
```

When a request arrives at `GET /users/42`, `TraceLayer` automatically outputs structured events for the request entry and exit, including response time and status code.

---

## 4. Customizing Spans and Fields

You can attach domain-specific metadata (like user IDs, tenant IDs, or correlation headers) to spans using `#[instrument]` or explicit span guards.

### Using the `#[instrument]` Attribute

The `#[instrument]` macro automatically creates a span for the duration of a function call and records all function parameters as structured fields:

```rust
use tracing::{instrument, info};

#[instrument(skip(_db_pool), fields(tenant_id = %tenant))]
async fn process_payment(tenant: &str, amount: u64, _db_pool: &sqlx::PgPool) -> Result<(), &'static str> {
    info!(amount, "Initiating payment gateway transfer");
    // Business logic...
    Ok(())
}
```
- **`skip(_db_pool)`**: Omits complex or non-debuggable types from the generated span fields.
- **`fields(tenant_id = %tenant)`**: Explicitly injects formatted fields into the active span context.

---

## 5. Common Pitfalls

1. **Forgetting to Initialize the Global Subscriber**: If `subscriber.init()` is never called, all `info!`, `warn!`, and `error!` macros evaluate to no-ops, and no logs will appear.
2. **Blocking the Async Runtime inside Spans**: Heavy computations or synchronous I/O inside an instrumented async function will stall the Tokio worker thread. Use `tokio::task::spawn_blocking` while preserving the span context via `.in_current_span()`.
3. **High Cardinality Fields**: Avoid logging high-cardinality data (like full raw request bodies or unbounded user inputs) directly into span names or indexed fields, as this can overwhelm log ingestion pipelines.

---

## Open-Source References

- [tokio-rs/tracing Repository](https://github.com/tokio-rs/tracing) (MIT License)
- [tower-rs/tower-http Repository](https://github.com/tokio-rs/tower) (MIT License)
- [Axum Documentation & Examples](https://github.com/tokio-rs/axum) (MIT License)
