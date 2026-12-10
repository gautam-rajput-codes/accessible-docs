# Query Performance Analysis with EXPLAIN ANALYZE

> **In this page:** Learn how to inspect, diagnose, and optimize slow database queries in Rust backend applications using PostgreSQL and SQLite's `EXPLAIN ANALYZE` tool, integrated cleanly via SQLx and Diesel.

## Understanding Execution Plans

When your Axum or Actix-web backend experiences database latency, guessing the bottleneck is inefficient. Both PostgreSQL and SQLite provide the `EXPLAIN ANALYZE` statement (or `EXPLAIN QUERY PLAN` in SQLite), which executes the query and returns the query planner's execution steps, actual row counts, and execution times in milliseconds.

### PostgreSQL: EXPLAIN ANALYZE

In PostgreSQL, prepending `EXPLAIN ANALYZE` actually runs the query while gathering timing metrics:

```sql
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT users.id, users.email, orders.total
FROM users
JOIN orders ON users.id = orders.user_id
WHERE orders.total > 150.00;
```

### SQLite: EXPLAIN QUERY PLAN

SQLite uses a slightly different syntax for analyzing query performance and index usage:

```sql
EXPLAIN QUERY PLAN
SELECT users.id, users.email, orders.total
FROM users
JOIN orders ON users.id = orders.user_id
WHERE orders.total > 150.00;
```

---

## Executing EXPLAIN from Rust (SQLx)

You can programmatically fetch query execution plans during integration tests or admin diagnostics using [sqlx](https://github.com/launchbadge/sqlx):

```rust
use sqlx::Row;
use sqlx::PgPool;

async fn analyze_slow_query(pool: &PgPool) -> Result<(), sqlx::Error> {
    let explain_sql = "EXPLAIN (ANALYZE, FORMAT TEXT) SELECT * FROM users WHERE email = $1";
    
    let rows = sqlx::query(explain_sql)
        .bind("user@example.com")
        .fetch_all(pool)
        .await?;

    for row in rows {
        let plan_line: String = row.get(0);
        tracing::info!(target: "db_metrics", "{}", plan_line);
    }

    Ok(())
}
```

---

## Common Pitfalls

1. **Mutating Queries in Production:** Running `EXPLAIN ANALYZE` on `INSERT`, `UPDATE`, or `DELETE` statements *modifies data*. Always wrap analysis of mutating queries inside an explicit transaction and rollback:
   ```rust
   let mut tx = pool.begin().await?;
   sqlx::query("EXPLAIN ANALYZE UPDATE users SET active = true WHERE id = 1")
       .execute(&mut *tx)
       .await?;
   tx.rollback().await?;
   ```
2. **Ignoring Shared Buffers and I/O:** Look beyond execution time. High buffer cache hits (`shared hit=...`) vs disk reads (`shared read=...`) reveal whether your working set fits in RAM.
3. **Parameter Binding Discrepancies:** Query plans can change dramatically depending on bind parameters (parameter sniffing). Always test with realistic production parameter distributions.

---

## Open-Source References

- [PostgreSQL EXPLAIN Documentation](https://www.postgresql.org/docs/current/using-explain.html)
- [SQLite Query Planner Documentation](https://www.sqlite.org/queryplanner.html)
- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx)
- [Diesel ORM Documentation](https://diesel.rs/)
