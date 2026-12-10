# Custom Extractors with FromRequestParts & FromRequest

> **In this page:** Learn how to implement custom Axum extractors using `FromRequestParts` and `FromRequest` to parse headers, authenticate requests, and validate request bodies efficiently.

## Introduction to Axum Extractors

In Axum, handlers are regular asynchronous Rust functions that accept arguments implementing the `FromRequest` or `FromRequestParts` traits. While Axum provides built-in extractors like `Json`, `Path`, `Query`, and `HeaderMap`, real-world applications frequently require domain-specific extraction logic—such as extracting authenticated user sessions from authorization headers, parsing API keys, or validating custom headers.

The `FromRequestParts` trait is designed for lightweight inspection of request headers, method, URI, and extensions *without* consuming the request body. In contrast, `FromRequest` takes ownership of the entire `Request`, allowing you to consume and deserialize request bodies.

---

## Implementing `FromRequestParts` for Authentication

When extracting metadata like a Bearer token or tenant ID from headers, `FromRequestParts` is ideal because it leaves the request body intact for downstream JSON or form extractors.

```rust
use axum::{
    async_trait,
    extract::FromRequestParts,
    http::{header::AUTHORIZATION, request::Parts, StatusCode},
};

pub struct Claims {
    pub user_id: u64,
    pub role: String,
}

#[async_trait]
impl<S> FromRequestParts<S> for Claims
where
    S: Send + Sync,
{
    type Rejection = (StatusCode, &'static str);

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        let auth_header = parts
            .headers
            .get(AUTHORIZATION)
            .and_then(|value| value.to_str().ok())
            .ok_or((StatusCode::UNAUTHORIZED, "Missing authorization header"))?;

        if !auth_header.starts_with("Bearer ") {
            return Err((StatusCode::UNAUTHORIZED, "Invalid token format"));
        }

        let token = &auth_header[7..];
        // In production, validate JWT or database session here
        if token == "secret-token-123" {
            Ok(Claims { user_id: 42, role: "admin".into() })
        } else {
            Err((StatusCode::UNAUTHORIZED, "Invalid or expired token"))
        }
    }
}
```

---

## Implementing `FromRequest` for Body Parsing & Validation

When your custom extractor needs to inspect or consume the request body (e.g., custom JSON wrappers or streaming payload validators), implement `FromRequest`.

```rust
use axum::{
    async_trait,
    extract::{FromRequest, Request},
    body::Bytes,
    http::StatusCode,
};
use serde::Deserialize;

#[derive(Deserialize)]
pub struct VerifiedPayload {
    pub event_id: String,
    pub data: String,
}

#[async_trait]
impl<S> FromRequest<S> for VerifiedPayload
where
    S: Send + Sync,
{
    type Rejection = (StatusCode, String);

    async fn from_request(req: Request, state: &S) -> Result<Self, Self::Rejection> {
        // Consume the request body using Bytes extractor
        let bytes = Bytes::from_request(req, state)
            .await
            .map_err(|err| (StatusCode::BAD_REQUEST, format!("Failed to read body: {err}")))?;

        let payload: VerifiedPayload = serde_json::from_slice(&bytes)
            .map_err(|err| (StatusCode::UNPROCESSABLE_ENTITY, format!("Invalid JSON: {err}")))?;

        if payload.event_id.is_empty() {
            return Err((StatusCode::BAD_REQUEST, "Event ID cannot be empty".into()));
        }

        Ok(payload)
    }
}
```

---

## Common Pitfalls

1. **Consuming the Body Prematurely:** Implementing `FromRequest` consumes the body. If a handler attempts to use multiple body-consuming extractors (like `Json` and `Bytes`), Axum returns a rejection because the body stream can only be read once. Use `FromRequestParts` for header checks to avoid body consumption.
2. **State Mismatch:** Generic state parameter `S` must match your application router state. If your extractor requires shared connection pools (e.g., SQLx `Pool<Sqlite>`), configure state bounds correctly in the `where` clause: `S: AsRef<SqlitePool> + Send + Sync`.
3. **Complex Rejection Types:** Returning tuple rejections `(StatusCode, String)` is convenient for prototyping, but production applications should define a custom enum implementing `IntoResponse` for structured JSON error payloads.

---

## Open-Source References

- [Tokio Axum Repository](https://github.com/tokio-rs/axum) (MIT License) - Official web framework for Rust focusing on ergonomics and modularity.
- [Axum Extractor Documentation](https://docs.rs/axum/latest/axum/extract/index.html) - API reference for `FromRequest` and `FromRequestParts`.
- [Tower Service Trait](https://github.com/tower-rs/tower) (MIT License) - Modular and reusable components for robust networking clients and servers.
