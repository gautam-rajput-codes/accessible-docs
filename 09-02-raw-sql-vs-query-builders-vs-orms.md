# Raw SQL vs Query Builders vs ORMs

> **In this page:** Choosing the right data access strategy in Rust: comparing raw SQL drivers (`sqlx`), type-safe query builders (`sqlx::query_builder` / `diesel`), and full ORMs (`sea-orm`).

---

When building robust backend services in Rust, choosing how your application communicates with the database is one of the most foundational architectural decisions. Rust's ecosystem offers a rich spectrum of tools ranging from zero-cost raw SQL abstractions to feature-rich Object-Relational Mappers (ORMs).

This guide examines the three primary paradigms available in the open-source Rust ecosystem:
1. **Raw SQL with Compile-Time Checked Drivers** (`sqlx`)
2. **Type-Safe Query Builders** (`sqlx::query_builder`, `diesel`)
3. **Full Object-Relational Mappers / Data Mappers** (`sea-orm`)

---

## 1. Raw SQL Drivers (`sqlx`)

Using raw SQL gives you absolute control over the exact queries sent to your database. In the Rust ecosystem, [sqlx](https://github.com/launchbadge/sqlx) provides asynchronous, pure-Rust SQL support with optional compile-time query checking via macros (`sqlx::query!` and `sqlx::query_as!`).

### Example: Raw SQL with Compile-Time Checking

```rust
use sqlx::{FromRow, PgPool};

#[derive(FromRow, Debug)]
struct User {
    id: i64,
    username: String,
    email: String,
}

async fn find_active_users(pool: &PgPool) -> Result<Vec<User>, sqlx::Error> {
    // The query! macro connects to a running database at compile time
    // to verify types and column correctness against your schema.
    let users = sqlx::query_as!(
        User,
        r#"
        SELECT id, username, email 
        FROM users 
        WHERE is_active = true 
        ORDER BY created_at DESC
        LIMIT $1
        "#,
        10
    )
    .fetch_all(pool)
    .await?;

    Ok(users)
}
```

### Pros and Cons
- **Pros:** Full control over query execution plans, highly optimized SQL, explicit joins, and zero overhead abstraction. Compile-time verification catches typos before deployment.
- **Cons:** Verbose for large schemas, requires maintaining raw SQL strings, and lacks refactoring safety when renaming columns across multiple files unless covered by macros.

---

## 2. Type-Safe Query Builders (`diesel` & `sqlx::query_builder`)

Query builders strike a balance between writing raw SQL strings and managing a heavy ORM. They allow you to construct complex queries programmatically using Rust's type system or expressive builder APIs, ensuring type safety and preventing SQL injection.

### Example: Dynamic Query Building with `sqlx::query_builder`

```rust
use sqlx::{Postgres, QueryBuilder};

async fn search_users(
    pool: &sqlx::Pool<Postgres>,
    name_filter: Option<&str>,
    min_age: Option<i32>,
) -> Result<Vec<(i64, String)>, sqlx::Error> {
    let mut query_builder: QueryBuilder<Postgres> = QueryBuilder::new(
        "SELECT id, username FROM users WHERE 1=1"
    );

    if let Some(name) = name_filter {
        query_builder.push(" AND username LIKE ");
        query_builder.push_bind(format!("%{}%", name));
    }

    if let Some(age) = min_age {
        query_builder.push(" AND age >= ");
        query_builder.push_bind(age);
    }

    query_builder.push(" ORDER BY id ASC");

    let mut query = query_builder.build_query_as::<(i64, String)>();
    let results = query.fetch_all(pool).await?;

    Ok(results)
}
```

### Pros and Cons
- **Pros:** Excellent for building dynamic, conditional queries safely without manual string concatenation. Strongly typed parameters prevent SQL injection bugs.
- **Cons:** Can introduce a steep learning curve (especially Diesel's DSL macros and trait bounds), and complex error messages when queries fail typechecking.

---

## 3. Full ORMs (`sea-orm`)

Object-Relational Mappers map database tables directly to Rust structs, automating CRUD operations, relationships (one-to-one, one-to-many, many-to-many), and migrations. [SeaORM](https://github.com/SeaQL/sea-orm) is an async, dynamic ORM built on top of SQLx for Rust.

### Example: Entity Operations with `sea-orm`

```rust
use sea_orm::*;

// Assuming entities are generated via sea-orm-cli
use crate::entities::{prelude::User, user};

async fn create_and_find_user(db: &DatabaseConnection) -> Result<user::Model, DbErr> {
    // ActiveModel represents state for insertion or update
    let new_user = user::ActiveModel {
        username: Set("ferris".to_owned()),
        email: Set("ferris@rust-lang.org".to_owned()),
        ..Default::default()
    };

    let insert_result = new_user.insert(db).await?;

    // High-level find query
    let found_user = User::find_by_id(insert_result.id)
        .one(db)
        .await?
        .ok_or(DbErr::Custom("User not found".into()))?;

    Ok(found_user)
}
```

### Pros and Cons
- **Pros:** Highly productive for standard CRUD workloads, robust relationship management, schema migrations out-of-the-box, and framework-friendly entity models.
- **Cons:** Slower than raw SQL for complex analytical queries, abstraction leaks when tuning performance, and heavier compile times due to macro expansion.

---

## Decision Matrix

| Criterion | Raw SQL (`sqlx`) | Query Builders (`diesel` / `sqlx`) | ORMs (`sea-orm`) |
| :--- | :--- | :--- | :--- |
| **Performance** | Maximum (Direct SQL) | High | Moderate (Overhead in mapping) |
| **Boilerplate** | Low to Medium | Low | Low (for CRUD) / High (for custom) |
| **Dynamic Queries** | Manual string building | High safety & flexibility | High-level API methods |
| **Learning Curve** | Low (if SQL is known) | Moderate | Moderate to High |

---

## Common Pitfalls

1. **N+1 Query Problem:** Using ORM relationships (`user.find_related(...)`) inside loops without eager loading (`load_many` / `find_also_related`) results in hundreds of database round-trips.
2. **Compile-Time DATABASE_URL Failures:** When using `sqlx` compile-time checks in CI/CD pipelines, ensure your build container has access to a live database or use `SQLX_OFFLINE=true` with saved query metadata (`sqlx-data.json`).
3. **Over-Abstractions:** Using an ORM for bulk imports or complex reporting queries instead of writing targeted raw SQL or stored procedures.

---

## Open-Source References

- [tokio-rs/sqlx](https://github.com/launchbadge/sqlx) - Async, pure-Rust SQL crate featuring compile-time checked queries.
- [diesel-rs/diesel](https://github.com/diesel-rs/diesel) - Safe, extensible ORM and query builder for Rust with compile-time verification.
- [SeaQL/sea-orm](https://github.com/SeaQL/sea-orm) - An async, dynamic ORM for Rust to build maintainable concurrent web applications.
- [Tokio Asynchronous Runtime](https://tokio.rs/) - The underlying async runtime powering modern Rust database drivers.
