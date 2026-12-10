# Executing Queries with sqlx::query & sqlx::query_as

> **In this page:** Learn how to execute dynamic and type-safe SQL queries in Rust using `sqlx::query` for raw untyped results and `sqlx::query_as` for direct mapping into structs using the `FromRow` derive macro.

---

## Introduction to SQLx Query Execution

SQLx is an async, pure-Rust SQL gem providing compile-time checked queries without a DSL. When interacting with PostgreSQL, two primary functions form the backbone of data retrieval: `sqlx::query` (for flexible or unstructured query results) and `sqlx::query_as` (for mapping rows directly into strongly-typed Rust structs).

## Using `sqlx::query` for Dynamic Results

The `sqlx::query` function accepts a SQL string and returns a query builder that yields generic `PgRow` objects. This is ideal when working with dynamic queries or when you only need a subset of columns without defining a dedicated struct.

```rust
use sqlx::{PgPool, Row};

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    let pool = PgPool::connect("postgres://user:password@localhost/mydb").await?;

    // Execute a simple query and fetch rows dynamically
    let rows = sqlx::query("SELECT id, username FROM users WHERE active = $1")
        .bind(true)
        .fetch_all(&pool)
        .await?;

    for row in rows {
        let id: i32 = row.get("id");
        let username: String = row.get("username");
        println!("User: {} (ID: {})", username, id);
    }

    Ok(())
}
```

## Using `sqlx::query_as` for Type-Safe Struct Mapping

To map database rows directly into custom Rust structs, `sqlx::query_as` combined with the `FromRow` derive macro provides a clean, idiomatic approach.

```rust
use sqlx::{FromRow, PgPool};

#[derive(FromRow, Debug)]
struct User {
    id: i32,
    username: String,
    email: Option<String>,
}

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    let pool = PgPool::connect("postgres://user:password@localhost/mydb").await?;

    // Fetch and map directly into the User struct
    let users: Vec<User> = sqlx::query_as(
        "SELECT id, username, email FROM users WHERE active = $1"
    )
    .bind(true)
    .fetch_all(&pool)
    .await?;

    for user in users {
        println!("{:?}", user);
    }

    Ok(())
}
```

## Compile-Time Safety with Macros: `query!` and `query_as!`

For production applications, SQLx offers macro variants `sqlx::query!` and `sqlx::query_as!` that connect to a live database during compilation (`DATABASE_URL` environment variable required) to verify SQL syntax and column types.

```rust
// Ensures column names and types match database schema at compile time
let users = sqlx::query_as!(
    User,
    "SELECT id, username, email FROM users WHERE active = $1",
    true
)
.fetch_all(&pool)
.await?;
```

## Common Pitfalls

1. **Missing `DATABASE_URL` for Macros:** Macro-based queries (`query!`) require `DATABASE_URL` set at compile time or a `sqlx-data.json` offline preparation file.
2. **Nullable Column Mappings:** Mapping a nullable SQL column (`NULL`) into a non-optional Rust type (e.g., `String` instead of `Option<String>`) will cause runtime deserialization errors.
3. **Parameter Indexing Mismatches:** PostgreSQL uses positional parameters (`$1`, `$2`), unlike SQLite (`?`). Ensure bind order matches parameter indices.

## Open-Source References

- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
- [SQLx Query Documentation](https://docs.rs/sqlx/latest/sqlx/fn.query.html)
- [SQLx Query As Documentation](https://docs.rs/sqlx/latest/sqlx/fn.query_as.html)
