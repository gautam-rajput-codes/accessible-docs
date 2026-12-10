# Session-Based Auth & Secure Cookies

> **In this page:** Learn how to implement secure, server-side session authentication in Rust using Axum, tower-sessions, and cryptographically signed/encrypted cookies with HttpOnly, Secure, and SameSite attributes.

---

## Overview of Session-Based Authentication

Unlike stateless JSON Web Tokens (JWTs), session-based authentication stores session state on the server (e.g., in a Redis cache or PostgreSQL database) and issues an opaque, cryptographically random session ID to the client via an HTTP cookie. 

```
┌────────┐       1. POST /login (credentials)      ┌───────────────┐
│ Client │ ──────────────────────────────────────> │  Axum Server  │
│        │ <────────────────────────────────────── │               │
│        │       2. Set-Cookie: session_id=...     │  (tower-sessions)
└────────┘                                         └───────┬───────┘
     │                                                     │
     │           3. GET /dashboard                         │
     │              Cookie: session_id=...                 │   4. Query session store
     └───────────────────────────────────────────────────> │   (Redis / Postgres)
                                                           └───────────────┘
```

## Cargo Dependencies

To handle sessions safely in an Axum application, use `axum`, `tower-sessions`, and `tokio`.

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
tower-sessions = { version = "0.13", features = ["postgres-store", "signed"] }
time = "0.3"
serde = { version = "1.0", features = ["derive"] }
```

## Configuring Secure Cookies & Axum Integration

When configuring cookies for session authentication, strict security headers are non-negotiable:
- **`HttpOnly`**: Prevents JavaScript access (mitigating XSS attacks).
- **`Secure`**: Ensures cookies are only transmitted over HTTPS.
- **`SameSite=Lax` or `Strict`**: Defends against Cross-Site Request Forgery (CSRF).

Here is how to set up `tower-sessions` with Axum:

```rust
use axum::{routing::get, Router};
use time::Duration;
use tower_sessions::{cookie::SameSite, ExpiredDeletion, PostgresStore, SessionManagerLayer};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Database connection for session store
    let database_url = std::env::var("DATABASE_URL").expect("DATABASE_URL must be set");
    let pool = sqlx::PgPool::connect(&database_url).await?;

    let session_store = PostgresStore::new(pool);
    session_store.migrate().await?;

    let session_layer = SessionManagerLayer::new(session_store)
        .with_secure(true) // Requires HTTPS in production
        .with_http_only(true)
        .with_same_site(SameSite::Lax)
        .with_expiry(tower_sessions::Expiry::OnInactivity(Duration::hours(24)));

    let app = Router::new()
        .route("/", get(handler))
        .layer(session_layer);

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
    axum::serve(listener, app).await?;
    Ok(())
}

async fn handler(session: tower_sessions::Session) -> &'static str {
    // Increment visit count or manage login state
    let count: i32 = session.get("count").await.unwrap().unwrap_or(0);
    session.insert("count", count + 1).await.unwrap();
    "Hello, secure session!"
}
```

## Common Pitfalls

1. **Forgetting `Secure = true` in Production**: Leaving cookies insecure allows them to be intercepted over plain HTTP connections.
2. **Missing CSRF Protections**: While `SameSite=Lax` helps, state-changing requests (POST, PUT, DELETE) still require robust anti-CSRF tokens or `SameSite=Strict`.
3. **Infinite Session Growth**: Ensure expired sessions are periodically purged using background tasks or built-in store deletion (e.g., `ExpiredDeletion`).

## Open-Source References

- [tokio-rs/axum](https://github.com/tokio-rs/axum) — Ergonomic and modular web framework for Rust.
- [maxcountryman/tower-sessions](https://github.com/maxcountryman/tower-sessions) — Session management middleware for Tower and Axum.
- [launchbadge/sqlx](https://github.com/launchbadge/sqlx) — Async, pure-Rust SQL crate.
