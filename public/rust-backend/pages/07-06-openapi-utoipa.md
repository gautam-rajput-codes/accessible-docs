# OpenAPI Documentation with utoipa & Swagger UI

> **In this page:** Learn how to automatically generate OpenAPI v3 specifications and serve interactive Swagger UI documentation in an Axum backend using the open-source `utoipa` ecosystem.

---

## Introduction to Code-First OpenAPI in Rust

Maintaining API documentation manually often leads to drift between your code and your spec. `utoipa` solves this by offering a code-first approach: you annotate your structs and handler functions using standard Rust attributes (`#[derive(ToSchema)]`, `#[utoipa::path]`), and `utoipa` generates the OpenAPI specification at compile time. Combined with `utoipa-swagger-ui`, you can seamlessly mount an interactive documentation explorer right into your Axum router.

---

## Adding Dependencies

Add `utoipa` with Axum support, `utoipa-swagger-ui`, `axum`, `tokio`, and `serde` to your `Cargo.toml`:

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
utoipa = { version = "4.2", features = ["axum_extras"] }
utoipa-swagger-ui = { version = "6.0", features = ["axum"] }
serde = { version = "1.0", features = ["derive"] }
```

---

## Defining Schemas and Handlers

Define your data model using `ToSchema` and document your endpoints using the `#[utoipa::path]` macro:

```rust
use axum::{routing::get, Json, Router};
use serde::{Deserialize, Serialize};
use utoipa::OpenApi;
use utoipa_swagger_ui::SwaggerUi;

#[derive(Serialize, Deserialize, utoipa::ToSchema, Clone)]
struct Todo {
    #[schema(example = 1)]
    id: i64,
    #[schema(example = "Build an API with Axum and utoipa")]
    title: String,
    #[schema(example = false)]
    completed: bool,
}

#[utoipa::path(
    get,
    path = "/api/todos",
    responses(
        (status = 200, description = "Successfully retrieved list of todos", body = [Todo])
    )
)]
async fn list_todos() -> Json<Vec<Todo>> {
    Json(vec![Todo {
        id: 1,
        title: "Build an API with Axum and utoipa".into(),
        completed: false,
    }])
}
```

---

## Aggregating and Mounting Swagger UI

Create your OpenAPI container struct using the `OpenApi` derive macro, then mount both the generated JSON spec endpoint and the Swagger UI route into your Axum application:

```rust
#[derive(OpenApi)]
#[openapi(
    paths(list_todos),
    components(schemas(Todo)),
    tags(
        (name = "todos", description = "Todo management API items")
    )
)]
struct ApiDoc;

#[tokio::main]
async fn main() {
    let app = Router::new()
        .merge(SwaggerUi::new("/swagger-ui").url("/api-docs/openapi.json", ApiDoc::openapi()))
        .route("/api/todos", get(list_todos));

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    println!("Server running at http://127.0.0.1:3000/swagger-ui");
    axum::serve(listener, app).await.unwrap();
}
```

---

## Common Pitfalls

1. **Forgetting Path Registration in `#[openapi(...)]`**: Declaring `#[utoipa::path]` on a handler is not enough; you must explicitly list the handler function inside `paths(...)` in the `#[derive(OpenApi)]` macro.
2. **Missing Schema Derives**: If a custom struct is used in request or response bodies without deriving `utoipa::ToSchema`, compilation will fail or the schema will be omitted from the generated spec.
3. **Mismatched Axum Versions**: Ensure your `utoipa` feature flags (e.g., `axum_extras`) match the exact major version of Axum (`0.7`) used in your project dependencies.

---

## Open-Source References

- [`utoipa` GitHub Repository](https://github.com/juhaku/utoipa) (MIT License)
- [`utoipa-swagger-ui` Crate Documentation](https://docs.rs/utoipa-swagger-ui)
- [`axum` Framework Repository](https://github.com/tokio-rs/axum) (MIT License)
