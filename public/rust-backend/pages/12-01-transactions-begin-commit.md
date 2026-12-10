# Database Transactions with begin() & commit()

> **In this page:** Master atomic operations in Rust backend services using `sqlx` and `sea-orm` transactions, handling rollbacks, isolation levels, and concurrent consistency safely.

## Introduction to ACID Transactions

In modern backend engineering, ensuring data integrity across multiple dependent operations is critical. A database transaction bundles a sequence of SQL queries into a single logical unit of work adhering to **ACID** properties (Atomicity, Consistency, Isolation, Durability). 

In Rust, asynchronous database toolkits like `sqlx` and `sea-orm` provide explicit transaction handles (`Transaction<'c, DB>` or `DatabaseTransaction`) that safely manage connection leasing, automatic rollbacks on drop, and explicit commits.

---

## Implementing Transactions with SQLx

Using `sqlx`, transactions are initiated via `pool.begin().await`. If the transaction goes out of scope without an explicit `.commit().await`, it automatically rolls back, preventing partial data writes.

```rust
use sqlx::{PgPool, Error};

async fn transfer_funds(
    pool: &PgPool,
    from_account: i64,
    to_account: i64,
    amount: i64,
) -> Result<(), Error> {
    // Begin the transaction
    let mut tx = pool.begin().await?;

    // Debit sender
    sqlx::query(
        "UPDATE accounts SET balance = balance - $1 WHERE id = $2 AND balance >= $1"
    )
    .bind(amount)
    .bind(from_account)
    .execute(&mut *tx)
    .await?;

    // Credit receiver
    sqlx::query(
        "UPDATE accounts SET balance = balance + $1 WHERE id = $2"
    )
    .bind(amount)
    .bind(to_account)
    .execute(&mut *tx)
    .await?;

    // Explicitly commit the transaction
    tx.commit().await?;

    Ok(())
}
```

---

## Transactions in Sea-ORM

`Sea-ORM` builds on top of SQLx, providing high-level Entity models and closure-based transactions via `DatabaseConnection::transaction`.

```rust
use sea_orm::*;

async fn create_user_with_profile(
    db: &DatabaseConnection,
    username: &str,
    bio: &str,
) -> Result<i32, DbErr> {
    db.transaction::<_, i32, DbErr>(&|txn| {
        Box::pin(async move {
            let user = user::ActiveModel {
                username: Set(username.to_owned()),
                ..Default::default()
            }.insert(txn).await?;

            profile::ActiveModel {
                user_id: Set(user.id),
                bio: Set(bio.to_owned()),
            }.insert(txn).await?;

            Ok(user.id)
        })
    }).await
}
```

---

## Common Pitfalls & Best Practices

1. **Deadlocks**: Always lock resources in a consistent, deterministic order across concurrent workers (e.g., sort account IDs before locking).
2. **Long-Running Transactions**: Avoid holding transactions open during slow external API calls or heavy CPU computations, as this exhausts connection pools and locks database rows.
3. **Implicit Rollbacks**: Relying solely on Drop for rollbacks can mask errors; always handle `.commit()` explicitly and check for `Result` errors.

---

## Open-Source References

- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx)
- [Sea-ORM Documentation](https://www.sea-ql.org/SeaORM/)
- [PostgreSQL Concurrency Control Docs](https://www.postgresql.org/docs/current/mvcc.html)
- [Tokio Asynchronous Runtime](https://tokio.rs/)
