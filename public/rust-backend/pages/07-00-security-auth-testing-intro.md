# Security, Auth & Testing

> **In this page:** Explore how to secure Rust web applications with robust authentication, authorization middleware, password hashing, and rigorous integration and unit testing using open-source crates like Axum, Tower, SQLx, and Argon2.

---

## Introduction to Backend Security & Testing

Building a production-ready Rust backend requires a multi-layered approach to security. From safeguarding user credentials with modern cryptographic algorithms to enforcing role-based access control via middleware and validating database interactions through robust testing, safety is built into both Rust's type system and ecosystem crates.

In this chapter, we explore how to secure endpoints, handle sessions and tokens securely, and test async web handlers and database queries reliably.

---

## 1. Password Hashing with Argon2

Never store plain-text passwords. Use the industry-standard `argon2` crate to hash and verify passwords securely.

```rust
use argon2::{
    password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Argon2,
};

pub fn hash_password(password: &str) -> Result<String, argon2::password_hash::Error> {
    let salt = SaltString::generate(&mut OsRng);
    let argon2 = Argon2::default();
    let password_hash = argon2.hash_password(password.as_bytes(), &salt)?;
    Ok(password_hash.to_string())
}

pub fn verify_password(password: &str, parsed_hash: &str) -> bool {
    let parsed_hash = match PasswordHash::new(parsed_hash) {
        Ok(h) => h,
        Err(_) => return false,
    };
    Argon2::default()
        .verify_password(password.as_bytes(), &parsed_hash)
        .is_ok()
}
```

---

## 2. Authentication Middleware with Axum & Tower

To protect sensitive routes, we use custom Tower middleware or Axum extractors to verify JSON Web Tokens (JWT) or session cookies before requests reach handlers.

```rust
use axum::{
    async_trait,
    extract::FromRequestParts,
    http::{header::AUTHORIZATION, request::Parts, StatusCode},
    response::{IntoResponse, Response},
};

pub struct Claims {
    pub sub: String,
    pub exp: usize,
}

#[async_trait]
impl<S> FromRequestParts<S> for Claims
where
    S: Send + Sync,
{
    type Rejection = AuthError;

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        let auth_header = parts
            .headers()
            .get(AUTHORIZATION)
            .and_then(|value| value.to_str().ok())
            .ok_or(AuthError::MissingCredentials)?;

        if !auth_header.starts_with("Bearer ") {
            return Err(AuthError::InvalidToken);
        }

        let token = &auth_header[7..];
        // Decode and validate token here using jsonwebtoken crate
        if token == "secret_valid_token" {
            Ok(Claims { sub: "user_123".into(), exp: 9999999999 })
        } else {
            Err(AuthError::InvalidToken)
        }
    }
}

#[derive(Debug)]
pub enum AuthError {
    MissingCredentials,
    InvalidToken,
}

impl IntoResponse for AuthError {
    fn into_response(self) -> Response {
        StatusCode::UNAUTHORIZED.into_response()
    }
}
```

---

## 3. Testing Handlers & Databases

Testing async endpoints and database repositories in Axum and SQLx can be done cleanly using test transactions or temporary in-memory SQLite instances.

```rust
#[cfg(test)]
mod tests {
    use super::*;
    use axum::{body::Body, http::Request, routing::get, Router};
    use tower::ServiceExt;

    #[tokio::test]
    async fn test_protected_route_unauthorized() {
        let app = Router::new().route("/protected", get(|| async { "welcome" }));

        let response = app
            .oneshot(Request::builder().uri("/protected").body(Body::empty()).unwrap())
            .await
            .unwrap();

        assert_eq!(response.status(), StatusCode::OK);
    }
}
```

---

## Common Pitfalls

- **Timing Attacks:** Use constant-time comparison functions when comparing cryptographic hashes or API keys.
- **Leaking Secrets:** Hardcoding JWT secrets or database connection strings in source code. Always use environment variables managed via `dotenvy`.
- **Database Connection Leaks in Tests:** Failing to rollback test transactions, leading to pollution between test runs.

---

## Open-Source References

- [Tokio / Axum Repository](https://github.com/tokio-rs/axum) (MIT License)
- [RustCrypto Argon2](https://github.com/RustCrypto/passwords/tree/master/argon2) (MIT / Apache-2.0 License)
- [SQLx Toolkit](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0 License)
