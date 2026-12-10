# Streaming Responses & Server-Sent Events (SSE)

> **In this page:** Learn how to stream continuous data from a Rust backend using Axum and Tokio, implement Server-Sent Events (SSE) for real-time client updates, handle client disconnections gracefully, and structure robust async streams.

## Overview of Streaming and SSE

Traditional HTTP responses load the entire payload into memory before sending it to the client. For large payloads, file downloads, or real-time event feeds (such as chat notifications, stock tickers, or live logs), this approach is inefficient and blocks resources. 

**Server-Sent Events (SSE)** is a lightweight, standardized protocol built on top of HTTP that allows a server to push unidirectional data updates to clients over a single, long-lived HTTP connection. Unlike WebSockets, which are fully bidirectional and require custom framing, SSE uses standard HTTP, automatic reconnection built into browser `EventSource` APIs, and plain text event streams (`text/event-stream`).

In the Rust ecosystem, **Axum** and **Tokio** provide first-class support for asynchronous streams via the `axum::response::Sse` type and integration with `futures-util` streams.

---

## Implementing SSE with Axum and Tokio

To implement an SSE endpoint in Axum, you return an `Sse` response wrapper wrapping a stream of `Result<Event, Infallible>` (or a custom error type). Below is a complete, idiomatic example demonstrating a live counter ticker stream.

### Dependencies (`Cargo.toml`)

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
tokio-stream = "0.1"
futures-util = "0.3"
```

### Backend Implementation (`src/main.rs`)

```rust
use axum::{
    response::sse::{Event, KeepAlive, Sse},
    routing::get,
    Router,
};
use futures_util::stream::{self, Stream};
use std::{convert::Infallible, time::Duration};
use tokio_stream::StreamExt;

#[tokio::main]
async fn main() {
    let app = Router::new().route("/api/events", get(sse_handler));

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000")
        .await
        .unwrap();
    println!("Server running on http://127.0.0.1:3000");
    axum::serve(listener, app).await.unwrap();
}

async fn sse_handler() -> Sse<impl Stream<Item = Result<Event, Infallible>>> {
    // Create an asynchronous stream that ticks every second
    let stream = tokio_stream::wrappers::IntervalStream::new(
        tokio::time::interval(Duration::from_secs(1))
    )
    .enumerate()
    .map(|(i, _)| {
        Event::default()
            .event("counter")
            .data(format!("{{\"count\": {}}}", i))
    })
    .map(Ok);

    // Configure keep-alive packets to prevent proxy timeouts
    Sse::new(stream).keep_alive(
        KeepAlive::new()
            .interval(Duration::from_secs(5))
            .text("keep-alive"),
    )
}
```

---

## Handling Client Disconnections and Cleanup

When a client closes their browser tab or navigates away, the underlying TCP connection drops. In async Rust, when the stream consumer is dropped, the producer task or stream generator receives cancellation signals or error notifications.

If you are broadcasting events from a central manager (such as a chat room or sensor hub) using `tokio::sync::broadcast`, you should handle receiver lag and dropped connections gracefully:

```rust
use tokio::sync::broadcast;
use axum::response::sse::Event;

async fn broadcast_listener(mut rx: broadcast::Receiver<String>) -> impl Stream<Item = Result<Event, Infallible>> {
    async_stream::stream! {
        loop {
            match rx.recv().await {
                Ok(msg) => yield Ok(Event::default().data(msg)),
                Err(broadcast::error::RecvError::Lagged(_)) => continue,
                Err(broadcast::error::RecvError::Closed) => break,
            }
        }
    }
}
```

---

## Common Pitfalls

1. **Proxy Timeouts:** Intermediate proxies and load balancers (like Nginx or AWS ALB) often idle-timeout inactive HTTP connections after 60 seconds. Always configure `Sse::keep_alive()` to send periodic comments or whitespace.
2. **Unbounded Buffers:** Using unbounded channels (`tokio::sync::mpsc::unbounded_channel`) for event broadcasting can lead to out-of-memory crashes if a client is slow or disconnected. Prefer bounded channels with explicit backpressure or drop strategies.
3. **Missing Content-Type Headers:** Manually constructing streaming responses without `text/event-stream` headers will cause browsers to buffer the response instead of rendering updates in real time. Always use Axum's built-in `Sse` wrapper which sets headers automatically.

---

## Open-Source References

- [Tokio Repository](https://github.com/tokio-rs/tokio) - Asynchronous runtime and primitives
- [Axum Repository](https://github.com/tokio-rs/axum) - Web framework with native `Sse` support
- [MDN Web Docs: Server-Sent Events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events) - Frontend `EventSource` API specification
