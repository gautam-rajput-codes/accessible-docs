# Headers, Cookies, and TypedHeader

> **In this page:** Learn how to extract custom HTTP headers, manage HTTP cookies securely, and use Axum's `TypedHeader` integration for type-safe header parsing in Rust backend applications.

In web backend development, handling incoming metadata such as authentication tokens, custom headers, and session cookies is essential. In Axum, header and cookie extraction is handled via robust extractors that integrate seamlessly with the `http` and `axum-extra` crates.

---

## 1. Extracting Raw Headers with `HeaderMap`

The `HeaderMap` extractor provides raw access to all incoming HTTP request headers. Because headers can contain multiple values or non-UTF-8 bytes, `HeaderMap` operates on `http::HeaderName` and `http::HeaderValue`.

```rust
use axum::{
    http::HeaderMap,
    routing::get,
    Router,
};

async fn inspect_headers(headers: HeaderMap) -> String {
    // Extract a specific header safely
    let user_agent = headers
        .get("user-agent")
        .and_then(|val| val.to_str().ok())
        .unwrap_or("Unknown User-Agent");

    // Extract a custom header
    let api_key = headers
        .get("x-api-key")
        .and_then(|val| val.to_str().ok())
        .unwrap_or("Missing API Key");

    format!("User-Agent: {user_agent}\nAPI Key: {api_key}")
}

fn app() -> Router {
    Router::new().route("/inspect", get(inspect_headers))
}
```

---

## 2. Type-Safe Headers with `axum-extra` (`TypedHeader`)

For standard HTTP headers (like `Authorization`, `Accept`, `ContentType`, or `Cache-Control`), manual string parsing is error-prone. The `axum-extra` crate provides the `TypedHeader` extractor built on top of the `headers` crate.

### Cargo.toml Dependencies
```toml
[dependencies]
axum = "0.7"
axum-extra = { version = "0.9", features = ["typed-header"] }
headers = "0.4"
tokio = { version = "1.0", features = ["full"] }
```

### Using `TypedHeader` in Handlers

```rust
use axum_extra::{
    TypedHeader,
    headers::{Authorization, UserAgent, authorization::Bearer},
};
use axum::{routing::get, Router};

async fn protected_route(
    TypedHeader(auth): TypedHeader<Authorization<Bearer>>,
    TypedHeader(user_agent): TypedHeader<UserAgent>,
) -> String {
    let token = auth.token();
    format!("Authenticated with token length: {} | UA: {}", token.len(), user_agent.as_str())
}

fn app() -> Router {
    Router::new().route("/protected", get(protected_route))
}
```

---

## 3. Working with Cookies via `axum-extra`

Cookies are crucial for maintaining state, managing sessions, and handling authentication tokens in browser clients. Axum supports cookies via `axum-extra`'s `cookie` feature flag, providing `CookieJar` and `PrivateCookieJar`.

### Enabling Cookie Support
```toml
[dependencies]
axum = "0.7"
axum-extra = { version = "0.9", features = ["cookie"] }
cookie = "0.18"
```

### Reading and Writing Cookies

```rust
use axum::{
    routing::{get, post},
    Router,
};
use axum_extra::extract::CookieJar;
use cookie::Cookie;

async fn get_cookie(jar: CookieJar) -> String {
    let username = jar.get("username")
        .map(|c| c.value().to_owned())
        .unwrap_or_else(|| "Guest".to_string());

    format!("Hello, {username}!")
}

async fn set_cookie(jar: CookieJar) -> (CookieJar, String) {
    let cookie = Cookie::build(("username", "rustacean"))
        .path("/")
        .http_only(true)
        .secure(true)
        .build();

    let updated_jar = jar.add(cookie);
    (updated_jar, "Cookie set successfully!".to_string())
}

fn app() -> Router {
    Router::new()
        .route("/cookie", get(get_cookie))
        .route("/cookie", post(set_cookie))
}
```

---

## Common Pitfalls

1. **Header Key Case Sensitivity**: HTTP header names are case-insensitive. `HeaderMap` normalizes keys to lowercase, but always query using lowercase strings or `http::header::*` constants.
2. **Missing `TypedHeader` Feature**: Forgetting to enable `typed-header` or `cookie` features in `axum-extra` will result in unresolved import compilation errors.
3. **Insecure Cookies**: In production environments, always set `.secure(true)` and `.http_only(true)` on session cookies to prevent Cross-Site Scripting (XSS) and man-in-the-middle token theft.

---

## Open-Source References

- [Tokio Axum GitHub Repository](https://github.com/tokio-rs/axum)
- [Axum Extra & TypedHeader Docs](https://docs.rs/axum-extra)
- [Headers Crate Documentation](https://docs.rs/headers)
- [Cookie Crate Documentation](https://docs.rs/cookie)
