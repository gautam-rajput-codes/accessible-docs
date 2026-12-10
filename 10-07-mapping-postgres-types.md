# Mapping PostgreSQL Types to Rust

> **In this page:** How SQLx bridges PostgreSQL and Rust types, mapping numeric, text, temporal, JSON, and custom types with safety and compile-time verification.

PostgreSQL and Rust have rich, expressive type systems, but crossing the boundary between a relational database and a systems programming language requires careful mapping. The `sqlx` crate provides robust, zero-cost abstractions and compile-time checked queries (`query!`) to ensure your Rust structs align perfectly with your PostgreSQL schema.

---

## 1. Core Scalar Type Mapping

SQLx maps standard PostgreSQL scalar types directly to primitive Rust types or types from standard libraries and crates.

| PostgreSQL Type | Rust Type | Notes |
| :--- | :--- | :--- |
| `SMALLINT`, `INT2` | `i16` | 2-byte signed integer |
| `INTEGER`, `INT4` | `i32` | 4-byte signed integer |
| `BIGINT`, `INT8` | `i64` | 8-byte signed integer |
| `REAL`, `FLOAT4` | `f32` | 4-byte floating point |
| `DOUBLE PRECISION`, `FLOAT8` | `f64` | 8-byte floating point |
| `BOOLEAN`, `BOOL` | `bool` | True/false |
| `VARCHAR`, `TEXT`, `CHAR` | `String` / `&str` | UTF-8 encoded text |
| `BYTEA` | `Vec<u8>` | Variable-length binary string |

### Example: Basic Scalar Mapping

```rust
use sqlx::FromRow;

#[derive(FromRow, Debug)]
struct UserRecord {
    id: i64,
    username: String,
    bio: Option<String>, // Maps to nullable text
    is_active: bool,
}
```

---

## 2. Temporal Types (Dates and Times)

Handling timezones and timestamps correctly is crucial for backend systems. SQLx integrates seamlessly with the `chrono` or `time` crates. Enable the `chrono` feature in your `Cargo.toml`:

```toml
[dependencies]
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "chrono"] }
chrono = { version = "0.4", features = ["serde"] }
```

| PostgreSQL Type | Rust Type (`chrono`) |
| :--- | :--- |
| `TIMESTAMP [WITHOUT TIME ZONE]` | `chrono::NaiveDateTime` |
| `TIMESTAMPTZ` | `chrono::DateTime<chrono::Utc>` |
| `DATE` | `chrono::NaiveDate` |
| `TIME` | `chrono::NaiveTime` |

### Example: Working with Timestamps

```rust
use chrono::{DateTime, Utc};
use sqlx::FromRow;

#[derive(FromRow, Debug)]
struct AuditLog {
    id: i64,
    action: String,
    created_at: DateTime<Utc>,
}

async fn fetch_recent_logs(pool: &sqlx::PgPool) -> Result<Vec<AuditLog>, sqlx::Error> {
    sqlx::query_as::<_, AuditLog>(
        "SELECT id, action, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 10"
    )
    .fetch_all(pool)
    .await
}
```

---

## 3. JSON and JSONB Types

PostgreSQL supports storing JSON data efficiently using `json` and `jsonb`. SQLx maps these directly to any type that implements `serde::Serialize` and `serde::Deserialize` via the `sqlx::types::Json` wrapper.

### Example: Structured JSON Configuration

```rust
use serde::{Deserialize, Serialize};
use sqlx::types::Json;
use sqlx::FromRow;

#[derive(Serialize, Deserialize, Debug)]
struct UserPreferences {
    theme: String,
    notifications_enabled: bool,
    max_items: u32,
}

#[derive(FromRow, Debug)]
struct UserSettings {
    user_id: i64,
    prefs: Json<UserPreferences>,
}

async fn update_preferences(
    pool: &sqlx::PgPool,
    user_id: i64,
    new_prefs: UserPreferences,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "UPDATE user_settings SET prefs = $1 WHERE user_id = $2"
    )
    .bind(Json(new_prefs))
    .bind(user_id)
    .execute(pool)
    .await?;
    
    Ok(())
}
```

---

## 4. Enums and Custom Types

PostgreSQL allows defining custom `CREATE TYPE` enums. SQLx can map these directly to Rust `enum` types using the `#[sqlx(rename_all = "...")]` or `#[sqlx(type_name = "...")]` attributes.

### SQL Definition
```sql
CREATE TYPE user_role AS ENUM ('admin', 'moderator', 'member');
```

### Rust Mapping
```rust
use sqlx::Type;

#[derive(Type, Debug, PartialEq)]
#[sqlx(type_name = "user_role", rename_all = "lowercase")]
enum UserRole {
    Admin,
    Moderator,
    Member,
}
```

---

## Common Pitfalls

1. **Nullable vs Non-Nullable Fields**: Failing to wrap nullable SQL columns in `Option<T>` in your Rust structs will cause runtime deserialization errors when `NULL` values are encountered.
2. **Missing Crate Features**: Forgetting to enable features like `chrono` or `json` in `Cargo.toml` prevents SQLx from recognizing the corresponding Rust types.
3. **Timezone Mismatch**: Using `NaiveDateTime` for `TIMESTAMPTZ` columns drops timezone awareness; prefer `DateTime<Utc>` for global consistency.

---

## Open-Source References

- [SQLx Official Repository & Documentation](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
- [Chrono Crate Documentation](https://github.com/chronotope/chrono) (MIT / Apache-2.0)
- [PostgreSQL Documentation: Data Types](https://www.postgresql.org/docs/current/datatype.html) (PostgreSQL License)
