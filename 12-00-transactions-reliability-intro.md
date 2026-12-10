# Transactions & Database Reliability

> **In this page:** Learn how to guarantee data integrity, ACID compliance, and concurrency control in Rust backend applications using open-source database crates like **[SQLx](https://github.com/launchbadge/sqlx)** and **[SeaORM](https://github.com/SeaQL/sea-orm)** running on **[Tokio](https://github.com/tokio-rs/tokio)**.

---

In backend development, single-query operations are rarely sufficient. Real-world workflows—such as transferring funds between bank accounts, placing an ecommerce order with inventory reduction, or provisioning user profiles—require multiple database statements to succeed or fail as a single atomic unit. Transactions protect your database from partial failures and inconsistent states.

---

## 1. ACID Properties in Rust Backends

Relational databases guarantee reliability through the ACID model, which Rust database drivers expose safely through explicit transaction scopes:

1. **Atomicity**: All operations in a transaction succeed, or none do. If an error occurs halfway through, changes automatically roll back.
2. **Consistency**: Transactions transition the database from one valid schema state to another, enforcing all foreign keys and constraints.
3. **Isolation**: Concurrent transactions execute without interfering with each other, governed by isolation levels (e.g., Read Committed, Repeatable Read, Serializable).
4. **Durability**: Once committed, committed changes survive crashes or power failures via write-ahead logging (WAL).

---

## 2. Managing Transactions with SQLx

With **[SQLx](https://github.com/launchbadge/sqlx)**, transactions are managed by acquiring a `Transaction` from a connection pool. Rust's ownership model guarantees that queries executed inside a transaction borrow the transaction handle exclusively.

```rust
use sqlx::{Pool, Postgres, Error};

pub async fn transfer_funds(
    pool: &Pool<Postgres>,
    from_account: i64,
    to_account: i64,
    amount: i64,
) -> Result<(), Error> {
    // 1. Begin an atomic transaction
    let mut tx = pool.begin().await?;

    // 2. Debit the sender
    sqlx::query!(
        "UPDATE accounts SET balance = balance - $1 WHERE id = $2 AND balance >= $1",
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

    // 4. Commit transaction successfully
    tx.commit().await?;

    Ok(())
}
```

If any `.await?` question mark operator returns an `Err` prior to `tx.commit()`, the `Transaction` object drops out of scope and SQLx automatically issues a `ROLLBACK`.

---

## 3. Common Pitfalls & Concurrency Hazards

- **Deadlocks**: Occur when two concurrent transactions lock resources in opposite orders. Mitigate deadlocks by acquiring row locks in a consistent, deterministic order (e.g., sorting account IDs before locking).
- **Long-Running Transactions**: Holding transactions open while performing external API calls or heavy CPU computations starves connection pools and bloats transaction logs. Keep transaction scopes as short as possible.
- **Isolation Level Mismatches**: Be aware of race conditions like phantom reads or non-repeatable reads when dealing with high-frequency financial ledgers. Use `SERIALIZABLE` or explicit row-level locking (`SELECT ... FOR UPDATE`) when absolute strictness is required.

---

## Open-Source References

- **[SQLx Repository](https://github.com/launchbadge/sqlx)**: Pure-Rust async SQL crate with compile-time checked queries and transaction wrappers.
- **[Tokio Runtime](https://github.com/tokio-rs/tokio)**: Asynchronous runtime executing concurrent database tasks.
- **[PostgreSQL Documentation](https://www.postgresql.org/docs/)**: Official reference on MVCC, isolation levels, and concurrency control.
