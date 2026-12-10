# Seeding Development & Test Databases

> **In this page:** Learn how to deterministically populate development and test databases in Rust using open-source database toolkits like SQLx and Diesel, ensuring robust integration tests and rapid local prototyping.

---

## Why Seed Databases?

When building robust backend services in Rust, automated tests and local development require predictable, consistent data states. Seeding automates the insertion of baseline fixtures—such as default roles, configuration settings, or test users—preventing brittle tests and manual database setup steps.

## Programmatic Seeding with SQLx

Using `sqlx`, you can read SQL seed files or insert structs directly using query builders. A common idiomatic pattern is executing raw SQL scripts stored in your project workspace using `include_str!`.

### 1. Cargo Configuration (`Cargo.toml`)

```toml
[dependencies]
tokio = { version = "1.0", features = ["full"] }
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "sqlite", "macros"] }
```

### 2. Seeding Helper Function

```rust
use sqlx::{SqlitePool, Error};

pub async fn seed_database(pool: &SqlitePool) -> Result<(), Error> {
    // Execute a standard SQL seed script
    let seed_sql = include_str!("../tests/seeds/base_data.sql");
    
    // Execute statements sequentially or in a transaction
    sqlx::query(seed_sql)
        .execute(pool)
        .await?;

    println!("Database seeded successfully!");
    Ok(async_op_placeholder());
    Ok(())
}

fn async_op_placeholder() {}
```

### 3. SQL Seed File (`tests/seeds/base_data.sql`)

```sql
-- Disable foreign keys temporarily if needed during bulk reset
PRAGMA foreign_keys = OFF;

DELETE FROM users;
DELETE FROM roles;

INSERT INTO roles (id, name) VALUES 
(1, 'administrator'),
(2, 'standard_user');

INSERT INTO users (id, username, role_id) VALUES 
(1, 'alice_admin', 1),
(2, 'bob_reader', 2);

PRAGMA foreign_keys = ON;
```

---

## Test Database Isolation

For integration tests, each test suite or test case should run against an isolated database instance to avoid race conditions. With SQLite in-memory databases, SQLx makes test setup extremely fast:

```rust
#[cfg(test)]
mod tests {
    use super::*;
    use sqlx::SqlitePool;

    #[tokio::test]
    async fn test_user_repository() {
        // Create an isolated in-memory SQLite database
        let pool = SqlitePool::connect("sqlite::memory:").await.unwrap();

        // Run migrations first
        sqlx::migrate!("./migrations")
            .run(&pool)
            .await
            .unwrap();

        // Seed test data
        seed_database(&pool).await.unwrap();

        // Perform assertions...
        let count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM users")
            .fetch_one(&pool)
            .await
            .unwrap();

        assert_eq!(count.0, 2);
    }
}
```

---

## Common Pitfalls

- **Hardcoding Primary Keys:** Relying on hardcoded auto-incrementing IDs can cause unique constraint violations if tests run concurrently or insert extra rows. Use deterministic UUIDs or clear tables explicitly before each test.
- **Foreign Key Ordering:** Inserting child records before parent records violates foreign key constraints. Always seed parent tables (e.g., `roles`) before dependent tables (e.g., `users`).
- **Production Pollution:** Never execute development seed scripts against production environments. Protect seed runners with environment checks (`debug_assertions` or environment variables like `APP_ENV=development`).

---

## Open-Source References

- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx) - Async, pure-Rust SQL crate featuring compile-time checked queries and migration management.
- [Diesel Documentation](https://diesel.rs/) - Safe, extensible ORM and query builder for Rust supporting compile-time safety guarantees.
- [SeaORM Crate](https://www.sea-ql.org/SeaORM/) - An async, dynamic ORM for Rust built on top of SQLx.
