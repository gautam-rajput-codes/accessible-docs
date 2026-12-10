# Custom AppError Type & HTTP Status Mapping

> **In this page:** Learn how to design a robust, centralized `AppError` enum in Axum, implement `IntoResponse` for automatic HTTP status mapping, and cleanly handle database and validation errors.

In production web services, returning string errors or generic `Box<dyn std::error::Error>` lacks precision and results in poor API client experience. Axum requires handlers to return types that implement `IntoResponse`. By defining a custom `AppError` enum, we can encapsulate domain and infrastructure errors (like database connection or query failures from `sqlx`), map them to appropriate HTTP status codes, and serialize consistent JSON error responses.

## Implementing `AppError` and `IntoResponse`

Below is an idiomatic implementation using `axum`, `sqlx`, and `serde`:

```rust
use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde::Serialize;

#[derive(Debug)]
pub enum AppError {
    NotFound(String),
    BadRequest(String),
    Database(sqlx::Error),
    Internal(String),
}

#[derive(Serialize)]
struct ErrorResponse {
    error: String,
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, error_message) = match self {
            AppError::NotFound(msg) => (StatusCode::NOT_FOUND, msg),
            AppError::BadRequest(msg) => (StatusCode::BAD_REQUEST, msg),
            AppError::Database(err) => {
                // Log internal db error details securely, return generic message to client
                eprintln!("Database error: {err}");
                (StatusCode::INTERNAL_SERVER_ERROR, "Database operation failed".into())
            }
            AppError::Internal(msg) => (StatusCode::INTERNAL_SERVER_ERROR, msg),
        };

        let body = Json(ErrorResponse { error: error_message });
        (status, body).into_response()
    }
}

// Automatically convert sqlx::Error into AppError using From
impl From<sqlx::Error> for AppError {
    fn from(err: sqlx::Error) -> Self {
        AppError::Database(err)
    }
}
```

## Using `AppError` in Axum Handlers

Because `AppError` implements `IntoResponse` and implements `From<sqlx::Error>`, we can use Rust's `?` operator seamlessly inside handlers returning `Result<T, AppError>`:

```rust
use axum::{extract::Path, http::StatusCode, routing::get, Json, Router};
use sqlx::SqlitePool;

async fn get_user(
    Path(id): Path<i64>,
    pool: axum::extract::State<SqlitePool>,
) -> Result<Json<User>, AppError> {
    let user = sqlx::query_as!(
        User,
        "SELECT id, username FROM users WHERE id = ?",
        id
    )
    .fetch_optional(&*pool)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("User {id} not found")))?;

    Ok(Json(user))
}
```

## Common Pitfalls

1. **Leaking Internal Details:** Avoid exposing raw database errors or stack traces to API clients, as this can leak database schema details or internal paths. Always map database or unexpected errors to generic messages in production while logging the actual error server-side.
2. **Missing `From` Implementations:** Forgetting to implement `From` traits for underlying libraries (`sqlx`, `reqwest`, etc.) forces tedious manual mapping (`.map_err(|e| AppError::Database(e))`) instead of using `?`.

## Open-Source References

- [Tokio Axum Repository](https://github.com/tokio-rs/axum)
- [Axum Error Handling Example](https://github.com/tokio-rs/axum/blob/main/examples/anyhow-error-response/src/main.rs)
- [SQLx Crate Documentation](https://docs.rs/sqlx)
