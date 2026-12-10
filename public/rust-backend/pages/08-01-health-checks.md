# Health Checks, Readiness & Liveness Probes

> **In this page:** Learn how to implement robust health, readiness, and liveness probes in an Axum and SQLx backend to orchestrate zero-downtime deployments and Kubernetes reliability.

Production web services deployed to container orchestrators like Kubernetes require precise signals to manage container lifecycles. Without explicit health endpoints, orchestrators cannot distinguish between a temporarily overloaded service, a deadlocked process, or an uninitialized database pool.

---

## 1. Understanding Probe Types

In modern cloud-native architectures, health checks are split into three distinct categories:

- **Liveness Probe (`/health/live`):** Determines if the application process is running and responsive. If this fails, the orchestrator kills and restarts the container. It should be lightweight and avoid deep external dependency checks to prevent cascading restart loops.
- **Readiness Probe (`/health/ready`):** Determines if the service is ready to accept incoming traffic (e.g., database connections are established, migrations are complete, caches are warm). If this fails, traffic is routed away from the pod without restarting it.
- **Startup Probe (`/health/startup`):** Used for slow-starting applications. Disables liveness and readiness checks until startup succeeds, preventing premature termination.

---

## 2. Implementing Probes in Axum and SQLx

Below is an idiomatic implementation using `axum` and `sqlx` demonstrating separate liveness and readiness endpoints.

```rust
use axum::{
    extract::State,
    http::StatusCode,
    routing::get,
    Router,
};
use sqlx::SqlitePool;
use std::sync::Arc;

struct AppState {
    db: SqlitePool,
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let db = SqlitePool::connect("sqlite::memory:").await?;
    sqlx::query("CREATE TABLE IF NOT EXISTS health (id INT)").execute(&db).await?;

    let state = Arc::new(AppState { db });

    let app = Router::new()
        .route("/health/live", get(liveness_probe))
        .route("/health/ready", get(readiness_probe))
        .with_state(state);

    let listener = tokio::net::TcpListener::bind("0.0.0.0:8080").await?;
    axum::serve(listener, app).await?;

    Ok(())
}

async fn liveness_probe() -> StatusCode {
    // Basic process responsiveness check
    StatusCode::OK
}

async fn readiness_probe(
    State(state): State<Arc<AppState>>,
) -> Result<StatusCode, StatusCode> {
    // Verify database connectivity and pool health
    sqlx::query("SELECT 1")
        .fetch_one(&state.db)
        .await
        .map(|_| StatusCode::OK)
        .map_err(|e| {
            eprintln!("Database readiness check failed: {}", e);
            StatusCode::SERVICE_UNAVAILABLE
        })
}
```

---

## 3. Configuring Kubernetes Probes

In your Kubernetes deployment manifest, configure the probes to poll these endpoints with appropriate intervals and failure thresholds:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: rust-backend
spec:
  template:
    spec:
      containers:
      - name: backend
        image: rust-backend:latest
        ports:
        - containerPort: 8080
        livenessProbe:
          httpGet:
            path: /health/live
            port: 8080
          initialDelaySeconds: 5
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health/ready
            port: 8080
          initialDelaySeconds: 3
          periodSeconds: 5
```

---

## 4. Common Pitfalls

- **Checking Everything in Liveness:** Including heavy database or Redis queries in the liveness probe causes restart storms if the database experiences brief latency spikes.
- **Ignoring Connection Pool Timeouts:** Unbounded SQLx queries in readiness probes can hang indefinitely during network partitions. Always use `tokio::time::timeout`.
- **Exposing Internal Metrics in Probes:** Health endpoints should return simple HTTP status codes (`200 OK` or `503 Service Unavailable`) rather than verbose JSON payloads that consume unnecessary parsing overhead.

---

## ## Open-Source References

- [Tokio Documentation](https://docs.rs/tokio) - Asynchronous runtime for Rust.
- [Axum Repository & Docs](https://github.com/tokio-rs/axum) - Ergonomic and modular web framework.
- [SQLx Repository & Docs](https://github.com/launchbadge/sqlx) - The Rust SQL toolkit.
