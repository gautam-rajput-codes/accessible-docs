# Stateless Authentication with JWT (jsonwebtoken)

> **In this page:** Learn how to implement stateless authentication in Rust using JSON Web Tokens (JWT) with the `jsonwebtoken` crate, secure Axum routes with custom extractors, and avoid common security pitfalls.

## Introduction to Stateless Auth with JWT

In a stateless backend architecture, the server does not store active session data in memory or a database for every request. Instead, user identity and permissions are encoded directly into a cryptographically signed **JSON Web Token (JWT)** issued upon successful login. Subsequent requests include this token in the `Authorization: Bearer <token>` header, allowing the backend to verify authenticity and extract claims instantly.

## 1. Dependencies Setup (`Cargo.toml`)

To implement JWT authentication in an Axum application, include `jsonwebtoken`, `serde`, `axum`, and `tokio`:

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
jsonwebtoken = "9.2"
serde = { version = "1.0", features = ["derive"] }
chrono = "0.4"
```

## 2. Defining Claims and Encoding/Decoding Tokens

Claims represent the payload of the JWT (e.g., user ID, expiration time). We use `serde` to serialize and deserialize these claims into Rust structs.

```rust
use chrono::{Duration, Utc};
use jsonwebtoken::{decode, encode, DecodingKey, EncodingKey, Header, Validation};
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct Claims {
    pub sub: String, // Subject (User ID)
    pub exp: usize,  // Expiration timestamp (UNIX epoch)
}

const SECRET_KEY: &[u8] = b"super-secret-jwt-signing-key-change-in-prod"; // Use env var in production!

pub fn create_jwt(user_id: &str) -> Result<String, jsonwebtoken::errors::Error> {
    let expiration = Utc::now()
        .checked_add_signed(Duration::hours(24))
        .expect("valid timestamp")
        .timestamp() as usize;

    let claims = Claims {
        sub: user_id.to_owned(),
        exp: expiration,
    };

    encode(
        &Header::default(),
        &claims,
        &EncodingKey::from_secret(SECRET_KEY),
    )
}

pub fn verify_jwt(token: &str) -> Result<Claims, jsonwebtoken::errors::Error> {
    let token_data = decode::<Claims>(
        token,
        &DecodingKey::from_secret(SECRET_KEY),
        &Validation::default(),
    )?;
    Ok(token_data.claims)
}
```

## 3. Protecting Axum Routes with Custom Extractors

Axum allows us to implement `FromRequestParts` for custom types so that protected handlers automatically intercept and validate incoming `Authorization` headers.

```rust
use axum::{
    async_trait,
    extract::FromRequestParts,
    http::{header::AUTHORIZATION, request::Parts, StatusCode},
    response::{IntoResponse, Response},
};

pub struct AuthenticatedUser(pub Claims);

#[async_trait]
impl<S> FromRequestParts<S> for AuthenticatedUser
where
    S: Send + Sync,
{
    type Rejection = AuthError;

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        let auth_header = parts
            .headers()
            .get(AUTHORIZATION)
            .and_then(|value| value.to_str().ok())
            .ok_or(AuthError::MissingToken)?;

        if !auth_header.starts_with("Bearer ") {
            return Err(AuthError::InvalidToken);
        }

        let token = &auth_header[7..];
        let claims = verify_jwt(token).map_err(|_| AuthError::InvalidToken)?;

        Ok(AuthenticatedUser(claims))
    }
}

#[derive(Debug)]
pub enum AuthError {
    MissingToken,
    InvalidToken,
}

impl IntoResponse for AuthError {
    fn into_response(self) -> Response {
        let (status, message) = match self {
            AuthError::MissingToken => (StatusCode::UNAUTHORIZED, "Missing authorization token"),
            AuthError::InvalidToken => (StatusCode::UNAUTHORIZED, "Invalid or expired token"),
        };
        (status, message).into_response()
    }
}
```

Usage in an Axum router is clean and declarative:

```rust
use axum::{routing::get, Router};

async fn protected_dashboard(AuthenticatedUser(claims): AuthenticatedUser) -> String {
    format!("Welcome to your dashboard, user ID: {}!", claims.sub)
}

pub fn app() -> Router {
    Router::new().route("/dashboard", get(protected_dashboard))
}
```

## Common Pitfalls & Security Best Practices

1. **Hardcoding Secrets:** Never hardcode secrets in source code. Load `SECRET_KEY` from environment variables using `std::env::var`.
2. **Ignoring Expiration Validation:** Always ensure `Validation` checks the `exp` claim. `jsonwebtoken` validates expiration by default, but verify your settings.
3. **Algorithm Confusion:** Explicitly configure expected algorithms (e.g., `HS256` or `RS256`) in `Validation` to prevent attackers from substituting `none` or asymmetric algorithms incorrectly.
4. **Token Revocation Limitation:** Because JWTs are stateless, they cannot be instantly revoked before expiration unless paired with a token blacklist (e.g., Redis). Design your token lifetimes accordingly (e.g., short-lived access tokens + refresh tokens).

## Open-Source References

- [`Keats/jsonwebtoken` GitHub Repository](https://github.com/Keats/jsonwebtoken)
- [Tokio & Axum Documentation](https://docs.rs/axum/latest/axum/)
- [RFC 7519: JSON Web Token (JWT) Standard](https://datatracker.ietf.org/doc/html/rfc7519)
