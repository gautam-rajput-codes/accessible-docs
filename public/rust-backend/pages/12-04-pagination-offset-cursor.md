# Pagination: Offset vs Cursor-Based Pagination

> **In this page:** Master the two core database pagination patterns in Rust backend services—traditional offset-limit queries versus performant cursor-based keyset pagination—using SQLx, SeaORM, and PostgreSQL/SQLite.

---

## The Pagination Dilemma

When serving large datasets in a Rust web API (built with `axum` or `actix-web`), returning everything in a single HTTP response overwhelms memory and network bandwidth. Pagination splits large result sets into manageable chunks. However, choosing the wrong strategy can severely degrade database performance as table sizes grow.

---

## 1. Offset-Based Pagination (`LIMIT` / `OFFSET`)

Offset pagination is intuitive and maps directly to human expectations (e.g., "Page 3 of 50"). The database skips the first $N$ rows and returns the next $M$ rows.

### SQL Example
```sql
-- Retrieve page 3 with 20 items per page (OFFSET = 2 * 20 = 40)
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

pub async fn get_posts_offset(pool: &PgPool, page: i64, per_page: i64) -> Result<Vec<Post>, sqlx::Error> {
    let offset = (page - 1) * per_page;
    let posts = sqlx::query_as::<_, Post>(
        r#"
        SELECT id, title FROM posts 
        ORDER BY created_at DESC 
        LIMIT $1 OFFSET $2
        "#
    )
    .bind(per_page)
    .bind(offset)
    .fetch_all(pool)
    .await?;

    Ok(posts)
}
```

### Pitfalls of Offset Pagination
* **Performance Degradation ($O(N)$):** PostgreSQL and SQLite must physically scan and discard all preceding rows (`OFFSET 40000` scans 40,000 rows), making deep pagination extremely slow.
* **Data Drift:** If rows are inserted or deleted while a user pages through results, items can be duplicated or skipped entirely between page requests.

---

## 2. Cursor-Based Pagination (Keyset Pagination)

Cursor pagination uses the value of the last seen row (the cursor) as a reference point for the next query, leveraging database indexes for $O(1)$ performance.

### SQL Example
```sql
-- Fetch the next 20 posts created before the last seen timestamp and ID
SELECT id, title, created_at 
FROM posts 
WHERE (created_at, id) < ('2026-03-01 12:00:00', 1042)
ORDER BY created_at DESC, id DESC 
LIMIT 20;
```

### Rust Implementation with SeaORM
```use sea_orm::*;

pub async fn get_posts_cursor(
    db: &DatabaseConnection,
    last_created_at: Option<chrono::DateTime<chrono::Utc>>,
    last_id: Option<i64>,
    limit: u64,
) -> Result<Vec<entity::post::Model>, DbErr> {
    let mut query = entity::post::Entity::find()
        .order_by_desc(entity::post::Column::CreatedAt)
        .order_by_desc(entity::post::Column::Id)
        .limit(limit);

    if let (Some(dt), Some(id)) = (last_created_at, last_id) {
        // Apply keyset tuple condition: (created_at, id) < (dt, id)
        query = query.filter(
            Expr::col(entity::post::Column::CreatedAt)
                .lt(dt)
                .or(Expr::col(entity::post::Column::CreatedAt)
                    .eq(dt)
                    .and(Expr::col(entity::post::Column::Id).lt(id))),
        );
    }

    query.all(db).await
}
```

---

## Summary Comparison

| Metric | Offset-Based (`LIMIT`/`OFFSET`) | Cursor-Based (Keyset) |
| :--- | :--- | :--- |
| **Performance** | Slow for large offsets ($O(N)$ scan) | Constant time ($O(1)$ via index) |
| **Stability** | Vulnerable to duplicate/skipped rows | Stable against insertions/deletions |
| **Random Access** | Yes (jump directly to page 50) | No (sequential navigation only) |

---

## Open-Source References

* [Tokio SQLx Repository & Docs](https://github.com/launchbadge/sqlx)
* [SeaQL SeaORM Repository & Guide](https://github.com/SeaQL/sea-orm)
* [PostgreSQL Documentation: LIMIT and OFFSET](https://www.postgresql.org/docs/current/queries-limit.html)
* [SQLite Documentation: SELECT LIMIT / OFFSET](https://www.sqlite.org/lang_select.html)
