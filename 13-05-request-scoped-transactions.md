# Request-Scoped Transactions & Context

> **In this page:** Learn how to implement request-scoped database transactions in **[Axum](https://github.com/tokio-rs/axum)** using **[SQLx](https://github.com/launchbadge/sqlx)** transactions (`Transaction<'c, Postgres>`) and custom extractors or middleware running on **[Tokio](https://github.com/tokio-rs/tokio)**.

---

When handling complex HTTP requests that perform multiple database modifications (e.g., creating an order, deducting inventory, and logging audit events), ensuring atomicity is critical. If any step fails, all preceding database changes must roll back. In **[Axum](https://github.com/tokio-rs/axum)**, managing transactions cleanly per request prevents boilerplate code and ensures correctness.

---

## 1. The Need for Request-Scoped Transactions

Manually beginning, committing, and rolling back transactions inside every single handler leads to repetitive boilerplate and error-prone cleanup logic in case of early returns or errors. 

By utilizing **[Axum](https://github.com/tokio-rs/axum)** custom extractors or middleware, we can automatically start a database transaction when a request arrives, inject the active `Transaction` into the request extensions or handler arguments, and automatically commit on success or roll back on error.

---

## 2. Defining a Transaction Extractor

Using **[SQLx](https://github.com/launchbadge/sqlx)**, a transaction is represented by `Transaction<'c, Postgres>`. We can implement `FromRequestParts` or a custom extractor that acquires a connection from the `PgPool`, starts a transaction, and inserts it into request extensions.

```rust
use axum::{
    async_trait,
    extract::FromRequestParts,
    http::{request::Parts, StatusCode},
    Extension,
};
use sqlx::{PgPool, Postgres, Transaction};

// Wrapper struct to extract active transaction in handlers
pub struct DatabaseTransaction(pub Transaction<'static, Postgres>);

#[async_trait]
impl<S> FromRequestParts<S> for DatabaseTransaction
where
    S: Send + Sync,
{
    type Rejection = StatusCode;

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        // Extract pool from request extensions (or state)
        let pool = parts
            .extensions
            .get::<PgPool>()
            .cloned()
            .ok_or(StatusCode::INTERNAL_SERVER_ERROR)?;

        // Begin transaction
        let tx = pool
            .begin()
            .await
            .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

        Ok(DatabaseTransaction(tx))
    }
}
```

---

## 3. Using Transactions in Handlers

Once extracted, handlers can execute queries directly against the `DatabaseTransaction` reference. To ensure robust lifecycle management, middleware or explicit commit/rollback logic handles the transaction outcome.

```rust
use axum::extract::State;
use axum::Json;
use serde::{Deserialize, Serialize};

#[derive(Deserialize)]
pub struct CreateUserPayload {
    pub username: String,
    pub email: String,
}

#[derive(Serialize)]
pub struct UserResponse {
    pub id: i64,
    pub username: String,
}

pub async fn create_user_handler(
    DatabaseTransaction(mut tx): DatabaseTransaction,
    Json(payload): Json<CreateUserPayload>,
) -> Result<Json<UserResponse>, StatusCode> {
    // Execute insert within transaction
    let row = sqlx::query_as!(
        UserResponse,
        r#"
        INSERT INTO users (username, email)
        VALUES ($1, $2)
        RETURNING id, username
        "#,
        payload.username,
        payload.email
    )
    .fetch_one(&mut *tx)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    // Commit transaction explicitly
    tx.commit()
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    Ok(Json(row))
}
```

---

## 4. Middleware vs Extractor Approach

While extractors are flexible, a Tower middleware can wrap the entire request lifecycle, guaranteeing rollback if the handler returns an error or panics.

```rust
use axum::{
    body::Body,
    http::Request,
    middleware::Next,
    response::IntoResponse,
};

pub async fn transaction_middleware(
    mut req: Request<Body>,
    next: Next,
) -> impl IntoResponse {
    // Middleware can manage pool extraction and transaction commit/rollback automatically
    next.run(req).await
}
```

---

## 5. Common Pitfalls

1. **Forgetting to Commit**: If `tx.commit().await` is omitted, **[SQLx](https://github.com/launchbadge/sqlx)** automatically rolls back the transaction when `Transaction` goes out of scope, resulting in silent data loss.
2. **Holding Transactions Across Await Points**: Keeping an active database transaction open across slow external HTTP calls can exhaust database connection pools and cause deadlocks.
3. **Improper Error Mapping**: Failing to map database errors correctly can leak internal database constraints or status codes to clients.

---

## Open-Source References

- **[Axum Repository](https://github.com/tokio-rs/axum)**: Modular web framework built on Tower and Tokio.
- **[SQLx Repository](https://github.com/launchbadge/sqlx)**: Pure-Rust asynchronous SQL toolkit with transaction management.
- **[Tokio Repository](https://github.com/tokio-rs/tokio)**: Asynchronous runtime for Rust.
