# Responses & Error Handling

> **In this page:** Learn how Axum maps Rust types to HTTP responses, implements the `IntoResponse` trait, and transforms custom application errors into standardized, robust HTTP status codes and payloads.

---

## Introduction to Responses in Axum

In Axum, handlers are asynchronous Rust functions that accept extractors and return anything that implements the `IntoResponse` trait. This powerful design pattern allows handlers to return primitive strings, tuples containing status codes and headers, JSON serializable types, or custom structs directly, without boilerplate conversion code.

Under the hood, Axum uses the `axum::response::Response` type to represent HTTP responses. When your handler returns a type implementing `IntoResponse`, Axum automatically converts it into a `Response` object before sending it through the Tower middleware stack.

### Returning Simple Types and JSON

Standard types like `String`, `&str`, and types serializable via `serde_json` (when using the `json` feature) implement `IntoResponse` out of the box:

```rust
use axum::{
    routing::get,
    Json, Router,
};
use serde::Serialize;

#[derive(Serialize)]
struct User {
    id: u64,
    username: String,
}

async fn get_user() -> Json<User> {
    Json(User {
        id: 42,
        username: "ferris".to_string(),
    })
}

pub fn app() -> Router {
    Router::new().route("/user", get(get_user))
}
```

---

## The `IntoResponse` Trait

The core abstraction enabling flexible handler return types in Axum is the `IntoResponse` trait:

```rust
pub trait IntoResponse {
    fn into_response(self) -> Response;
}
```

You can implement `IntoResponse` on your own custom domain types to control exactly how they are serialized and rendered to clients, ensuring uniform API design across your backend.

---

## Structuring Application Errors

Robust error handling is vital for reliable backend systems. Instead of crashing or returning raw panic strings, production Rust backends define a unified error enum that implements `IntoResponse`. This bridges domain errors with HTTP status codes.

Here is an idiomatic pattern using `thiserror` for error definitions and translating them to HTTP responses:

```rust
use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;
use thiserror::Error;

#[derive(Error, Debug)]
pub enum AppError {
    #[error("Database error: {0}")]
    Database(#[from] sqlx::Error),
    
    #[error("Resource not found")]
    NotFound,
    
    #[error("Invalid payload: {0}")]
    BadRequest(String),
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, error_message) = match self {
            AppError::Database(_) => (
                StatusCode::INTERNAL_SERVER_ERROR,
                "Internal database error".to_string(),
            ),
            AppError::NotFound => (
                StatusCode::NOT_FOUND,
                self.to_string(),
            ),
            AppError::BadRequest(msg) => (
                StatusCode::BAD_REQUEST,
                msg,
            ),
        };

        let body = Json(json!({
            "error": error_message,
        }));

        (status, body).into_response()
    }
}
```

---

## Common Pitfalls

1. **Mixing Error Types Without a Unified Enum:** Returning disparate error types in handlers leads to compilation errors because Axum requires a consistent `IntoResponse` return type across handler execution paths.
2. **Exposing Internal Database Errors:** Returning raw SQLx error messages directly to API clients can leak sensitive database schema details. Always map internal errors to generic messages or structured public error types.
3. **Forgetting `#[from]` Attributes:** When using `thiserror`, omitting `#[from]` requires manual `From` trait implementations to use the `?` operator smoothly inside handlers.

---

## Open-Source References

- [Tokio Axum Repository](https://github.com/tokio-rs/axum) - Official repository and routing framework docs
- [Tower Service Trait docs](https://docs.rs/tower/latest/tower/trait.Service.html) - Middleware and service abstractions
- [Thiserror Crate](https://crates.io/crates/thiserror) - Ergonomic derive macro for defining standard error types
