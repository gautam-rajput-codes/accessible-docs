# Designing Relational Schemas: Keys & Indexes

> **In this page:** Learn how to design robust database schemas using primary keys, foreign keys, unique constraints, and indexes in SQLx and Diesel, balancing query performance with write overhead.

---

## 1. Relational Keys & Constraints

Relational databases rely on constraints to maintain data integrity. A well-designed schema starts with precise primary keys and foreign keys.

- **Primary Keys (PK):** Uniquely identify each row in a table. In modern Rust applications, `BIGSERIAL` (PostgreSQL) or `INTEGER PRIMARY KEY AUTOINCREMENT` (SQLite) are standard for surrogate keys, while UUIDv7 is increasingly popular for distributed systems.
- **Foreign Keys (FK):** Enforce referential integrity between tables, ensuring child records cannot exist without a valid parent.
- **Unique Constraints:** Prevent duplicate values in non-primary key columns (e.g., user email addresses).

---

## 2. SQL Migration Example

Using **SQLx**, migrations are written in pure SQL. Below is a migration creating a relational schema with keys and foreign key constraints.

```sql
-- Migration: 20261210000001_create_users_and_posts.sql

CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    username VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE posts (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 3. Optimizing with Indexes

Indexes dramatically speed up `SELECT` queries by creating a B-Tree structure over columns, but they impose a write penalty during `INSERT`, `UPDATE`, and `DELETE` operations because the index must also be updated.

### Creating Indexes
```sql
-- Index foreign keys to optimize JOINs and cascading deletes
CREATE INDEX idx_posts_user_id ON posts(user_id);

-- Compound index for filtering published posts by user
CREATE INDEX idx_posts_user_published ON posts(user_id, published);

-- Partial index for indexing only published posts (saves space and memory)
CREATE INDEX idx_posts_published_recent ON posts(created_at) WHERE published = TRUE;
```

---

## 4. Rust Integration with SQLx

When fetching data from indexed tables, **SQLx** allows you to map rows directly to strongly typed Rust structs using `FromRow`.

```rust
use sqlx::{FromRow, PgPool};
use chrono::{DateTime, Utc};

#[derive(FromRow, Debug)]
pub struct PostSummary {
    pub id: i64,
    pub title: String,
    pub created_at: DateTime<Utc>,
}

pub async fn fetch_user_published_posts(
    pool: &PgPool,
    target_user_id: i64,
) -> Result<Vec<PostSummary>, sqlx::Error> {
    // This query efficiently utilizes `idx_posts_user_published`
    let posts = sqlx::query_as::<_, PostSummary>(
        r#"
        SELECT id, title, created_at 
        FROM posts 
        WHERE user_id = $1 AND published = TRUE 
        ORDER BY created_at DESC
        "#
    )
    .bind(target_user_id)
    .fetch_all(pool)
    .await?;

    Ok(posts)
}
```

---

## 5. Common Pitfalls

1. **Unindexed Foreign Keys:** Forgetting to index foreign key columns (`user_id` in `posts`) leads to sequential scans on the child table during table joins or parent deletions.
2. **Over-Indexing:** Adding an index to every single column degrades write performance and bloats database storage. Only index columns frequently used in `WHERE`, `JOIN`, `ORDER BY`, or `GROUP BY` clauses.
3. **Cardinality Blindness:** Creating indexes on low-cardinality columns (e.g., a boolean `is_active` column with only two distinct values) is often inefficient unless filtered via partial indexes.

---

## ## Open-Source References

- [Tokio SQLx GitHub Repository](https://github.com/launchbadge/sqlx)
- [Diesel ORM Documentation](https://diesel.rs/)
- [PostgreSQL Documentation: Indexes](https://www.postgresql.org/docs/current/indexes.html)
- [SQLite Documentation: Query Planning & Indexes](https://www.sqlite.org/queryplanner.html)
