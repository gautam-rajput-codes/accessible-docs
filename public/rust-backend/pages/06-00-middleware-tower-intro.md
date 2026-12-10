# Middleware & Tower Architecture

> **In this page:** Discover how Tower's modular service abstraction powers Axum's request handling pipeline, learn how to build custom middleware, and compose layers for cross-cutting concerns like logging and authentication.

In modern Rust web backends, handling HTTP requests is rarely just about routing a URL path to a handler function. Real-world applications require cross-cutting concerns: logging requests, timing execution, injecting headers, enforcing rate limits, managing CORS, and authenticating sessions. In the Tokio ecosystem, these concerns are unified through **Tower**—a library of modular and reusable components for building robust networking clients and servers.

Axum is built directly on top of Tower. Every Axum router, handler, and service implements the `tower::Service` trait. Understanding Tower architecture unlocks the ability to write deeply composable middleware that can be shared seamlessly across HTTP servers, gRPC services, and custom TCP clients.

## The `Service` Trait: The Heart of Tower

At its core, Tower revolves around a single asynchronous trait: `tower::Service`. Conceptually, a `Service` is an asynchronous function taking a request and returning a response (or an error).

```rust
use std::future::Future;
use std::task::{Context, Poll};

pub trait Service<Request> {
    type Response;
    type Error;
    type Future: Future<Output = Result<Self::Response, Self::Error>>;

    fn poll_ready(
        &mut self,
        cx: &mut Context<'_>,
    ) -> Poll<Result<(), Self::Error>>;

    fn call(&mut self, req: Request) -> Self::Future;
}
```

Unlike traditional middleware frameworks that rely on nested callbacks (like Node.js Express or Python WSGI), Tower uses explicit backpressure (`poll_ready`) and decoupled service/layer factories. A `Layer` wraps a `Service` to produce a *new* service with modified behavior.

## Composing Layers in Axum

Axum provides the `.layer()` method on `Router` to apply Tower middleware. Layers execute in a nested onion-like structure: outer layers wrap inner layers.

```rust
use axum::{
    routing::get,
    Router,
};
use tower_http::{
    trace::TraceLayer,
    cors::CorsLayer,
    timeout::TimeoutLayer,
};
use std::time::Duration;

#[tokio::main]
async fn main() {
    let app = Router::new()
        .route("/", get(|| async { "Hello, Tower!" }))
        .layer(TimeoutLayer::new(Duration::from_secs(10)))
        .layer(CorsLayer::permissive())
        .layer(TraceLayer::new_for_http());

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
```

Notice the order of execution: `TraceLayer` is applied innermost (closest to the handler), followed by `CorsLayer`, and `TimeoutLayer` outermost. When a request arrives, it passes through `TimeoutLayer` -> `CorsLayer` -> `TraceLayer` -> Handler, and the response flows back in reverse.

## Writing Custom Middleware with `from_fn`

For simple custom logic—such as checking a custom API key header—Axum provides `axum::middleware::from_fn`. This lets you write idiomatic async functions without manually implementing `Service` and `Layer` boilerplate.

```rust
use axum::{
    extract::Request,
    http::HeaderMap,
    http::StatusCode,
    middleware::Next,
    response::Response,
};

async fn require_api_key(
    headers: HeaderMap,
    request: Request,
    next: Next,
) -> Result<Response, StatusCode> {
    let api_key = headers.get("x-api-key")
        .and_then(|val| val.to_str().ok());

    match api_key {
        Some(key) if key == "secret-token-123" => {
            Ok(next.run(request).await)
        }
        _ => Err(StatusCode::UNAUTHORIZED),
    }
}
```

You can then attach this function middleware to specific routes or entire routers:

```rust
use axum::{routing::get, middleware, Router};

let protected_router = Router::new()
    .route("/dashboard", get(|| async { "Secret Data" }))
    .route_layer(middleware::from_fn(require_api_key));
```

## Common Pitfalls

1. **Layer Order Confusion**: Remember that `.layer()` wraps the router *outward*. Layers added last run first on incoming requests. Use `.route_layer()` when you want middleware applied specifically to individual routes before global layers.
2. **State Sharing across Middleware**: Passing extractor state into function middleware requires careful handling of request extensions or closure captures. Ensure types are correctly registered in router state.
3. **Blocking Operations**: Never perform synchronous blocking disk or CPU operations inside a Tower middleware or Axum handler without wrapping them in `tokio::task::spawn_blocking`, as this will starve the Tokio runtime worker threads.

## Open-Source References

- [Tokio Rs Axum Repository](https://github.com/tokio-rs/axum)
- [Tower Rs Documentation](https://github.com/tower-rs/tower)
- [Tower HTTP Middleware Crates](https://github.com/tower-rs/tower-http)
