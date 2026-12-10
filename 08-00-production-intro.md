# Production Readiness & Deployment

> **In this page:** Prepare your Rust backend for production by mastering release profiles, containerization with Docker multi-stage builds, zero-downtime deployments, health check endpoints, and robust operational observability.

## Production Release Profiles

By default, Cargo builds crates with debug symbols and minimal optimizations (`dev` profile). For production deployments, configuring a dedicated `release` profile with maximum optimization (`opt-level = "z"` or `3`), link-time optimization (`lto = true`), and stripped symbols dramatically reduces binary size and improves throughput.

Configure your `Cargo.toml` optimization flags:

```toml
[profile.release]
opt-level = 3
lto = true
codegen-units = 1
panic = "abort"
strip = true
```

- **`opt-level = 3`**: Enables aggressive compiler optimizations for speed.
- **`lto = true`**: Enables Link-Time Optimization across all crates in the dependency graph, allowing dead code elimination and inlining.
- **`codegen-units = 1`**: Maximizes optimization opportunities at the cost of longer compilation times.
- **`panic = "abort"`**: Eliminates stack unwinding overhead on panic, reducing binary size.
- **`strip = true`**: Removes all debugging symbols from the final binary.

## Containerization with Multi-Stage Docker Builds

Rust binaries are statically or dynamically linked. To produce secure, minimal production container images, use a multi-stage Docker build. Compile in a heavy builder image and copy only the compiled binary into a lightweight runtime image (such as `debian:bookworm-slim` or `alpine`).

```dockerfile
# Stage 1: Build the binary
FROM rust:1.80-slim AS builder
WORKDIR /app
COPY . .
RUN cargo build --release

# Stage 2: Runtime image
FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates libssl3 && \
    rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/target/release/rust-backend /usr/local/bin/rust-backend

EXPOSE 3000
USER 10001:10001
CMD ["rust-backend"]
```

## Health Checks and Readiness Probes

Production orchestrators (such as Kubernetes or Nomad) require explicit liveness and readiness probes to manage traffic routing and automatic container restarts. Implement dedicated health check handlers in Axum:

```rust
use axum::{routing::get, Json, Router};
use serde::Serialize;
use std::sync::Arc;

#[derive(Serialize)]
struct HealthStatus {
    status: &'static str,
    version: &'static str,
}

async fn health_check() -> Json<HealthStatus> {
    Json(HealthStatus {
        status: "healthy",
        version: env!("CARGO_PKG_VERSION"),
    })
}

pub fn create_router() -> Router {
    Router::new().route("/health", get(health_check))
}
```

## Common Pitfalls

- **Unpinned Dependency Versions**: Always commit `Cargo.lock` to version control to guarantee reproducible production builds.
- **Running as Root**: Never execute your production binary as the root user inside containers; drop privileges to a dedicated non-root user.
- **Ignoring Resource Limits**: Configure explicit database connection pool limits (`max_connections`) and request timeouts to prevent cascading resource exhaustion.

## Open-Source References

- **[Tokio Production Guide](https://github.com/tokio-rs/tokio)**: Official asynchronous runtime patterns and best practices.
- **[Axum Repository](https://github.com/tokio-rs/axum)**: Modular web framework primitives and routing examples.
- **[SQLx Repository](https://github.com/launchbadge/sqlx)**: Asynchronous SQL crate with connection pooling and compile-time verification.
