# Handling sqlx::Error & Constraint Violations

> **In this page:** Learn how to robustly pattern match on `sqlx::Error`, handle database constraint violations (such as unique key collisions or foreign key failures) idiomatically in Rust, and translate them into clean API error responses.

When building production-grade backends with SQLx, robust error handling is vital. Database operations can fail for numerous reasons: connection timeouts, serialization failures in concurrent transactions, or violated database constraints (like unique email collisions or missing foreign keys). 

SQLx encapsulates these failures in the `sqlx::Error` enum. Handling them correctly ensures your application returns meaningful HTTP status codes rather than generic 500 Internal Server Errors.

## Pattern Matching on `sqlx::Error`

The most common variant you will encounter is `sqlx::Error::Database`, which wraps a database-specific driver error providing access to the underlying error code and message.

```rust
use sqlx::Error;
use sqlx::postgres::PgDatabaseError;

async fn handle_db_result<T>(result: Result<T, Error>) -> Result<T, AppError> {
    match result {
        Ok(val) => Ok(val),
        Err(Error::RowNotFound) => Err(AppError::NotFound),
        Err(Error::Database(db_err)) => {
            // Downcast or inspect database-specific error codes
            if let Some(code) = db_err.code() {
                match code.as_ref() {
                    // PostgreSQL unique violation code
                    "23505" => return Err(AppError::Conflict("Resource already exists".into())),
                    // PostgreSQL foreign key violation code
                    "23503" => return Err(AppError::BadRequest("Referenced resource not found".into())),
                    _ => {}
                }
            }
            Err(AppError::Internal(db_err.message().to_string()))
        }
        Err(err) => Err(AppError::Internal(err.to_string())),
    }
}
```

## Database Error Codes Across Backends

Different databases use different error codes for standard constraints. When writing database-agnostic code or specific driver integrations, check the driver's error implementation:

- **PostgreSQL**: Uses 5-character SQLSTATE codes (defined in the SQL standard), such as `23505` for unique violations and `23503` for foreign key violations.
- **SQLite**: Uses result codes and extended result codes (e.g., `SQLITE_CONSTRAINT_UNIQUE` / code `2067`). SQLx exposes these via `sqlx::sqlite::SqliteError`.

```rust
#[cfg(feature = "sqlite")]
fn is_sqlite_unique_constraint(err: &sqlx::sqlite::SqliteError) -> bool {
    err.code() == Some("2067") || err.message().contains("UNIQUE constraint failed")
}
```

## Common Pitfalls

1. **Relying on String Matching**: Avoid brittle `.contains("unique constraint")` checks across all databases when possible; prefer checking structured error codes (`db_err.code()`) or database-specific error types.
2. **Leaking Internal Details**: Database constraint messages can contain table names, column names, or internal schema details. Always sanitize or map them to clean, user-facing error messages before returning them to clients.
3. **Ignoring Concurrency Race Conditions**: In high-concurrency systems, check-then-insert patterns are prone to race conditions. Let the database enforce uniqueness via constraints and catch the resulting unique violation error instead.

## Open-Source References

- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx)
- [SQLx Error Documentation](https://docs.rs/sqlx/latest/sqlx/enum.Error.html)
- [PostgreSQL Error Codes (Class 23 — Integrity Constraint Violation)](https://www.postgresql.org/docs/current/errcodes-appendix.html)
