# WebSockets in Axum (axum::extract::ws)

> **In this page:** Learn how to implement real-time, bi-directional communication in Axum using `axum::extract::ws`, manage WebSocket upgrade handshakes, process text and binary messages asynchronously, and handle common connection dropouts safely.

---

WebSockets provide a persistent, full-duplex communication channel over a single TCP connection, ideal for real-time dashboards, chat systems, and live notifications in Rust backends. Axum integrates WebSockets seamlessly via `axum::extract::ws`, leveraging Tokio and Tower under the hood.

## Dependencies (`Cargo.toml`)

To use WebSockets in Axum, ensure you enable the `ws` feature flag along with Tokio and futures utilities for stream handling:

```toml
[dependencies]
axum = { version = "0.7", features = ["ws"] }
tokio = { version = "1.0", features = ["full"] }
futures-util = "0.3"
```

## Implementing a WebSocket Route

A WebSocket endpoint in Axum accepts a `WebSocketUpgrade` extractor, performs the handshake, and delegates the resulting `WebSocket` connection to an async handler function.

```rust
use axum::{
    extract::ws::{Message, WebSocket, WebSocketUpgrade},
    response::IntoResponse,
    routing::get,
    Router,
};
use futures_util::{SinkExt, StreamExt};

#[tokio::main]
async fn main() {
    let app = Router::new().route("/ws", get(ws_handler));

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}

async fn ws_handler(ws: WebSocketUpgrade) -> impl IntoResponse {
    ws.on_upgrade(handle_socket)
}

async fn handle_socket(mut socket: WebSocket) {
    while let Some(result) = socket.next().await {
        match result {
            Ok(Message::Text(text)) => {
                println!("Received message: {}", text);
                let reply = format!("Echo: {}", text);
                if socket.send(Message::Text(reply)).await.is_err() {
                    break;
                }
            }
            Ok(Message::Ping(payload)) => {
                if socket.send(Message::Pong(payload)).await.is_err() {
                    break;
                }
            }
            Ok(Message::Close(_)) => break,
            Err(e) => {
                eprintln!("WebSocket error: {e}");
                break;
            }
            _ => {}
        }
    }
}
```

## Managing State and Broadcasting

In real-world applications, you often want to broadcast messages across multiple connected clients. This is typically achieved using `tokio::sync::broadcast`:

```rust
use std::sync::Arc;
use tokio::sync::broadcast;

struct AppState {
    tx: broadcast::Sender<String>,
}
```

By splitting the `WebSocket` stream into a sender and receiver using `socket.split()`, you can concurrently read incoming messages from the client and write broadcasted messages from the channel.

## Common Pitfalls

1. **Blocking the Async Runtime:** Running heavy CPU-bound computations inside the message loop blocks the Tokio worker thread. Use `tokio::task::spawn_blocking` for CPU-intensive work.
2. **Ignoring Ping/Pong Frames:** While Axum handles some protocol details, ensure your client/server handling robustly responds to heartbeats to prevent dead connections from lingering.
3. **Unbounded Channels:** When broadcasting messages to slow clients, avoid unbounded channels which can lead to memory exhaustion. Use bounded channels with appropriate backpressure or drop strategies.

## Open-Source References

- [Axum GitHub Repository](https://github.com/tokio-rs/axum)
- [Axum `axum::extract::ws` Documentation](https://docs.rs/axum/latest/axum/extract/ws/index.html)
- [Tokio Asynchronous Runtime](https://tokio.rs/)
