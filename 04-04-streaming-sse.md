# Streaming Responses & Server-Sent Events (SSE)

> **In this page:** Learn how to implement streaming HTTP responses and real-time Server-Sent Events (SSE) in Axum using Tokio streams, futures, and open-source async tooling.

---

In modern web applications, certain features require pushing data from the server to the client in real time without requiring the client to poll. While WebSockets provide full-duplex communication, **Server-Sent Events (SSE)** offer a lightweight, HTTP-native, unidirectional streaming channel ideal for live dashboards, notifications, and progress trackers.

In the Rust ecosystem, **[Axum](https://github.com/tokio-rs/axum)** provides first-class support for streaming and SSE via `axum::response::Sse` and integrations with **[Tokio Stream](https://github.com/tokio-rs/tokio)** and **[Futures Util](https://github.com/rust-lang/futures-rs)**.

---

## 1. Understanding Axum's SSE and Stream Primitives

Axum handles streaming responses by leveraging streams that yield items implementing `Into<Event>`. Under the hood, this integrates seamlessly with **[Tokio](https://github.com/tokio-rs/tokio)** async runtimes and asynchronous stream traits.

To build an SSE endpoint, you typically combine:
1. An async stream source (e.g., a **[Tokio Broadcast Channel](https://docs.rs/tokio/latest/tokio/sync/broadcast/index.html)** or interval timer).
2. `axum::response::sse::Sse` wrapping the stream.
3. `axum::response::sse::Event` representing individual SSE messages (data, event type, ID).

---

## 2. Implementing a Live Ticker SSE Endpoint

Below is a complete, idiomatic example demonstrating how to stream periodic metrics or ticks to a client using Axum and Tokio.

```rust
use axum::{
    response::sse::{Event, KeepAlive, Sse},
    routing::get,
    Router,
};
use futures_util::{stream::Stream, StreamExt};
use std::convert::Infallible;
use tokio::time::{self, Duration};
use tokio_stream::wrappers::IntervalStream;

async fn sse_handler() -> Sse<impl Stream<Item = Result<Event, Infallible>>> {
    // Create an interval stream that ticks every second
    let interval = time::interval(Duration::from_secs(1));
    let stream = IntervalStream::new(interval);

    // Map each tick into an SSE Event
    let event_stream = stream.map(|_| {
        let timestamp = chrono::Utc::now().to_rfc3339();
        let payload = format!("{{\"server_time\": \"{}\"}}", timestamp);
        
        Ok(Event::default()
            .event("ping")
            .data(payload))
    });

    // Wrap the stream in Axum's Sse response with keep-alive
    Sse::new(event_stream)
        .keep_alive(
            KeepAlive::new()
                .interval(Duration::from_secs(5))
                .text("keep-alive-ping"),
        )
}

pub fn app_router() -> Router {
    Router::new().route("/api/events", get(sse_handler))
}
```

---

## 3. Broadcasting Real-Time Events to Multiple Clients

In real-world applications, you often want to broadcast application events (e.g., chat messages, database notifications) to all connected clients. You can achieve this using Tokio's `broadcast` channel converted into a stream.

```rust
use axum::{
    extract::State,
    response::sse::{Event, KeepAlive, Sse},
    routing::get,
    Router,
};
use futures_util::{Stream, StreamExt};
use tokio::sync::broadcast;
use tokio_stream::wrappers::BroadcastStream;
use std::convert::Infallible;
use std::sync::Arc;

#[derive(Clone)]
struct AppState {
    tx: broadcast::Sender<String>,
}

async fn broadcast_handler(
    State(state): State<Arc<AppState>>,
) -> Sse<impl Stream<Item = Result<Event, Infallible>>> {
    let rx = state.tx.subscribe();
    let stream = BroadcastStream::new(rx);

    let event_stream = stream.filter_map(|result| async move {
        match result {
            Ok(msg) => Some(Ok(Event::default().data(msg))),
            Err(_) => None, // Handle lag or closed channel gracefully
        }
    });

    Sse::new(event_stream).keep_alive(KeepAlive::default())
}
```

---

## 4. Common Pitfalls

1. **Unbuffered Proxies and Buffering:** Reverse proxies (like Nginx or Cloudflare) often buffer HTTP responses by default. For SSE to work correctly, ensure proxy buffering is disabled or configure appropriate headers (e.g., `X-Accel-Buffering: no`).
2. **Dropping Broadcast Receivers:** When using Tokio broadcast channels, lagging receivers can encounter `broadcast::error::RecvError::Lagged`. Always handle lag explicitly so the stream doesn't abort unexpectedly.
3. **Missing Keep-Alive Configuration:** Without periodic keep-alive comments or pings, intermediary firewalls or idle load balancers may drop long-lived HTTP connections after 60 seconds of inactivity.

---

## Open-Source References

- **[Axum SSE Documentation & Crate](https://github.com/tokio-rs/axum)**
- **[Tokio Async Runtime & Channels](https://github.com/tokio-rs/tokio)**
- **[Tokio Stream Wrappers](https://github.com/tokio-rs/tokio)**
- **[Futures-Rs Crate](https://github.com/rust-lang/futures-rs)**
