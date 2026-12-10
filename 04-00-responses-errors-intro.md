# Responses & Error Handling

> **In this page:** Learn how Axum handles HTTP responses, headers, and status codes, and how to map Rust errors into clean, idiomatic API error responses using open-source crates.

---

In backend development, returning the right HTTP response and handling errors gracefully are critical for API reliability and client integration. In the Rust ecosystem, web frameworks like **[Axum](https://github.com/tokio-rs/axum)** rely heavily on the **[Tower](https://github.com/tower-rs/tower)** ecosystem and standard traits like `IntoResponse` to turn Rust data types, custom structs, and errors into valid HTTP responses.

---

## 1. The `IntoResponse` Trait

Axum uses the `IntoResponse` trait to define what types can be converted into an HTTP response. Standard types—such as `String`, `&str`, tuples containing status codes and headers, and JSON serializable structs (via **[Serde](https://github.com/serde-rs/serde)**)—implement `IntoResponse` out of the box.

```rust
use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde::Serialize;

#[derive(Serialize)]
pub struct UserProfile {
    pub id: u64,
    pub username: String,
}

// Returning a tuple of (StatusCode, Json<T>) implements IntoResponse
pub async fn get_user() -> impl IntoResponse {
    let profile = UserProfile {
        id: 42,
        username: "ferris".into(),
    };
    
    (StatusCode::OK, Json(profile))
}
```

---

## 2. Idiomatic Error Handling with `IntoResponse`

In production backends, handlers frequently return `Result<T, E>`. For `Result<T, E>` to be usable directly as an Axum handler return type, both `T` and `E` must implement `IntoResponse`.

Instead of leaking raw internal database or IO errors to clients, you should define a domain error enum that maps internal failures to appropriate HTTP status codes and user-friendly error messages.

```rust
use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;

#[derive(Debug)]
pub enum ApiError {
    NotFound(String),
    DatabaseError(String),
    Unauthorized,
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let (status, error_message) = match self {
            ApiError::NotFound(msg) => (StatusCode::NOT_FOUND, msg),
            ApiError::DatabaseError(msg) => {
                // Log internal error here (e.g., using tracing)
                (StatusCode::INTERNAL_SERVER_ERROR, "Internal database error".into())
            }
            ApiError::Unauthorized => (StatusCode::UNAUTHORIZED, "Authentication required".into()),
        };

        let body = Json(json!({
            "error": error_message,
            "status": status.as_u16(),
        }));

        (status, body).into_response()
    }
}
```

---

## 3. Common Pitfalls

1. **Leaking Internal Error Details:** Returning raw database error strings or stack traces directly to API clients poses security risks and leaks implementation details. Always map internal errors to generic public messages.
2. **Forgetting Trace Logging:** When catching errors to return clean HTTP status codes, ensure you log the underlying error details using **[Tracing](https://github.com/tokio-rs/tracing)** so engineers can debug production incidents.
3. **Mismatched Content-Type Headers:** When returning manual byte vectors or strings, ensure you set the appropriate `Content-Type` header (e.g., `application/json`) rather than relying solely on defaults.

---

## Open-Source References

- **[Axum GitHub Repository](https://github.com/tokio-rs/axum)**
- **[Tokio GitHub Repository](https://github.com/tokio-rs/tokio)**
- **[Tower GitHub Repository](https://github.com/tower-rs/tower)**
- **[Serde GitHub Repository](https://github.com/serde-rs/serde)**
- **[Tracing GitHub Repository](https://github.com/tokio-rs/tracing)**
