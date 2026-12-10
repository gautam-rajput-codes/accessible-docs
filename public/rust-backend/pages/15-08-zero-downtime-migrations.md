# Zero-Downtime Schema Migrations in Production

> **In this page:** Learn how to perform safe, zero-downtime database schema migrations in Rust backend applications using SQLx and Diesel, following the Expand-and-Contract pattern to prevent production outages.

## Introduction

In high-availability production environments, modifying database schemas incorrectly can result in table locks, query failures, and severe downtime. Zero-downtime migrations ensure that older and newer versions of your Rust application can run concurrently against the database without breaking changes.

---

## The Expand-and-Contract Pattern

To safely evolve schemas without downtime, break changes into distinct phases:

1. **Expand**: Add new columns or tables while keeping legacy structures intact. Backfill historical data asynchronously.
2. **Migrate**: Deploy updated Rust code that dual-writes to both schemas and reads from the new structure (with appropriate fallbacks).
3. **Contract**: Remove legacy columns or tables only after all legacy application instances have been completely decommissioned.

---

## Step-by-Step Example: Safe Column Evolution with SQLx

Directly renaming or altering active columns causes immediate errors in running application nodes. Instead, follow a multi-step migration workflow.

### Step 1: Expand (Add the New Column)

Create an additive migration that introduces the new schema element as nullable or with a default value:

```sql
-- migrations/20261210000001_expand_users_email.sql
ALTER TABLE users ADD COLUMN email_v2 VARCHAR(255);
```

### Step 2: Implement Dual-Write Logic in Rust

Using `sqlx`, update your repository layer to write to both columns during the transition period:

```rust
// src/repositories/user_repo.rs
use sqlx::PgPool;

pub async fn update_user_email(
    pool: &PgPool,
    user_id: i64,
    new_email: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query!(
        r#"
        UPDATE users 
        SET email = $1, email_v2 = $1, updated_at = NOW() 
        WHERE id = $2
        "#,
        new_email,
        user_id
    )
    .execute(pool)
    .await?;
    
    Ok(())
}
```

### Step 3: Backfill and Read Migration

Run a background worker task to populate `email_v2` for historical records where `email_v2 IS NULL`. Once backfilled, update read queries to pull from `email_v2`.

### Step 4: Contract (Remove the Legacy Column)

Once telemetry confirms 100% traffic is running on the new application version, drop the old column:

```sql
-- migrations/20261210000002_contract_users_email.sql
ALTER TABLE users DROP COLUMN email;
```

---

## Managing Schema Safety with Diesel

When using `diesel`, manage generated schemas carefully via `diesel.toml` to avoid unexpected type mismatches during multi-phase deployments:

```toml
# diesel.toml
[print_schema]
file = "src/schema.rs"
custom_type_derives = ["diesel::query_builder::QueryId"]
```

Ensure that any intermediate schema state compiles cleanly across application nodes during rolling deployments.

---

## Common Pitfalls

- **Exclusive Table Locks**: Executing heavy `ALTER TABLE` statements acquires exclusive locks that block all reads and writes. Prefer non-blocking operations or split changes into smaller atomic migrations.
- **`NOT NULL` Constraints Without Defaults**: Adding a `NOT NULL` constraint to a populated table without a default value will fail immediately. Always add columns as nullable, backfill data, and add the constraint in a later migration.
- **Enum Type Alterations**: Adding or removing variants in native database enums can be restrictive. Many production systems prefer storing enums as `VARCHAR` with application-level validation during zero-downtime transitions.

---

## Open-Source References

- [sqlx GitHub Repository](https://github.com/launchbadge/sqlx)
- [diesel GitHub Repository](https://github.com/diesel-rs/diesel)
- [Sea-ORM Documentation](https://www.sea-ql.org/SeaORM/)
- [PostgreSQL Documentation on Online Operations](https://www.postgresql.org/docs/current/sql-altertable.html)
