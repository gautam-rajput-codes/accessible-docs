# Building a Complete CRUD REST API with Axum + SQLx

> **In this page:** Learn how to connect an Axum 0.7 web service with SQLx and PostgreSQL to build a robust, fully asynchronous CRUD (Create, Read, Update, Delete) REST API with clean error handling and connection pooling.

---

## 1. Project Dependencies (`Cargo.toml`)

To wire up Axum, SQLx with PostgreSQL, serde, and tokio, configure your `Cargo.toml`:

```toml
[package]
name = "axum-sqlx-crud"
version = "0.1.0"
edition = "2021"

[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "macros", "chrono"] }
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
chrono = { version = "0.4", features = ["serde"] }
```

## 2. Database Schema (`schema.sql`)

Create a simple `todos` table in PostgreSQL:

```sql
CREATE TABLE IF NOT EXISTS todos (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

## 3. Application State and Handlers

We share a `sqlx::PgPool` across our Axum application handlers using state extractors.

```rust
use axum::{
    extract::{Path, State},
    http::StatusCode,
    routing::get,
    Json, Router,
};
use serde::{Deserialize, Serialize};
use sqlx::PgPool;

#[derive(Serialize, Deserialize, sqlx::FromRow)]
struct Todo {
    id: i32,
    title: String,
    completed: bool,
    created_at: chrono::DateTime<chrono::Utc>,
}

#[derive(Deserialize)]
struct CreateTodo {
    title: String,
}

#[derive(Deserialize)]
struct UpdateTodo {
    title: Option<String>,
    completed: Option<bool>,
}

type DbState = State<PgPool>;

async fn create_todo(
    State(pool): DbState,
    Json(payload): Json<CreateTodo>,
) -> Result<(StatusCode, Json<Todo>), StatusCode> {
    let todo = sqlx::query_as::<_, Todo>(
        "INSERT INTO todos (title) VALUES ($1) RETURNING id, title, completed, created_at",
    )
    .bind(payload.title)
    .fetch_one(&pool)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    Ok((StatusCode::CREATED, Json(todo)))
}

async fn get_todos(State(pool): DbState) -> Result<Json<Vec<Todo>>, StatusCode> {
    let todos = sqlx::query_as::<_, Todo>("SELECT id, title, completed, created_at FROM todos")
        .fetch_all(&pool)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    Ok(Json(todos))
}

async fn update_todo(
    Path(id): Path<i32>,
    State(pool): DbState,
    Json(payload): Json<UpdateTodo>,
) -> Result<Json<Todo>, StatusCode> {
    let todo = sqlx::query_as::<_, Todo>(
        "UPDATE todos SET title = COALESCE($1, title), completed = COALESCE($2, completed) WHERE id = $3 RETURNING id, title, completed, created_at",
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

async fn delete_todo(
    Path(id): Path<i32>,
    State(pool): DbState,
) -> Result<StatusCode, StatusCode> {
    let result = sqlx::query("DELETE FROM todos WHERE id = $1")
        .bind(id)
        .execute(&pool)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    if result.rows_affected() == 0 {
        return Err(StatusCode::NOT_FOUND);
    }

    Ok(StatusCode::NO_CONTENT)
}
```

## 4. Main Application Entry Point

```rust
#[tokio::main]
async fn main() {
    let database_url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://postgres:postgres@localhost/todos_db".to_string());

    let pool = PgPool::connect(&database_url)
        .await
        .expect("Failed to connect to Postgres");

    let app = Router::new()
        .route("/todos", get(get_todos).post(create_todo))
        .route("/todos/:id", axum::routing::patch(update_todo).delete(delete_todo))
        .with_state(pool);

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    println!("Server running on http://127.0.0.1:3000");
    axum::serve(listener, app).await.unwrap();
}
```

## Common Pitfalls

- **Connection Pool Exhaustion:** Opening a new database connection per request instead of sharing a single `PgPool` via Axum `State` will quickly exhaust database connections under load.
- **Unchecked SQL Error Mapping:** Returning raw `sqlx::Error` directly to clients can leak sensitive database schemas and error details. Always map errors to clean HTTP status codes.

## Open-Source References

- [Tokio Axum Repository](https://github.com/tokio-rs/axum) (MIT License)
- [Launchbadge SQLx Repository](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0 License)
