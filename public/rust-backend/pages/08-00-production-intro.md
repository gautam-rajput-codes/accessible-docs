# Production Readiness & Deployment

> **In this page:** Learn how to transition your Rust backend from local development to a robust, secure, and observable production deployment. We cover graceful shutdowns, structured telemetry with `tracing`, containerization via multi-stage Docker builds, and key operational best practices.

---

## 1. Introduction to Production-Grade Rust

Moving a Rust web service (built with Axum, Tokio, and SQLx) into production requires more than just compiling with `--release`. Production environments demand resilience, zero-downtime deployments, comprehensive observability, and minimal container footprints.

In this chapter, we explore the essential pillars of Rust production readiness:
1. **Graceful Shutdowns:** Ensuring active requests finish processing before the server terminates.
2. **Structured Logging & Telemetry:** Using `tracing` to capture asynchronous spans and requests.
3. **Optimized Containerization:** Crafting secure, lightweight multi-stage Docker images.
4. **Health & Readiness Probes:** Implementing robust endpoints for orchestrators like Kubernetes.

---

## 2. Graceful Shutdowns with Tokio & Axum

When deploying to platforms like Kubernetes or AWS ECS, your application will receive `SIGTERM` signals during scaling events or rolling updates. Unhandled termination drops active client connections mid-flight. 

Tokio provides signal listeners that allow Axum servers to stop accepting new connections while gracefully draining existing ones:

```rust
use axum::Router;
use std::net::SocketAddr;
use tokio::net::TcpListener;
use tokio::signal;

#[tokio::main]
async fn main() {
    let app = Router::new().route("/health", axum::routing::get(|| async { "OK" }));

    let addr = SocketAddr::from(([0, 0, 0, 0], 8080));
    let listener = TcpListener::bind(&addr).await.unwrap();

    println!("Server running on {}", addr);

    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
        .unwrap();
}

async fn shutdown_signal() {
    let ctrl_c = async {
        signal::ctrl_c()
            .await
            .expect("failed to install Ctrl+C handler");
    };

    #[cfg(unix)]
    let terminate = async {
        signal::unix::signal(signal::unix::SignalKind::terminate())
            .expect("failed to install signal handler")
            .recv()
            .await;
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }

    println!("signal received, starting graceful shutdown");
}
```

---

## 3. Structured Telemetry with `tracing`

Standard `println!` macros lack contextual metadata and severity levels. Production Rust backends rely on the ecosystem-standard `tracing` crate to propagate request IDs and track asynchronous execution paths.

Initialize your subscriber early in `main`:

```rust
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

fn init_telemetry() {
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "my_service=debug,tower_http=debug".into()),
        )
        .with(tracing_subscriber::fmt::layer().json())
        .init();
}
```

---

## 4. Multi-Stage Docker Builds

To keep production images small and secure, use a multi-stage Dockerfile that builds with a full Rust toolchain and runs inside a minimal Linux distribution like Debian Bookworm-slim or Alpine.

```dockerfile
# Stage 1: Build binary
FROM rust:1.75-slim AS builder
WORKDIR /app
COPY . .
RUN cargo build --release

# Stage 2: Runtime image
FROM debian:bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y libssl-dev ca-certificates && rm -rf /var/lib/apt/lists/*
COPY --from=builder /app/target/release/my_service /app/my_service

EXPOSE 8080
CMD ["./my_service"]
```

---

## 5. Common Pitfalls

- **Ignoring Connection Pool Limits:** Setting SQLx pool limits too high can exhaust database connections during traffic spikes. Size pools relative to available CPU cores and DB limits.
- **Panic on Unwrap:** Unchecked `.unwrap()` calls in request handlers will crash the entire worker thread or process. Always map errors cleanly using `Result`.
- **Missing Liveness vs. Readiness Probes:** Distinguish between a process that is alive (process running) and ready (database connection pool healthy).

---

## ## Open-Source References

- [Tokio Repository & Documentation](https://github.com/tokio-rs/tokio) - MIT License
- [Axum Web Framework](https://github.com/tokio-rs/axum) - MIT License
- [Tracing Ecosystem](https://github.com/tokio-rs/tracing) - MIT License
- [SQLx Async SQL Toolkit](https://github.com/launchbadge/sqlx) - MIT/Apache-2.0 License
