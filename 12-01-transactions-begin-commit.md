# Database Transactions with begin() & commit()

> **In this page:** Learn how to manage database transactions safely in Rust using SQLx and Diesel. We cover transaction scopes, explicit commits, automatic rollbacks on scope exit, and error handling for concurrent modifications.

---

When building robust backends, multiple database operations often need to execute as an all-or-nothing unit of work. If any step fails, all previous changes must be undone (rolled back) to maintain data integrity. A **database transaction** guarantees this atomicity through ACID properties.

In Rust, asynchronous database libraries like **SQLx** and ORMs like **Diesel** provide ergonomic, type-safe abstractions over database transactions using RAII (Resource Acquisition Is Initialization) guards and explicit method calls.

---

## 1. Transactions in SQLx

SQLx allows you to start a transaction by calling `.begin()` on a connection or connection pool (`Pool<Postgres>` or `Pool<Sqlite>`). The returned `Transaction` object implements `Executor`, allowing you to run queries just like a normal connection.

### Basic Transaction Lifecycle

```rust
use sqlx::{PgPool, Error};

async fn transfer_funds(
    pool: &PgPool,
    from_account: i64,
    to_account: i64,
    amount: i64,
) -> Result<(), Error> {
    // 1. Begin the transaction
    let mut tx = pool.begin().await?;

    // 2. Debit the sender
    sqlx::query!(
        "UPDATE accounts SET balance = balance - $1 WHERE id = $2",
        amount,
        from_account
    )
    .execute(&mut *tx)
    .await?;

    // 3. Credit the receiver
    sqlx::query!(
        "UPDATE accounts SET balance = balance + $1 WHERE id = $2",
        amount,
        to_account
    )
    .execute(&mut *tx)
    .await?;

    // 4. Commit the transaction explicitly
    tx.commit().await?;

    Ok(())
}
```

> [!IMPORTANT]
> If a `Transaction` goes out of scope without `.commit()` being called explicitly, SQLx **automatically rolls back** the transaction. This prevents accidental partial updates if an early `return` or error occurs.

---

## 2. Transactions in Diesel

Diesel handles transactions synchronously (or asynchronously with features) via the `Connection::transaction` closure wrapper. This ensures that committing or rolling back happens automatically based on whether the closure returns `Ok` or `Err`.

### Closure-Based Transactions

```rust
use diesel::prelude::*;
use diesel::result::Error;

fn create_user_with_profile(
    conn: &mut PgConnection,
    new_username: &str,
    bio: &str,
) -> Result<i32, Error> {
    conn.transaction(|conn| {
        // Insert user
        let user_id: i32 = diesel::insert_into(users::table)
            .values(users::username.eq(new_username))
            .returning(users::id)
            .get_result(conn)?;

        // Insert corresponding profile
        diesel::insert_into(profiles::table)
            .values((
                profiles::user_id.eq(user_id),
                profiles::bio.eq(bio),
            ))
            .execute(conn)?;

        Ok(user_id)
    })
}
```

If the closure returns `Err`, Diesel issues a `ROLLBACK`. If it returns `Ok`, it issues a `COMMIT`.

---

## 3. Common Pitfalls & Best Practices

1. **Holding Transactions Too Long:** Transactions hold locks on database rows and pages. Avoid performing external HTTP requests, heavy CPU computations, or user prompts inside a transaction block.
2. **Deadlocks:** When two transactions acquire locks in opposing orders, the database will abort one. Design your application to access resources in a consistent, deterministic order.
3. **Isolation Levels:** Default isolation levels (e.g., Read Committed) prevent dirty reads, but you may need Serializable or Repeatable Read levels for financial ledgers to prevent race conditions.

---

## Open-Source References

- [SQLx Repository & Documentation (MIT / Apache-2.0)](https://github.com/launchbadge/sqlx)
- [Diesel Documentation (MIT / Apache-2.0)](https://github.com/diesel-rs/diesel)
- [PostgreSQL Concurrency Control Documentation](https://www.postgresql.org/docs/current/mvcc.html)
