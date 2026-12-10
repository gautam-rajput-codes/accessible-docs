# Batch Inserts & Bulk Operations with UNNEST

> **In this page:** Learn how to perform high-performance bulk inserts and batch updates in PostgreSQL using SQLx, Diesel, and the `UNNEST` SQL function. We explore binding Rust slices to PostgreSQL arrays, optimizing round-trips, and handling large data sets efficiently.

---

When inserting or updating thousands of rows in a database backend, sending individual `INSERT` queries in a loop introduces massive network latency and transaction overhead (the N+1 insert problem). Constructing a single multi-row `INSERT INTO table VALUES (...), (...), (...)` query can help, but parameterized query statement limits (e.g., 65,535 parameters in PostgreSQL) and SQL query string compilation overhead make it difficult for large batches.

PostgreSQL's **`UNNEST`** function combined with Rust slices provides an elegant, highly optimized solution. By passing Rust `Vec` types as native array parameters (`TEXT[]`, `INT4[]`, etc.) and unnesting them inside a single SQL query, you achieve maximum throughput with minimal memory allocation.

---

## 1. The N+1 Insert Problem vs. Bulk Operations

Consider inserting 10,000 user records. Executing 10,000 separate database round-trips can take several seconds and exhaust connection pools. 

Using `UNNEST`, you send the entire batch in **one** round-trip. PostgreSQL parses the arrays in memory and executes a set-returning operation that feeds directly into an `INSERT` or `UPDATE` statement.

---

## 2. Batch Inserts with SQLx and UNNEST

SQLx natively maps Rust vectors (e.g., `Vec<String>`, `Vec<i32>`, `Vec<chrono::DateTime<Utc>>`) to PostgreSQL array types.

### Example: Bulk Inserting Users

```rust
use sqlx::{PgPool, Error};

pub async fn bulk_insert_users(
    pool: &PgPool,
    usernames: &[String],
    emails: &[String],
    age_groups: &[i32],
) -> Result<u64, Error> {
    // Execute a single query using UNNEST to unpack slices into relational rows
    let result = sqlx::query!(
        r#"
        INSERT INTO users (username, email, age_group)
        SELECT * FROM UNNEST($1::text[], $2::text[], $3::int4[])
        "#,
        usernames,
        emails,
        age_groups
    )
    .execute(pool)
    .await?;

    Ok(result.rows_affected())
}
```

### Explanation of the SQL Query
1. **`$1::text[]`**: Binds the `usernames` slice as a one-dimensional PostgreSQL text array, explicitly cast to ensure correct type resolution.
2. **`UNNEST(...)`**: Expands the arrays into a table of rows. If `$1` has 500 elements, `UNNEST` produces 500 rows with columns corresponding to each array argument.
3. **`SELECT * FROM UNNEST(...)`**: Feeds the unpacked relational rows directly into the `INSERT INTO` clause.

---

## 3. Bulk Upsert (INSERT ON CONFLICT) with UNNEST

`UNNEST` shines brightest during bulk synchronization or upsert operations where existing records must be updated if a unique key conflict occurs.

```rust
use sqlx::{PgPool, Error};

pub async fn bulk_upsert_inventory(
    pool: &PgPool,
    skus: &[String],
    quantities: &[i32],
    prices: &[rust_decimal::Decimal],
) -> Result<u64, Error> {
    let result = sqlx::query!(
        r#"
        INSERT INTO inventory (sku, quantity, price)
        SELECT * FROM UNNEST($1::text[], $2::int4[], $3::numeric[])
        ON CONFLICT (sku) DO UPDATE 
        SET 
            quantity = EXCLUDED.quantity,
            price = EXCLUDED.price,
            updated_at = NOW()
        "#,
        skus,
        quantities,
        prices
    )
    .execute(pool)
    .await?;

    Ok(result.rows_affected())
}
```

---

## 4. Batch Operations in Diesel

While Diesel does not use PostgreSQL array parameters in the exact same manner as SQLx, Diesel provides robust multi-row insert builders via `.values(&vec_of_records)` which automatically generate optimized multi-row `INSERT` statements up to query parameter limits.

```rust
use diesel::prelude::*;
use crate::schema::users;

#[derive(Insertable)]
#[diesel(table_name = users)]
struct NewUser<'a> {
    username: &'a str,
    email: &'a str,
}

pub fn batch_insert_diesel(
    conn: &mut PgConnection,
    new_users: &[NewUser<'_>],
) -> Result<usize, diesel::result::Error> {
    diesel::insert_into(users::table)
        .values(new_users)
        .execute(conn)
}
```

---

## 5. Common Pitfalls & Best Practices

1. **Array Length Mismatch:** All array arguments passed to `UNNEST` must have matching lengths. If `$1` has 100 items and `$2` has 99 items, PostgreSQL will throw a runtime error. Validate slice lengths in Rust before executing.
2. **Parameter Limits:** PostgreSQL supports up to 65,535 parameters per query. If batching very large collections (e.g., 20,000 rows with 4 columns = 80,000 parameters), chunk your vectors into smaller batches of 5,000 to 10,000 rows.
3. **Transaction Wrapping:** Always wrap batch operations inside an explicit transaction (`pool.begin().await?`) so that a failure midway rolls back partial inserts.

---

## Open-Source References

- [SQLx Query Macro & Array Binding Documentation (MIT / Apache-2.0)](https://github.com/launchbadge/sqlx)
- [PostgreSQL UNNEST Function Documentation](https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-TABLEFUNCTIONS)
- [Diesel Insertable & Bulk Operations Guide (MIT / Apache-2.0)](https://github.com/diesel-rs/diesel)
