# Nesting Routers & Merging Routes

> **In this page:** Learn how to modularize your Axum backend applications using router nesting (`.nest`) and route merging (`.merge`), keeping your codebase clean, scalable, and maintainable as it grows.

---

## Why Modularize Routers?

As web applications expand beyond a few endpoints, putting every route into a single monolithic `Router` becomes unmaintainable. Axum provides two powerful primitives for composing routes across modules:

1. **`.nest(path, router)`**: Mounts a sub-router under a specific path prefix (e.g., `/api/v1`). Any requests matching the prefix are delegated to the nested router.
2. **`.merge(router)`**: Combines two routers at the exact same routing level, blending their routes together without adding a path prefix.

Both methods preserve Axum's type-safe extractor ecosystem, middleware attachment, and state sharing.

---

## Nesting Routers with `.nest`

The `.nest` method allows you to isolate domain logic—such as user management, products, or authentication—into separate files or modules.

```rust
use axum::{
    routing::{get, post},
    Router,
};

// Sub-router for user-related endpoints
fn user_routes() -> Router {
    Router::new()
        .route("/", get(list_users).post(create_user))
        .route("/:id", get(get_user))
}

async fn list_users() -> &'static str { "List of users" }
async fn create_user() -> &'static str { "User created" }
async fn get_user() -> &'static str { "User details" }

// Main application router combining nested modules
pub fn app_router() -> Router {
    Router::new()
        .route("/", get(|| async { "Welcome Home!" }))
        // Mount user_routes under the `/users` prefix
        .nest("/users", user_routes())
}
```

### Request Path Stripping & Matching
When a request arrives at `/users/42`, Axum matches `/users` via `.nest`, strips the prefix, and passes the remaining path (`/42`) down to the nested router (`user_routes`), where `/:id` matches successfully.

---

## Merging Routers with `.merge`

When you want to combine disparate routers that sit at the root level or share the same base path without nesting hierarchies, use `.merge`.

```rust
use axum::{routing::get, Router};

fn health_routes() -> Router {
    Router::new().route("/health", get(|| async { "OK" }))
}

fn metrics_routes() -> Router {
    Router::new().route("/metrics", get(|| async { "Metrics Data" }))
}

pub fn combined_app() -> Router {
    Router::new()
        .merge(health_routes())
        .merge(metrics_routes())
}
```

---

## Common Pitfalls

1. **Trailing Slashes**: Axum's routing handles trailing slashes strictly. If a nested router expects `/` but is nested under `/users`, ensure the combination matches the exact expected route (`/users` vs `/users/`).
2. **State Propagation**: Nested and merged routers automatically inherit state from the parent router if `.with_state()` is called *after* composition, or you can attach state individually before nesting.
3. **Middleware Ordering**: Middleware applied via `.layer()` on a parent router runs *before* requests hit nested routers. Place authentication or tracing layers at the top level for global coverage.

---

## Open-Source References

- [Axum Official Repository (tokio-rs/axum)](https://github.com/tokio-rs/axum)
- [Axum Routing Documentation](https://docs.rs/axum/latest/axum/routing/struct.Router.html)
- [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio)
