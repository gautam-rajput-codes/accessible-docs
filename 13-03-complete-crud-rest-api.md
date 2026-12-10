# Building a Complete CRUD REST API with Axum + SQLx

> **In this page:** Put together everything learned about Axum and SQLx to build a fully functional, production-ready CRUD REST API with Postgres, handling Create, Read, Update, and Delete operations cleanly with proper error mapping.

When combining [Axum](https://github.com/tokio-rs/axum) and [SQLx](https://github.com/launchbadge/sqlx), building a complete CRUD (Create, Read, Update, Delete) REST API involves wiring request extraction, state management, SQL execution, and HTTP response serialization together. 

---

## 1. Database Schema & Models

Consider a simple `todos` table in PostgreSQL. We define our SQL table and matching Rust structs:

```sql
CREATE TABLE todos (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

```rust
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use time::OffsetDateTime;

#[derive(Serialize, FromRow, Clone)]
pub struct Todo {
    pub id: i64,
    pub title: String,
    pub completed: bool,
    #[sqlx(rename = "created_at")]
    pub created_at: OffsetDateTime,
}

#[derive(Deserialize)]
pub struct CreateTodo {
    pub title: String,
}

#[derive(Deserialize)]
pub struct UpdateTodo {
    pub title: Option<String>,
    pub completed: Option<bool>,
}
```

---

## 2. Implementing the CRUD Handlers

We connect our Axum handlers to a shared `PgPool` via `State`. Each handler performs its respective database operation and returns JSON or appropriate status codes.

```rust
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use sqlx::PgPool;

// CREATE
pub async fn create_todo(
    State(pool): State<PgPool>,
    Json(payload): Json<CreateTodo>,
) -> Result<(StatusCode, Json<Todo>), StatusCode> {
    let todo = sqlx::query_as::<_, Todo>(
        r#"
        INSERT INTO todos (title)
        VALUES ($1)
        RETURNING id, title, completed, created_at
        "#,
    )
    .bind(payload.title)
    .fetch_one(&pool)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    Ok((StatusCode::CREATED, Json(todo)))
}

// READ ALL
pub async fn list_todos(
    State(pool): State<PgPool>,
) -> Result<Json<Vec<Todo>>, StatusCode> {
    let todos = sqlx::query_as::<_, Todo>(
        "SELECT id, title, completed, created_at FROM todos ORDER BY id DESC"
    )
    .fetch_all(&pool)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    Ok(Json(todos))
}

// UPDATE
pub async fn update_todo(
    State(pool): State<PgPool>,
    Path(id): Path<i64>,
    Json(payload): Json<UpdateTodo>,
) -> Result<Json<Todo>, StatusCode> {
    let todo = sqlx::query_as::<_, Todo>(
        r#"
        UPDATE todos
        SET title = COALESCE($1, title),
            completed = COALESCE($2, completed)
        WHERE id = $3
        RETURNING id, title, completed, created_at
        "#,
    )
    .bind(payload.title)
    .bind(payload.completed)
    .bind(id)
    .fetch_optional(&pool)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
    .ok_or(StatusCode::NOT_FOUND)?;

    Ok(Json(todo))
}

// DELETE
pub async fn delete_todo(
    State(pool): State<PgPool>,
    Path(id): Path<i64>,
) -> Result<StatusCode, StatusCode> {
    let result = sqlx::execute(
        sqlx::query("DELETE FROM todos WHERE id = $1").bind(id)
    )
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    if result.rows_affected() == 0 {
        return Err(StatusCode::NOT_FOUND);
    }

    Ok(StatusCode::NO_CONTENT)
}
```

---

## 3. Wiring the Router

```rust
use axum::{
    routing::{get, post},
    Router,
};

pub fn create_router(pool: PgPool) -> Router {
    Router::new()
        .route("/todos", post(create_todo).get(list_todos))
        .route("/todos/:id", patch(update_todo).delete(delete_todo))
        .with_state(pool)
}
```

---

## Common Pitfalls

- **Unmapped SQL Errors:** Returning `500 Internal Server Error` for all database failures hides constraint violations (like duplicate keys or foreign key failures). Map `sqlx::Error::Database` explicitly to `400 Bad Request` or `409 Conflict`.
- **Missing Transactions for Multi-Step Writes:** If a CRUD endpoint modifies multiple tables, wrap statements in an SQLx transaction (`pool.begin().await?`) to prevent partial data corruption.

---

## Open-Source References

- [Axum GitHub Repository](https://github.com/tokio-rs/axum)
- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx)
- [Tokio Asynchronous Runtime](https://tokio.rs/)
