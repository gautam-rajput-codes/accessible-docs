# Headers, Cookies, and TypedHeader

> **In this page:** Learn how to extract and manipulate raw HTTP headers, manage browser cookies securely using `axum-extra`, and parse strongly typed headers with `TypedHeader` for robust backend request validation in Axum.

---

## Overview of Request Extraction

In Axum, incoming HTTP requests contain metadata, headers, cookies, and payloads that handlers access via extractors. While basic parameters use `Path` or `Query`, inspecting client identity, sessions, and caching directives requires interacting with HTTP headers and cookies.

---

## 1. Extracting Raw Headers with `HeaderMap`

The `HeaderMap` extractor provides access to all request headers as a case-insensitive map. This is ideal when dealing with arbitrary headers or dynamic header inspection (such as custom tracing IDs).

```rust
use axum::{
    http::HeaderMap,
    response::IntoResponse,
    routing::get,
    Router,
};

async fn inspect_headers(headers: HeaderMap) -> impl IntoResponse {
    let user_agent = headers
        .get("user-agent")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("unknown");

    format!("Hello! Your User-Agent is: {}", user_agent)
}

pub fn app() -> Router {
    Router::new().route("/inspect", get(inspect_headers))
}
```

---

## 2. Managing Cookies with `CookieJar`

Cookies maintain client-side state across requests. The `axum-extra` crate provides the `CookieJar` and `PrivateCookieJar` extractors to read, set, and sign cookies seamlessly.

First, add `axum-extra` and `cookie` to your `Cargo.toml`:
```toml
[dependencies]
axum = "0.7"
axum-extra = { version = "0.9", features = ["cookie"] }
tokio = { version = "1.0", features = ["full"] }
```

Using `CookieJar` in an Axum handler:
```rust
use axum_extra::extract::CookieJar;
use axum::{response::IntoResponse, routing::get, Router};
use axum::extract::State;
// Note: cookie crate re-exported or imported from cookie
use axum_extra::extract::cookie::Cookie;

async fn handle_cookies(jar: CookieJar) -> impl IntoResponse {
    // Read an existing cookie
    let visit_count = jar.get("visits")
        .and_then(|c| c.value().parse::<u32>().ok())
        .unwrap_or(0);

    // Set a new cookie in the response jar
    let updated_jar = jar.add(Cookie::new("visits", (visit_count + 1).to_string()));

    (updated_jar, format!("Visit count: {}", visit_count + 1))
}
```

---

## 3. Strongly Typed Headers with `TypedHeader`

Instead of manually parsing strings from `HeaderMap`, `axum-extra` integrates with the `headers` crate to provide type-safe header extraction (e.g., `Authorization`, `ContentType`, `Range`).

Add the `headers` feature to `axum-extra`:
```toml
[dependencies]
axum-extra = { version = "0.9", features = ["typed-header"] }
headers = "0.4"
```

Example handler enforcing a Bearer token or Authorization header:
```rust
use axum_extra::{headers, TypedHeader};
use axum::{response::IntoResponse, routing::get, Router};

async fn protected_route(
    TypedHeader(auth): TypedHeader<headers::Authorization<headers::authorization::Bearer>>,
) -> impl IntoResponse {
    let token = auth.token();
    format!("Authenticated successfully with token prefix: {:.5}...", token)
}

pub fn app() -> Router {
    Router::new().route("/protected", get(protected_route))
}
```

---

## Common Pitfalls

- **Case Sensitivity:** HTTP header keys are case-insensitive. `HeaderMap` handles this automatically, but custom string comparisons on raw keys can fail if casing is assumed.
- **Missing Cookie Features:** Remember that `CookieJar` requires `axum-extra` with the `"cookie"` feature enabled, and signed/encrypted cookies require cryptographic keys configured via `PrivateCookieJar`.
- **Extraction Order:** In Axum, extractors that consume the request body (like `String` or `Json`) can only be run once. Extractors like `HeaderMap` and `CookieJar` borrow request parts and do not consume the body, so they can be combined freely.

---

## Open-Source References

- [Tokio Axum Repository (MIT)](https://github.com/tokio-rs/axum)
- [Axum Extra & Cookie Documentation](https://docs.rs/axum-extra)
- [Headers Crate Documentation](https://docs.rs/headers)
- [Tower HTTP Service Utilities (MIT)](https://github.com/tower-rs/tower-http)
