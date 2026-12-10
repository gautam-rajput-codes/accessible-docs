# Path Parameters with Path<T>

> **In this page:** Learn how to extract dynamic segments from URLs in Axum using the `Path<T>` extractor, parse both single and multiple parameters into strongly typed Rust structs or tuples, and handle extraction errors robustly.

---

## Introduction to `Path<T>`

In modern web applications, URLs frequently contain dynamic segments—such as a user ID, a resource slug, or an organization name. Axum provides the `Path<T>` extractor to pull these segments out of the request URI and deserialize them directly into Rust types (such as primitive numbers, `String`, or custom structs).

Because `Path<T>` implements Axum's `FromRequestParts` trait, it can be added as a handler function parameter. Axum automatically matches route placeholders (like `:id`) with the extracted type fields or tuple elements.

---

## Single Path Parameters (Tuples and Primitives)

For simple routes with a single dynamic parameter, you can extract the value directly as a primitive type or a single-element tuple.

```rust
use axum::{
    routing::get,
    extract::Path,
    Router,
};

async fn get_user_by_id(Path(id): Path<u64>) -> String {
    format!("Fetching user profile for ID: {}", id)
}

#[tokio::main]
async fn main() {
    let app = Router::new().route("/users/:id", get(get_user_by_id));

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
```

---

## Multiple Path Parameters & Structs

When a route contains multiple dynamic segments, extracting them as a large tuple can become unwieldy and error-prone. Instead, you can define a custom struct deriving `serde::Deserialize`.

```rust
use axum::{
    routing::get,
    extract::Path,
    Router,
};
use serde::Deserialize;

#[derive(Deserialize)]
struct ProjectParams {
    org_id: String,
    project_id: u32,
}

async fn get_project_details(Path(params): Path<ProjectParams>) -> String {
    format!(
        "Organization: {}, Project ID: {}",
        params.org_id, params.project_id
    )
}

#[tokio::main]
async fn main() {
    let app = Router::new()
        .route("/orgs/:org_id/projects/:project_id", get(get_project_details));

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
```

---

## Common Pitfalls

1. **Field Name Mismatches:** When using a struct with `Path<T>`, the struct field names **must** match the route segment names defined in the router (e.g., `:project_id` maps to struct field `project_id`). If they do not match, deserialization will fail with a `400 Bad Request`.
2. **Extractor Order in Handlers:** `Path<T>` consumes parts of the request. If you use multiple extractors that consume request parts (like `Query` or custom extensions), ensure your parameter ordering follows Axum's guidelines.
3. **Type Parsing Failures:** If a user passes `/users/not-a-number` to a handler expecting `Path<u64>`, Axum catches the parsing error and returns an automatic rejection response rather than panicking.

---

## Open-Source References

* [Axum Repository & Documentation](https://github.com/tokio-rs/axum) (MIT License)
* [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio) (MIT License)
* [Serde Serialization Framework](https://github.com/serde-rs/serde) (MIT / Apache-2.0 License)
