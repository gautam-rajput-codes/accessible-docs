# Health Checks, Readiness & Liveness Probes

> **In this page:** Learn how to implement reliable liveness, readiness, and startup health checks in production Axum and Tokio backends using SQLx for database verification, ensuring Kubernetes or container orchestrators can accurately route traffic and manage container lifecycles.

In modern containerized environments (like Kubernetes, Nomad, or Docker Swarm), orchestrators rely on HTTP or TCP health endpoints to determine whether an application is running, ready to accept traffic, or needs a restart. A robust backend architecture distinguishes between different health dimensions:

- **Liveness Probe**: Determines if the application process is alive and healthy. If this fails, the orchestrator restarts the container. It should be lightweight and avoid deep cascading dependency checks to prevent cascading restart loops.
- **Readiness Probe**: Determines if the application is ready to handle incoming traffic (e.g., database connections are established, migrations are complete). If this fails, the orchestrator stops sending traffic to the pod without killing it.
- **Startup Probe**: Used for slow-starting applications to disable liveness and readiness checks until the application has fully initialized.

---

## Implementing Health Endpoints in Axum

Below is a complete, idiomatic example using `axum`, `tokio`, and `sqlx` demonstrating separate `/health/live`, `/health/ready`, and `/health/startup` endpoints.

```rust
use axum::{
    extract::State,
    http::StatusCode,
    routing::get,
    Router,
};
use sqlx::{Pool, Sqlite};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

struct AppState {
    db: Pool<Sqlite>,
    is_started: Arc<AtomicBool>,
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let db = sqlx::SqlitePool::connect("sqlite::memory:").await?;
    let is_started = Arc::new(AtomicBool::new(false));

    // Simulate background initialization/migrations
    let startup_flag = is_started.clone();
    tokio::spawn(async move {
        tokio::time::sleep(std::time::Duration::from_millis(100)).await;
        startup_flag.store(true, Ordering::Release);
    });

    let state = AppState { db, is_started };

    let app = Router::new()
        .route("/health/live", get(liveness_probe))
        .route("/health/ready", get(readiness_probe))
        .route("/health/startup", get(startup_probe))
        .with_state(Arc::new(state));

    let listener = tokio::net::TcpListener::bind("0.0.0.0:8080").await?;
    axum::serve(listener, app).await?;

    Ok(())
}

async fn liveness_probe() -> StatusCode {
    // Simple check: if the web server can respond, it is alive.
    StatusCode::OK
}

async fn readiness_probe(
    State(state): State<Arc<AppState>>,
) -> StatusCode {
    // Check database connectivity
    match sqlx::query("SELECT 1").execute(&state.db).await {
        Ok(_) => StatusCode::OK,
        Err(_) => StatusCode::SERVICE_UNAVAILABLE,
    }
}

async fn startup_probe(
    State(state): State<Arc<AppState>>,
) -> StatusCode {
    if state.is_started.load(Ordering::Acquire) {
        StatusCode::OK
    } else {
        StatusCode::SERVICE_UNAVAILABLE
    }
}
```

---

## Kubernetes Probe Configuration

To wire these endpoints into Kubernetes, define matching probes in your deployment manifest:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: rust-backend
spec:
  template:
    spec:
      containers:
      - name: api
        image: rust-backend:latest
        ports:
        - containerPort: 8080
        startupProbe:
          httpGet:
            path: /health/startup
            port: 8080
          failureThreshold: 30
          periodSeconds: 2
        livenessProbe:
          httpGet:
            path: /health/live
            port: 8080
          periodSeconds: 10
          timeoutSeconds: 2
        readinessProbe:
          httpGet:
            path: /health/ready
            port: 8080
          periodSeconds: 5
          timeoutSeconds: 2
```

---

## Common Pitfalls

1. **Deep Dependency Cascades in Liveness**: Never query external databases or third-party APIs inside a liveness probe. If the database goes down temporarily, a strict liveness probe will trigger a restart storm across all backend pods.
2. **Missing Timeouts**: Always configure explicit timeouts on database queries inside readiness probes to prevent hanging HTTP requests from exhausting worker thread pools.
3. **Flapping Startup State**: Ensure startup flags transition atomically (`AtomicBool` with release/acquire semantics) so concurrent health check requests observe consistent initialization states.

---

## Open-Source References

- [Tokio Axum Repository](https://github.com/tokio-rs/axum) (MIT License)
- [SQLx Async SQL Crate](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0 License)
- [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio) (MIT License)
