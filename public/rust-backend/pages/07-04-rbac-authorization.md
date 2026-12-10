# Authorization Middleware & Role-Based Access Control

> **In this page:** Implementing robust role-based access control (RBAC) in Rust web services using Axum, Tower middleware, and extractors, backed by open-source database crates like SQLx.

---

### Introduction to RBAC in Rust

Authentication verifies *who* a user is (e.g., via JWT or session cookies), while authorization determines *what* they are allowed to do. Role-Based Access Control (RBAC) associates users with roles (e.g., `Admin`, `Editor`, `Viewer`), and roles with permissions. In a modern Axum and Tower stack, we can enforce authorization cleanly using custom request extractors or Tower middleware layers before handlers are ever executed.

---

### Database Schema for Roles and Users

To support RBAC, our relational database (e.g., PostgreSQL or SQLite via `sqlx`) typically maintains normalized mapping tables connecting users to specific roles.

```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(64) NOT NULL UNIQUE
);

CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(32) NOT NULL UNIQUE
);

CREATE TABLE user_roles (
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    role_id INT REFERENCES roles(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);
```

---

### Implementing an Axum Role Extractor

Instead of cluttering business logic with permission checks, we can extract the authenticated user's claims or roles from request extensions and validate them declaratively.

```rust
use axum::{
    async_trait,
    extract::FromRequestParts,
    http::{request::Parts, StatusCode},
};
use std::sync::Arc;

#[derive(Clone, Debug)]
pub struct Claims {
    pub sub: i32,
    pub roles: Vec<String>,
}

pub struct RequireRole(pub String);

#[async_trait]
impl<S> FromRequestParts<S> for Claims
where
    S: Send + Sync,
{
    type Rejection = StatusCode;

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        // Extensions inserted by prior authentication middleware
        parts.extensions
            .get::<Arc<Claims>>()
            .map(|claims| (**claims).clone())
            .ok_or(StatusCode::UNAUTHORIZED)
    }
}
```

Using this extractor in an Axum handler keeps endpoint signatures clean and secure:

```rust
use axum::{extract::State, http::StatusCode, response::IntoResponse, Json};

pub async fn delete_resource_handler(
    claims: Claims,
) -> impl IntoResponse {
    if !claims.roles.contains(&"Admin".to_string()) {
        return StatusCode::FORBIDDEN;
    }
    
    // Perform deletion logic...
    StatusCode::NO_CONTENT
}
```

---

### Common Pitfalls

1. **Performing Authorization Inside Handlers:** Checking permissions deep inside handler bodies leads to duplicated boilerplate code and increases the risk of accidental bypasses. Prefer middleware or custom extractors.
2. **Trusting Client-Side Claims Blindly:** Never trust role strings passed directly in request headers without cryptographically verifying the signature (e.g., via HMAC or RSA with JWTs).
3. **N+1 Database Queries for Permissions:** Avoid querying the database for every single permission check per request. Instead, batch load roles into JWT claims or cache them efficiently using Tower/Redis layers.

---

### Open-Source References

* [Tokio Axum Repository](https://github.com/tokio-rs/axum) - Ergonomic and modular web framework for Rust.
* [Tower Ecosystem](https://github.com/tower-rs/tower) - Modular and reusable components for building robust networking clients and servers.
* [SQLx Repository](https://github.com/launchbadge/sqlx) - Async, pure-Rust SQL gem supporting PostgreSQL, MySQL, and SQLite.
