# Isolation Levels, Locking & Race Conditions

> **In this page:** Understand database transaction isolation levels (Read Committed, Repeatable Read, Serializable), pessimistic vs. optimistic locking, and how to handle race conditions safely in concurrent Rust applications using SQLx and database transactions.

## Understanding Transaction Concurrency

In high-throughput Rust backend services, multiple asynchronous requests frequently read and mutate shared database records simultaneously. Without proper transaction isolation and locking, concurrent writes lead to severe data anomalies such as:
- **Dirty Reads**: Reading uncommitted data from another concurrent transaction that subsequently rolls back.
- **Non-Repeatable Reads**: Reading the same row twice within a transaction and getting different data because another transaction modified it in the interim.
- **Phantom Reads**: Executing a range query, having another transaction insert new rows matching the criteria, and seeing "phantom" new rows upon re-querying.

SQL standard defines four isolation levels to prevent these anomalies: **Read Uncommitted**, **Read Committed**, **Repeatable Read**, and **Serializable**.

## Configuring Isolation Levels in SQLx

When executing critical workflows (e.g., bank transfers, inventory checkout), you must explicitly set transaction isolation levels to guarantee consistency. The following example demonstrates beginning a transaction with `Serializable` isolation in SQLx:

```rust
use sqlx::{PgPool, Transaction, Error};

async fn transfer_funds(pool: &PgPool, from_id: i64, to_id: i64, amount: i64) -> Result<(), Error> {
    // Begin transaction
    let mut tx: Transaction<'_, sqlx::Postgres> = pool.begin().await?;

    // Set transaction isolation level explicitly
    sqlx::query("SET TRANSACTION ISOLATION LEVEL SERIALIZABLE")
        .execute(&mut *tx)
        .await?;

    // Check balance
    let current_balance: (i64,) = sqlx::query_as(
        "SELECT balance FROM accounts WHERE id = $1"
    )
    .bind(from_id)
    .fetch_one(&mut *tx)
    .await?;

    if current_balance.0 < amount {
        tx.rollback().await?;
        return Err(Error::RowNotFound); // Or custom insufficient funds error
    }

    // Deduct and credit
    sqlx::query("UPDATE accounts SET balance = balance - $1 WHERE id = $2")
        .bind(amount)
        .bind(from_id)
        .execute(&mut *tx)
        .await?;

    sqlx::query("UPDATE accounts SET balance = balance + $1 WHERE id = $2")
        .bind(amount)
        .bind(to_id)
        .execute(&mut *tx)
        .await?;

    tx.commit().await?;
    Ok(())
}
```

## Pessimistic vs. Optimistic Locking

### 1. Pessimistic Locking (`SELECT ... FOR UPDATE`)
Pessimistic locking acquires exclusive row locks immediately during a read query. Other transactions attempting to read or modify the locked rows will block until the transaction completes.

```sql
-- Lock the row until transaction commits or rolls back
SELECT id, stock FROM inventory WHERE id = 42 FOR UPDATE;
```

### 2. Optimistic Concurrency Control (OCC)
Optimistic locking assumes conflicts are rare. It uses a version column or timestamp to detect concurrent modifications without holding locks:

```sql
-- Update only if version matches
UPDATE inventory 
SET stock = stock - 1, version = version + 1 
WHERE id = 42 AND version = 3;
```
If zero rows are updated, a concurrent modification occurred, and the transaction must retry or abort.

## Common Pitfalls

1. **Deadlocks**: Occur when two transactions acquire locks in opposing orders (e.g., Tx1 locks A then B; Tx2 locks B then A). Always acquire locks in a consistent, deterministic order across your application code.
2. **Excessive Locking**: Using `SERIALIZABLE` or `FOR UPDATE` indiscriminately reduces system throughput and creates connection pool starvation under high concurrency.
3. **Ignoring Serialization Failures**: Under `Serializable` or optimistic locking, database drivers may return serialization failure errors (`40001` in PostgreSQL). Always implement retry logic for transient conflicts.

## Open-Source References

- [SQLx Asynchronous SQL Crate](https://github.com/launchbadge/sqlx)
- [PostgreSQL Concurrency Control Documentation](https://www.postgresql.org/docs/current/mvcc.html)
- [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio)
- [Diesel ORM Concurrency Guide](https://github.com/diesel-rs/diesel)
- [SeaORM Documentation](https://github.com/SeaQL/sea-orm)
