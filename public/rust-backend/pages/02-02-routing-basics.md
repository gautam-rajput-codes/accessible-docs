# Routing Basics (Router, get, post, put, delete)

> **In this page:** Learn how to define routes in Axum using `Router`, handle standard HTTP methods (`get`, `post`, `put`, `delete`), and structure clean, modular web backends using open-source Rust crates.

---

## Introduction to Axum Routing

Axum is a web application framework focused on ergonomics and modularity, built by the Tokio team. At the core of every Axum application is the `axum::Router` type. A `Router` acts as a routing table that maps incoming HTTP requests (specified by path and HTTP method) to asynchronous Rust functions known as **handlers**.

Because Axum is built on top of `tower` and `hyper`, a `Router` is itself a Tower `Service`. This means routers can be nested, combined, and decorated with middleware seamlessly.

---

## Setting Up Dependencies

To build a routed API with Axum, configure your `Cargo.toml` to include `axum` and `tokio` (for the asynchronous runtime):

```toml
[package]
name = "axum-routing-demo"
version = "0.1.0"
edition = "2021"

[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
```

---

## Defining Handlers and Routes

The following example demonstrates how to set up a basic `Router` handling `GET`, `POST`, `PUT`, and `DELETE` requests:

```rust
use axum::{
    routing::{get, post, put, delete},
    http::StatusCode,
    Json, Router,
};
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize)]
struct Todo {
    id: u64,
    title: String,
    completed: bool,
}

#[tokio::main]
async fn main() {
    // Build our application with routes
    let app = Router::new()
        .route("/todos", get(list_todos).post(create_todo))
        .route("/todos/:id", put(update_todo).delete(delete_todo));

    // Run our app with hyper-util over localhost:3000
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000")
        .await
        .unwrap();
    
    println!("Server running on http://127.0.0.1:3000");
    axum::serve(listener, app).await.unwrap();
}

// Handler: GET /todos
async fn list_todos() -> StatusCode {
    StatusCode::OK
}

// Handler: POST /todos
async fn create_todo(Json(payload): Json<Todo>) -> (StatusCode, Json<Todo>) {
    // In a real app, save to database here
    (StatusCode::CREATED, Json(payload))
}

// Handler: PUT /todos/:id
async fn update_todo() -> StatusCode {
    StatusCode::OK
}

// Handler: DELETE /todos/:id
async fn delete_todo() -> StatusCode {
    StatusCode::NO_CONTENT
}
```

---

## Key Routing Concepts

1. **Method Chaining on `.route()`**: Axum allows chaining multiple methods on the same path, or chaining `.route()` calls builder-style on the `Router` instance.
2. **Path Parameters**: Segments prefixed with a colon (e.g., `/:id`) capture dynamic path parameters which can be extracted in handlers using `axum::extract::Path`.
3. **Handler Signatures**: Handlers are asynchronous functions that accept zero or more *extractors* (like `Json`, `Path`, `Query`) and return something that implements `IntoResponse`.

---

## Common Pitfalls

- **Conflicting Route Order**: When using wildcard or parameterized routes, ensure specific static paths are registered before dynamic or fallback paths to prevent unintended capture.
- **Missing Content-Type Headers**: When sending `POST` or `PUT` requests with `Json(...)` extractors, clients must include `Content-Type: application/json`, or Axum will reject the request with a `415 Unsupported Media Type` status.
- **Unused Future Warnings**: Forgetting `.await` or failing to bind and start the server with `axum::serve` will result in compiler warnings or unexecuted background listeners.

---

## Open-Source References

- [Tokio Axum Repository (MIT License)](https://github.com/tokio-rs/axum)
- [Axum Official API Documentation on docs.rs](https://docs.rs/axum/latest/axum/)
- [Tokio Runtime Repository (MIT License)](https://github.com/tokio-rs/tokio)
- [Tower Middleware Ecosystem (MIT License)](https://github.com/tower-rs/tower)
