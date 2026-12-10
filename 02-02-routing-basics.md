# Routing Basics

> **In this page:** Learn how to define routes in Axum using `Router`, map HTTP methods like `get`, `post`, `put`, and `delete`, nest routers, and handle handler functions cleanly.

Axum uses a type-safe `Router` to map incoming HTTP requests to asynchronous handler functions. Built on top of `tower` and `hyper`, Axum's routing system allows you to build modular, high-performance web applications and APIs with compile-time safety and expressive syntax.

---

## Defining a Basic Router

To create a server and define routes, you initialize a `Router` and attach handlers using HTTP method builders such as `get`, `post`, `put`, and `delete`.

```rust
use axum::{
    routing::{get, post, put, delete},
    Router,
};

#[tokio::main]
async fn main() {
    let app = Router::new()
        .route("/", get(root_handler))
        .route("/users", post(create_user))
        .route("/users/:id", put(update_user).delete(delete_user));

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000")
        .await
        .unwrap();
        
    axum::serve(listener, app).await.unwrap();
}

async fn root_handler() -> &'static str {
    "Welcome to the Axum API!"
}

async fn create_user() -> &'static str {
    "User created successfully"
}

async fn update_user() -> &'static str {
    "User updated successfully"
}

async fn delete_user() -> &'static str {
    "User deleted successfully"
}
```

---

## Method Chaining on Routes

Axum allows you to chain multiple HTTP methods for the same path using `.route()` or by combining methods on a single route definition. This is especially useful for RESTful endpoints sharing a common resource URI (e.g., `/users/:id`).

```rust
use axum::{routing::get, Router};

let app = Router::new().route(
    "/items/:id",
    get(get_item)
        .put(update_item)
        .delete(delete_item),
);
```

---

## Nesting Routers

As applications grow, keeping all routes in a single file becomes unmaintainable. Axum enables modular routing via `Router::nest`. Nesting prepends a base path to all routes defined in the sub-router.

```rust
use axum::{routing::{get, post}, Router};

fn api_router() -> Router {
    Router::new()
        .route("/status", get(api_status))
        .route("/posts", post(create_post))
}

let app = Router::new()
    .nest("/api/v1", api_router())
    .route("/health", get(health_check));
```

---

## Common Pitfalls

1. **Route Ordering and Conflicts**: Axum matches routes strictly. If you have dynamic path segments (like `/:id`) alongside static segments (like `/special`), ensure static routes are defined before dynamic ones to prevent unintended matching.
2. **Missing State or Type Mismatch**: When handlers require shared application state via `.with_state()`, ensure the state type matches what the handlers expect, or compilation will fail due to trait bounds on `Handler`.
3. **Blocking Operations**: Avoid running synchronous, CPU-intensive, or blocking I/O operations directly inside async route handlers. Use `tokio::task::spawn_blocking` to offload them.

---

## Open-Source References

- [Axum Repository (tokio-rs/axum)](https://github.com/tokio-rs/axum) - MIT License
- [Tokio Runtime (tokio-rs/tokio)](https://github.com/tokio-rs/tokio) - MIT License
- [Tower Service Abstraction (tokio-rs/tower)](https://github.com/tokio-rs/tower) - MIT License
