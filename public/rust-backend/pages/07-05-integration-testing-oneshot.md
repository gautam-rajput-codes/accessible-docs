# Integration Testing Axum with ServiceExt::oneshot

> **In this page:** Learn how to write lightning-fast, reliable integration tests for Axum web applications using `tower::ServiceExt::oneshot` without binding to network ports or managing test servers.

---

## Why Use `oneshot` for Integration Testing?

When testing web servers, the traditional approach involves binding a TCP listener to a random port, making real HTTP requests via an HTTP client (like `reqwest`), and tearing down the server. While realistic, this introduces several friction points:
- **Port Conflicts & Concurrency:** Running tests in parallel can lead to port contention unless carefully coordinated.
- **Overhead:** Spawning background tasks and handling TCP sockets adds unnecessary latency to test suites.
- **Complexity:** Setting up TLS certificates, timeouts, and connection pooling for simple endpoint checks is often overkill.

Axum applications are built on top of Tower's `Service` trait. Because an Axum `Router` implements `tower::Service<Request<B>>`, you can pass HTTP requests directly to the router using `tower::ServiceExt::oneshot`. This executes middleware layers, routing, and handlers in-memory, returning a response future immediately.

---

## Setting Up Dependencies

To use `oneshot` in your test suite, ensure your `Cargo.toml` includes `axum`, `tower` (with the `util` feature enabled or standard `ServiceExt`), and `http`:

```toml
[dev-dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
tower = { version = "0.5", features = ["util"] }
http = "1.0"
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
```

---

## Writing an Integration Test

Here is a complete, idiomatic example demonstrating how to test a JSON-based API endpoint using `oneshot`.

```rust
use axum::{
    routing::get,
    Router,
    Json,
    http::{Request, StatusCode},
};
use serde::Serialize;
use tower::ServiceExt; // Required for .oneshot()

#[derive(Serialize)]
struct HealthResponse {
    status: String,
}

async fn health_handler() -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok".to_string(),
    })
}

fn app() -> Router {
    Router::new().route("/health", get(health_handler))
}

#[tokio::test]
async fn test_health_check() {
    // 1. Build the Axum router
    let app = app();

    // 2. Construct an HTTP GET request
    let request = Request::builder()
        .uri("/health")
        .body(axum::body::Body::empty())
        .unwrap();

    // 3. Dispatch the request using oneshot
    let response = app.oneshot(request).await.unwrap();

    // 4. Assert status code
    assert_eq!(response.status(), StatusCode::OK);

    // 5. Inspect response body if needed
    let body_bytes = axum::body::to_bytes(response.into_body(), usize::MAX)
        .await
        .unwrap();
    
    let json: HealthResponse = serde_json::from_slice(&body_bytes).unwrap();
    assert_eq!(json.status, "ok");
}
```

---

## Testing with State and Middleware

Since `oneshot` consumes the service instance (taking ownership), you can easily share application state using `.with_state()` before calling `.oneshot()`:

```rust
#[derive(Clone)]
struct MyState {
    count: usize,
}

#[tokio::test]
async fn test_with_state() {
    let shared_state = MyState { count: 42 };
    let app = app().with_state(shared_state);

    let request = Request::builder()
        .uri("/health")
        .body(axum::body::Body::empty())
        .unwrap();

    let response = app.oneshot(request).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
}
```

---

## Common Pitfalls

1. **Consuming the Service:** `ServiceExt::oneshot` takes ownership of the service (`self`). If you need to make multiple requests against the same router setup in a single test, clone the router or build a fresh router per test request.
2. **Missing Middleware Layers:** If your production app wraps the router in middleware (like CORS or tracing) via `.layer()`, ensure your test router includes those exact layers so middleware behavior is accurately validated.
3. **Body Types:** Be mindful of body types when building requests. Use `axum::body::Body::empty()` for GET requests and `axum::body::Body::from(json_string)` for POST/PUT payloads.

---

## Open-Source References

- [Tokio Axum Repository](https://github.com/tokio-rs/axum)
- [Tower Crate Documentation & ServiceExt](https://docs.rs/tower/latest/tower/trait.ServiceExt.html)
- [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio)
