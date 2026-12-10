# Returning JSON, HTML, and Plain Text

> **In this page:** Learn how Axum handles different content types—returning strongly typed JSON via serde, raw HTML for server-rendered views, and plain text responses—while setting appropriate HTTP headers and status codes.

---

In web backend development, endpoints frequently need to return diverse content types depending on the client's request or route design. Axum embraces standard Rust types and tower-http services, making it straightforward and type-safe to return JSON, HTML, and plain text.

## 1. Returning JSON

JSON is the lingua franca of modern REST APIs. Axum natively supports returning any type that implements `serde::Serialize` by wrapping it in `axum::Json`.

```rust
use axum::{
    routing::get,
    Json, Router,
    http::StatusCode,
};
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize)]
struct User {
    id: u64,
    username: String,
    email: String,
}

async fn get_user() -> (StatusCode, Json<User>) {
    let user = User {
        id: 42,
        username: "ferris".into(),
        email: "ferris@rust-lang.org".into(),
    };

    // Return a custom status code along with the JSON payload
    (StatusCode::OK, Json(user))
}

pub fn router() -> Router {
    Router::new().route("/user", get(get_user))
}
```

When `Json(user)` is returned, Axum automatically serializes the struct into a JSON byte vector and sets the `Content-Type: application/json` header.

## 2. Returning Plain Text

For simple health checks, status messages, or debugging endpoints, returning plain text is efficient and lightweight. Strings and string slices implement Axum's `IntoResponse` trait directly.

```rust
use axum::{
    routing::get,
    Router,
    http::StatusCode,
};

async fn health_check() -> &'static str {
    "OK"
}

async fn custom_text() -> (StatusCode, String) {
    (StatusCode::ACCEPTED, "Task queued successfully.".to_string())
}

pub fn router() -> Router {
    Router::new()
        .route("/health", get(health_check))
        .route("/status", get(custom_text))
}
```

Axum automatically sets `Content-Type: text/plain; charset=utf-8` for `&str` and `String` responses.

## 3. Returning HTML

When building server-side rendered (SSR) applications or returning pre-rendered templates, you can wrap your HTML markup string in `axum::response::Html`.

```rust
use axum::{
    routing::get,
    response::Html,
    Router,
};

async fn index_page() -> Html<&'static str> {
    Html(r#"
        <!DOCTYPE html>
        <html lang="en">
            <head><title>Rust Axum App</title></head>
            <body>
                <h1>Welcome to Axum</h1>
                <p>Fast, safe, and modular web framework for Rust.</p>
            </body>
        </html>
    "#)
}

pub fn router() -> Router {
    Router::new().route("/", get(index_page))
}
```

This sets the `Content-Type: text/html; charset=utf-8` header so browsers correctly parse and render the markup.

## Common Pitfalls

1. **Incorrect Content-Type Headers:** Returning raw HTML strings without wrapping them in `Html<String>` results in `text/plain` headers, causing browsers to display raw source code rather than rendering the DOM.
2. **Serialization Errors:** If a `serde::Serialize` implementation fails or encounters invalid data types, Axum returns a `500 Internal Server Error`. Always ensure serialization models match your API contracts.

## Open-Source References

- [Tokio Axum Repository](https://github.com/tokio-rs/axum)
- [Axum Response Documentation](https://docs.rs/axum/latest/axum/response/index.html)
- [Serde Serialization Framework](https://github.com/serde-rs/serde)
