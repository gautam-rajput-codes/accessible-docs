# Writing Reversible SQL Migrations

> **In this page:** Learn how to write robust, bidirectional SQL migrations using SQLx and Diesel, ensuring safe database rollbacks, zero-downtime schema evolution, and dependable state management in Rust backends.

---

## Introduction to Reversibility

When building production Rust backends with async runtimes like **Tokio** and database toolkits like **SQLx** or **Diesel**, schema evolution is inevitable. A **reversible migration** pairs an `up` script (applying schema changes) with a precise `down` script (reverting them). This symmetry enables continuous delivery pipelines to roll back faulty schema modifications automatically without data corruption.

---

## 1. Structuring Migrations with SQLx

SQLx organizes migrations in a `migrations/` directory using timestamp prefixes and `.up.sql` / `.down.sql` suffixes. 

### The `up` Migration (`20261210000001_create_users.up.sql`)
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
```

### The Corresponding `down` Migration (`20261210000001_create_users.down.sql`)
```sql
-- Drop indexes and tables in reverse dependency order
DROP INDEX IF EXISTS idx_users_email;
DROP TABLE IF EXISTS users;
```

---

## 2. Managing Migrations Programmatically in Rust

You can embed and execute migrations at application startup using SQLx's macro or function interface. This ensures your database schema is always in sync with your backend code.

```rust
use sqlx::PgPool;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let pool = PgPool::connect("postgres://user:pass@localhost/mydb").await?;

    // Embed migrations from the project's `migrations` folder at compile time
    sqlx::migrate!("./migrations")
        .run(&pool)
        .await?;

    println!("Database migrations applied successfully!");
    Ok(())
}
```

To revert the last migration batch during testing or emergency rollbacks, you can use the SQLx CLI tool:

```bash
# Revert the last applied migration
sqlx migrate revert
```

---

## 3. Best Practices for Diesel Reversible Migrations

If you use **Diesel**, migrations are managed via the Diesel CLI, generating `up.sql` and `down.sql` files inside versioned subdirectories (`migrations/YYYY-MM-DD-HHMMSS_create_users/`).

```sql
-- up.sql
CREATE TABLE posts (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    body TEXT,
    published BOOLEAN NOT NULL DEFAULT FALSE
);
```

```sql
-- down.sql
DROP TABLE posts;
```

---

## Common Pitfalls

1. **Incorrect Drop Order:** Always drop foreign keys, indexes, and dependent child tables *before* dropping parent tables in your `.down.sql` script.
2. **Destructive Data Truncation:** Avoid using `ALTER COLUMN ... TYPE` without a fallback plan. Reversing a column type change from `INTEGER` to `VARCHAR` requires careful casting or multi-step migrations.
3. **Forgetting Concurrency Safety:** In PostgreSQL, operations like `ALTER TABLE ADD COLUMN` or `CREATE INDEX CONCURRENTLY` require careful locking consideration to prevent blocking active Axum web server workers.

---

## Open-Source References

* **SQLx Repository & Docs:** [https://github.com/launchbadge/sqlx](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
* **Diesel ORM & Migrations:** [https://github.com/diesel-rs/diesel](https://github.com/diesel-rs/diesel) (MIT / Apache-2.0)
* **Tokio Async Runtime:** [https://github.com/tokio-rs/tokio](https://github.com/tokio-rs/tokio) (MIT)
* **PostgreSQL Documentation:** [https://www.postgresql.org/docs/](https://www.postgresql.org/docs/) (PostgreSQL License)
