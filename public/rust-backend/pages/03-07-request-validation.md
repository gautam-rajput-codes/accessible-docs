# Request Validation & Error Formatting

> **In this page:** Learn how to validate incoming request payloads in Axum using the `validator` crate, implement custom extractors, and return structured, user-friendly JSON error responses instead of generic HTTP 500 or plain text errors.

---

## The Need for Request Validation

Deserializing JSON payloads using `axum::Json<T>` ensures that the incoming byte stream matches the structural types defined in `T`. However, structural matching does not guarantee semantic validity—such as ensuring an email address is properly formatted, a password meets complexity requirements, or an age falls within acceptable boundaries. 

By combining `serde` for deserialization with the `validator` crate, you can enforce robust constraints at the boundary of your application before business logic executes.

### Adding Dependencies

Add `axum`, `serde`, and `validator` to your `Cargo.toml`:

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
serde = { version = "1.0", features = ["derive"] }
validator = { version = "0.18", features = ["derive"] }
```

---

## Implementing Validated Extractors

To prevent repetitive validation boilerplate across handlers, you can implement a custom extractor wrapper (e.g., `ValidatedJson<T>`) that performs both JSON extraction and struct validation automatically.

```rust
use axum::{
    async_trait,
    extract::{FromRequest, Request},
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde::de::DeserializeOwned;
use serde::Deserialize;
use validator::Validate;

#[derive(Debug, Deserialize, Validate)]
pub struct CreateUser {
    #[validate(email(message = "Must be a valid email address"))]
    pub email: String,
    
    #[validate(length(min = 8, message = "Password must be at least 8 characters long"))]
    pub password: String,
}

pub struct ValidatedJson<T>(pub T);

#[async_trait]
impl<S, T> FromRequest<S> for ValidatedJson<T>
where
    T: DeserializeOwned + Validate,
    S: Send + Sync,
    Json<T>: FromRequest<S, Rejection = axum::extract::rejection::JsonRejection>,
{
    type Rejection = Response;

    async fn from_request(req: Request, state: &S) -> Result<Self, Self::Rejection> {
        let Json(value) = Json::<T>::from_request(req, state).await.map_err(|err| {
            (StatusCode::BAD_REQUEST, err.to_string()).into_response()
        })?;

        value.validate().map_err(|errors| {
            (StatusCode::UNPROCESSABLE_ENTITY, Json(errors)).into_response()
        })?;

        Ok(ValidatedJson(value))
    }
}
```

---

## Using the Extractor in Handlers

Once defined, use `ValidatedJson` directly in your Axum handler signatures:

```rust
async fn create_user_handler(
    ValidatedJson(payload): ValidatedJson<CreateUser>,
) -> impl IntoResponse {
    // payload is guaranteed to be valid here
    StatusCode::CREATED
}
```

---

## Common Pitfalls

- **Confusing Rejection Status Codes:** Use `400 Bad Request` for malformed JSON syntax and `422 Unprocessable Entity` for semantic validation failures.
- **Exposing Internal Details:** Avoid serializing raw validation error structures directly to clients if they reveal internal database column names or sensitive implementation details.

---

## Open-Source References

- [tokio-rs/axum](https://github.com/tokio-rs/axum) - Ergonomic and modular web framework for Rust built on Tower and Tokio
- [Keats/validator](https://github.com/Keats/validator) - Simple and powerful data validation library for Rust using derive macros
