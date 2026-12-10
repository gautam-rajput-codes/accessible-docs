# Repository Pattern vs Direct Queries in Handlers

> **In this page:** Learn when to use direct database queries inside Axum handlers versus abstracting data access behind the Repository Pattern using SQLx or SeaORM, balancing simplicity, testability, and maintainability in Rust backends.

When building an asynchronous Rust backend with [Axum](https://github.com/tokio-rs/axum) and databases like [SQLx](https://github.com/launchbadge/sqlx) or [SeaORM](https://github.com/SeaQL/sea-orm), developers frequently face an architectural decision: should database queries live directly inside request handlers, or should they be encapsulated in a dedicated Repository (or DAO) layer?

---

## Direct Queries in Handlers

Writing queries directly inside handler functions means injecting a connection pool (e.g., `AppState` containing `sqlx::PgPool` or `sea_orm::DatabaseConnection`) and executing SQL or ORM find methods inline.

### Example: Direct Query in an Axum Handler

```rust
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use serde::{Deserialize, Serialize};
use sqlx::PgPool;

#[derive(Serialize, Deserialize)]
pub struct User {
    pub id: i64,
    pub username: String,
}

pub async fn get_user_handler(
    State(pool): State<PgPool>,
    Path(user_id): Path<i64>,
) -> Result<Json<User>, StatusCode> {
    let user = sqlx::query_as!(
        User,
        "SELECT id, username FROM users WHERE id = $1",
        user_id
    )
    .fetch_optional(&pool)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
    .ok_or(StatusCode::NOT_FOUND)?;

    Ok(Json(user))
}
```

### Pros and Cons of Direct Queries

- **Pros:**
  - Minimal boilerplate; fast to prototype.
  - Straightforward control flow without extra indirection.
- **Cons:**
  - Handlers become tightly coupled to a specific database driver and query syntax.
  - Difficult to unit test handlers in isolation without spinning up a real or mocked database connection pool.
  - Code duplication when multiple endpoints need identical query logic.

---

## The Repository Pattern

The Repository Pattern introduces an abstraction layer between business logic (handlers/services) and data access. A repository struct encapsulates database operations, exposing clean domain-focused methods.

### Example: Implementing a UserRepository

```rust
use sqlx::PgPool;

#[derive(Clone)]
pub struct UserRepository {
    pool: PgPool,
}

impl UserRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    pub async fn find_by_id(&self, user_id: i64) -> Result<Option<User>, sqlx::Error> {
        sqlx::query_as!(
            User,
            "SELECT id, username FROM users WHERE id = $1",
            user_id
        )
        .fetch_optional(&self.pool)
        .await
    }
}
```

In your Axum application, the repository can be wrapped in an extractor or shared via `State`:

```rust
pub async fn get_user_with_repo(
    State(user_repo): State<UserRepository>,
    Path(user_id): Path<i64>,
) -> Result<Json<User>, StatusCode> {
    let user = user_repo
        .find_by_id(user_id)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
        .ok_or(StatusCode::NOT_FOUND)?;

    Ok(Json(user))
}
```

### Pros and Cons of the Repository Pattern

- **Pros:**
  - **Testability:** Handlers can be tested by passing a mock implementation of the repository trait.
  - **Separation of Concerns:** SQL statements and database error mapping are isolated from HTTP routing.
  - **Reusability:** Complex queries can be shared across multiple handlers, background workers, or GraphQL resolvers.
- **Cons:**
  - Increased boilerplate and file count.
  - Over-engineering risk for simple CRUD applications.

---

## Common Pitfalls

1. **Leaking Database Types into Handlers:** Avoid exposing raw database driver errors (`sqlx::Error`) directly in public API responses. Map them to domain errors or HTTP status codes.
2. **Transaction Boundaries:** Ensure your repository methods accept an optional transaction handle (`&mut sqlx::Transaction<'_, sqlx::Postgres>`) if multiple repository calls need to occur within a single atomic transaction.

---

## Open-Source References

- [tokio-rs/axum](https://github.com/tokio-rs/axum) - Ergonomic and modular web framework for Rust.
- [launchbadge/sqlx](https://github.com/launchbadge/sqlx) - Async, pure-Rust SQL crate featuring compile-time checked queries.
- [SeaQL/sea-orm](https://github.com/SeaQL/sea-orm) - An async, dynamic ORM for Rust built on top of SQLx.
