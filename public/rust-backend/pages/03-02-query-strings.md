# Query Strings with Query<T> and serde

> **In this page:** Learn how to parse URL query strings safely and idiomatically in Axum using `Query<T>` combined with `serde::Deserialize`, handle optional parameters, and manage validation errors.

---

## Introduction to Query Parameter Extraction

In modern web backends, GET requests frequently transmit filters, pagination offsets, and search queries via the URL query string (e.g., `/search?query=rust&page=2&sort=desc`). Axum provides the `Query<T>` extractor to automatically parse and deserialize these URL-encoded key-value pairs into strongly-typed Rust structs using [serde](https://github.com/serde-rs/serde).

By leveraging `Query<T>`, your handler functions stay clean and decoupled from raw string parsing logic, relying instead on compile-time type safety.

---

## Cargo Configuration

To use Axum's query extraction and Serde deserialization, ensure your `Cargo.toml` includes the appropriate open-source crates:

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
serde = { version = "1.0", features = ["derive"] }
```

---

## Practical Implementation

Here is a complete, idiomatic example demonstrating how to define a query parameter struct with `Deserialize`, handle optional fields, and use `Query<T>` in an Axum handler:

```rust
use axum::{
    extract::Query,
    routing::get,
    Router,
};
use serde::Deserialize;

#[derive(Deserialize, Debug)]
struct PaginationParams {
    page: Option<usize>,
    per_page: Option<usize>,
    search: Option<String>,
}

async fn search_handler(Query(params): Query<PaginationParams>) -> String {
    let page = params.page.unwrap_or(1);
    let per_page = params.per_page.unwrap_or(20);
    let search_query = params.search.unwrap_or_else(|| "all".to_string());

    format!(
        "Searching for '{}' (Page: {}, Per Page: {})",
        search_query, page, per_page
    )
}

#[tokio::main]
async fn main() {
    let app = Router::new().route("/items", get(search_handler));

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000")
        .await
        .unwrap();
    
    println!("Server running on http://127.0.0.1:3000");
    axum::serve(listener, app).await.unwrap();
}
```

---

## How It Works

1. **The `Deserialize` Trait**: Serde generates code that maps incoming string representations (e.g., `page=2`) to Rust types (e.g., `usize`).
2. **`Option<T>` for Optional Parameters**: Wrapping fields in `Option<T>` allows parameters to be omitted entirely from the query string without triggering a deserialization failure.
3. **Automatic Rejections**: If a parameter fails type conversion (e.g., passing `page=abc` where `usize` is expected), Axum automatically catches the error and returns a clean `400 Bad Request` response via `QueryRejection`.

---

## Common Pitfalls

- **Forgetting `#[derive(Deserialize)]`**: Without this, Serde cannot build the deserialization logic, resulting in a compile-time trait bound error.
- **Strict Type Matching**: Query strings are inherently text; Serde attempts strict parsing. If you expect flexible number parsing from malformed strings, custom deserializers or string types may be needed before manual parsing.
- **Duplicate Parameters**: By default, standard `Deserialize` structs take the last or first occurrence depending on the deserializer implementation, but handling multi-value query arrays requires specialized types like `Vec<String>`.

---

## Open-Source References

- [tokio-rs/axum GitHub Repository](https://github.com/tokio-rs/axum)
- [Axum Extractor Documentation](https://docs.rs/axum/latest/axum/extract/index.html)
- [serde-rs/serde GitHub Repository](https://github.com/serde-rs/serde)
