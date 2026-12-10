# Database Health Checks & Graceful Pool Shutdown

> **In this page:** Learn how to implement robust database health check endpoints and ensure zero-downtime graceful connection pool draining when shutting down an **[Axum](https://github.com/tokio-rs/axum)** backend powered by **[SQLx](https://github.com/launchbadge/sqlx)** and **[Tokio](https://github.com/tokio-rs/tokio)**.

---

Production-grade web servers must accurately report whether they can communicate with their database before accepting incoming HTTP traffic. Furthermore, during container restarts or deployments, closing database connection pools gracefully prevents mid-flight queries from failing abruptly.

---

## 1. Implementing Database Health Checks

A health check endpoint verifies that the database connection pool is active and that queries can execute successfully. Instead of simply checking if the pool pointer exists, we execute a lightweight query like `SELECT 1`.

```rust
use axum::{
    extract::State,
    http::StatusCode,
    response::IntoResponse,
    routing::get,
    Router,
};
use sqlx::PgPool;

#[derive(Clone)]
pub struct AppState {
    pub pool: PgPool,
}

pub async fn db_health_handler(
    State(state): State<AppState>,
) -> impl IntoResponse {
    // Perform a lightweight ping against PostgreSQL
    match sqlx::query("SELECT 1").execute(&state.pool).await {
        Ok(_) => StatusCode::OK,
        Err(err) => {
            tracing::error!(error = %err, "Database health check failed");
            StatusCode::SERVICE_UNAVAILABLE
        }
    }
}
```

Kubernetes, AWS ECS, or Docker Compose can poll this `/health/db` endpoint to determine container readiness and liveness.

---

## 2. Graceful Shutdown with SQLx Pool

When **[Tokio](https://github.com/tokio-rs/tokio)** receives a termination signal (`SIGTERM` or `SIGINT`), **[Axum](https://github.com/tokio-rs/axum)** supports graceful shutdown via `.with_graceful_shutdown()`. To ensure database connections close cleanly without abrupt TCP resets, we explicitly call `.close().await` on the `PgPool` after the HTTP listener stops accepting new requests.

```rust
use tokio::signal;
use sqlx::PgPool;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    tracing_subscriber::fmt::init();

    let database_url = std::env::var("DATABASE_URL")
        .expect("DATABASE_URL must be set");

    let pool = PgPool::connect(&database_url).await?;

    let state = AppState { pool: pool.clone() };

    let app = Router::new()
        .route("/health/db", get(db_health_handler))
        .with_state(state);

    let listener = tokio::net::TcpListener::bind("0.0.0.0:8080").await?;
    tracing::info!("Server listening on http://0.0.0.0:8080");

    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal(pool))
        .await?;

    Ok(())
}

async fn shutdown_signal(pool: PgPool) {
    let ctrl_c = async {
        signal::ctrl_c()
            .await
            .expect("Failed to install Ctrl+C handler");
    };

    #[cfg(unix)]
    let terminate = async {
        signal::unix::signal(signal::unix::SignalKind::terminate())
            .expect("Failed to install signal handler")
            .recv()
            .await;
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }

    tracing::info!("Shutdown signal received, draining database pool...");
    
    // Close the SQLx pool gracefully (waits for active transactions to finish)
    pool.close().await;
    tracing::info!("Database connection pool closed successfully.");
}
```

---

## 3. Common Pitfalls

- **Ignoring Pool Close:** Letting the application process exit without calling `pool.close().await` can leave lingering backend connections in PostgreSQL until TCP timeouts occur.
- **Heavy Health Checks:** Avoid running complex schema migrations or heavy aggregation queries inside `/health` probes, as frequent polling can overwhelm the database.
- **Unbounded Timeouts:** Always ensure health checks have internal timeouts (e.g., using `tokio::time::timeout`) so that an unresponsive database doesn't hang load balancer probes indefinitely.

---

## Open-Source References

- **[SQLx Repository](https://github.com/launchbadge/sqlx)**: Async Rust SQL crate with compile-time checked queries and connection pooling.
- **[Axum Repository](https://github.com/tokio-rs/axum)**: Ergonomic, modular web framework built on top of Tower and Tokio.
- **[Tokio Repository](https://github.com/tokio-rs/tokio)**: Asynchronous runtime for the Rust programming language.
