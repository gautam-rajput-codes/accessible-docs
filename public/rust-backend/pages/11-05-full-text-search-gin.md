# Full-Text Search & GIN Indexes in PostgreSQL

> **In this page:** Learn how to implement lightning-fast full-text search in Rust backends using PostgreSQL `tsvector`, `tsquery`, and high-performance GIN (Generalized Inverted Index) indexes via SQLx and Diesel.

---

## Introduction to Full-Text Search (FTS)

Standard SQL `LIKE` queries (`WHERE body LIKE '%rust%'`) scan entire tables sequentially and fail to scale. PostgreSQL provides built-in Full-Text Search (FTS) capabilities that parse natural language documents into `tsvector` data types and queries into `tsquery` data types, enabling linguistic stemming, ranking, and indexing.

When combined with **GIN (Generalized Inverted Index)** indexes, PostgreSQL can search millions of text rows in milliseconds.

---

## 1. Database Migration & Schema Design

To perform full-text search efficiently, we store pre-computed `tsvector` columns or generate them on the fly. In production Rust backends, storing a generated column or indexing expression ensures optimal performance without redundant application logic.

### SQL Migration Example

```sql
-- Create articles table with a text body
CREATE TABLE articles (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    -- Generated tsvector column combining title and body weights
    search_vector tsvector GENERATED ALWAYS AS (
        setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(body, '')), 'B')
    ) STORED
);

-- Create a GIN index on the search vector for O(log n) lookups
CREATE INDEX idx_articles_search_vector ON articles USING GIN (search_vector);
```

---

## 2. Querying with SQLx in Rust

Using `sqlx`, we can execute parameterized FTS queries safely using `plainto_tsquery` or `websearch_to_tsquery`.

### Cargo.toml Dependencies

```toml
[dependencies]
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "macros"] }
tokio = { version = "1.0", features = ["full"] }
serde = { version = "1.0", features = ["derive"] }
```

### Rust Implementation

```rust
use sqlx::PgPool;
use serde::{Serialize, Deserialize};

#[derive(Serialize, Deserialize, sqlx::FromRow, Debug)]
pub struct Article {
    pub id: i32,
    pub title: String,
    pub body: String,
}

pub async fn search_articles(pool: &PgPool, query_str: &str) -> Result<Vec<Article>, sqlx::Error> {
    // websearch_to_tsquery supports intuitive Google-like syntax (phrases, OR, -exclusions)
    let query = "websearch_to_tsquery('english', $1)";

    let articles = sqlx::query_as::<_, Article>(
        r#"
        SELECT id, title, body
        FROM articles
        WHERE search_vector @@ websearch_to_tsquery('english', $1)
        ORDER BY ts_rank(search_vector, websearch_to_tsquery('english', $1)) DESC
        LIMIT 20
        "#,
    )
    .bind(query_str)
    .fetch_all(pool)
    .await?;

    Ok(articles)
}
```

---

## 3. Querying with Diesel ORM

If your project utilizes `diesel`, you can define custom SQL functions or use raw fragments to query GIN-indexed vectors safely.

```rust
use diesel::prelude::*;
use diesel::sql_types::Text;

diesel::sql_function! {
    fn websearch_to_tsquery(config: Text, query: Text) -> diesel::sql_types::SqlType;
}

// Example query builder usage in Diesel
pub fn search_with_diesel(conn: &mut PgConnection, search_term: &str) -> QueryResult<Vec<ArticleRecord>> {
    use crate::schema::articles::dsl::*;

    articles
        .filter(search_vector.matches(websearch_to_tsquery("english", search_term)))
        .order(diesel::dsl::sql::<diesel::sql_types::Float>(&format!(
            "ts_rank(search_vector, websearch_to_tsquery('english', '{}'))",
            search_term
        )).desc())
        .load(conn)
}
```

---

## Common Pitfalls

1. **Forgetting `coalesce` in Generated Columns**: If `title` or `body` can be `NULL`, concatenation (`||`) results in `NULL` for the entire `tsvector`. Always wrap nullable fields in `coalesce(field, '')`.
2. **Using `LIKE` alongside GIN**: B-tree and GIN indexes do not accelerate wildcard queries (`LIKE '%term%'`). Ensure your queries use the match operator (`@@`) to leverage the GIN index.
3. **Mismatched Text Search Configurations**: Mixing `'english'` stemming with other languages (e.g., French or Spanish data) will degrade search accuracy. Ensure the dictionary configuration matches your content.

---

## Open-Source References

- [PostgreSQL Full Text Search Documentation](https://www.postgresql.org/docs/current/textsearch.html)
- [sqlx GitHub Repository](https://github.com/launchbadge/sqlx)
- [Diesel ORM Documentation](https://diesel.rs/)
- [Tokio Async Runtime](https://tokio.rs/)
