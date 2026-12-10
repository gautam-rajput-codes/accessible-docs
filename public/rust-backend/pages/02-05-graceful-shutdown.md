# Graceful Shutdown with Tokio Signals

> **In this page:** Learn how to handle OS signals (like SIGINT and SIGTERM) in Axum using Tokio, ensuring your backend safely finishes active requests before stopping.

---

When deploying backend services, abruptly killing a process risks dropping in-flight database transactions, leaving corrupted state, or returning dropped connections to clients. A **graceful shutdown** allows your server to stop accepting *new* connections while safely finishing *active* requests.

In Axum, graceful shutdown is achieved by combining `axum::serve` with Tokio’s asynchronous signal listeners.

## Implementing Graceful Shutdown

To listen for Ctrl+C (`SIGINT`) or termination signals (`SIGTERM`), use `tokio::signal`. Here is a complete, idiomatic example using Axum and Tokio:

```rust
use axum::{routing::get, Router};
use std::net::SocketAddr;
use tokio::signal;

#[tokio::main]
async fn main() {
    // Build our application with a single route
    let app = Router::new().route("/", get(|| async { "Hello, Graceful World!" }));

    // Define the address to bind
    let addr = SocketAddr::from(([127, 0, 0, 1], 3000));
    let listener = tokio::net::TcpListener::bind(&addr).await.unwrap();

    println!("Server running on http://{}", addr);

    // Run the server with graceful shutdown signal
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

## How It Works

1. **`tokio::net::TcpListener`**: Binds the TCP socket independently before serving.
2. **`axum::serve(...).with_graceful_shutdown(...)`**: Accepts a future that resolves when shutdown should begin. Once resolved, Axum stops accepting new connections and waits for active connections to complete.
3. **`tokio::select!`**: Listens concurrently for either `SIGINT` (Ctrl+C) or `SIGTERM` (standard Kubernetes/Docker termination signal on Unix systems).

## Common Pitfalls

- **Infinite Handlers**: If a request handler hangs indefinitely (e.g., an un-canceled infinite loop or deadlocked database pool), the graceful shutdown will block forever. Always implement timeouts using `tokio::time::timeout` for external calls or database queries.
- **Ignoring SIGTERM**: Docker and Kubernetes send `SIGTERM` by default, not `SIGINT`. Always include Unix `SIGTERM` handling alongside `ctrl_c` for production container workloads.

## Open-Source References

- [Tokio Signal Documentation](https://docs.rs/tokio/latest/tokio/signal/index.html) (MIT License)
- [Axum Server API Reference](https://docs.rs/axum/latest/axum/fn.serve.html) (MIT License)
