# Metrics & Prometheus Instrumentation

> **In this page:** Learn how to instrument a Rust backend service built with Axum and Tokio to expose production-grade metrics in Prometheus format using the `metrics` crate ecosystem and HTTP scraping endpoints.

## Introduction to Production Metrics

In a production Rust backend, observability is vital for maintaining SLAs, debugging performance bottlenecks, and detecting anomalies early. Prometheus is the industry standard for time-series metrics collection via a pull-based scraping model. 

In the Rust ecosystem, the decoupled `metrics` facade library provides zero-cost abstractions for recording metrics throughout your application libraries and binaries without forcing a specific backend exporter.

---

## 1. Adding Dependencies

To export Prometheus-compatible metrics from an Axum web application, add the core `metrics` facade, the Prometheus exporter, and Tokio/Axum to your `Cargo.toml`:

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
metrics = "0.23"
metrics-exporter-prometheus = "0.15"
tracing = "0.1"
```

---

## 2. Initializing the Exporter and Middleware

Configure the Prometheus recorder at application startup, mount a `/metrics` route, and add middleware to record HTTP request latencies and status codes automatically.

```rust
use axum::{
    extract::MatchedPath,
    http::Request,
    routing::get,
    Router,
};
use metrics_exporter_prometheus::PrometheusBuilder;
use std::time::Instant;

#[tokio::main]
async fn main() {
    // 1. Install the Prometheus global recorder
    let recorder_handle = PrometheusBuilder::new()
        .install_recorder()
        .expect("failed to install Prometheus recorder");

    // 2. Build Axum application router
    let app = Router::new()
        .route("/health", get(|| async { "OK" }))
        .route("/metrics", get(move || async move { recorder_handle.render() }))
        .layer(
            axum::middleware::from_fn(track_metrics)
        );

    // 3. Bind and listen
    let listener = tokio::net::TcpListener::bind("0.0.0.0:3000").await.unwrap();
    println!("Server running on http://0.0.0.0:3000");
    axum::serve(listener, app).await.unwrap();
}

async fn track_metrics(
    req: Request,
    next: axum::middleware::Next,
) -> axum::response::Response {
    let start = Instant::now();
    let path = req
        .extensions()
        .get::<MatchedPath>()
        .map(|p| p.as_str().to_string())
        .unwrap_or_else(|| req.uri().path().to_string());
    
    let method = req.method().to_string();
    let response = next.run(req).await;
    let latency = start.elapsed().as_secs_f64();
    let status = response.status().as_u16().to_string();

    // Record metrics using the metrics facade macro API
    metrics::counter!("http_requests_total", "method" => method.clone(), "path" => path.clone(), "status" => status.clone()).increment(1);
    metrics::histogram!("http_request_duration_seconds", "method" => method, "path" => path).record(latency);

    response
}
```

---

## Common Pitfalls

1. **High Cardinality Labels:** Avoid putting dynamic values like user IDs, UUIDs, or raw query parameters into metric labels (e.g., `user_id => "12345"`). Prometheus memory usage scales with the number of unique label combinations (time series explosion). Use normalized route paths (`/api/users/:id` instead of `/api/users/42`).
2. **Global Recorder Initialization:** The `metrics` crate relies on a global recorder. Attempting to install a recorder twice (e.g., in unit tests) will panic. Use `try_install_recorder()` or guard test setups accordingly.
3. **Blocking in Metric Exporters:** Ensure that scraping the `/metrics` endpoint is lightweight and non-blocking so Prometheus scrapers never starve your application threadpool.

---

## Open-Source References

- [tokio-rs/axum](https://github.com/tokio-rs/axum) - Ergonomic and modular web framework for Rust
- [metrics-rs/metrics](https://github.com/metrics-rs/metrics) - A lightweight metrics facade for Rust
- [metrics-rs/metrics-exporter-prometheus](https://github.com/metrics-rs/metrics-rs) - Prometheus exporter for the metrics ecosystem
