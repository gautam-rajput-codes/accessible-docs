# Isolation Levels, Locking & Race Conditions

> **In this page:** Master database isolation levels, pessimistic and optimistic locking strategies, and how to prevent race conditions safely in concurrent Rust backends using `sqlx`.

---

## 1. Understanding Transaction Isolation Levels

When multiple database transactions run concurrently, performance tradeoffs dictate how much transactions can see of each other's uncommitted or newly committed changes. The SQL standard defines four isolation levels:

1. **Read Uncommitted:** Lowest isolation; allows dirty reads. Avoid in financial or state-critical Rust backends.
2. **Read Committed:** Prevents dirty reads. Transactions only see committed data. This is the default in PostgreSQL and SQLite.
3. **Repeatable Read:** Prevents dirty and non-repeatable reads. If a transaction reads a row, subsequent reads in the same transaction see the exact same values, even if another transaction modified them.
4. **Serializable:** Highest isolation level. Ensures transactions execute as if strictly serialized, preventing phantom reads and race conditions entirely, though at the cost of concurrency and potential serialization failures.

---

## 2. Setting Isolation Levels with `sqlx`

In Rust, using `sqlx`, you can explicitly set the isolation level when beginning a transaction:

```rust
use sqlx::{PgPool, Transaction, Postgres};

async fn transfer_funds(pool: &PgPool, from_id: i64, to_id: i64, amount: i64) -> Result<(), sqlx::Error> {
    // Begin transaction with Serializable isolation to prevent race conditions
    let mut tx: Transaction<'_, Postgres> = pool.begin().await?;
    
    sqlx::query("SET TRANSACTION ISOLATION LEVEL SERIALIZABLE")
        .execute(&mut *tx)
        .await?;

    // Perform balance check and updates safely...
    let current_balance: (i64,) = sqlx::query_as("SELECT balance FROM accounts WHERE id = $1")
        .bind(from_id)
        .fetch_one(&mut *tx)
        .await?;

    if current_balance.0 < amount {
        tx.rollback().await?;
        return Err(sqlx::Error::RowNotFound);
    }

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

---

## 3. Pessimistic vs. Optimistic Locking

### Pessimistic Locking (`FOR UPDATE`)
Pessimistic locking assumes conflicts are likely and locks rows immediately upon reading them so other transactions cannot modify or delete them until the current transaction commits or rolls back.

```sql
-- Lock the row exclusively until the transaction ends
SELECT id, balance FROM accounts WHERE id = 42 FOR UPDATE;
```

### Optimistic Locking (Version Numbers)
Optimistic locking assumes conflicts are rare. Instead of database locks, a version column is incremented on every update. If the version has changed when writing back, the update fails, signaling a retry.

```rust
async fn update_user_profile(pool: &PgPool, user_id: i64, new_bio: &str, current_version: i32) -> Result<bool, sqlx::Error> {
    let result = sqlx::query(
        "UPDATE users SET bio = $1, version = version + 1 WHERE id = $2 AND version = $3"
    )
    .bind(new_bio)
    .bind(user_id)
    .bind(current_version)
    .execute(pool)
    .await?;

    // If rows_affected is 0, another transaction updated the row concurrently
    Ok(result.rows_affected() > 0)
}
```

---

## 4. Common Pitfalls

- **Deadlocks:** Occur when two transactions acquire locks in opposing orders (e.g., Tx1 locks A then B; Tx2 locks B then A). Design a consistent lock ordering across your application code.
- **Serialization Failures (`40001` in PostgreSQL):** Under `SERIALIZABLE` isolation, concurrent writes can trigger serialization anomalies. Your Rust backend must catch these errors and implement retry logic with exponential backoff.
- **Long-Running Transactions:** Keeping transactions open while performing network I/O or heavy computations starves connection pools and holds row locks indefinitely, plummeting throughput.

---

## Open-Source References

- [sqlx GitHub Repository](https://github.com/launchbadge/sqlx) - Async SQL crate for Rust
- [PostgreSQL Concurrency Documentation](https://www.postgresql.org/docs/current/mvcc.html) - Official guide on MVCC and isolation levels
- [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio) - Foundation for async Rust backends
