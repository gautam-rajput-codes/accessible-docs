# JSON Request Bodies with Json<T>

> **In this page:** Learn how Axum's `Json<T>` extractor deserializes incoming JSON payloads into strongly typed Rust structs using `serde`, handle validation errors gracefully, and respond to common deserialization failures.

In web applications, clients frequently send structured data via HTTP POST, PUT, or PATCH requests encoded as JSON. Axum simplifies this workflow through the `Json<T>` extractor, which automatically reads the request body, deserializes the JSON bytes into any type `T` implementing `serde::Deserialize`, and handles content-type validation (`application/json`).

## The Basic Usage of `Json<T>`

To accept JSON input in an Axum handler, wrap your custom data transfer object (DTO) in `Json<T>` as a function parameter. Axum inspects the request headers, ensures the content type is correct, consumes the request body stream, and passes the populated struct directly to your handler.

```rust
use axum::{
    routing::post,
    Json, Router,
    http::StatusCode,
};
use serde::{Deserialize, Serialize};

#[derive(Deserialize, Serialize, Debug)]
struct CreateUser {
    username: String,
    email: String,
    age: Option<u8>,
}

async fn create_user(
    Json(payload): Json<CreateUser>,
) -> (StatusCode, Json<CreateUser>) {
    // payload is fully deserialized and typed
    println!("Received user: {:?}", payload);
    
    // Echo back or return created status with serialized JSON
    (StatusCode::CREATED, Json(payload))
}

fn app() -> Router {
    Router::new().route("/users", post(create_user))
}
```

## How Deserialization Works Under the Hood

Underneath `Json<T>`, Axum leverages `serde_json` to parse bytes from hyper's incoming request body stream. Because reading a body can fail (e.g., malformed syntax, missing required fields, or type mismatches like passing a string where an integer is expected), Axum automatically converts deserialization errors into HTTP `400 Bad Request` or `422 Unprocessable Entity` responses when possible.

### Handling Nested and Optional Fields

Using `serde` attributes allows you to manage optional fields, rename JSON keys from `camelCase` to `snake_case`, or provide default values:

```rust
#[derive(Deserialize, Debug)]
#[serde(rename_all = "camelCase")]
struct ArticleInput {
    title: String,
    #[serde(default)]
    published: bool,
    body: Option<String>,
}
```

## Common Pitfalls and Best Practices

1. **Missing Content-Type Header:** Axum's `Json<T>` extractor strictly verifies that the request includes `Content-Type: application/json`. Omitting this header results in a `415 Unsupported Media Type` response.
2. **Consuming the Body Once:** Since `Json<T>` consumes the underlying request body, you cannot extract both `String` (raw body) and `Json<T>` in the same handler without custom middleware or buffering.
3. **Verbose Default Error Responses:** Default `serde_json` error messages returned by Axum can expose internal schema details to clients. For production applications, implement a custom rejection handler using `axum::extract::rejection::JsonRejection` to sanitize error messages.

```rust
use axum::extract::rejection::JsonRejection;
use axum::response::{IntoResponse, Response};

async fn handle_json_rejection(rejection: JsonRejection) -> Response {
    let message = format!("Invalid JSON payload: {}", rejection);
    (StatusCode::BAD_REQUEST, message).into_response()
}
```

## Open-Source References

- [Axum GitHub Repository](https://github.com/tokio-rs/axum)
- [Tokio Asynchronous Runtime](https://tokio.rs/)
- [Serde Serialization Framework](https://serde.rs/)
- [Hyper HTTP Library](https://github.com/hyperium/hyper)
