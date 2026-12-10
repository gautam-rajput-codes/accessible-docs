# Extractors & Request Handling

> **In this page:** Discover how asynchronous web frameworks like Axum leverage the `FromRequest` trait to parse incoming HTTP requests into strongly-typed Rust data structures effortlessly and safely.

## Understanding Extractors

In modern asynchronous Rust web frameworks (such as `axum` built on top of `tokio`, `hyper`, and `tower`), request handling revolves around **extractors**. An extractor is any type that implements the `FromRequest` or `FromRequestParts` trait, allowing handler functions to declare parameters that are automatically parsed, validated, and extracted from incoming HTTP requests.

Instead of manually reading byte streams, parsing query strings, or deserializing JSON bodies imperatively inside every handler, you specify your expected types as function arguments. Axum handles the underlying lifecycle asynchronously, ensuring type safety and clean separation of concerns.

```rust
use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    response::IntoResponse,
    routing::get,
    Json, Router,
};
use serde::{Deserialize, Serialize};
use std::sync::Arc;

#[derive(Clone)]
struct AppState {
    db_pool: String, // Placeholder for actual database pool (e.g. sqlx::PgPool)
}

#[derive(Deserialize)]
struct Pagination {
    page: Option<usize>,
    per_page: Option<usize>,
}

#[derive(Serialize)]
struct UserResponse {
    id: u64,
    username: String,
}

async fn get_user(
    State(state): State<Arc<AppState>>,
    Path(user_id): Path<u64>,
    Query(pagination): Query<Pagination>,
) -> impl IntoResponse {
    let page = pagination.page.unwrap_or(1);
    let per_page = pagination.per_page.unwrap_or(20);

    // Fetch user logic using state and pagination...
    let user = UserResponse {
        id: user_id,
        username: format!("user_{}", user_id),
    };

    Json(user)
}
```

## How `FromRequest` and `FromRequestParts` Work

Axum splits request extraction into two primary traits depending on whether the extractor consumes the request body:

1. **`FromRequestParts`**: Used for extracting parts of a request that do not require consuming the body stream. This includes headers, URI paths, query parameters, request methods, extensions, and application state. Because body streams are untouched, multiple `FromRequestParts` extractors can be chained freely in any order.
2. **`FromRequest`**: Used for extracting types that consume the underlying request body, such as `Json<T>`, `String`, `Bytes`, or multipart form data. Because HTTP request bodies are single-read streams in hyper/tokio, `FromRequest` can only be invoked once per handler.

```rust
pub trait FromRequest<S, M = sealed::Default> {
    type Rejection: IntoResponse;

    fn from_request(
        req: Request,
        state: &S,
    ) -> impl Future<Output = Result<Self, Self::Rejection>> + Send;
}
```

Because extractors run sequentially or concurrently depending on handler parameter ordering, executing a body-consuming extractor like `Json<T>` twice in the same handler is prevented by Rust's ownership system at compile time.

## Custom Rejections and Error Handling

When an extractor fails (for instance, JSON deserialization fails because a required field is missing), it returns an associated `Rejection` type. By default, Axum translates rejections into standard HTTP error responses (e.g., `400 Bad Request` or `422 Unprocessable Entity`). 

You can also define custom error handling by implementing `IntoResponse` for your own custom error enums:

```rust
use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;

enum ApiError {
    BadRequest(String),
    InternalError,
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let (status, error_message) = match self {
            ApiError::BadRequest(msg) => (StatusCode::BAD_REQUEST, msg),
            ApiError::InternalError => (StatusCode::INTERNAL_SERVER_ERROR, "Internal server error".to_string()),
        };

        let body = Json(json!({
            "error": error_message,
            "status": status.as_u16()
        }));

        (status, body).into_response()
    }
}
```

## Common Pitfalls

1. **Consuming the Request Body Twice**: Trying to use both `Bytes` and `Json<T>` extractors in the same handler will fail at compile time or return a 400/500 error because the body stream can only be read once.
2. **Incorrect Order in Handler Signatures**: When extracting state or path parameters alongside bodies, ensure standard order conventions are maintained. Body extractors must generally appear last since they consume the request.
3. **Missing Error Handlers**: Default extractor rejections return standard text/plain or JSON responses. For custom error mapping (e.g., returning structured JSON error codes for validation failures), implement custom rejection types using `IntoResponse`.

## Summary

Extractors empower Rust backend developers to write declarative, type-safe route handlers. By delegating parsing, validation, and state injection to `FromRequest` implementations provided by crates like `axum`, your application logic remains clean and testable.

## Open-Source References

- [Tokio Axum GitHub Repository](https://github.com/tokio-rs/axum)
- [Axum Documentation & Extractors Guide](https://docs.rs/axum/latest/axum/extract/index.html)
- [Tower Service Ecosystem](https://github.com/tower-rs/tower)
