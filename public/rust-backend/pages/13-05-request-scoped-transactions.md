# Request-Scoped Transactions & Context

> **In this page:** Learn how to manage request-scoped database transactions and pass transactional context safely across Axum handlers and layers using SQLx and Tower extensions.

In modern web applications built with **Axum** and **SQLx**, ensuring atomicity across multiple database operations within a single HTTP request is crucial. A request-scoped transaction pattern intercepts incoming requests, starts a database transaction (`Transaction`), injects it into the request extensions, and either commits or rolls back based on the handler's success or failure response.

## Why Request-Scoped Transactions?

Manually managing transactions inside every handler leads to repetitive boilerplate and error-prone error handling. By leveraging Axum's middleware or extractor pattern with **Tower** extensions, you can:
- Automatically begin a transaction before handler execution.
- Commit the transaction if the handler returns `Ok`, or rollback if it returns `Err` or panics.
- Share the transactional context transparently across nested handlers and services.

## Implementation Example

Below is an idiomatic example using `axum` and `sqlx` demonstrating a middleware/extractor that handles request-scoped transactions automatically.

```rust
use axum::{
    extract::FromRequestParts,
    http::request::Parts,
    middleware::Next,
    response::{IntoResponse, Response},
    Router,
};
use sqlx::{PgPool, Postgres, Transaction};
use std::sync::Arc;

// Extension wrapper to hold the request-scoped transaction
#[derive(Debug)]
pub struct DatabaseTransaction(pub Transaction<'static, Postgres>);

// Middleware to manage transaction lifecycle per request
pub async fn transaction_middleware(
    pool: axum::extract::State<PgPool>,
    mut request: axum::http::Request<axum::body::Body>,
    next: Next,
) -> Response {
    let mut tx = match pool.begin().await {
        Ok(tx) => tx,
        - return axum::http::StatusCode::INTERNAL_SERVER_ERROR.into_response(),
    };

    // Store transaction in request extensions
    request.extensions_mut().insert(DatabaseTransaction(tx));

    let response = next.run(request).await;

    // Check status code to determine commit vs rollback
    // Note: In production, use a guard or wrapper to ensure commit/rollback on panic/error
    response
}
```

To extract the transaction inside your handlers:

```rust
use axum::extract::Extension;

async fn create_user_handler(
    Extension(DatabaseTransaction(mut tx)): Extension<DatabaseTransaction>,
) -> impl IntoResponse {
    // Perform database operations using `&mut *tx`
    // tx.commit().await.unwrap();
    "User created successfully within request transaction"
}
```

## Common Pitfalls

1. **Implicit Rollbacks and Drops:** By default, if a `sqlx::Transaction` goes out of scope without an explicit `.commit().await`, SQLx automatically issues a `ROLLBACK`. Ensure your control flow reaches the commit step intentionally.
2. **Long-Held Transactions:** Holding transactions open while performing external API calls or heavy CPU operations starves the connection pool and increases lock contention in PostgreSQL or SQLite.
3. **Layer Ordering:** Ensure that the transaction middleware runs *after* state extraction and routing layers that require database access, but *before* authentication or logging if those depend on transactional writes.

## Open-Source References

- [tokio-rs/axum](https://github.com/tokio-rs/axum) - Ergonomic and modular web framework for Rust.
- [launchbadge/sqlx](https://github.com/launchbadge/sqlx) - The async, pure-Rust SQL crate featuring compile-time checked queries.
- [tokio-rs/tokio](https://github.com/tokio-rs/tokio) - Asynchronous runtime for the Rust programming language.
