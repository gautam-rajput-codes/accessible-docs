# Authorization Middleware & Role-Based Access Control

> **In this page:** Learn how to implement Role-Based Access Control (RBAC) and role verification middleware in an Axum backend using custom extractors, restricting sensitive API endpoints based on verified user permissions.

---

While authentication answers the question *"Who are you?"*, **authorization** answers *"What are you allowed to do?"*. Role-Based Access Control (RBAC) assigns permissions to specific roles (e.g., `User`, `Moderator`, `Admin`) and attaches those roles to users. In an Axum backend, you can enforce RBAC cleanly using custom request extractors that inspect validated JWT claims or session state before hitting your handler logic.

## 1. Defining Roles and Permissions

Start by modeling your application roles as a Rust enum with `serde` support so they can be embedded in your authentication tokens or database records:

```rust
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
pub enum Role {
    User = 1,
    Moderator = 2,
    Admin = 3,
}

impl std::str::FromStr for Role {
    type Err = String;

    fn str_err(s: &str) -> Self::Err {
        format!("Invalid role: {}", s)
    }

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        match s.to_lowercase().as_str() {
            "user" => Ok(Role::User),
            "moderator" => Ok(Role::Moderator),
            "admin" => Ok(Role::Admin),
            other => Err(Self::str_err(other)),
        }
    }
}
```

*Note:* Implementing `PartialOrd` and `Ord` allows hierarchical role checks (e.g., an `Admin` satisfies any check requiring `Moderator` or `User`).

## 2. Claims Integration with Roles

When issuing a JWT (as covered in the previous section), embed the user's role into the claims payload:

```rust
#[derive(Debug, Serialize, Deserialize)]
pub struct Claims {
    pub sub: String, // User ID
    pub role: Role,  // User Role
    pub exp: usize,  // Expiration timestamp
}
```

## 3. Creating Role-Checking Extractors

Instead of checking roles manually inside every handler, implement a parameterized or dedicated Axum `FromRequestParts` extractor that intercepts requests, validates authentication, and verifies the required permission level:

```rust
use axum::{
    async_trait,
    extract::FromRequestParts,
    http::{header::AUTHORIZATION, request::Parts, StatusCode},
};
use jsonwebtoken::{decode, DecodingKey, Validation};

pub struct RequireRole<const MIN_ROLE: u8>;

#[async_trait]
impl<S, const MIN_ROLE: u8> FromRequestParts<S> for Claims
where
    S: Send + Sync,
{
    type Rejection = StatusCode;

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        let auth_header = parts
            .headers()
            .get(AUTHORIZATION)
            .and_then(|v| v.to_str().ok())
            .ok_or(StatusCode::UNAUTHORIZED)?;

        if !auth_header.starts_with("Bearer ") {
            return Err(StatusCode::UNAUTHORIZED);
        }

        let token = &auth_header[7..];
        let secret = b"super-secret-jwt-key-change-in-production";

        let token_data = decode::<Claims>(
            token,
            &DecodingKey::from_secret(secret),
            &Validation::default(),
        ).map_err(|_| StatusCode::UNAUTHORIZED)?;

        // Enforce role hierarchy check
        let user_role_level = token_data.claims.role as u8;
        if user_role_level < MIN_ROLE {
            return Err(StatusCode::FORBIDDEN);
        }

        Ok(token_data.claims)
    }
}
```

## 4. Securing Handlers with Role Guards

You can now secure specific endpoints by requiring a minimum role level (e.g., `3` for `Admin`, `2` for `Moderator`) in your handler signature:

```rust
use axum::{routing::get, Json, Router};

async fn admin_dashboard(claims: Claims) -> Json<String> {
    Json(format!("Welcome to the admin console, user {}.", claims.sub))
}

pub fn app_router() -> Router {
    Router::new()
        .route("/api/admin/metrics", get(admin_dashboard))
}
```

When an unauthenticated user attempts access, they receive `401 Unauthorized`. If a regular `User` attempts to access an `Admin` route, Axum immediately returns `403 Forbidden` before running the handler body.

---

## Common Pitfalls

- **Trusting Unsigned Client Roles:** Never read user roles from unencrypted cookies or query parameters sent by the client. Always decode roles from a cryptographically verified token or secure session store.
- **Confusing 401 and 403:** Return `401 Unauthorized` when the client is not logged in (missing or invalid token), and `403 Forbidden` when the logged-in user lacks the required permission.
- **Forgetting Role Hierarchy:** When adding new roles, ensure your comparison logic (`PartialOrd`) correctly accounts for supersets of permissions rather than exact string matches.

---

## Open-Source References

- [`axum` Extractors & Routing Documentation](https://github.com/tokio-rs/axum)
- [`jsonwebtoken` Rust Crate Repository](https://github.com/Keats/jsonwebtoken)
- [OWASP Role-Based Access Control Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Access_Control_Cheat_Sheet.html)
