# Full-Text Search & GIN Indexes in PostgreSQL

> **In this page:** Learn how to implement lightning-fast full-text search in PostgreSQL using native `tsvector`, `tsquery`, and optimized Generalized Inverted Index (`GIN`) structures integrated seamlessly with SQLx in Rust.

---

PostgreSQL provides robust built-in full-text search capabilities without requiring external search engines like Elasticsearch or Tantivy for medium-scale backends. By combining `tsvector` document representations, `tsquery` search expressions, and `GIN` (Generalized Inverted Index) indexes, your Rust applications can query thousands of text columns with sub-millisecond response times.

## Core Concepts: `tsvector` and `tsquery`

Full-text search in PostgreSQL relies on two fundamental data types:
1. **`tsvector`**: A sorted list of distinct lexemes (words normalized by stemming, e.g., "running" becomes "run").
2. **`tsquery`**: The search terms combined with boolean operators (`&` for AND, `|` for OR, `!` for NOT).

### Example Schema & Migration

Let's create a blog posts table with a generated `tsvector` column that automatically indexes title and body text:

```sql
-- Migration: 20261210000001_create_posts_search.sql
CREATE TABLE posts (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    -- Stored generated column for full-text search (English dictionary)
    search_vector TSVECTOR GENERATED ALWAYS AS (
        setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(body, '')), 'B')
    ) STORED
);

-- Crucial: Create a GIN index on the search vector for O(1)/O(log N) lookup speeds
CREATE INDEX posts_search_idx ON posts USING GIN (search_vector);
```

> [!NOTE]
> `STORED` generated columns calculate the `tsvector` upon insertion or update, trading a small disk and write overhead for instantaneous read performance.

## Querying with SQLx in Rust

In your Rust backend, use SQLx to execute parametrized full-text search queries using the `@@` match operator and `ts_rank` for relevance sorting.

```rust
use sqlx::{FromRow, PgPool};

#[derive(Debug, FromRow)]
pub struct PostResult {
    pub id: i32,
    pub title: String,
    pub rank: f32,
}

pub async fn search_posts(pool: &PgPool, query_str: &str) -> Result<Vec<PostResult>, sqlx::Error> {
    // Convert user query string into a websearch-compatible tsquery format
    let sql = r#"
        SELECT id, title, ts_rank(search_vector, websearch_to_tsquery('english', $1)) AS rank
        FROM posts
        WHERE search_vector @@ websearch_to_tsquery('english', $1)
        ORDER BY rank DESC
        LIMIT 20;
    "#;

    let posts = sqlx::query_as::<_, PostResult>(sql)
        .bind(query_str)
        .fetch_all(pool)
        .await?;

    Ok(posts)
}
```

## Common Pitfalls

- **Unindexed Searches**: Failing to add a `GIN` index forces PostgreSQL to perform sequential table scans on large text columns. Always verify with `EXPLAIN ANALYZE`.
- **Mismatched Dictionaries**: Ensure you use the exact same text search configuration (e.g., `'english'`) in both your `to_tsvector` definition and `websearch_to_tsquery` function calls; otherwise, stemming and stop-word filtering rules will mismatch.
- **Dynamic Queries**: Avoid raw string formatting for queries to prevent SQL injection; always bind user input parameters safely via SQLx.

## Open-Source References

- [PostgreSQL Full Text Search Documentation](https://www.postgresql.org/docs/current/textsearch.html)
- [SQLx Official Repository (MIT/Apache-2.0)](https://github.com/launchbadge/sqlx)
- [Tokio Asynchronous Runtime (MIT)](https://github.com/tokio-rs/tokio)
