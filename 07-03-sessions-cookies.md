# Session-Based Auth & Secure Cookies

> **In this page:** Learn how to implement robust session-based authentication in an Axum backend using secure, HTTP-only cookies and server-side session persistence with `axum-extra` and `sqlx`.

---

While stateless JWTs work well for decoupled APIs, server-side sessions stored in a database (PostgreSQL or SQLite via [sqlx](https://github.com/launchbadge/sqlx)) allow immediate invalidation (e.g., on logout or password reset). By combining `axum-extra`'s cookie extractors with secure cookie attributes (`HttpOnly`, `Secure`, `SameSite=Lax`), your Rust backend ensures robust protection against XSS and CSRF attacks.

## 1. Cargo Dependencies

Add `axum-extra` for cookie management, `sqlx` for database persistence, `uuid` for secure session identifiers, and `tokio`:

```toml
[dependencies]
axum = "0.7"
axum-extra = { version = "0.9", features = ["cookie"] }
tokio = { version = "1.0", features = ["full"] }
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "chrono", "uuid"] }
uuid = { version = "1.6", features = ["v4", "serde"] }
chrono = { version = "0.4", features = ["serde"] }
serde = { version = "1.0", features = ["derive"] }
```

## 2. Database Schema for Sessions

Store active user sessions in your database with an expiration timestamp so stale sessions can be periodically pruned:

```sql
CREATE TABLE sessions (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_sessions_expires ON sessions(expires_at);
```

## 3. Creating Sessions and Setting Secure Cookies

Upon successful authentication, generate a cryptographically secure random session ID (UUID v4), store it in the database, and attach it to the client via a hardened `Cookie`:

```rust
use axum_extra::extract::cookie::{Cookie, CookieJar};
use chrono::{Utc, Duration};
use sqlx::PgPool;
use uuid::Uuid;
use axum::http::StatusCode;

async fn login_handler(
    jar: CookieJar,
    pool: PgPool,
) -> Result<CookieJar, StatusCode> {
    let session_id = Uuid::new_v4();
    let user_id = Uuid::new_v4(); // Placeholder for authenticated user ID
    let expires_at = Utc::now() + Duration::days(7);

    // 1. Save session to database
    sqlx::query!(
        "INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)",
        session_id, user_id, expires_at
    )
    .execute(&pool)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    // 2. Build secure cookie
    let mut cookie = Cookie::new("session_id", session_id.to_string());
    cookie.set_http_only(true);
    cookie.set_secure(true); // Requires HTTPS in production
    cookie.set_same_site(axum_extra::extract::cookie::SameSite::Lax);
    cookie.set_path("/");

    Ok(jar.add(cookie))
}
```

## 4. Validating Sessions via Extractor

Create a custom Axum extractor that reads the `session_id` cookie, queries the database to verify existence and expiration, and yields the authenticated user ID:

```rust
use axum::{async_trait, extract::FromRequestParts, http::{request::Parts, StatusCode}};
use axum_extra::extract::cookie::CookieJar;
use uuid::Uuid;

pub struct AuthenticatedUser(pub Uuid);

#[async_trait]
impl<S> FromRequestParts<S> for AuthenticatedUser
where
    S: Send + Sync,
{
    type Rejection = StatusCode;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Self, Self::Rejection> {
        let jar = CookieJar::from_request_parts(parts, state).await
            .map_err(|_| StatusCode::UNAUTHORIZED)?;
        
        let cookie = jar.get("session_id").ok_or(StatusCode::UNAUTHORIZED)?;
        let session_id = Uuid::parse_str(cookie.value()).map_err(|_| StatusCode::UNAUTHORIZED)?;

        // Retrieve pool from state extensions
        let pool = parts.extensions.get::<sqlx::PgPool>()
            .ok_or(StatusCode::INTERNAL_SERVER_ERROR)?;
        
        let record = sqlx::query!(
            "SELECT user_id FROM sessions WHERE id = $1 AND expires_at > NOW()",
            session_id
        )
        .fetch_optional(pool)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

        match record {
            Some(row) => Ok(AuthenticatedUser(row.user_id)),
            None => Err(StatusCode::UNAUTHORIZED),
        }
    }
}
```

---

## Common Pitfalls

- **Omitting `HttpOnly` or `Secure`:** Without `HttpOnly`, malicious JavaScript (XSS) can read session cookies. Without `Secure`, cookies transmit in plaintext over HTTP.
- **Session Fixation:** Always regenerate session IDs upon login to prevent attackers from pre-creating session identifiers.
- **Unbounded Table Growth:** Implement a background Tokio task to periodically delete expired rows (`DELETE FROM sessions WHERE expires_at < NOW()`).

---

## Open-Source References

- [`axum-extra` Cookie Documentation](https://github.com/tokio-rs/axum/tree/main/axum-extra)
- [`sqlx` Official Repository & Guide](https://github.com/launchbadge/sqlx)
- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
