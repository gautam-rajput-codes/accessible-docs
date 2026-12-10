# WebSockets in Axum (axum::extract::ws)

> **In this page:** Learn how to implement bi-directional real-time communication in Axum using `axum::extract::ws`, manage WebSocket upgrades, handle text and binary messages, and build robust client-server loops.

---

WebSockets provide full-duplex communication channels over a single TCP connection, making them essential for real-time applications such as chat apps, live dashboards, and collaborative tools. In the **[Axum](https://github.com/tokio-rs/axum)** web framework, WebSocket support is built on top of **[Tokio](https://github.com/tokio-rs/tokio)** and **[Hyper](https://github.com/hyperium/hyper)** using the `axum::extract::ws` module.

---

## 1. Upgrading HTTP to WebSockets

To accept a WebSocket connection, your handler accepts a **`WebSocketUpgrade`** extractor. This extractor inspects the incoming HTTP handshake headers, validates them, and returns an upgrade response that hands control over to a user-defined asynchronous callback function.

```rust
use axum::{
    extract::ws::{WebSocket, WebSocketUpgrade},
    response::IntoResponse,
    routing::get,
    Router,
};

pub fn app() -> Router {
    Router::new().route("/ws", get(ws_handler))
}

async fn ws_handler(ws: WebSocketUpgrade) -> impl IntoResponse {
    // Upgrade the connection and pass the connected socket to handle_socket
    ws.on_upgrade(|socket| handle_socket(socket))
}

async fn handle_socket(mut socket: WebSocket) {
    // Read and write messages on the WebSocket
    while let Some(result) = socket.recv().await {
        match result {
            Ok(msg) => {
                // Echo the message back to the client
                if socket.send(msg).await.is_err() {
                    break;
                }
            }
            Err(e) => {
                eprintln!("WebSocket error: {e}");
                break;
            }
        }
    }
}
```

---

## 2. Handling Message Types (`axum::extract::ws::Message`)

The `WebSocket` stream yields `Result<Message, axum::Error>` items. The **`Message`** enum supports several variants depending on the frame type:

- `Message::Text(String)`: UTF-8 encoded text frames.
- `Message::Binary(Vec<u8>)`: Raw binary byte frames.
- `Message::Ping(Vec<u8>)` / `Message::Pong(Vec<u8>)`: Heartbeat and connection keep-alive frames.
- `Message::Close(_)`: Graceful closure notification.

Here is an idiomatic pattern matching handler that processes different message types explicitly:

```rust
use axum::extract::ws::{Message, WebSocket};

async fn handle_socket(mut socket: WebSocket) {
    while let Some(Ok(msg)) = socket.recv().await {
        match msg {
            Message::Text(text) => {
                println!("Received text: {text}");
                let response = format!("Echo: {text}");
                if socket.send(Message::Text(response)).await.is_err() {
                    break;
                }
            }
            Message::Binary(bin) => {
                println!("Received {} binary bytes", bin.len());
            }
            Message::Ping(payload) => {
                // Axum and tungstenite handle pings automatically, 
                // but custom handling can be added here if needed.
                let _ = socket.send(Message::Pong(payload)).await;
            }
            Message::Pong(_) => {
                // Received pong response from client
            }
            Message::Close(_) => {
                println!("Client requested disconnect");
                break;
            }
        }
    }
}
```

---

## 3. Concurrent Sending and Receiving (`split`)

Because `socket.recv().await` and `socket.send().await` both require mutable access (`&mut self`) to the `WebSocket`, handling concurrent upstream broadcasts and downstream user input requires splitting the socket into separate **`SplitSink`** and **`SplitStream`** halves using futures methods.

```rust
use axum::extract::ws::{Message, WebSocket};
use futures_util::{SinkExt, StreamExt};

async fn handle_socket_split(socket: WebSocket) {
    let (mut sender, mut receiver) = socket.split();

    // Spawn a task to send periodic heartbeats or broadcast messages
    let mut send_task = tokio::spawn(async move {
        let mut interval = tokio::time::interval(std::time::Duration::from_secs(30));
        loop {
            interval.tick().await;
            if sender.send(Message::Ping(vec![])).await.is_err() {
                break;
            }
        }
    });

    // Receive incoming messages from client
    let mut recv_task = tokio::spawn(async move {
        while let Some(Ok(msg)) = receiver.next().await {
            match msg {
                Message::Text(t) => println!("Got: {t}"),
                Message::Close(_) => break,
                _ => {}
            }
        }
    });

    // If either task fails or disconnects, abort the other
    tokio::select! {
        _ = (&mut send_task) => recv_task.abort(),
        _ = (&mut recv_task) => send_task.abort(),
    }
}
```

---

## 4. Common Pitfalls

1. **Unbounded Channel Buffers:** When broadcasting messages from shared server state (e.g., chat rooms) to multiple WebSockets, use bounded **[Tokio broadcast channels](https://docs.rs/tokio/latest/tokio/sync/broadcast/index.html)** (`tokio::sync::broadcast`) to prevent slow clients from consuming unbounded memory.
2. **Forgetting Ping/Pong Timeouts:** Network middleboxes (proxies, load balancers) frequently terminate idle TCP connections. Always implement heartbeat pings to keep long-lived WebSocket sessions alive.
3. **Blocking the Async Runtime:** Never perform heavy CPU-bound computations or synchronous blocking database queries directly inside the WebSocket loop. Offload work using **`tokio::task::spawn_blocking`**.

---

## Open-Source References

- **[Axum GitHub Repository & WebSocket Docs](https://github.com/tokio-rs/axum)**
- **[Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio)**
- **[Tokio Sync Primitives (`tokio::sync`)](https://docs.rs/tokio/latest/tokio/sync/index.html)**
- **[Futures-Util Crate](https://github.com/rust-lang/futures-rs)**
