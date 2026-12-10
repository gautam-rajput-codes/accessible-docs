# Custom AppError Type & HTTP Status Mapping

> **In this page:** Learn how to implement a unified application error type in Rust (`AppError`) using `thiserror`, map business and database errors automatically to Axum HTTP status codes via `IntoResponse`, and return clean, structured JSON error responses.

In production backend applications, propagating raw errors like `sqlx::Error` or `std::io::Error` directly to HTTP responses leads to poor client experiences, leaky implementation details, and inconsistent status codes. A robust architecture uses a centralized `AppError` enum that unifies all domain, database, and validation errors, implementing Axum's `IntoResponse` trait to map each variant to the correct HTTP status code and JSON payload.

## 1. Defining the `AppError` Enum

Using the `thiserror` crate allows us to derive standard `std::error::Error` implementations concisely while defining clean error messages and underlying sources.

```rust
use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde::Serialize;
use thiserror::Error;

#[derive(Error, Debug)]
pub enum AppError {
    #[error("Database error: {0}")]
    Database(#[from] sqlx::Error),

    #[error("Record not found: {0}")]
    NotFound(String),

    #[error("Validation error: {0}")]
    Validation(String),

    #[error("Authentication failed: {0}")]
    Unauthorized(String),

    #[error("Internal server error: {0}")]
    Internal(#[from] anyhow::Error),
}
```

## 2. Serializing Error Payloads

When returning errors to API clients, returning a consistent JSON body (such as `{"error": "message"}`) ensures predictable frontend error handling.

```rust
#[derive(Serialize)]
struct ErrorResponse {
    error: String,
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, error_message) = match &self {
            AppError::Database(err) => {
                // Log internal database errors securely server-side
                tracing::error!(database_error = %err, "Database operation failed");
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "Internal database error".to_string(),
                )
            }
            AppError::NotFound(msg) => (StatusCode::NOT_FOUND, msg.clone()),
            AppError::Validation(msg) => (StatusCode::BAD_REQUEST, msg.clone()),
            AppError::Unauthorized(msg) => (StatusCode::UNAUTHORIZED, msg.clone()),
            AppError::Internal(err) => {
                tracing::error!(internal_error = %err, "Internal server error");
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "Internal server error".to_string(),
                )
            }
        };

        let body = Json(ErrorResponse {
            error: error_message,
        });

        (status, body).into_response()
    }
}
```

## 3. Utilizing `AppError` in Handlers with `?`

Because `AppError` implements `From<sqlx::Error>` via `thiserror`, database operations using the `?` operator seamlessly convert into our unified error type.

```rust
use axum::{extract::Path, extract::State, http::StatusCode, Json};
use sqlx::SqlitePool;

pub async fn get_user_handler(
    State(pool): State<SqlitePool>,
    Path(user_id): Path<i64>,
) -> Result<Json<User>, AppError> {
    let user = sqlx::query_as::<_, User>(
        "SELECT id, username, email FROM users WHERE id = ?"
    )
    .bind(user_id)
    .fetch_optional(&pool)
    .await? // sqlx::Error automatically converts to AppError::Database
    .ok_or_else(|| AppError::NotFound(format!("User with ID {user_id} not found")))?;

    Ok(Json(user))
}
```

## Common Pitfalls

- **Leaking Internal Details:** Returning raw database error strings (like SQL constraint violations or missing table names) directly to clients exposes your schema and creates security vulnerabilities. Always map or redact sensitive messages.
- **Forgetting to Log:** When converting unexpected errors into generic 500 Internal Server Error responses, ensure you log the underlying error details with `tracing` for debugging.
- **Overusing `anyhow` in Domain Handlers:** While `anyhow` is great for applications and binaries, domain logic and libraries benefit greatly from explicit enums like `AppError` so callers can match on specific failure modes.

## Open-Source References

- [Axum `IntoResponse` Documentation](https://docs.rs/axum/latest/axum/response/trait.IntoResponse.html) (MIT)
- [thiserror Crate Documentation](https://docs.rs/thiserror/latest/thiserror/) (MIT / Apache-2.0)
- [Tokio Tracing Framework](https://github.com/tokio-rs/tracing) (MIT)
- [SQLx Official Repository](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
