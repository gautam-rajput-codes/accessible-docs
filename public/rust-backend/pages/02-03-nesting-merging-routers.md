# Nesting Routers & Merging Routes

> **In this page:** Learn how to modularize your Axum web application by nesting sub-routers under specific path prefixes using `.nest()` and combining routers at the same level using `.merge()`.

---

## Modularizing Axum Applications

As your Rust backend grows, keeping all route definitions in a single `main.rs` file becomes unmaintainable. Axum provides two powerful builder methods on `Router` to help structure your codebase into clean, domain-specific modules:

1. **`.nest(path, router)`**: Mounts a sub-router under a specified path prefix. The prefix is automatically stripped before matching routes inside the nested router.
2. **`.merge(router)`**: Combines another router into the current router at the same path level, merging their route tables.

---

## Using `Router::nest`

The `.nest` method is ideal for feature-based modularization (e.g., `/api/v1/users`, `/api/v1/posts`). 

```rust
use axum::{
    routing::{get, post},
    Router,
};

// Users module router
fn user_routes() -> Router {
    Router::new()
        .route("/", get(list_users).post(create_user))
        .route("/:id", get(get_user))
}

// Posts module router
fn post_routes() -> Router {
    Router::new()
        .route("/", get(list_posts))
}

#[tokio::main]
async fn main() {
    // Nest routers under specific prefixes
    let app = Router::new()
        .nest("/api/users", user_routes())
        .nest("/api/posts", post_routes());

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}

async fn list_users() -> &'static str { "List Users" }
async fn create_user() -> &'static str { "Create User" }
async fn get_user() -> &'static str { "Get User by ID" }
async fn list_posts() -> &'static str { "List Posts" }
```

When a request arrives at `GET /api/users/42`, Axum strips `/api/users` and dispatches `/42` to the nested router, which matches `/:id`.

---

## Using `Router::merge`

When you want to combine multiple routers that share the same path hierarchy or root scope without introducing a path prefix, use `.merge`.

```rust
use axum::{routing::get, Router};

fn health_routes() -> Router {
    Router::new().route("/health", get(|| async { "OK" }))
}

fn metrics_routes() -> Router {
    Router::new().route("/metrics", get(|| async { "# HELP..." }))
}

pub fn app_router() -> Router {
    Router::new()
        .merge(health_routes())
        .merge(metrics_routes())
}
```

---

## Common Pitfalls

- **State Propagation**: When nesting or merging routers, ensure state types match. If your sub-router expects a specific state `S`, use `.with_state(state)` before nesting, or ensure the parent router provides compatible state.
- **Middleware Ordering**: Middleware applied via `.layer()` *after* `.nest()` only applies to routes outside or before nesting. To apply middleware to a nested router's sub-routes, apply the layer inside the sub-router function or wrap the nested router appropriately.
- **Trailing Slashes**: Axum handles trailing slashes strictly. Nesting under `/users` versus `/users/` can change how path matching resolves.

---

## Open-Source References

- [tokio-rs/axum GitHub Repository](https://github.com/tokio-rs/axum)
- [Axum API Documentation - `Router::nest`](https://docs.rs/axum/latest/axum/struct.Router.html#method.nest)
- [Axum API Documentation - `Router::merge`](https://docs.rs/axum/latest/axum/struct.Router.html#method.merge)
