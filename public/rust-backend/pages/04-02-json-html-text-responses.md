# Returning JSON, HTML, and Plain Text

> **In this page:** Learn how to return structured JSON, dynamic HTML, and plain text responses in Axum handlers using idiomatic Rust types and extractors.

---

## Overview of Axum Responses

In Axum (part of the Tokio ecosystem), any type that implements the `IntoResponse` trait can be returned from a handler function. This flexible design allows handlers to return primitive strings, tuples with status codes and headers, or complex serialized data structures seamlessly.

---

## 1. Returning Plain Text

For simple status messages, plain text strings, or debugging output, Axum handlers can return standard Rust string types (`&str` or `String`). Axum automatically sets the `Content-Type` header to `text/plain; charset=utf-8`.

```rust
use axum::{routing::get, Router};

pub fn app() -> Router {
    Router::new().route("/health", get(health_check))
}

async fn health_check() -> &'static str {
    "Service is healthy and running!"
}
```

---

## 2. Returning JSON (REST APIs)

When building APIs, JSON is the standard interchange format. By leveraging `serde` for serialization alongside `axum::Json`, Rust structs are automatically converted into valid JSON responses with the appropriate `application/json` header.

```rust
use axum::{routing::get, Json, Router};
use serde::Serialize;

#[derive(Serialize)]
struct User {
    id: u64,
    username: String,
    active: bool,
}

pub fn app() -> Router {
    Router::new().route("/api/user", get(get_user))
}

async fn get_user() -> Json<User> {
    let user = User {
        id: 42,
        username: "rustacean".to_string(),
        active: true,
    };
    Json(user)
}
```

---

## 3. Returning HTML Markup

To render server-side web pages or fragments, use `axum::response::Html`. This wrapper sets the `Content-Type` header to `text/html; charset=utf-8` so browsers render the markup correctly instead of displaying raw text.

```rust
use axum::{response::Html, routing::get, Router};

pub fn app() -> Router {
    Router::new().route("/", get(index_page))
}

async fn index_page() -> Html<&'static str> {
    Html(r#"
        <!DOCTYPE html>
        <html lang="en">
            <head><title>Rust Server</title></head>
            <body>
                <h1>Welcome to Axum</h1>
                <p>Rendering HTML natively in Rust.</p>
            </body>
        </html>
    "#)
}
```

---

## Common Pitfalls

- **Forgetting `#[derive(Serialize)]`**: Attempting to return a custom struct wrapped in `axum::Json` without deriving `Serialize` will result in compile-time errors from `serde`.
- **Raw Strings for HTML**: Returning raw `&str` or `String` for HTML causes browsers to render tags as literal text because the default content-type remains text/plain. Always wrap HTML in `axum::response::Html`.
- **Header Overwriting**: Setting custom headers manually after returning an extractor can conflict if not properly combined using tuples `(StatusCode, HeaderMap, Body)`.

---

## Open-Source References

- [tokio-rs/axum GitHub Repository](https://github.com/tokio-rs/axum)
- [Axum Response Documentation](https://docs.rs/axum/latest/axum/response/index.html)
- [serde-rs/serde GitHub Repository](https://github.com/serde-rs/serde)
