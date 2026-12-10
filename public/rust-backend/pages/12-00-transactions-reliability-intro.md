# Transactions & Database Reliability

> **In this page:** Learn how to manage database transactions, ACID guarantees, and concurrent reliability in Rust backends using SQLx and relational databases.

## Introduction to Database Transactions

In high-concurrency web applications, maintaining data integrity is paramount. When multiple operations must succeed or fail as a single atomic unit, database transactions come into play. A reliable transaction follows the **ACID** properties:
- **Atomicity**: All operations succeed or none do, preventing partial updates.
- **Consistency**: The database transitions from one valid state to another, respecting all constraints.
- **Isolation**: Concurrent transactions execute without interfering with each other unexpectedly.
- **Durability**: Once a transaction is committed, its changes survive system crashes or restarts.

In Rust backend architectures—typically powered by `tokio`, `axum`, and `sqlx`—handling transactions safely requires leveraging Rust's ownership and type system to prevent connection leaks, orphaned transactions, and silent rollbacks.

---

## Managing Transactions with SQLx

The `sqlx` crate provides robust, compile-time checked queries and explicit transaction management through the `Transaction` type and pool begin methods.

```rust
use sqlx::{PgPool, Postgres, Transaction, Error};

async fn transfer_funds(
    pool: &PgPool,
    from_account: i64,
    to_account: i64,
    amount: i64,
) -> Result<(), Error> {
    // Begin a new asynchronous transaction
    let mut tx: Transaction<'_, Postgres> = pool.begin().await?;

    // Debit sender account with balance check
    sqlx::query!(
        "UPDATE accounts SET balance = balance - $1 WHERE id = $2 AND balance >= $1",
        amount,
        from_account
    )
    .execute(&mut *tx)
    .await?;

    // Credit receiver account
    sqlx::query!(
        "UPDATE accounts SET balance = balance + $1 WHERE id = $2",
        amount,
        to_account
    )
    .execute(&mut *tx)
    .await?;

    // Commit the transaction explicitly
    tx.commit().await?;

    Ok(())
}
```

---

## Isolation Levels & Concurrency Anomalies

SQL databases support different transaction isolation levels to balance concurrency against consistency guarantees:

1. **Read Uncommitted**: Lowest isolation level; vulnerable to dirty reads.
2. **Read Committed**: Default in many relational databases like PostgreSQL; prevents dirty reads.
3. **Repeatable Read**: Prevents non-repeatable reads and ensures stable reads within a transaction.
4. **Serializable**: Highest isolation; strictly prevents all concurrency anomalies by enforcing strict serialization.

You can configure isolation levels per transaction in SQLx using SQL commands:

```sql
SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;
```

---

## Common Pitfalls

- **Implicit Rollbacks on Drop**: If a `Transaction` goes out of scope without `commit()` being called, `sqlx` automatically rolls back the transaction. While safe against panics, relying on drop rollback for normal error control can hide bugs. Always handle results and commit explicitly.
- **Long-Running Transactions**: Holding locks across slow external API calls or heavy CPU workloads starves the database connection pool, leading to thread exhaustion and request timeouts.
- **Deadlocks**: When two concurrent transactions acquire locks in opposing orders, the database engine aborts one to resolve the cycle. Your Rust backend must handle `sqlx::Error::Database` errors and implement retry logic where appropriate.

---

## Open-Source References

- [tokio-rs/axum](https://github.com/tokio-rs/axum) - Ergonomic and modular web framework for Rust.
- [launchbadge/sqlx](https://github.com/launchbadge/sqlx) - Async, pure-Rust SQL crate featuring compile-time checked queries.
- [tokio-rs/tokio](https://github.com/tokio-rs/tokio) - Asynchronous runtime for Rust.
- [PostgreSQL Documentation](https://www.postgresql.org/docs/) - Official reference for ACID compliance and transaction isolation levels.
