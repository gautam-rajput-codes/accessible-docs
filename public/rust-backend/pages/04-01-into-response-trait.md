# The IntoResponse Trait Explained

> **In this page:** Understand how Axum's `IntoResponse` trait bridges custom Rust types and HTTP responses, implement custom error responses, and leverage built-in response converters.

## Introduction to `IntoResponse`

In Axum, route handlers can return any type that implements the `IntoResponse` trait. This trait is the cornerstone of Axum's flexibility, allowing handlers to return strings, JSON objects, tuples, status codes, headers, and custom structs without manually constructing low-level `http::Response` objects.

The core trait signature from `axum::response::IntoResponse` is defined as:

```rust
use axum::response::Response;

pub trait IntoResponse {
    fn into_response(self) -> Response;
}
```

Because Axum relies heavily on Tower middleware and standard `http` types, implementing `IntoResponse` allows your application domain models and error types to integrate seamlessly into any Axum router or service layer.

## Implementing `IntoResponse` for Custom Types

When building production backends with databases (such as SQLx or Diesel) and asynchronous runtimes (like Tokio), you often want domain-specific types or custom error enums to convert directly into HTTP responses. 

Here is how you can implement `IntoResponse` for a custom application error type:

```rust
use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde::Serialize;

#[derive(Serialize)]
pub struct ErrorPayload {
    pub error_code: u16,
    pub message: String,
}

#[derive(Debug)]
pub enum AppError {
    NotFound(String),
    DatabaseError(String),
    Unauthorized,
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, message) = match self {
            Self::NotFound(msg) => (StatusCode::NOT_FOUND, msg),
            Self::DatabaseError(msg) => (StatusCode::INTERNAL_SERVER_ERROR, msg),
            Self::Unauthorized => (StatusCode::UNAUTHORIZED, "Authentication required".into()),
        };

        let body = Json(ErrorPayload {
            error_code: status.as_u16(),
            message,
        });

        // Tuples of (StatusCode, Body) also implement IntoResponse
        (status, body).into_response()
    }
}
```

## Built-in Implementations & Response Tuples

Axum provides out-of-the-box `IntoResponse` implementations for a rich set of types, making handler signatures clean and expressive:

- `StatusCode` (e.g., `StatusCode::OK`, `StatusCode::NO_CONTENT`)
- `String` and `&'static str` (with appropriate `text/plain` headers)
- `Json<T>` where `T: Serialize`
- Tuples combining status codes, headers, cookies, and response bodies (e.g., `(StatusCode, HeaderMap, Json<T>)`)

```rust
use axum::{
    http::{header, HeaderMap, StatusCode},
    response::IntoResponse,
    Json,
};
use serde_json::json;

async fn get_health() -> impl IntoResponse {
    let mut headers = HeaderMap::new();
    headers.insert(header::CACHE_CONTROL, "no-store".parse().unwrap());

    (StatusCode::OK, headers, Json(json!({"status": "healthy"})))
}
```

## Common Pitfalls

1. **Orphan Rules and Coherence**: You cannot implement `IntoResponse` for external types (such as `std::io::Error` or `sqlx::Error`) directly due to Rust's trait coherence rules. Always wrap external errors in a local newtype or custom enum.
2. **Missing `Serialize` Bounds**: When returning `Json(payload)`, ensure that your struct or enum implements `serde::Serialize`, otherwise the compiler will reject the handler signature.
3. **Blocking Operations**: Avoid performing synchronous, heavy blocking operations (such as synchronous database queries or intensive CPU calculations) directly inside `into_response` conversions. Offload them using `tokio::task::spawn_blocking` or asynchronous query executors.

## Open-Source References

- [Axum GitHub Repository (tokio-rs/axum)](https://github.com/tokio-rs/axum)
- [Axum Response Documentation (`axum::response`)](https://docs.rs/axum/latest/axum/response/index.html)
- [Tokio Asynchronous Runtime (tokio-rs/tokio)](https://github.com/tokio-rs/tokio)
- [Tower Middleware Ecosystem (tower-rs/tower)](https://github.com/tower-rs/tower)
