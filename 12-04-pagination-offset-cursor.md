# Pagination: Offset vs Cursor-Based Pagination

> **In this page:** Understand the fundamental trade-offs between traditional offset-based pagination (`LIMIT` / `OFFSET`) and modern cursor-based (keyset) pagination in Rust backend applications using SQLx, Diesel, or SeaORM. Learn how to implement both efficiently while avoiding performance degradation, duplicate entries, and missing records under concurrent writes.

---

Pagination is a core requirement for any production-grade REST or GraphQL API dealing with large datasets. When implementing pagination in a Rust backend backed by a relational database (such as PostgreSQL or SQLite), developers typically choose between two primary strategies: **Offset-Based Pagination** and **Cursor-Based (Keyset) Pagination**. 

Choosing the right strategy directly impacts database query performance, memory consumption, and data consistency under high concurrency.

---

## 1. Offset-Based Pagination (`LIMIT` / `OFFSET`)

Offset pagination is the most intuitive and widely used approach. It relies on specifying a page number or an explicit offset along with a limit.

### SQL Example (PostgreSQL)
```sql
-- Fetch page 3 with 20 items per page (OFFSET = (page - 1) * limit)
SELECT id, title, created_at 
FROM posts 
ORDER BY created_at DESC 
LIMIT 20 OFFSET 40;
```

### Rust Implementation with SQLx
```rust
use sqlx::{FromRow, PgPool};

#[derive(FromRow, Debug)]
pub struct Post {
    pub id: i64,
    pub title: String,
}

pub async fn get_posts_offset(
    pool: &PgPool,
    page: i64,
    per_page: i64,
) -> Result<Vec<Post>, sqlx::Error> {
    let offset = (page - 1) * per_page;
    
    sqlx::query_as::<_, Post>(
        r#"
        SELECT id, title 
        FROM posts 
        ORDER BY created_at DESC 
        LIMIT $1 OFFSET $2
        "#
    )
    .bind(per_page)
    .bind(offset)
    .fetch_all(pool)
    .await
}
```

### Common Pitfalls & Limitations
1. **$O(N)$ Performance Degradation:** Databases must still scan and discard all rows prior to the `OFFSET`. As the offset grows large (e.g., page 10,000), query latency spikes significantly because the database engine reads and skips thousands of unnecessary rows.
2. **Data Drift & Phantom Reads:** If rows are inserted or deleted concurrently while a user is paginating through results, items shift between pages, causing users to see duplicate entries or miss records entirely.

---

## 2. Cursor-Based Pagination (Keyset Pagination)

Cursor-based pagination avoids scanning skipped rows by using a unique, indexed attribute (the "cursor"—typically a timestamp, auto-incrementing ID, or composite key) from the last item of the previous page as the starting point for the next query.

### SQL Example (PostgreSQL)
```sql
-- Fetch the next 20 items after a specific cursor (e.g., id < last_id)
SELECT id, title, created_at 
FROM posts 
WHERE (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC 
LIMIT 20;
```

### Rust Implementation with SQLx
```rust
use sqlx::{FromRow, PgPool};
use chrono::{DateTime, Utc};

#[derive(FromRow, Debug)]
pub struct Post {
    pub id: i64,
    pub title: String,
    pub created_at: DateTime<Utc>,
}

pub async fn get_posts_cursor(
    pool: &PgPool,
    cursor_time: Option<DateTime<Utc>>,
    cursor_id: Option<i64>,
    limit: i64,
) -> Result<Vec<Post>, sqlx::Error> {
    match (cursor_time, cursor_id) {
        (Some(t), Some(id)) => {
            sqlx::query_as::<_, Post>(
                r#"
                SELECT id, title, created_at 
                FROM posts 
                WHERE (created_at, id) < ($1, $2)
                ORDER BY created_at DESC, id DESC 
                LIMIT $3
                "#
            )
            .bind(t)
            .bind(id)
            .bind(limit)
            .fetch_all(pool)
            .await
        }
        _ => {
            sqlx::query_as::<_, Post>(
                r#"
                SELECT id, title, created_at 
                FROM posts 
                ORDER BY created_at DESC, id DESC 
                LIMIT $1
                "#
            )
            .bind(limit)
            .fetch_all(pool)
            .await
        }
    }
}
```

### Advantages of Cursor Pagination
- **Constant Performance ($O(1)$):** Utilizes B-tree indexes directly to jump straight to the target rows, maintaining lightning-fast query times regardless of the total dataset size or page depth.
- **Stable Under Concurrency:** Immune to shifting indices caused by concurrent inserts or deletions, ensuring robust data consistency.

---

## 3. Summary: When to Use Which?

| Feature | Offset-Based (`LIMIT`/`OFFSET`) | Cursor-Based (Keyset) |
| :--- | :--- | :--- |
| **Performance** | Degrades linearly $O(N)$ with depth | Constant $O(1)$ with proper indexing |
| **Random Access** | Supported (jump directly to page 50) | Not supported (sequential navigation only) |
| **Concurrency Safety** | Prone to duplicates/misses on insert/delete | Highly stable and robust |
| **Implementation Complexity** | Simple | Moderate (requires encoding/decoding cursors) |

- **Use Offset Pagination** for admin dashboards or low-volume tables where users need to jump arbitrarily to page numbers and total row counts are small.
- **Use Cursor Pagination** for infinite scroll feeds, high-throughput APIs, public-facing timelines, and large datasets where performance and consistency are critical.

---

## Open-Source References

- [Tokio Rs Axum Repository](https://github.com/tokio-rs/axum)
- [Launchbadge SQLx Repository](https://github.com/launchbadge/sqlx)
- [Diesel Rs Diesel Repository](https://github.com/diesel-rs/diesel)
- [SeaQL SeaORM Repository](https://github.com/SeaQL/sea-orm)
