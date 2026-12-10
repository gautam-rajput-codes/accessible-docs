# Graceful Shutdown with Tokio Signals

> **In this page:** Learn how to implement graceful shutdown in an Axum web server using Tokio signal handlers (`tokio::signal`), allowing your application to finish in-flight requests safely before terminating.

---

Production backends must handle termination signals (like `SIGINT` or `SIGTERM`) gracefully. Abruptly killing a process drops active TCP connections and terminates in-flight database transactions, causing client errors and data corruption. 

Axum, built on top of Hyper and Tokio, provides first-class support for graceful shutdown via the `with_graceful_shutdown` future modifier.

## The Shutdown Signal Future

To implement graceful shutdown, you need to provide a future that resolves when the server should begin shutting down. Tokio's `tokio::signal` module makes it easy to listen for OS signals cross-platform.

On Unix systems, servers typically listen for `SIGINT` (Ctrl+C) and `SIGTERM` (sent by container orchestrators like Kubernetes). On Windows, `Ctrl+C` is standard.

```rust
use tokio::signal;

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
}
```

## Integrating with Axum and Hyper

Once you have your shutdown future, pass it to `axum::Server::bind(...).serve(...).with_graceful_shutdown(...)`. For Axum 0.7 (using `axum::serve` with Hyper 1.0), you pass the future to `.with_graceful_shutdown()`.

```rust
use axum::{routing::get, Router};
use std::net::SocketAddr;

#[tokio::main]
async fn main() {
    let app = Router::new().route("/", get(|| async { "Hello, World!" }));

    let addr = SocketAddr::from(([127, 0, 0, 1], 3000));
    let listener = tokio::net::TcpListener::bind(&addr).await.unwrap();
    
    println!("Server running on http://{}", addr);

    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
        .unwrap();
}
```

## How It Works Under the Hood

1. **Signal Reception**: When `SIGINT` or `SIGTERM` is received, `shutdown_signal()` resolves.
2. **Connection Draining**: Axum/Hyper stops accepting *new* incoming TCP connections.
3. **In-Flight Requests**: Existing active requests are given time to complete. You can configure a timeout using `tokio::time::timeout` if certain requests hang indefinitely.
4. **Process Exit**: Once all active connections finish, the server future resolves, allowing the `main` function to clean up database pools and exit cleanly.

## Common Pitfalls

- **Ignoring Database Pools**: Shutting down the web server doesn't automatically close database pools. Ensure you call `.close().await` on your SQLx or SeaORM pool after the server terminates to flush write-ahead logs and close connections gracefully.
- **Hanging Requests**: Unbounded long-polling or Server-Sent Events (SSE) connections can prevent shutdown from completing. Always wrap critical connection handlers with cancellation tokens or timeouts.

## Open-Source References

- [Tokio Signal Documentation](https://docs.rs/tokio/latest/tokio/signal/index.html) (MIT)
- [Axum Repository & Examples](https://github.com/tokio-rs/axum) (MIT)
- [Hyper Graceful Shutdown Guide](https://hyper.rs/) (MIT)
