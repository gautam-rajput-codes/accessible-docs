# Integration Testing Axum with ServiceExt::oneshot

> **In this page:** Learn how to write lightning-fast, zero-network integration tests for Axum backend applications using `Tower`'s `ServiceExt::oneshot` trait without spinning up actual TCP listener ports.

---

In modern web development, testing HTTP endpoints usually implies starting a server on a random TCP port, making real network requests via an HTTP client like `reqwest`, and tearing the server down afterward. While functional, this approach introduces slow startup times, port contention, and flakiness in CI pipelines.

Because **[Axum](https://github.com/tokio-rs/axum)** is built on top of **[Tower](https://github.com/tower-rs/tower)**'s `Service` trait, any Axum router (`Router`) can be tested directly as an asynchronous service in-memory. By utilizing `tower::ServiceExt::oneshot`, we can feed arbitrary `Request` objects directly into our router and await the response synchronously in our test functions—completely bypassing network sockets.

---

## 1. How `ServiceExt::oneshot` Works

In the Tower ecosystem, a service is anything that implements `Service<Request>` returning a `Future` of `Response`. An Axum `Router` implements `Service<Request, Response = Response>`.

The `oneshot` method (provided by `tower::ServiceExt`) takes ownership of a service, forwards a single request through it, and consumes the service. This makes it ideal for testing handlers and middleware stacks in isolation:

```mermaid
flowchart LR
    A["Test Request"] --> B["Router::oneshot"]
    B --> C["Middleware Layer"]
    C --> D["Axum Handler"]
    D --> E["Response Future"]
    E --> F["Test Assertion"]
```

---

## 2. Setting Up Integration Tests

To test an Axum application using `oneshot`, configure your `Cargo.toml` with standard testing dependencies (like `tokio` with macros enabled):

```toml
[package]
name = "my_backend"
version = "0.1.0"
edition = "2021"

[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
tower = { version = "0.4", features = ["util"] }
http-body-util = "0.1"

[dev-dependencies]
reqwest = { version = "0.11", features = ["json"] }
```

---

## 3. Writing the Test Example

Here is a complete, idiomatic example demonstrating how to test a JSON POST endpoint and a GET endpoint using `oneshot`:

```rust
use axum::{
    body::Body,
    http::{Request, StatusCode, header},
    routing::{get, post},
    Json, Router,
};
use serde::{Deserialize, Serialize};
use tower::ServiceExt; // Required for .oneshot()

#[derive(Serialize, Deserialize)]
struct CreateUser {
    username: String,
}

#[derive(Serialize)]
struct UserResponse {
    id: u64,
    username: String,
}

async fn health_check() -> StatusCode {
    StatusCode::OK
}

async fn create_user(Json(payload): Json<CreateUser>) -> (StatusCode, Json<UserResponse>) {
    let response = UserResponse {
        id: 42,
        username: payload.username,
    };
    (StatusCode::CREATED, Json(response))
}

fn app() -> Router {
    Router::new()
        .route("/health", get(health_check))
        .route("/users", post(create_user))
}

#[tokio::test]
async fn test_health_check() {
    let app = app();

    // Build a test request
    let req = Request::builder()
        .uri("/health")
        .body(Body::empty())
        .unwrap();

    // Send request through oneshot
    let response = app.oneshot(req).await.unwrap();

    assert_eq!(response.status(), StatusCode::OK);
}

#[tokio::test]
async fn test_create_user() {
    let app = app();

    let json_body = serde_json::to_string(&CreateUser {
        username: "rustacean".to_string(),
    })
    .unwrap();

    let req = Request::builder()
        .method("POST")
        .uri("/users")
        .header(header::CONTENT_TYPE, "application/json")
        .body(Body::from(json_body))
        .unwrap();

    let response = app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::CREATED);

    // Extract body bytes
    let body_bytes = axum::body::to_bytes(response.into_body(), usize::MAX)
        .await
        .unwrap();
    
    let user: UserResponse = serde_json::from_slice(&body_bytes).unwrap();
    assert_eq!(user.id, 42);
    assert_eq!(user.username, "rustacean");
}
```

---

## 4. Common Pitfalls

1. **Consuming the Router:** Because `oneshot` consumes ownership of the service (`self`), you cannot call `.oneshot()` multiple times on the same `Router` variable unless you `.clone()` the router or recreate it per test.
2. **Missing `tower::ServiceExt` Import:** If the compiler complains that `Router` has no method `oneshot`, ensure you have imported `use tower::ServiceExt;` in your test module.
3. **Body Consumption:** Remember that Axum responses return a `axum::body::Body`. To inspect or deserialize JSON bodies in tests, use `axum::body::to_bytes(response.into_body(), limit).await`.

---

## ## Open-Source References

- **[Axum GitHub Repository](https://github.com/tokio-rs/axum):** Official repository and routing framework primitives.
- **[Tower GitHub Repository](https://github.com/tower-rs/tower):** Modular middleware and service abstractions including `ServiceExt`.
- **[Tokio GitHub Repository](https://github.com/tokio-rs/tokio):** Asynchronous runtime powering high-performance Rust services.
