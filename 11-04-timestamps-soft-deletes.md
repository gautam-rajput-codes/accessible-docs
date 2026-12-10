# Timestamps, Soft Deletes & Audit Columns

> **In this page:** Learn how to implement robust tracking fields in Rust backends using SQLx/Diesel/SeaORM, including automatic timestamps (`created_at`, `updated_at`), soft deletes (`deleted_at`), and user audit columns, while avoiding common query pitfalls.

---

Production database schemas require reliable metadata to track record lifecycles, debug issues, and comply with data retention policies. In a robust Rust backend using async SQL crates like SQLx, Diesel, or SeaORM, we can cleanly abstract these patterns into reusable structs and traits.

## 1. Core Audit Fields Pattern

Standard audit columns typically consist of:
- **Creation Timestamps**: When a record was inserted (`created_at`).
- **Update Timestamps**: When a record was last modified (`updated_at`).
- **Soft Delete Timestamps**: When a record was logically removed instead of physically deleted (`deleted_at`).
- **Actor Tracking**: Who created or modified the record (`created_by`, `updated_by`).

### SQL Schema Definition (PostgreSQL / SQLite)

```sql
CREATE TABLE posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    -- Audit & Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ NULL,
    created_by UUID REFERENCES users(id),
    updated_by UUID REFERENCES users(id)
);

-- Index for efficient soft-delete filtering
CREATE INDEX idx_posts_not_deleted ON posts (deleted_at) WHERE deleted_at IS NULL;
```

---

## 2. Rust Data Modeling with SQLx

When using `sqlx`, we map database timestamps to `chrono::DateTime<Utc>` or `time::OffsetDateTime`.

```rust
use chrono::{DateTime, Utc};
use uuid::Uuid;
use sqlx::FromRow;

#[derive(Debug, FromRow)]
pub struct Post {
    pub id: Uuid,
    pub title: String,
    pub body: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub deleted_at: Option<DateTime<Utc>>,
    pub created_by: Option<Uuid>,
    pub updated_by: Option<Uuid>,
}

// Helper struct for inserts (omitting auto-generated fields)
pub struct NewPost {
    pub title: String,
    pub body: String,
    pub created_by: Uuid,
}

impl Post {
    pub async fn insert(pool: &sqlx::PgPool, new_post: NewPost) -> Result<Self, sqlx::Error> {
        sqlx::query_as::<_, Post>(
            r#"
            INSERT INTO posts (title, body, created_by, updated_by)
            VALUES ($1, $2, $3, $3)
            RETURNING id, title, body, created_at, updated_at, deleted_at, created_by, updated_by
            "#
        )
        .bind(new_post.title)
        .bind(new_post.body)
        .bind(new_post.created_by)
        .fetch_one(pool)
        .await
    }
}
```

---

## 3. Implementing Soft Deletes Safely

Soft deletes require every active query to explicitly filter out deleted rows, unless administrative access is required.

### Querying Active Records

```rust
pub async fn find_active_post(pool: &sqlx::PgPool, id: Uuid) -> Result<Option<Post>, sqlx::Error> {
    sqlx::query_as::<_, Post>(
        "SELECT * FROM posts WHERE id = $1 AND deleted_at IS NULL"
    )
    .bind(id)
    .fetch_optional(pool)
    .await
}

pub async fn soft_delete_post(pool: &sqlx::PgPool, id: Uuid, user_id: Uuid) -> Result<u64, sqlx::Error> {
    let result = sqlx::query(
        r#"
        UPDATE posts 
        SET deleted_at = CURRENT_TIMESTAMP, updated_by = $2, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1 AND deleted_at IS NULL
        "
    )
    .bind(id)
    .bind(user_id)
    .execute(pool)
    .await?;

    Ok(result.rows_affected())
}
```

---

## 4. Common Pitfalls & Best Practices

- **Forgetting Partial Indexes**: Always create partial indexes (`WHERE deleted_at IS NULL`) for soft-deletable tables. Without them, queries scanning active records will unnecessarily inspect dead rows, degrading performance.
- **Unique Constraints with Soft Deletes**: A standard unique constraint on a column (e.g., `email`) will fail if a soft-deleted record retains the same value. In PostgreSQL, use partial unique indexes:
  ```sql
  CREATE UNIQUE INDEX idx_users_email_active ON users (email) WHERE deleted_at IS NULL;
  ```
- **Timezone Consistency**: Always store timestamps in UTC (`TIMESTAMPTZ` in PostgreSQL, ISO-8601 text/integer epochs in SQLite) to avoid daylight saving time ambiguities.

---

## Open-Source References

- [Tokio SQLx Repository & Docs](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
- [Diesel ORM Documentation](https://github.com/diesel-rs/diesel) (MIT / Apache-2.0)
- [SeaORM Async ORM](https://github.com/SeaQL/sea-orm) (MIT / Apache-2.0)
- [Chrono Date & Time Library for Rust](https://github.com/chronotope/chrono) (MIT / Apache-2.0)
