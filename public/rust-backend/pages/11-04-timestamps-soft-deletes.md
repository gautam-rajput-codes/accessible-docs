# Timestamps, Soft Deletes & Audit Columns

> **In this page:** Learn how to implement robust audit trails, precise timestamps (`created_at`, `updated_at`), and safe soft deletes using SQLx and SeaORM in modern Rust backends without losing data integrity.

## Introduction to Data Lifecycle Tracking

In enterprise and production Rust web applications, tracking *when* records are created or modified, *who* or *what* triggered the change, and ensuring records can be logically removed without breaking relational foreign keys is essential. 

Modern Rust database toolkits like **SQLx** and **SeaORM** provide powerful abstractions to handle standard lifecycle columns across PostgreSQL and SQLite databases cleanly.

---

## 1. SQL Schema Design

To track record lifecycles efficiently, standard database migrations include four essential columns:
- `created_at`: Immutable timestamp of record creation.
- `updated_at`: Automatically updated timestamp on modification.
- `deleted_at`: Nullable timestamp for soft deletes.
- `version` or `updated_by`: Audit columns for concurrency control and tracking actor identity.

### Example Migration (`migrations/20261210000001_add_audit_columns.sql`)

```sql
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(64) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ NULL,
    updated_by BIGINT REFERENCES users(id) ON DELETE SET NULL
);

-- Index for fast active (non-deleted) queries
CREATE INDEX idx_users_active_deleted_at ON users (deleted_at) WHERE deleted_at IS NULL;
```

---

## 2. Rust Struct Modeling with SQLx

When using SQLx, map your database columns directly into Rust structs using `chrono::DateTime<Utc>` and `Option<DateTime<Utc>>`.

```rust
use chrono::{DateTime, Utc};
use sqlx::FromRow;

#[derive(Debug, FromRow, Clone)]
pub struct User {
    pub id: i64,
    pub username: String,
    pub email: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub deleted_at: Option<DateTime<Utc>>,
    pub updated_by: Option<i64>,
}
```

### Querying Active Records (Filtering Soft Deletes)

Always filter out soft-deleted records in standard queries unless an administrative endpoint explicitly requests them:

```rust
pub async fn find_active_user(pool: &sqlx::PgPool, user_id: i64) -> Result<Option<User>, sqlx::Error> {
    sqlx::query_as::<_, User>(
        r#"
        SELECT id, username, email, created_at, updated_at, deleted_at, updated_by
        FROM users
        WHERE id = $1 AND deleted_at IS NULL
        "#
    )
    .bind(user_id)
    .fetch_optional(pool)
    .await
}
```

---

## 3. Performing Soft Deletes and Updates

Instead of executing a destructive `DELETE FROM users WHERE id = $1`, perform a soft delete by setting `deleted_at` to the current timestamp:

```rust
pub async fn soft_delete_user(pool: &sqlx::PgPool, user_id: i64, actor_id: i64) -> Result<u64, sqlx::Error> {
    let result = sqlx::query(
        r#"
        UPDATE users
        SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP, updated_by = $2
        WHERE id = $1 AND deleted_at IS NULL
        "#
    )
    .bind(user_id)
    .bind(actor_id)
    .execute(pool)
    .await?;

    Ok(result.rows_affected())
}
```

---

## Common Pitfalls

1. **Unique Constraints with Soft Deletes**: If `username` has a unique constraint, a soft-deleted user prevents a new user from registering with the same username. Use partial unique indexes in PostgreSQL:
   ```sql
   CREATE UNIQUE INDEX idx_users_username_active ON users (username) WHERE deleted_at IS NULL;
   ```
2. **Forgetting Filters**: Accidentally querying without `WHERE deleted_at IS NULL` exposes deactivated records to end users. Consider creating SQL views or SeaORM entity query filters for default scopes.
3. **Timezone Mismatches**: Always store timestamps as `TIMESTAMPTZ` (UTC) in PostgreSQL and parse them using `chrono::Utc` in Rust to avoid localized timezone bugs.

---

## Open-Source References

- [tokio-rs/axum (MIT)](https://github.com/tokio-rs/axum)
- [launchbadge/sqlx (MIT/Apache-2.0)](https://github.com/launchbadge/sqlx)
- [SeaQL/sea-orm (MIT/Apache-2.0)](https://github.com/SeaQL/sea-orm)
- [Chronotope Rust Library (MIT/Apache-2.0)](https://github.com/chronotope/chrono)
