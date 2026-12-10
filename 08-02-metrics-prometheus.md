# Metrics & Prometheus Instrumentation

> **In this page:** Learn how to collect, aggregate, and expose operational metrics (counters, gauges, histograms) in an Axum backend for Prometheus scraping using the `metrics` crate ecosystem.

---

Production backends require continuous observability into application health, request throughput, and latency percentiles. While structured logs (`tracing`) record discrete events, **metrics** provide aggregated numerical time-series data ideal for alerting and dashboards. In the Rust ecosystem, the `metrics` crate offers a zero-cost abstraction facade, allowing libraries to record metrics without locking applications into a specific metrics backend.

In this guide, we will instrument an Axum backend to export Prometheus-compatible metrics using `metrics`, `metrics-exporter-prometheus`, and `tower-http`.

---

## 1. Core Ecosystem Crates

To set up Prometheus instrumentation in a modern Rust web service, use these open-source crates:

- **`metrics`**: A lightweight metrics facade providing macros like `counter!`, `gauge!`, and `histogram!`.
- **`metrics-exporter-prometheus`**: A Prometheus recorder implementation that exposes an HTTP endpoint for scraping.
- **`tower-http`**: Provides middleware such as `TraceLayer` and custom metric layers for capturing request durations.

Add these dependencies to your `Cargo.toml`:

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
tower-http = { version = "0.5", features = ["util"] }
metrics = "0.22"
metrics-exporter-prometheus = "0.12"
tracing = "0.1"
tracing-subscriber = { version = "0.3", features = ["env-filter"] }
```

---

## 2. Initializing the Prometheus Recorder

Before starting your Axum server, you must install the Prometheus recorder and configure its scraping endpoint.

```rust
use axum::{routing::get, Router};
use metrics_exporter_prometheus::PrometheusBuilder;
use std::net::SocketAddr;

pub fn setup_metrics() -> Result<(), Box<dyn std::error::Error>> {
    PrometheusBuilder::new()
        .install_recorder()?;
    Ok(())
}
```

---

## 3. Instrumenting Requests and Custom Metrics

You can record counters for request counts and histograms for response latencies, either manually inside handlers or via Tower middleware.

```rust
use axum::{
    extract::State,
    http::{Request, StatusCode},
    middleware::Next,
    response::IntoResponse,
};
use metrics::{counter, histogram};
use std::time::Instant;

// Middleware to track HTTP request counts and durations
async fn track_metrics(req: Request<axum::body::Body>, next: Next) -> impl IntoResponse {
    let start = Instant::now();
    let path = req.uri().path().to_owned();
    let method = req.method().to_string();

    let response = next.run(req).await;

    let latency = start.elapsed().as_secs_f64();
    let status = response.status().as_u16().to_string();

    counter!("http_requests_total", "method" => method.clone(), "path" => path.clone(), "status" => status.clone()).increment(1);
    histogram!("http_request_duration_seconds", latency, "method" => method, "path" => path);

    response
}
```

---

## 4. Wiring the Prometheus Endpoint in Axum

Expose the metrics endpoint (`/metrics`) alongside your application router:

```rust
#[tokio::main]
async fn main() {
    setup_metrics().expect("Failed to install Prometheus recorder");

    let app = Router::new()
        .route("/health", get(|| async { "OK" }))
        .route("/metrics", get(metrics_handler))
        .layer(axum::middleware::from_fn(track_metrics));

    let addr = SocketAddr::from(([127, 0, 0, 1], 3000));
    let listener = tokio::net::TcpListener::bind(&addr).await.unwrap();
    
    axum::serve(listener, app).await.unwrap();
}

async fn metrics_handler() -> String {
    // The recorder automatically exposes the scraped metrics registry
    metrics::encode_to_string() // Or handled via metrics-exporter-prometheus handle
}
```

---

## Common Pitfalls

- **High Cardinality Labels**: Avoid passing unbounded user inputs (like user IDs, raw error strings, or UUIDs) as metric labels (`"user_id" => id`), as this causes explosive memory consumption in Prometheus time-series databases.
- **Recorder Installation Race Conditions**: Always install the metrics recorder once during startup before spawning any worker threads or tasks.

---

## Open-Source References

- [`metrics` Crate (GitHub)](https://github.com/metrics-rs/metrics)
- [`metrics-exporter-prometheus` (GitHub)](https://github.com/metrics-rs/metrics-rs)
- [`axum` Framework (GitHub)](https://github.com/tokio-rs/axum)
