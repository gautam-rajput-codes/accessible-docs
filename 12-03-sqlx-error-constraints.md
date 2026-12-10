# Handling sqlx::Error & Constraint Violations

> **In this page:** Learn how to handle `sqlx::Error`, pattern match database-specific constraint violations (like PostgreSQL unique or foreign key violations), and convert them into clean, user-facing API errors in Axum applications.

---

When building robust backends with Rust and SQLx, distinguishing between a connection timeout, a not-found query result, and a unique constraint violation (such as a duplicate email registration) is critical. Proper error handling prevents unhandled database panics and ensures meaningful feedback is returned to API clients.

## The `sqlx::Error` Enum

SQLx operations return `Result<T, sqlx::Error>`. The `sqlx::Error` enum covers connection failures, serialization issues, pool timeouts, and query mapping problems. The most common variants include:

- `sqlx::Error::RowNotFound`: Returned by `.fetch_optional()` or `.fetch_one()` when no rows match the query criteria.
- `sqlx::Error::Database(Box<dyn DatabaseError>)`: Encapsulates database-specific engine errors (e.g., PostgreSQL, MySQL, SQLite).
- `sqlx::Error::PoolTimedOut` / `PoolClosed`: Connection pool health and exhaustion issues.

## Inspecting Database Errors

To handle constraint violations (like unique key duplicates or foreign key failures), you need to inspect the inner `DatabaseError` trait object provided by `sqlx::Error::Database`. 

Because different database drivers use different error codes (e.g., PostgreSQL uses 5-character SQLSTATE error codes, while SQLite uses integer extended result codes), you can downcast or check the driver's error code using helper methods like `.code()`.

### Example: Handling PostgreSQL Unique Violations in Axum

```rust
use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;
use sqlx::Error as SqlxError;

pub enum AppError {
    Database(sqlx::Error),
    NotFound,
    Internal(String),
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        match self {
            AppError::Database(SqlxError::RowNotFound) => {
                (StatusCode::NOT_FOUND, Json(json!({ "error": "Resource not found" }))).into_response()
            }
            AppError::Database(SqlxError::Database(db_err)) => {
                // Check for PostgreSQL unique violation error code "23505"
                if db_err.code().as_deref() == Some("23505") {
                    let message = db_err.message();
                    let detail = db_err.detail().unwrap_or("Unique constraint violation");
                    
                    return (
                        StatusCode::CONFLICT,
                        Json(json!({
                            "error": "Conflict",
                            "message": "A record with this unique value already exists.",
                            "detail": detail
                        })),
                    )
                        .into_response();
                }

                // Check for foreign key violation "23503"
                if db_err.code().as_deref() == Some("23503") {
                    return (
                        StatusCode::BAD_REQUEST,
                        Json(json!({
                            "error": "Bad Request",
                            "message": "Referenced resource does not exist."
                        })),
                    )
                        .into_response();
                }

                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(json!({ "error": "Database error occurred" })),
                )
                    .into_response()
            }
            AppError::NotFound => {
                (StatusCode::NOT_FOUND, Json(json!({ "error": "Not found" }))).into_response()
            }
            AppError::Internal(msg) => {
                (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "error": msg }))).into_response()
            }
        }
    }
}

// Convert from sqlx::Error automatically using From trait
impl From<sqlx::Error> for AppError {
    fn from(err: sqlx::Error) -> Self {
        AppError::Database(err)
    }
}
```

## Common Pitfalls

1. **Hardcoding Database-Specific Codes:** PostgreSQL uses SQLSTATE strings like `"23505"`, whereas SQLite uses numeric codes (e.g., `1555` or `2067` for SQLITE_CONSTRAINT_UNIQUE). If supporting multiple databases, abstract your error mapping behind a database-agnostic trait or helper.
2. **Exposing Internal Database Details:** Avoid leaking raw database table names, constraint names, or internal stack traces directly to untrusted clients, as this can aid attackers in reconnaissance.
3. **Ignoring Connection Pool Timeouts:** Treat `PoolTimedOut` separately from query errors so you can return `503 Service Unavailable` instead of `500 Internal Server Error` during high traffic spikes.

## Open-Source References

- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
- [SQLx Error Documentation](https://docs.rs/sqlx/latest/sqlx/enum.Error.html)
- [PostgreSQL Error Codes (Appendix A)](https://www.postgresql.org/docs/current/errcodes-appendix.html)
- [Axum Web Framework](https://github.com/tokio-rs/axum) (MIT)
