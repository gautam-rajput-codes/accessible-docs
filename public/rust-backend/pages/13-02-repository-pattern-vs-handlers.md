# Repository Pattern vs Direct Queries in Handlers

> **In this page:** Compare embedding database queries directly inside Axum route handlers against abstracting data access behind the Repository pattern using SQLx and SeaORM, analyzing maintainability, testability, and architectural trade-offs.

---

## 1. Direct Queries in Handlers

For small applications, prototypes, or simple CRUD endpoints, executing database queries directly inside Axum handlers using a shared connection pool (`sqlx::PgPool` or `sea_orm::DatabaseConnection`) injected via `State` is fast, explicit, and straightforward.

### Example: Direct Query in an Axum Handler

```rust
use axum::{
    extract::State,
    http::StatusCode,
    routing::get,
    Json, Router,
};
use serde::{Deserialize, Serialize};
use sqlx::PgPool;

#[derive(Serialize, Deserialize)]
pub struct User {
    id: i64,
    username: String,
}

async fn get_user_handler(
    State(pool): State<PgPool>,
    axum::extract::Path(id): axum::extract::Path<i64>,
) -> Result<Json<User>, StatusCode> {
    let user = sqlx::query_as!(
        User,
        "SELECT id, username FROM users WHERE id = $1",
        id
    )
    .fetch_optional(&pool)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
    .ok_or(StatusCode::NOT_FOUND)?;

    Ok(Json(user))
}
```

### Advantages & Pitfalls
- **Pros:** Minimal boilerplate, rapid initial scaffolding, and SQL queries are immediately visible alongside HTTP mapping logic.
- **Cons:** Harder to unit test handlers in isolation without spinning up a live database instance; SQL queries tend to duplicate across handlers as the application grows.

---

## 2. The Repository Pattern

The Repository pattern introduces an abstraction layer between your HTTP delivery layer and your data persistence logic. A dedicated repository struct encapsulates all queries for a given entity, keeping handlers focused solely on request parsing, response formatting, and status codes.

### Example: Implementing a Repository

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

    pub async fn find_by_id(&self, id: i64) -> Result<Option<User>, sqlx::Error> {
        sqlx::query_as!(
            User,
            "SELECT id, username FROM users WHERE id = $1",
            id
        )
        .fetch_optional(&self.pool)
        .await
    }
}
```

### Integrating with Axum State

```rust
use axum::{extract::State, http::StatusCode, Json};

#[derive(Clone)]
pub struct AppState {
    pub user_repo: UserRepository,
}

async fn get_user_repo_handler(
    State(state): State<AppState>,
    axum::extract::Path(id): axum::extract::Path<i64>,
) -> Result<Json<User>, StatusCode> {
    let user = state
        .user_repo
        .find_by_id(id)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
        .ok_or(StatusCode::NOT_FOUND)?;

    Ok(Json(user))
}
```

---

## 3. Comparison Matrix

| Dimension | Direct Queries in Handlers | Repository Pattern |
| :--- | :--- | :--- |
| **Initial Setup Speed** | Immediate & minimal | Requires struct & trait scaffolding |
| **Unit Testing** | Requires integration test DB | Easy mocking via traits |
| **Code Organization** | Queries scattered in handlers | Centralized data access layer |
| **Recommended Scale** | Prototypes, scripts, small APIs | Production apps, enterprise domains |

---

## Open-Source References

- [tokio-rs/axum](https://github.com/tokio-rs/axum) — Ergonomic and modular web framework for Rust
- [launchbadge/sqlx](https://github.com/launchbadge/sqlx) — Async, pure-Rust SQL crate featuring compile-time checked queries
- [SeaQL/sea-orm](https://github.com/SeaQL/sea-orm) — An async and dynamic ORM for Rust
