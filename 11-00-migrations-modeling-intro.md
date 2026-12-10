# Schema Migrations & Modeling

> **In this page:** Learn how to design robust relational databases and manage schema evolution safely in Rust using versioned migrations with SQLx and Diesel.

In production backend applications, your database schema is not static; it evolves alongside your business logic. Schema migrations are version-controlled scripts that apply structural changes (such as creating tables, adding columns, or creating indexes) to a database incrementally and reproducibly across development, staging, and production environments.

In the Rust ecosystem, type-safe database toolkits like [sqlx](https://github.com/launchbadge/sqlx) and [diesel](https://github.com/diesel-rs/diesel) provide first-class support for writing, validating, and running database migrations.

---

## Why Versioned Migrations Matter

Without automated migrations, deploying updates requires manual SQL execution, leading to drift between developer environments, staging databases, and production clusters. Versioned migrations ensure:
1. **Reproducibility:** Every environment builds from the exact same baseline schema.
2. **Traceability:** Each change is timestamped or sequentially numbered, documenting *when* and *why* a schema evolved.
3. **Rollback Safety:** Up and down scripts allow you to cleanly reverse changes if a deployment fails.

---

## Defining a Migration Workflow

When working with SQLx, migrations are typically stored as plain `.sql` files in a `migrations/` directory at the root of your crate. 

### 1. Creating a Migration
Using the SQLx CLI, you generate a new timestamped migration file:
```bash
sqlx migrate add create_users_table
```
This creates a file under `migrations/<timestamp>_create_users_table.sql`.

### 2. Writing Up and Down Scripts
Here is an idiomatic PostgreSQL example for creating a user accounts table with UUID primary keys and timestamps:

```sql
-- Migration: Create users table
-- Up
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);

-- Down
DROP INDEX IF EXISTS idx_users_email;
DROP TABLE IF EXISTS users;
```

---

## Embedding and Running Migrations in Rust

To ensure your application automatically applies pending migrations upon startup, SQLx provides the `migrate!` macro, which embeds migration files directly into your compiled binary.

```rust
use sqlx::PgPool;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Establish database connection pool
    let pool = PgPool::connect(&std::env::var("DATABASE_URL")?).await?;

    // Run embedded migrations automatically on startup
    sqlx::migrate!("./migrations")
        .run(&pool)
        .await?;

    println!("Database migrations applied successfully.");
    Ok(())
}
```

---

## Common Pitfalls

- **Destructive Changes Without Backward Compatibility:** Renaming a column or dropping a table in a single deployment breaks running instances of older server versions. Always use multi-step deployments.
- **Forgetting Transactional Safety:** Ensure your migration tool runs migrations inside transactions where supported, preventing partial schema updates if a statement fails.
- **Hardcoding Environment-Specific Values:** Avoid referencing absolute paths, hardcoded ports, or specific database usernames inside migration scripts.

---

## Open-Source References

- [sqlx GitHub Repository](https://github.com/launchbadge/sqlx)
- [Diesel GitHub Repository](https://github.com/diesel-rs/diesel)
- [PostgreSQL Documentation: Data Definition](https://www.postgresql.org/docs/current/ddl.html)
