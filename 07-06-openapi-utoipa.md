# OpenAPI Documentation with utoipa & Swagger UI

> **In this page:** Learn how to automatically generate OpenAPI (Swagger) specifications and integrate interactive Swagger UI into an Axum backend using the `utoipa` and `utoipa-swagger-ui` open-source crates.

---

API documentation is critical for backend maintainability and client integration. Writing OpenAPI specs by hand is error-prone and drifts from code over time. The [utoipa](https://github.com/juhaku/utoipa) crate solves this by providing compile-time code-first OpenAPI generation for Rust web frameworks.

## 1. Cargo Dependencies

Add `utoipa` with axum/actix integrations and `utoipa-swagger-ui` for serving the interactive UI:

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
serde = { version = "1.0", features = ["derive"] }
utoipa = { version = "4.2", features = ["axum_extras", "chrono"] }
utoipa-swagger-ui = { version = "7.1", features = ["axum"] }
chrono = { version = "0.4", features = ["serde"] }
```

## 2. Annotating Models and Handlers

With `utoipa`, you derive `ToSchema` on request/response structs and document endpoints using `#[utoipa::path]` macros directly above your handler functions:

```rust
use serde::{Deserialize, Serialize};
use utoipa::{IntoParams, ToSchema};

#[derive(Serialize, Deserialize, ToSchema, Clone)]
pub struct Todo {
    /// Unique identifier for the todo item
    #[schema(example = 1)]
    pub id: i64,
    /// Title description of the task
    #[schema(example = "Buy groceries")]
    pub title: String,
    /// Completion status
    #[schema(example = false)]
    pub completed: bool,
}

#[derive(Deserialize, IntoParams)]
pub struct TodoQuery {
    /// Limit number of returned items
    #[param(example = 10)]
    pub limit: Option<usize>,
}
```

## 3. Documenting Handlers with `#[utoipa::path]`

Document your route handlers with path parameters, responses, and request bodies:

```rust
use axum::{extract::{Query, State}, http::StatusCode, Json};

/// Get list of todos
///
/// Retrieve all todo items optionally filtered by limit.
#[utoipa::path(
    get,
    path = "/api/todos",
    params(TodoQuery),
    responses(
        (status = 200, description = "List of todos successfully retrieved", body = [Todo]),
        (status = 500, description = "Internal server error")
    ),
    tag = "todos"
)]
pub async fn list_todos(
    Query(query): Query<TodoQuery>,
) -> Json<Vec<Todo>> {
    // Return dummy data for illustration
    Json(vec![Todo {
        id: 1,
        title: "Learn Rust & Axum".into(),
        completed: false,
    }])
}
```

## 4. Defining the OpenAPI Spec and Mounting Swagger UI

Aggregate all paths and schemas into an OpenAPI struct using `#[derive(OpenApi)]`, then mount it onto your Axum router alongside the Swagger UI service:

```rust
use utoipa::OpenApi;
use utoipa_swagger_ui::SwaggerUi;
use axum::Router;

#[derive(OpenApi)]
#[openapi(
    paths(
        list_todos,
    ),
    components(
        schemas(Todo, TodoQuery)
    ),
    tags(
        (name = "todos", description = "Todo management endpoints")
    ),
    servers(
        (url = "http://localhost:3000", description = "Local development server")
    )
)]
pub struct ApiDoc;

pub fn create_router() -> Router {
    Router::new()
        .merge(SwaggerUi::new("/swagger-ui").url("/api-docs/openapi.json", ApiDoc::openapi()))
        .route("/api/todos", axum::routing::get(list_todos))
}
```

## Common Pitfalls

- **Forgetting Components**: If you use a custom struct in `paths()` but forget to register it under `components(schemas(...))`, generated OpenAPI clients or Swagger UI will throw rendering errors or missing schema warnings.
- **Axum Extractor Mismatches**: Ensure `#[utoipa::path]` parameters align precisely with Axum extractors like `Query`, `Path`, or `Json`.
- **Feature Flags**: Mismatched feature flags in `utoipa` (such as omitting `"axum_extras"` or `"chrono"`) can cause trait bound failures when serializing types like `DateTime`.

## Open-Source References

- [juhaku/utoipa GitHub Repository](https://github.com/juhaku/utoipa) — Compile time OpenAPI generation for Rust
- [Axum Web Framework](https://github.com/tokio-rs/axum) — Ergonomic and modular web framework for Rust
- [Swagger UI Official Documentation](https://swagger.io/tools/swagger-ui/) — API visualization tool
