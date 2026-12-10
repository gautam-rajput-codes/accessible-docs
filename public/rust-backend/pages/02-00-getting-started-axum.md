# Getting Started with Axum

> **In this page:** Welcome to Chapter 2! Here, we introduce Axum, a modern, ergonomic web application framework built on top of Tokio, Tower, and Hyper. You will learn how to set up your first Axum project, define a basic routing structure, and run a lightweight HTTP server in idiomatic Rust.

---

## 1. Introduction to Axum

Axum is an open-source web framework created by the Tokio team. It focuses on modularity, type safety, and seamless integration with the wider Rust asynchronous ecosystem. Because Axum builds directly upon **Hyper**, **Tokio**, and **Tower**, it inherits a rich middleware ecosystem without sacrificing performance or ergonomics.

Unlike traditional object-oriented frameworks, Axum embraces Rust's trait system and function extractors. Instead of manual request parsing, you declare handler arguments (such as `Path`, `Query`, or `Json`), and Axum automatically extracts, validates, and injects them.

---

## 2. Project Setup

To get started, create a new Rust binary crate using Cargo and add the required dependencies to your `Cargo.toml`. We will use `tokio` as our asynchronous runtime and `axum` for our web framework.

### `Cargo.toml`
```toml
[package]
name = "axum-intro"
version = "0.1.0"
edition = "2021"

[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
```

---

## 3. Your First Axum Server

Below is a complete, minimal Axum application. It defines a single route (`/`) that responds with a plain text greeting, and starts a TCP listener on `127.0.0.1:3000`.

### `src/main.rs`
```rust
use axum::{routing::get, Router};

#[tokio::main]
async fn main() {
    // Build our application with a single route
    let app = Router::new().route("/", get(handler));

    // Define the address to listen on
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000")
        .await
        .unwrap();

    println!("Server running on http://127.0.0.1:3000");

    // Run the server using hyper under the hood
    axum::serve(listener, app).await.unwrap();
}

async fn handler() -> &'static str {
    "Hello, Axum and Rust Backend World!"
}
```

You can run your server using Cargo:

```bash
cargo run
```

Test it in another terminal window:

```bash
curl http://127.0.0.1:3000/
# Output: Hello, Axum and Rust Backend World!
```

---

## 4. Key Architectural Concepts

- **Routers (`Router`)**: Axum uses a tree-based router to dispatch incoming HTTP requests to specific handler functions based on the path and HTTP method.
- **Handlers**: Asynchronous Rust functions that accept zero or more *extractors* and return something that implements IntoResponse (such as `String`, `Json`, or tuples status codes).
- **Extractors**: Types that implement `FromRequest` or `FromRequestParts`, allowing handlers to cleanly pull parts of the HTTP request (like headers, query parameters, or JSON payloads) with compile-time safety.

---

## 5. Common Pitfalls

1. **Forgetting the Tokio Runtime Macro**: Axum relies heavily on asynchronous primitives provided by Tokio. Omitting `#[tokio::main]` on your `main` function will cause compilation errors or runtime panics regarding missing executor contexts.
2. **Mismatched Axum and Tower Versions**: Because Axum builds upon Tower and Hyper, always ensure your dependency versions are compatible (e.g., matching major versions of `axum` and `tokio`).

---

## Open-Source References

- [Tokio-rs Axum Repository](https://github.com/tokio-rs/axum)
- [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio)
- [Tower Middleware Ecosystem](https://github.com/tower-rs/tower)
- [Hyper HTTP Library](https://github.com/hyperium/hyper)
