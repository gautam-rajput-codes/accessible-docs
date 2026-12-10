# Mapping PostgreSQL Types to Rust
> **In this page:** Learn how to map PostgreSQL data types (scalars, text, JSON, arrays, and custom enums) to idiomatic Rust types using SQLx, while avoiding common typing pitfalls and runtime query errors.

## 1. Core Scalar Mappings
PostgreSQL provides rich native types (`INTEGER`, `BIGINT`, `BOOLEAN`, `TEXT`, `TIMESTAMPTZ`). SQLx maps these directly to standard Rust primitives or specialized types from community crates like `chrono` and `rust_decimal`.

```rust
use sqlx::FromRow;
use chrono::{DateTime, Utc};
use rust_decimal::Decimal;

#[derive(FromRow)]
struct UserRecord {
    id: i64,                   // Maps to BIGINT / SERIAL8
    username: String,          // Maps to TEXT / VARCHAR
    is_active: bool,           // Maps to BOOLEAN
    balance: Decimal,          // Maps to NUMERIC / DECIMAL
    created_at: DateTime<Utc>, // Maps to TIMESTAMPTZ
}
```

## 2. Handling Nullable Values (`Option<T>`)
In PostgreSQL, columns allow `NULL` values unless constrained with `NOT NULL`. SQLx safely maps nullable database columns to Rust's `Option<T>` enum.

```sql
CREATE TABLE posts (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    subtitle TEXT NULL, -- Can be NULL
    views INT DEFAULT 0
);
```

```rust
#[derive(FromRow)]
struct Post {
    id: i32,
    title: String,
    subtitle: Option<String>, // Required for nullable columns
    views: Option<i32>,
}
```

## 3. Working with JSON and JSONB
PostgreSQL supports semi-structured JSON data via `JSON` and `JSONB` columns. SQLx integrates seamlessly with `serde_json::Value` or custom structs that derive `serde::Serialize` and `serde::Deserialize`.

```rust
use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Serialize, Deserialize, Debug)]
struct UserSettings {
    theme: String,
    notifications_enabled: bool,
}

#[derive(FromRow)]
struct UserAccount {
    id: i32,
    settings: sqlx::types::Json<UserSettings>, // Maps to JSONB
}
```

## 4. Arrays and Custom Enums
PostgreSQL native arrays map directly to Rust `Vec<T>`, and custom database enums can be mapped using `#[sqlx(type_name = "...")]`.

```sql
CREATE TYPE user_role AS ENUM ('admin', 'moderator', 'member');

CREATE TABLE permissions (
    id SERIAL PRIMARY KEY,
    role user_role NOT NULL,
    tags TEXT[] NOT NULL
);
```

```rust
#[derive(sqlx::Type, Debug)]
#[sqlx(type_name = "user_role", rename_all = "lowercase")]
enum UserRole {
    Admin,
    Moderator,
    Member,
}

#[derive(FromRow)]
struct PermissionRecord {
    id: i32,
    role: UserRole,
    tags: Vec<String>, // Maps to TEXT[]
}
```

## Common Pitfalls
- **Mismatched Integer Widths**: Using `i32` for a PostgreSQL `BIGINT` column leads to row decoding panics. Always use `i64` for `BIGINT` and `SERIAL8`.
- **Timezone Ignorance**: Mapping `TIMESTAMPTZ` to `NaiveDateTime` instead of `DateTime<Utc>` can strip timezone context. Prefer `DateTime<Utc>` for absolute timestamps.
- **Offline Query Mismatches**: When using `cargo sqlx prepare`, ensure your database schema and Rust types are synchronized to prevent offline compilation failures in CI.

## Open-Source References
- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx)
- [SQLx Types Module Documentation](https://docs.rs/sqlx/latest/sqlx/types/index.html)
- [PostgreSQL Data Types Official Documentation](https://www.postgresql.org/docs/current/datatype.html)
