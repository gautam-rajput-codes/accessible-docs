# Raw SQL vs Query Builders vs ORMs

> **In this page:** Compare raw SQL drivers, type-safe query builders, and full-featured ORMs in the Rust ecosystem. Learn when to reach for SQLx, SeaQuery, Diesel, or SeaORM, complete with idiomatic code snippets, trade-offs, and performance considerations.

---

## 1. The Database Abstraction Spectrum

Choosing how to interact with a database in Rust involves balancing **compile-time safety**, **query flexibility**, and **development velocity**. Unlike interpreted languages where ORMs hide SQL behind dynamic method chaining, Rust leverages its type system to offer zero-cost abstractions across three distinct paradigms:

```
[Raw Drivers / Compile-Time SQL] ──► [Type-Safe Query Builders] ──► [Full ORMs]
  (Maximum Control & Raw SQL)         (Dynamic / Composable AST)     (Model-Driven Entities)
```

---

## 2. Raw SQL with Compile-Time Checks (`sqlx`)

Using raw SQL gives you absolute control over execution plans, database-specific extensions, and hand-tuned query performance. In the async Rust ecosystem, **SQLx** achieves safety without a DSL by verifying SQL strings against a live database during compilation via procedural macros (`query!` and `query_as!`).

### Example: Compile-Time Checked Raw SQL
```rust
use sqlx::{FromRow, PgPool};

#[derive(FromRow, Debug)]
struct User {
    id: i64,
    username: String,
}

async fn find_active_users(pool: &PgPool, min_age: i32) -> Result<Vec<User>, sqlx::Error> {
    // SQLx checks this query against your actual Postgres schema at compile time!
    let users = sqlx::query_as!(
        User,
        r#"
        SELECT id, username 
        FROM users 
        WHERE age >= $1 AND active = true
        ORDER BY created_at DESC
        "#,
        min_age
    )
    .fetch_all(pool)
    .await?;

    Ok(users)
}
```

* **Pros:** Full access to raw SQL, window functions, CTEs, and database-specific features; verified types at compile time.
* **Cons:** Requires a running database instance (or offline JSON schema generation) during builds.

---

## 3. Type-Safe Query Builders (`sea-query` / `diesel` query builder)

Query builders allow you to construct SQL queries programmatically using strongly typed Abstract Syntax Trees (ASTs). This is ideal for building dynamic search filters, pagination, or multi-tenant schemas where query structure depends on runtime input without resorting to string concatenation.

### Example: Composable Query Building with SeaQuery
```rust
use sea_query::{Expr, PostgresQueryBuilder, Query, Table};

fn build_search_query(name_filter: Option<&str>, limit: u64) -> String {
    let mut query = Query::select();
    query
        .from(Table::from_raw("users"))
        .columns(vec![Table::from_raw("id"), Table::from_raw("username")])
        .and_where(Expr::col(Table::from_raw("active")).eq(true))
        .limit(limit);

    if let Some(name) = name_filter {
        query.and_where(Expr::col(Table::from_raw("username")).like(format!("%{}%", name)));
    }

    query.to_string(PostgresQueryBuilder)
}
```

* **Pros:** Safe dynamic query construction; prevents SQL injection; independent of database connection during compilation.
* **Cons:** Verbose syntax; learning curve for complex joins and subqueries.

---

## 4. Full-Featured ORMs (`diesel` / `sea-orm`)

ORMs map database tables directly to Rust structs, managing relationships (One-to-Many, Many-to-Many), migrations, and CRUD boilerplate automatically. **Diesel** offers zero-cost, compile-time verified queries, while **SeaORM** provides an async, dynamic model layer built on top of SQLx.

### Example: Entity Query with SeaORM
```rust
use sea_orm::*;

async fn find_user_posts(db: &DatabaseConnection, user_id: i32) -> Result<Vec<(entity::user::Model, Vec<entity::post::Model>)>, DbErr> {
    // Fetch a user and eagerly load their related posts
    let users_with_posts = entity::user::Entity::find_by_id(user_id)
        .find_with_related(entity::post::Entity)
        .all(db)
        .await?;

    Ok(users_with_posts)
}
```

* **Pros:** Rapid prototyping; automatic relationship loading; built-in migration management.
* **Cons:** N+1 query traps if relationships aren't loaded carefully; less control over complex join optimizations.

---

## 5. Comparison Matrix

| Feature | Raw SQL (`sqlx`) | Query Builder (`sea-query`) | Full ORM (`diesel` / `sea-orm`) |
| :--- | :--- | :--- | :--- |
| **SQL Mastery Required** | High | Medium | Low |
| **Dynamic Query Building** | Harder (Conditional strings) | Excellent (Composable AST) | Good (Model API) |
| **Compile-Time Safety** | High (via DB introspection) | High (Type-checked AST) | High (Diesel) / Medium (SeaORM) |
| **Async Support** | Native (`tokio`/`async-std`) | N/A (Generates strings) | Native (`sea-orm`) / Blocking (`diesel`) |

---

## 6. Common Pitfalls

1. **Relying on String Concat for Dynamic Filters:** Never manually format strings for optional search filters. Use query builders or `sqlx` conditional binding (`WHERE ($1 IS NULL OR column = $1)`).
2. **Ignoring Connection Pool Limits:** Forgetting to configure `.max_connections()` properly in SQLx or SeaORM under heavy async load can exhaust database connection slots.
3. **Overusing ORM Lazy Loading:** Eagerly fetching deep object graphs without explicit joins can cause silent N+1 query performance degradation in async services.

---

## 7. Open-Source References

* [tokio-rs/sqlx](https://github.com/launchbadge/sqlx) - Async, pure-Rust SQL crate with compile-time checked queries.
* [SeaQL/sea-query](https://github.com/SeaQL/sea-query) - Agnostic SQL query builder library for Rust.
* [diesel-rs/diesel](https://github.com/diesel-rs/diesel) - Safe, extensible ORM and query builder for Rust.
* [SeaQL/sea-orm](https://github.com/SeaQL/sea-orm) - Async relational ORM for Rust built on SQLx.
