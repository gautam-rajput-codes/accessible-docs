# Request Validation & Error Formatting

> **In this page:** Learn how to validate incoming requests in Axum using `validator` and custom extractors, structure robust error types, and translate domain failures into standard HTTP error responses.

---

When building robust backends with **Axum**, accepting raw payloads (`Json<T>`) is only the first step. Production systems must validate that incoming data meets business invariants (e.g., non-empty emails, valid age ranges) and returns clear, machine-readable error responses when validation fails.

---

## 1. Declarative Validation with `validator`

The open-source `validator` crate (MIT licensed) provides derive macros to validate struct fields declaratively.

### Adding Dependencies
```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
serde = { version = "1.0", features = ["derive"] }
validator = { version = "0.18", features = ["derive"] }
```

### Defining a Validated Payload
```rust
use serde::Deserialize;
use validator::Validate;

#[derive(Debug, Deserialize, Validate)]
pub struct CreateUserRequest {
    #[validate(length(min = 2, max = 50, message = "Name must be between 2 and 50 characters"))]
    pub name: String,

    #[validate(email(message = "Invalid email address format"))]
    pub email: String,

    #[validate(range(min = 18, max = 120, message = "User must be between 18 and 120 years old"))]
    pub age: u8,
}
```

---

## 2. Implementing a Custom Validated Json Extractor

Axum does not validate structs automatically upon deserialization. We can implement a custom extractor wrapper (or middleware pattern) that runs validation after JSON parsing using `validator::Validate`.

```rust
use axum::{
    async_trait,
    body::HttpBody,
    extract::{FromRequest, Request},
    BoxError, Json,
};
import serde::de::DeserializeOwned;

pub struct ValidatedJson<T>(pub T);

#[async_trait]
impl<S, T> FromRequest<S> for ValidatedJson<T>
where
    T: DeserializeOwned + Validate,
    S: Send + Sync,
{
    type Rejection = AppError;

    async fn from_request(req: Request, state: &S) -> Result<Self, Self::Rejection> {
        // Reuse Axum's built-in Json extractor
        let Json(value) = Json::<T>::from_request(req, state).await?;
        
        // Run validation rules
        value.validate()?;
        
        Ok(ValidatedJson(value))
    }
}
```

---

## 3. Centralized Error Formatting (`AppError`)

To convert validation errors (`validator::ValidationErrors`) and other domain errors into clean HTTP responses, implement Axum's `IntoResponse` trait on a unified application error enum.

```rust
use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;

#[derive(Debug)]
pub enum AppError {
    ValidationError(validator::ValidationErrors),
    InternalServerError(String),
}

// Convert validator errors into AppError automatically
impl From<validator::ValidationErrors> for AppError {
    fn from(err: validator::ValidationErrors) -> Self {
        AppError::ValidationError(err)
    }
}

// Handle standard Axum JSON extraction rejections
impl From<axum::extract::rejection::JsonRejection> for AppError {
    fn from(err: axum::extract::rejection::JsonRejection) -> Self {
        AppError::InternalServerError(err.to_string())
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, body) = match self {
            AppError::ValidationError(errors) => (
                StatusCode::UNPROCESSABLE_ENTITY,
                json!({
                    "error": "Validation Failed",
                    "details": errors
                }),
            ),
            AppError::InternalServerError(msg) => (
                StatusCode::INTERNAL_SERVER_ERROR,
                json!({
                    "error": msg
                }),
            ),
        };

        (status, Json(body)).into_response()
    }
}
```

---

## 4. Putting It Together in a Handler

```rust
use axum::{routing::post, Router};

async fn create_user(
    ValidatedJson(payload): ValidatedJson<CreateUserRequest>,
) -> impl IntoResponse {
    // Payload is guaranteed valid here
    StatusCode::CREATED
}

pub fn app() -> Router {
    Router::new().route("/users", post(create_user))
}
```

---

## 5. Common Pitfalls

1. **Forgetting to Validate Nested Structs:** If your payload contains nested objects, remember to annotate them with `#[validate(nested)]` so their validation rules execute.
2. **Exposing Internal Stack Traces:** Avoid returning raw database errors or unformatted panic messages to API clients. Always map errors to user-friendly messages at the boundary.
3. **Ignoring UTF-8 String Lengths:** The `validator` crate measures string lengths in characters (`chars`), but mismatched byte slicing can panic if not handled correctly. Stick to `validator`'s built-in length checks.

---

## ## Open-Source References

- [Tokio Axum Repository](https://github.com/tokio-rs/axum) (MIT License)
- [Validator Crate Repository](https://github.com/Keats/validator) (MIT License)
- [Serde Serialization Framework](https://github.com/serde-rs/serde) (MIT / Apache-2.0 License)
