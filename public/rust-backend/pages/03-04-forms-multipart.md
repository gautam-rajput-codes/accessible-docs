# Form Data & Multipart File Uploads

> **In this page:** Handling URL-encoded HTML form submissions (`Form<T>`) and streaming multipart file uploads (`Multipart`) in Axum, with Serde deserialization, stream processing, and security best practices.

---

## 1. Handling URL-Encoded Form Data

When building web applications that receive submissions from standard HTML `<form>` elements (with `application/x-www-form-urlencoded`), Axum provides the `Form<T>` extractor. This extractor wraps any type `T` that implements `serde::Deserialize`.

### Cargo Dependencies

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
serde = { version = "1.0", features = ["derive"] }
```

### Example: User Registration Form

```rust
use axum::{
    extract::Form,
    routing::post,
    Router,
    response::IntoResponse,
};
use serde::Deserialize;

#[derive(Deserialize, Debug)]
struct SignupForm {
    username: String,
    email: String,
    age: u8,
}

async fn handle_signup(Form(form): Form<SignupForm>) -> impl IntoResponse {
    println!("Received signup: {:?}", form);
    format!("Welcome, {}! Registration successful.", form.username)
}

#[tokio::main]
async fn main() {
    let app = Router::new().route("/signup", post(handle_signup));
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
```

---

## 2. Streaming Multipart File Uploads

For file uploads and mixed data payloads (`multipart/form-data`), Axum provides the `Multipart` extractor from `axum::extract::multipart`. Because files can be large, multipart data is processed asynchronously as a stream of fields rather than buffering the entire payload into memory.

### Example: Handling File Uploads

```rust
use axum::{
    extract::Multipart,
    routing::post,
    Router,
    response::IntoResponse,
};
use tokio::fs::File;
use tokio::io::AsyncWriteExt;

async fn upload_file(mut multipart: Multipart) -> impl IntoResponse {
    while let Some(field) = multipart.next_field().await.unwrap() {
        let name = field.name().unwrap_or("").to_string();
        let file_name = field.file_name().unwrap_or("unknown.bin").to_string();
        
        if name == "file" {
            let path = format!("./uploads/{}", file_name);
            let data = field.bytes().await.unwrap();
            
            let mut file = File::create(&path).await.unwrap();
            file.write_all(&data).await.unwrap();
            
            return format!("Successfully uploaded {} to {}", file_name, path);
        }
    }
    
    "No file field found in multipart request.".to_string()
}

#[tokio::main]
async fn main() {
    let app = Router::new().route("/upload", post(upload_file));
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
```

---

## Common Pitfalls

1. **Unbounded Payload Memory Consumption:** By default, extracting large `Form` or `Multipart` bodies without limits can lead to Denial of Service (DoS) via memory exhaustion. Always use Tower middleware like `DefaultBodyLimit` to restrict payload sizes.
2. **Trusting Client File Names:** Directly using `field.file_name()` without sanitization opens applications to Path Traversal attacks (e.g., `../../etc/passwd`). Always sanitize filenames or generate random UUIDs for stored files.
3. **Blocking the Tokio Runtime:** Writing large multipart streams synchronously using `std::fs` will block the async runtime worker threads. Always use `tokio::fs` and asynchronous I/O primitives.

---

## Open-Source References

- [Axum GitHub Repository (MIT License)](https://github.com/tokio-rs/axum)
- [Tokio Asynchronous Runtime (MIT License)](https://github.com/tokio-rs/tokio)
- [Serde Serialization Framework (MIT / Apache-2.0 License)](https://github.com/serde-rs/serde)
