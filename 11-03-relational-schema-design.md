# Designing Relational Schemas: Keys & Indexes

> **In this page:** Learn how to design robust relational database schemas in Rust backends using PostgreSQL and SQLite, focusing on primary keys, foreign keys, unique constraints, and high-performance indexing strategies.

---

Relational database design forms the foundation of reliable backend applications. When building Rust services with [sqlx](https://github.com/launchbadge/sqlx) or [diesel](https://github.com/diesel-rs/diesel), well-structured keys and indexes guarantee data integrity, enforce business rules, and ensure query performance scales efficiently as datasets grow.

## Primary Keys and Identity

A primary key uniquely identifies every row in a table. In modern Rust backends, primary keys typically take one of two forms: auto-incrementing 64-bit integers (`BIGSERIAL` in Postgres, `INTEGER PRIMARY KEY` in SQLite) or UUIDs (version 4 or version 7).

```sql
-- PostgreSQL: Auto-incrementing BigInt Primary Key
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- SQLite: Integer Primary Key (automatically rowid alias)
CREATE TABLE users_sqlite (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

### UUID v7 vs Serial Integers
- **`BIGSERIAL` / `INTEGER`**: Compact, fast join performance, but predictable (enabling enumeration attacks) and hard to distribute across sharded databases without coordination.
- **UUID v7**: Time-ordered UUIDs (standardized in RFC 9562) combine global uniqueness with time-locality, making them ideal for clustered indexes and distributed Rust microservices without write amplification.

---

## Foreign Keys and Referential Integrity

Foreign keys maintain referential integrity between related entities. They prevent orphaned records and formalize relationships (one-to-many, many-to-many) at the database level rather than relying solely on application-layer validation.

```sql
CREATE TABLE posts (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    CONSTRAINT fk_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);
```

### Cascade Actions
- `ON DELETE CASCADE`: Deleting a parent user automatically deletes all associated posts.
- `ON DELETE RESTRICT` (default): Prevents deleting a parent record if child records still reference it.
- `ON DELETE SET NULL`: Sets the foreign key column to `NULL` if the parent is deleted (requires nullable columns).

---

## Indexing Strategies for Performance

Indexes accelerate `SELECT`, `WHERE`, `JOIN`, and `ORDER BY` operations by creating ordered lookup structures (typically B-Trees). However, every index adds overhead to `INSERT`, `UPDATE`, and `DELETE` operations because the index must be maintained.

### 1. Single-Column and Unique Indexes
Unique indexes enforce business constraints (like unique email addresses) while simultaneously providing fast O(log n) lookups.

```sql
CREATE UNIQUE INDEX idx_users_email ON users(email);
```

### 2. Composite (Multi-Column) Indexes
When queries filter or sort by multiple columns, order matters. The leftmost prefix rule applies: an index on `(user_id, status, created_at)` can accelerate queries filtering by `user_id`, or `user_id AND status`, but not `status` alone.

```sql
CREATE INDEX idx_posts_user_status ON posts(user_id, status);
```

### 3. Partial Indexes
Partial indexes index only a subset of rows meeting a specific condition. This dramatically reduces index size and write overhead when queries frequently target a small active subset (e.g., active sessions or pending jobs).

```sql
CREATE INDEX idx_pending_jobs ON background_jobs(run_at) 
WHERE status = 'pending';
```

---

## Common Pitfalls

1. **Over-Indexing**: Adding an index to every column slows down writes and bloats storage. Only index columns used frequently in `WHERE`, `JOIN`, `ORDER BY`, or `GROUP BY` clauses.
2. **Ignoring Leftmost Prefix Rule**: In composite indexes, querying on the second column without the first column renders the index ineffective for that query.
3. **Implicit Type Conversions**: Querying a `VARCHAR` column with an integer parameter (or vice versa) forces a sequential table scan, bypassing indexes entirely.

---

## Open-Source References

- [PostgreSQL Documentation: Indexes](https://www.postgresql.org/docs/current/indexes.html)
- [Sqlx GitHub Repository](https://github.com/launchbadge/sqlx)
- [Diesel Documentation: Associations and Schemas](https://diesel.rs/)
