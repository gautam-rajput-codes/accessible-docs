# Query Performance Analysis with EXPLAIN ANALYZE

> **In this page:** Learn how to profile and optimize database queries in Rust backend applications using PostgreSQL and SQLite `EXPLAIN ANALYZE` commands, interpret execution plans, identify sequential scans, and leverage indexes with open-source crates like `sqlx` and `diesel`.

---

When building high-performance Rust web services using async runtimes like [Tokio](https://github.com/tokio-rs/tokio) and web frameworks like [Axum](https://github.com/tokio-rs/axum), database query latency often becomes the primary bottleneck. Even with connection pooling from [SQLx](https://github.com/launchbadge/sqlx) or [Diesel](https://github.com/diesel-rs/diesel), an unindexed query can degrade throughput under load.

The `EXPLAIN ANALYZE` statement is your primary diagnostic tool. It instructs the database engine to execute the query, measure actual execution time, inspect row counts, and output the query execution plan.

---

## 1. Running EXPLAIN ANALYZE in Rust

You can execute `EXPLAIN ANALYZE` directly against your database using SQLx or Diesel to log execution plans or build custom administrative dashboards.

### Example: Profiling with SQLx

```rust
use sqlx::{Row, PgPool};

async fn analyze_slow_query(pool: &PgPool, user_id: i64) -> Result<(), sqlx::Error> {
    // Prefix your query with EXPLAIN ANALYZE (or EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) in Postgres)
    let query = "EXPLAIN ANALYZE SELECT * FROM orders WHERE user_id = $1 AND status = 'pending'";
    
    let rows = sqlx::query(query)
        .bind(user_id)
        .fetch_all(pool)
        .await?;

    println!("--- Query Execution Plan ---");
    for row in rows {
        // PostgreSQL returns plan lines in the first column named QUERY PLAN
        let plan_line: String = row.get(0);
        println!("{}", plan_line);
    }

    Ok(())
}
```

---

## 2. Interpreting Execution Plans

An execution plan reveals how the database traverses tables and indexes. Key terms to look for include:

*   **Seq Scan (Sequential Scan):** The database inspects every single row in the table. On large tables, this is a major performance hazard.
*   **Index Scan / Index Only Scan:** The database uses a B-Tree or Hash index to locate rows directly, drastically reducing disk I/O and CPU time.
*   **Cost:** PostgreSQL estimates cost in arbitrary units based on disk page fetches and CPU operations (`startup_cost..total_cost`).
*   **Actual Time:** Real execution time in milliseconds. Always compare estimated rows vs. actual rows (`rows=... loops=...`).

### Sample PostgreSQL Output

```text
                                                        QUERY PLAN                                                         
---------------------------------------------------------------------------------------------------------------------------
 Seq Scan on orders  (cost=0.00..1834.00 rows=5 width=152) (actual time=12.450..45.120 loops=1)
   Filter: ((status = 'pending'::text) AND (user_id = 42))
   Rows Removed by Filter: 49995
 Planning Time: 0.142 ms
 Execution Time: 45.210 ms
```

*Diagnosis:* A Sequential Scan checked 50,000 rows to find only 5 matches, resulting in a 45ms execution time.

---

## 3. Fixing Bottlenecks with Indexes

To eliminate sequential scans, create targeted indexes using migrations or direct DQL.

```sql
-- Create a composite index matching the filter predicates
CREATE INDEX idx_orders_user_status ON orders (user_id, status);
```

Re-running `EXPLAIN ANALYZE` after indexing yields an optimized plan:

```text
                                                         QUERY PLAN                                                          
-----------------------------------------------------------------------------------------------------------------------------
 Index Scan using idx_orders_user_status on orders  (cost=0.29..8.31 rows=5 width=152) (actual time=0.035..0.048 loops=1)
   Index Cond: ((user_id = 42) AND (status = 'pending'::text))
 Planning Time: 0.185 ms
 Execution Time: 0.082 ms
```

Execution time drops from `45.2ms` to `0.08ms`—a 500x speedup!

---

## 4. Common Pitfalls

1.  **Blindly trusting estimates:** Statistics can become stale. Always use `ANALYZE table_name;` to update database statistics if plans diverge from reality.
2.  **Over-indexing:** Every index speeds up reads but slows down `INSERT`, `UPDATE`, and `DELETE` operations because index trees must be maintained.
3.  **Function wrappers on columns:** Writing `WHERE EXTRACT(YEAR FROM created_at) = 2026` prevents the database from using standard column indexes unless you create an expression index (`CREATE INDEX ... ON orders ((EXTRACT(YEAR FROM created_at)));`).

---

## Open-Source References

*   [Tokio Async Runtime](https://github.com/tokio-rs/tokio)
*   [Axum Web Framework](https://github.com/tokio-rs/axum)
*   [SQLx Async SQL Toolkit](https://github.com/launchbadge/sqlx)
*   [Diesel Safe ORM & Query Builder](https://github.com/diesel-rs/diesel)
*   [PostgreSQL Documentation: USING EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)
*   [SQLite Documentation: EXPLAIN QUERY PLAN](https://www.sqlite.org/eqp.html)
