# Batch Inserts & Bulk Operations with UNNEST

> **In this page:** Learn how to perform high-performance bulk inserts and batch updates in PostgreSQL using SQL arrays, Rust vectors, and `sqlx` with the `UNNEST` operator.

When building high-throughput backend services in Rust, inserting or updating thousands of rows one-by-one introduces severe network latency and database connection overhead. While ORMs or simple query builders often generate individual `INSERT` statements in a loop, PostgreSQL provides a powerful vectorized approach: passing Rust vectors as native SQL arrays and expanding them on the database side using `UNNEST`.

---

## Why Use UNNEST for Bulk Operations?

Instead of sending 1,000 separate network round trips for 1,000 row inserts, `UNNEST` allows you to send a single parameterized query containing flat arrays (e.g., `Vec<String>`, `Vec<i32>`). PostgreSQL receives these arrays, transforms them into virtual relational tables in memory, and performs the batch insertion or bulk upsert (`ON CONFLICT`) in a single execution plan.

### Advantages:
- **Reduced Round Trips:** Drops database communication overhead from $O(N)$ to $O(1)$.
- **Parameter Safety:** Fully compatible with SQL injection protection through prepared statements and typed bindings.
- **Transaction Efficiency:** Minimizes lock contention duration on target tables.

---

## Practical Implementation with SQLx

Below is a complete, idiomatic example using `sqlx` and PostgreSQL arrays to efficiently insert multiple user records in a single query.

### Cargo.toml Dependencies

```toml
[dependencies]
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "chrono"] }
tokio = { version = "1.0", features = ["full"] }
chrono = { version = "0.4", features = ["serde"] }
```

### Rust Backend Code

```rust
use sqlx::PgPool;

#[derive(Debug)]
pub struct NewUser {
    pub username: String,
    pub email: String,
    pub age: i32,
}

pub async fn bulk_insert_users(pool: &PgPool, users: &[NewUser]) -> Result<u64, sqlx::Error> {
    if users.is_empty() {
        return Ok(0);
    }

    // Unzip the struct slice into separate vectors for database binding
    let mut usernames = Vec::with_capacity(users.len());
    let mut emails = Vec::with_capacity(users.len());
    let mut ages = Vec::with_capacity(users.len());

    for user in users {
        usernames.push(&user.username);
        emails.push(&user.email);
        ages.push(user.age);
    }

    // Execute the bulk insert using UNNEST
    let query = r#"
        INSERT INTO users (username, email, age, created_at)
        SELECT * FROM UNNEST($1::text[], $2::text[], $3::int[], $4::timestamptz[])
    "#;

    // For simplicity, generate a current timestamp vector matching length
    let now = chrono::Utc::now();
    let timestamps: Vec<_> = (0..users.len()).map(|_| now).collect();

    let result = sqlx::query(query)
        .bind(&usernames)
        .bind(&emails)
        .bind(&ages)
        .bind(&timestamps)
        .execute(pool)
        .await?;

    Ok(result.rows_affected())
}
```

### Corresponding PostgreSQL DDL

```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    age INT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## Common Pitfalls

1. **Mismatched Array Lengths:** If any vector passed to `UNNEST` has a different length than the others, PostgreSQL throws a runtime array dimension mismatch error. Always ensure all bound slices share the exact same length.
2. **Handling Empty Collections:** Passing empty slices to `UNNEST($1::text[], ...)` without type casts or conditional checks can cause PostgreSQL query parser type ambiguity errors. Always guard your batch functions to return early if the input collection is empty.
3. **Excessive Payload Size:** While `UNNEST` handles thousands of rows efficiently, sending multi-megabyte payloads in a single SQL statement can bloat memory usage on both the Rust application and PostgreSQL server. Batch large streams into chunks of 1,000 to 5,000 rows.

---

## Open-Source References

- [tokio-rs/sqlx Repository (MIT / Apache-2.0)](https://github.com/launchbadge/sqlx)
- [PostgreSQL Table Functions Documentation - UNNEST](https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-TABLEFUNCTIONS)
- [tokio-rs/tokio Async Runtime (MIT)](https://github.com/tokio-rs/tokio)
