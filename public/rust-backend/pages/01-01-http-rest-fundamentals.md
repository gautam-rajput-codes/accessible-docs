# HTTP Fundamentals & REST Architecture

> **In this page:** Understand core HTTP semantics, RESTful resource design principles, content negotiation, headers, and how high-performance Rust web frameworks like `axum` and `hyper` map HTTP requests and responses safely.

---

## 1. Core HTTP Semantics & Statelessness

Hypertext Transfer Protocol (HTTP) is the foundational application-layer protocol powering modern distributed web architectures. In Rust backend engineering, mastering HTTP involves understanding protocol versioning (HTTP/1.1, HTTP/2, HTTP/3), stateless message exchanges, request methods (`GET`, `POST`, `PUT`, `DELETE`, `PATCH`), and standardized status code categories.

Every HTTP transaction consists of a client request and a server response containing headers, metadata, and optional bodies. Because HTTP is stateless by design, each request must carry all authentication tokens, session identifiers, and parameters required for processing.

```rust
// Example using axum to define HTTP request methods, typed JSON payloads, and status codes
use axum::{
    routing::{get, post},
    http::StatusCode,
    Json, Router,
};
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Debug)]
pub struct Article {
    pub id: u64,
    pub title: String,
    pub content: String,
}

async fn create_article(
    Json(payload): Json<Article>,
) -> (StatusCode, Json<Article>) {
    // Return 201 Created with the serialized resource representation
    (StatusCode::CREATED, Json(payload))
}

pub fn app() -> Router {
    Router::new()
        .route("/api/v1/articles", post(create_article))
}
```

---

## 2. RESTful Resource Architecture

REpresentational State Transfer (REST) is an architectural style created by Roy Fielding that emphasizes scalability, uniform interfaces, and decoupling. Key tenets of RESTful services include:

1. **Resource Identification**: Resources are identified by clear, hierarchical URIs (e.g., `/api/v1/articles/42`).
2. **Uniform Interface**: Standardized HTTP verbs determine operations on resources without custom RPC method names.
3. **Stateless Communication**: No client state or session context is stored on the server between requests.
4. **HATEOAS (Hypermedia As The Engine Of Application State)**: Responses include links to related actions or resource states when applicable.

### Standard RESTful URI Mapping

| Operation | HTTP Method | URI Pattern | Success Status | Description |
| :--- | :--- | :--- | :--- | :--- |
| List | `GET` | `/api/v1/articles` | `200 OK` | Retrieve collection of resources |
| Create | `POST` | `/api/v1/articles` | `201 Created` | Insert a new resource |
| Retrieve | `GET` | `/api/v1/articles/{id}` | `200 OK` | Fetch single resource by ID |
| Replace | `PUT` | `/api/v1/articles/{id}` | `200 OK` | Overwrite existing resource |
| Update | `PATCH` | `/api/v1/articles/{id}` | `200 OK` | Partially update resource |
| Delete | `DELETE` | `/api/v1/articles/{id}` | `204 No Content` | Remove resource |

---

## 3. Type-Safe Request Extraction in Axum

Modern Rust web frameworks like `axum` utilize powerful type-safe extractors built on top of the `tower` and `hyper` ecosystems. Extractors parse query parameters, path variables, request headers, and JSON bodies safely at compile time, eliminating manual parsing boilerplate.

```rust
use axum::{
    extract::{Path, Query},
    http::HeaderMap,
};
use serde::Deserialize;

#[derive(Deserialize, Debug)]
pub struct PaginationParams {
    pub page: Option<u64>,
    pub limit: Option<u64>,
}

async fn list_articles(
    Query(params): Query<PaginationParams>,
    headers: HeaderMap,
) -> String {
    let user_agent = headers
        .get("user-agent")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("unknown");

    let page = params.page.unwrap_or(1);
    let limit = params.limit.unwrap_or(20);

    format!("Fetching page {} (limit {}) for User-Agent: {}", page, limit, user_agent)
}
```

---

## 4. Content Negotiation and Headers

HTTP content negotiation allows clients and servers to agree on representation formats (such as `application/json`, `application/msgpack`, or `text/html`) using headers like `Accept`, `Content-Type`, and `Accept-Encoding`. Axum's `Json` extractor and response helpers automatically handle `Content-Type: application/json` serialization and deserialization.

```rust
use axum::response::IntoResponse;
use axum::http::HeaderMap;

async fn custom_headers_example() -> impl IntoResponse {
    let mut headers = HeaderMap::new();
    headers.insert("x-ratelimit-limit", "100".parse().unwrap());
    headers.insert("x-ratelimit-remaining", "99".parse().unwrap());
    
    (headers, "Rate limit headers attached successfully")
}
```

---

## Common Pitfalls

- **Confusing Status Codes**: Returning `200 OK` with an error payload in the JSON body instead of semantic client/server error codes (`400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `500 Internal Server Error`).
- **Deeply Nested URIs**: Designing overly complex hierarchies such as `/users/{user_id}/teams/{team_id}/projects/{project_id}/tasks/{task_id}`. Flat resource routing or query filtering is often much cleaner and maintainable.
- **Blocking the Async Runtime**: Performing heavy blocking disk I/O or CPU-intensive JSON parsing inside asynchronous request handlers without offloading via `tokio::task::spawn_blocking`.

---

## Open-Source References

- [tokio-rs/axum](https://github.com/tokio-rs/axum): Ergonomic and modular web framework built with Tokio and Tower.
- [tokio-rs/tokio](https://github.com/tokio-rs/tokio): Asynchronous runtime for the Rust programming language.
- [hyperium/hyper](https://github.com/hyperium/hyper): Fast and correct low-level HTTP implementation in Rust.
- [tower-rs/tower](https://github.com/tokio-rs/tower): Modular and reusable component library for asynchronous networking.
