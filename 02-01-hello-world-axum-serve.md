# Hello World Server & axum::serve

> **In this page:** Learn how to set up your first asynchronous web server in Axum using `axum::serve`, configure `Cargo.toml` dependencies with Tokio, bind TCP listeners, write idiomatic async handlers, and run a production-ready HTTP endpoint.

Axum is a modern, modular web framework built on top of [`tower`](https://github.com/tower-rs/tower) and [`hyper`](https://github.com/hyperium/hyper), designed with ergonomics and modularity in mind. To serve HTTP traffic, Axum pairs with [`tokio`](https://github.com/tokio-rs/tokio), the asynchronous runtime for Rust. 

In this guide, you will build a complete, runnable "Hello, World!" web server from scratch using `axum::serve` and a Tokio TCP listener.

---

## 1. Setting Up `Cargo.toml`

Before writing application code, declare your dependencies in `Cargo.toml`. You will need `axum` for routing and handling HTTP requests, and `tokio` with the `full` feature flag enabled to provide the asynchronous runtime, task spawning, and networking primitives.

```toml
[package]
name = "hello-axum"
version = "0.1.0"
edition = "2021"

[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
```

---

## 2. Writing the Hello World Server

A basic Axum application consists of a `Router` mapping paths to asynchronous handler functions, bound to a `tokio::net::TcpListener`, and launched via `axum::serve`.

```rust
use axum::{routing::get, Router};
use std::net::SocketAddr;

#[tokio::main]
async fn main() {
    // Build our application with a single route mapping GET / to hello_handler
    let app = Router::new().route("/", get(hello_handler));

    // Define the address to bind our TCP listener to
    let addr = SocketAddr::from(([127, 0, 0, 1], 3000));
    let listener = tokio::net::TcpListener::bind(&addr).await.unwrap();
    
    println!("Server running on http://{}", addr);

    // Run the server using axum::serve (introduced in Axum 0.7)
    axum::serve(listener, app).await.unwrap();
}

// Asynchronous handler returning a static string response
async fn hello_handler() -> &'static str {
    "Hello, Axum & Open Source Rust!"
}
```

---

## 3. Running and Testing Your Server

Use Cargo to build and execute your server binary in development mode:

```bash
cargo run
```

Once running, open another terminal window and query your endpoint using `curl` to verify the response:

```bash
curl -i http://127.0.0.1:3000/
```

**Expected HTTP Response Headers and Body:**
```http
HTTP/1.1 200 OK
content-type: text/plain; charset=utf-8
content-length: 31
date: Wed, 10 Dec 2026 15:00:00 GMT

Hello, Axum & Open Source Rust!
```

---

## 4. Understanding Handlers and Response Types

In Axum, any asynchronous function that implements the `Handler` trait can serve as an HTTP route handler. Axum is remarkably flexible regarding what handlers can return:
- `&'static str` or `String`: Automatically converted into a `200 OK` response with `text/plain` content type.
- Tuples (e.g., `(StatusCode, &'static str)`): Allows returning custom HTTP status codes alongside body content.
- JSON payloads (`axum::Json<T>`): Automatically serializes data structures into JSON responses when serde is enabled.
- Custom headers and extensions: Handlers can attach response headers using response builders or extractor types.

---

## 5. Understanding `axum::serve`

Introduced in Axum 0.7, `axum::serve` replaces the older `axum::Server::bind` API by decoupling the network listener (`tokio::net::TcpListener`) from the underlying Hyper server implementation. 

Key architectural advantages of `axum::serve`:
- **Flexibility:** Accepts any `tokio::net::TcpListener`, making it easy to configure custom socket options, keep-alive parameters, or TLS termination proxies.
- **Graceful Shutdown Integration:** Seamlessly accepts incoming connections and allows listening loops to coordinate clean shutdowns during termination signals.
- **Tower Service Compatibility:** Automatically turns your `Router` into a standard `Tower` service capable of handling connection-level and request-level middleware seamlessly.

---

## 6. Common Pitfalls

1. **Forgetting `#[tokio::main]`**: Axum handlers and server startup require an asynchronous runtime. Without `#[tokio::main]` (or manually initializing a `tokio::runtime::Runtime`), calling `.await` or running async code will fail to compile or panic at runtime.
2. **Binding to `127.0.0.1` vs `0.0.0.0`**: Binding to `127.0.0.1` restricts access to your local machine. If running inside a container or testing from another device on your local network, you must bind to `0.0.0.0:3000`.
3. **Ignoring Result Errors with `.unwrap()`**: While `.unwrap()` is convenient for quick examples and tutorials, production servers should handle binding errors gracefully (e.g., when port `3000` is already in use by another process).
4. **Blocking the Tokio Runtime**: Performing synchronous blocking operations inside async route handlers stalls the worker thread; always use `tokio::task::spawn_blocking` for CPU-heavy tasks.

---

## Open-Source References

- [Axum Repository (tokio-rs/axum)](https://github.com/tokio-rs/axum) - MIT License
- [Tokio Asynchronous Runtime (tokio-rs/tokio)](https://github.com/tokio-rs/tokio) - MIT License
- [Tower Modular Middleware (tower-rs/tower)](https://github.com/tower-rs/tower) - MIT License
- [Hyper HTTP Implementation (hyperium/hyper)](https://github.com/hyperium/hyper) - MIT License
