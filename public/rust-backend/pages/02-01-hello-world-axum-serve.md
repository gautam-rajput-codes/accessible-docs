# Hello World Server & axum::serve

> **In this page:** Learn how to bootstrap your first asynchronous web server in Rust using Axum 0.7 and Tokio. We will cover defining routes, writing handler functions, binding TCP listeners, and starting the server using `axum::serve`.

---

## 1. Setting Up Dependencies

To build an Axum web server, you need two core open-source crates: `tokio` (the asynchronous runtime) and `axum` (the web framework built on top of Tower and Hyper).

Add the following entries to your `Cargo.toml`:

```toml
[package]
name = "hello-axum"
version = "0.1.0"
edition = "2021"

[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
```

> [!NOTE]
> Axum 0.7 integrates tightly with Hyper 1.0 and Tokio 1.x, leveraging standard futures and `tokio::net::TcpListener` for maximum performance and ergonomics.

---

## 2. Writing the Hello World Server

In Axum, a web application is structured around a `Router` that maps HTTP methods and paths to handler functions. The server is then launched using `axum::serve` combined with a Tokio TCP listener.

Create your `src/main.rs` with the following code:

```rust
use axum::{
    routing::get,
    Router,
};

#[tokio::main]
async fn main() {
    // 1. Build our application with a single route and get method
    let app = Router::new().route("/", get(handler));

    // 2. Bind a TCP listener to localhost on port 3000
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000")
        .await
        .unwrap();
    
    println!("Server running on http://127.0.0.1:3000");

    // 3. Start the server using axum::serve
    axum::serve(listener, app).await.unwrap();
}

// A simple asynchronous handler function returning plain text
async fn handler() -> &'static str {
    "Hello, Axum World!"
}
```

---

## 3. Understanding `axum::serve`

Unlike older versions of Axum (which relied on `Server::bind` from Hyper), Axum 0.7 decouples server binding from routing by utilizing standard `tokio::net::TcpListener`. 

This design provides several distinct advantages:
* **Flexibility:** You can easily configure TCP options, enable TCP keepalive, or handle TLS termination prior to passing the listener to Axum.
* **Standardization:** It aligns directly with Tokio's async ecosystem primitives.
* **Testability:** You can bind to port `0` for dynamic port allocation during integration tests.

---

## 4. Running and Testing Your Server

Use Cargo to compile and run your application:

```bash
cargo run
```

Open a separate terminal window and test the endpoint using `curl`:

```bash
curl -i http://127.0.0.1:3000/
```

You should receive a `200 OK` response with `Hello, Axum World!`.

---

## 5. Common Pitfalls

* **Forgetting Tokio Features:** If you omit `features = ["full"]` on Tokio, `#[tokio::main]` or `TcpListener::bind` may fail to compile due to missing runtime components.
* **Ignoring Error Handling in Production:** Using `.unwrap()` on `TcpListener::bind` or `axum::serve` is fine for quick examples and prototypes, but production services should handle bind failures (e.g., ports already in use) gracefully using `Result` propagation.
* **Mismatched Axum/Tower Versions:** Ensure your dependency versions align with Axum 0.7 guidelines, as older examples referencing `Server::bind` belong to Axum 0.6 and are deprecated.

---

## Open-Source References

* [tokio-rs/axum GitHub Repository](https://github.com/tokio-rs/axum) (MIT License)
* [tokio-rs/tokio GitHub Repository](https://github.com/tokio-rs/tokio) (MIT License)
* [Axum Official Documentation (Docs.rs)](https://docs.rs/axum/latest/axum/)
