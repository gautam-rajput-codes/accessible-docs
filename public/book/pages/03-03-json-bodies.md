# JSON Request Bodies with Json<T>

> **In this page:** Learn how to parse, validate, and serialize JSON request bodies in Axum using `axum::Json<T>` combined with Serde, ensuring type safety and robust error handling for your web backend.

---

## The Role of `Json<T>` in Axum

Modern web backends frequently ingest structured JSON payloads from clients such as single-page applications, mobile clients, and external webhooks. In Axum, the `axum::Json<T>` extractor streamlines this workflow by:
1. Automatically reading the incoming HTTP request body stream asynchronously.
2. Deserializing the JSON payload bytes into any native Rust type `T` that implements `serde::Deserialize`.
3. Returning an automatic `400 Bad Request` HTTP response if the JSON is malformed, missing required fields, or fails type coercion.

---

## Defining DTOs with Serde

To deserialize incoming JSON requests safely, define Data Transfer Object (DTO) structs deriving `serde::Deserialize` and `serde::Serialize`.

```rust
use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize, Serialize)]
pub struct CreateUserDto {
    pub username: String,
    pub email: String,
    pub age: Option<u8>,
}
```

---

## Handling JSON in Route Handlers

To extract the JSON body, include `Json<CreateUserDto>` as a parameter in your handler function signature. Axum's extractor system automatically executes the parsing and validation before your handler execution begins.

```rust
use axum::{
    extract::Json,
    http::StatusCode,
    routing::post,
    Router,
};
use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize, Serialize)]
pub struct CreateUserDto {
    pub username: String,
    pub email: String,
}

#[derive(Debug, Serialize)]
pub struct UserResponse {
    pub id: u64,
    pub username: String,
    pub email: String,
}

async fn create_user(
    Json(payload): Json<CreateUserDto>,
) -> (StatusCode, Json<UserResponse>) {
    // Process business logic or persist via SQLx / Diesel
    let created = UserResponse {
        id: 42,
        username: payload.username,
        email: payload.email,
    };

    (StatusCode::CREATED, Json(created))
}

pub fn app_router() -> Router {
    Router::new().route("/users", post(create_user))
}
```

---

## Returning JSON Responses

Notice that `Json<T>` also implements Axum's `IntoResponse` trait. Returning `Json(response_struct)` automatically sets the `Content-Type: application/json` header and serializes your Rust struct directly into UTF-8 JSON bytes.

---

## Common Pitfalls

1. **Missing `Content-Type` Header**: Clients must include `Content-Type: application/json`. If omitted, Axum rejects the request with `415 Unsupported Media Type` or `400 Bad Request`.
2. **Unbounded Request Sizes**: Without limits, malicious clients could send massive payloads consuming server RAM. Use `axum::extract::DefaultBodyLimit` middleware to cap maximum body sizes.
3. **Strict Deserialization**: Serde rejects unknown fields or type mismatches by default. Use `#[serde(default)]` or custom deserializers when flexible schema handling is required.

---

## Open-Source References

- [Axum Official Repository (tokio-rs/axum)](https://github.com/tokio-rs/axum)
- [Axum Extract Documentation](https://docs.rs/axum/latest/axum/extract/index.html)
- [Serde Serialization Framework (serde-rs/serde)](https://github.com/serde-rs/serde)
- [Tokio Asynchronous Runtime (tokio-rs/tokio)](https://github.com/tokio-rs/tokio)
