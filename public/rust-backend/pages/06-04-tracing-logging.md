# Request Tracing & Structured Logging (tracing)

> **In this page:** Master asynchronous request tracing, span propagation, and structured logging in Rust web backends using `tracing`, `tracing-subscriber`, and Axum middleware.

---

## Why Structured Logging Beats Print Statements

Traditional logging (`println!` or simple log macros) emits unstructured text strings. In high-concurrency async runtimes like Tokio, concurrent requests interleave their execution on worker threads, making flat logs impossible to correlate. 

The `tracing` crate introduces **spans** (periods of time with context) and **events** (messages recorded inside spans). Combined with `tower-http`'s `TraceLayer`, you can automatically attach unique request IDs, HTTP methods, URIs, latency, and status codes to every log event in a request lifecycle.

---

## Cargo Dependencies

Add `tracing`, `tracing-subscriber`, and `tower-http` with tracing support to your `Cargo.toml`:

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
tower-http = { version = "0.5", features = ["trace"] }
tracing = "0.1"
tracing-subscriber = { version = "0.3", features = ["env-filter", "json"] }
```

---

## Configuring the Subscriber and TraceLayer

Initialize the subscriber at the entry point of your application (`main.rs`) and wire up `TraceLayer` in your Axum router:

```rust
use axum::{routing::get, Router};
use tower_http::trace::TraceLayer;
use tracing::{info, span, Level};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

#[tokio::main]
async fn main() {
    // Initialize tracing subscriber with environment filter support (RUST_LOG)
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "info,tower_http=debug,my_app=debug".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    info!("Starting HTTP server...");

    let app = Router::new()
        .route("/", get(handler))
        .layer(TraceLayer::all_for_http());

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000")
        .await
        .unwrap();
    
    axum::serve(listener, app).await.unwrap();
}

async fn handler() -> &'static str {
    info!("Processing incoming request");
    "Hello, Tracing!"
}
```

---

## Custom Spans and Field Propagation

You can enrich logs with custom domain fields by creating explicit spans using the `#[instrument]` attribute macro or manual span creation:

```rust
use tracing::{instrument, info};

#[instrument(skip(payload), fields(user_id = %payload.user_id))]
async fn process_order(payload: OrderPayload) -> Result<(), OrderError> {
    info!("Validating order inventory");
    // All logs inside this function automatically inherit user_id
    Ok(())
}
```

---

## Common Pitfalls

1. **Forgetting `EnvFilter`**: Without `tracing-subscriber` env filter configuration, debug and trace events will be dropped by default.
2. **Blocking the Tokio Runtime**: Logging synchronously to slow I/O sinks inside hot async paths can stall worker threads; use asynchronous appenders (`tracing-appender`) for high-throughput production services.
3. **High-Cardinality Fields**: Avoid putting unbounded dynamic data (like full raw request bodies or user-generated text blobs) into span fields, as this bloats log aggregation indexes.

---

## Open-Source References

- [`tokio-rs/tracing` Repository](https://github.com/tokio-rs/tracing) (MIT License)
- [`tower-rs/tower-http` Tracing Docs](https://docs.rs/tower-http/latest/tower_http/trace/index.html) (MIT License)
- [`tracing-subscriber` Crates.io](https://crates.io/crates/tracing-subscriber) (MIT License)
