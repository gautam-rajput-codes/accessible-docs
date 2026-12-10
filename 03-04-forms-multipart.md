# Form Data & Multipart File Uploads

> **In this page:** Learn how to parse URL-encoded form submissions (`application/x-www-form-urlencoded`) and handle multipart file uploads (`multipart/form-data`) securely and efficiently using Axum and Tokio.

---

In modern web applications, handling user input often extends beyond simple JSON payloads. Traditional HTML forms submit URL-encoded key-value pairs, while file uploads and rich media submissions require `multipart/form-data` parsing. 

Axum provides first-class extractors—`Form` and `Multipart`—built on top of Tower and Tokio, enabling robust, asynchronous handling of incoming payloads without blocking the async runtime.

---

## 1. URL-Encoded Form Data (`application/x-www-form-urlencoded`)

When an HTML `<form>` submits data via standard GET/POST without file uploads, the browser encodes fields as query parameters (`field1=value1&field2=value2`). Axum provides the `axum::Form` extractor, which deserializes these payloads into any type implementing `serde::Deserialize`.

### Example: User Registration Form

```rust
use axum::{
    extract::Form,
    response::IntoResponse,
    routing::post,
    Router,
};
use serde::Deserialize;

#[derive(Deserialize, Debug)]
struct RegisterForm {
    username: String,
    email: String,
    age: u16,
}

async fn handle_form(Form(payload): Form<RegisterForm>) -> impl IntoResponse {
    println!("Received registration for: {} ({})", payload.username, payload.email);
    format!("Successfully registered user: {}", payload.username)
}

fn app() -> Router {
    Router::new().route("/register", post(handle_form))
}
```

---

## 2. Multipart File Uploads (`multipart/form-data`)

For file uploads and mixed payloads containing both text fields and binary files, `axum::extract::Multipart` is used. Unlike JSON or URL-encoded extractors, `Multipart` streams the request body field-by-field, preventing large files from exhausting server memory.

### Example: Secure File Upload Handler

```rust
use axum::{
    extract::Multipart,
    http::StatusCode,
    response::IntoResponse,
    routing::post,
    Router,
};
use tokio::fs::File;
use tokio::io::AsyncWriteExt;

async fn upload_handler(mut multipart: Multipart) -> impl IntoResponse {
    // Iterate over incoming fields in the multipart stream
    while let Some(field) = multipart.next_field().await.unwrap_or(None) {
        let name = field.name().unwrap_or("").to_string();
        let file_name = field.file_name().map(|f| f.to_string());

        if let Some(file_name) = file_name {
            // It's a file upload field
            let data = match field.bytes().await {
                Ok(bytes) => bytes,
                Err(_) => return StatusCode::BAD_REQUEST.into_response(),
            };

            // Sanitize file_name in production to prevent path traversal attacks!
            let safe_path = format!("./uploads/{}", file_name);
            
            if let Ok(mut file) = File::create(&safe_path).await {
                if file.write_all(&data).await.is_err() {
                    return StatusCode::INTERNAL_SERVER_ERROR.into_response();
                }
            }
            println!("Saved file: {} ({} bytes)", safe_path, data.len());
        } else {
            // Regular text field in multipart form
            let text = field.text().await.unwrap_or_default();
            println!("Field '{}': {}", name, text);
        }
    }

    StatusCode::OK.into_response()
}

fn upload_app() -> Router {
    Router::new().route("/upload", post(upload_handler))
}
```

---

## 3. Limiting Payload Sizes

Unbounded file uploads can lead to Denial of Service (DoS) attacks via disk filling or memory exhaustion. Always apply layer-level limits using Tower services (`DefaultBodyLimit`).

```rust
use axum::{extract::DefaultBodyLimit, routing::post, Router};

fn secure_app() -> Router {
    Router::new()
        .route("/upload", post(upload_handler))
        // Limit total body size to 10 MB
        .layer(DefaultBodyLimit::max(10 * 1024 * 1024))
}
```

---

## Common Pitfalls

1. **Path Traversal Vulnerabilities**: Never trust `field.file_name()` directly. Attackers can supply filenames like `../../etc/passwd`. Always sanitize or generate a secure random filename (e.g., using UUIDs) on the server.
2. **Buffering Entire Files in Memory**: Calling `.bytes().await` loads the entire file into RAM. For very large files, stream chunks directly to disk using Tokio's async I/O (`field.chunk().await`).
3. **Missing Body Size Limits**: Failing to configure `DefaultBodyLimit` leaves your application vulnerable to memory exhaustion attacks.

---

## Open-Source References

- [Tokio Axum Repository](https://github.com/tokio-rs/axum)
- [Axum Multipart Extractor Docs](https://docs.rs/axum/latest/axum/extract/struct.Multipart.html)
- [Axum Form Extractor Docs](https://docs.rs/axum/latest/axum/extract/struct.Form.html)
- [Tower HTTP Body Limit](https://docs.rs/tower-http/latest/tower_http/limit/index.html)
