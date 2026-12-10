# Stateless Authentication with JWT (jsonwebtoken)

> **In this page:** Learn how to implement stateless authentication in an Axum backend using JSON Web Tokens (JWT) with the `jsonwebtoken` crate, securing your API endpoints without server-side session storage.

---

Stateless authentication allows servers to verify a client's identity without querying a database or cache on every request. By signing user claims with a cryptographic secret using [jsonwebtoken](https://github.com/Keats/jsonwebtoken), your Rust backend can securely issue tokens upon login and validate them on protected routes.

## 1. Cargo Dependencies

Add `jsonwebtoken` along with `serde` for serialization, `tokio`, and `axum` for your web server:

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
serde = { version = "1.0", features = ["derive"] }
jsonwebtoken = "9.2"
chrono = "0.4"
```

## 2. Defining Claims and Secret Structure

JWTs consist of a header, payload (claims), and signature. Define a Rust struct matching standard JWT claims (`sub`, `exp`, `iat`) along with any custom fields like user roles:

```rust
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct Claims {
    pub sub: String, // Subject (e.g., user ID or email)
    pub role: String,
    pub exp: usize,  // Expiration timestamp (seconds since epoch)
    pub iat: usize,  // Issued at timestamp
}

#[derive(Clone)]
pub struct AppState {
    pub jwt_secret: Vec<u8>,
}
```

## 3. Generating and Validating Tokens

Implement helper functions to encode a token upon successful login and decode/validate it during incoming requests:

```rust
use jsonwebtoken::{decode, encode, DecodingKey, EncodingKey, Header, Validation, errors::Error as JwtError};
use chrono::{Utc, Duration};

pub fn create_jwt(user_id: &str, role: &str, secret: &[u8]) -> Result<String, JwtError> {
    let now = Utc::now();
    let expire = now + Duration::hours(24);
    
    let claims = Claims {
        sub: user_id.to_owned(),
        role: role.to_owned(),
        exp: expire.timestamp() as usize,
        iat: now.timestamp() as usize,
    };

    encode(&Header::default(), &claims, &EncodingKey::from_secret(secret))
}

pub fn verify_jwt(token: &str, secret: &[u8]) -> Result<Claims, JwtError> {
    let token_data = decode::<Claims>(
        token,
        &DecodingKey::from_secret(secret),
        &Validation::default(),
    )?;
    Ok(token_data.claims)
}
```

## 4. Securing Axum Routes with Extractors

Create a custom Axum request extractor to intercept the `Authorization` header, parse the Bearer token, and inject `Claims` into your handler handlers:

```rust
use axum::{
    async_trait,
    extract::FromRequestParts,
    http::{header::AUTHORIZATION, request::Parts, StatusCode},
};

#[async_trait]
impl<S> FromRequestParts<S> for Claims
where
    S: Send + Sync,
{
    type Rejection = StatusCode;

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        // Extract Authorization header
        let auth_header = parts
            .headers()
            .get(AUTHORIZATION)
            .and_then(|value| value.to_str().ok())
            .ok_or(StatusCode::UNAUTHORIZED)?;

        if !auth_header.starts_with("Bearer ") {
            return Err(StatusCode::UNAUTHORIZED);
        }

        let token = &auth_header[7..];
        
        // Retrieve secret from extensions or environment (simplified here)
        let secret = b"super-secret-jwt-key-change-in-production";

        verify_jwt(token, secret).map_err(|_| StatusCode::UNAUTHORIZED)
    }
}
```

## 5. Protected Handler Example

When a handler requires authentication, simply add `Claims` as an input parameter:

```rust
use axum::Json;

async fn protected_dashboard(claims: Claims) -> Json<String> {
    Json(format!("Welcome back, user {} with role {}!", claims.sub, claims.role))
}
```

---

## Common Pitfalls

- **Hardcoding Secrets:** Never commit JWT secrets to source control. Load them from environment variables via `std::env::var`.
- **Ignoring Expiration Validation:** Always ensure `Validation::default()` checks the `exp` claim. Expired tokens must be rejected automatically.
- **Storing Sensitive Data:** JWT payloads are base64-encoded, **not encrypted**. Never store passwords, personal identifiable information (PII), or credit card data inside claims.

---

## Open-Source References

- [`jsonwebtoken` GitHub Repository](https://github.com/Keats/jsonwebtoken)
- [`axum` Official Repository & Routing Docs](https://github.com/tokio-rs/axum)
- [RFC 7519: JSON Web Token (JWT) Standard](https://datatracker.ietf.org/doc/html/rfc7519)
