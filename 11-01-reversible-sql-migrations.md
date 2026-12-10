# Writing Reversible SQL Migrations

> **In this page:** Learn how to write robust, bidirectional SQL migrations in Rust database toolkits (SQLx and Diesel) that safely upgrade and downgrade database schemas without downtime or data corruption.

Database schemas evolve continuously. When shipping backend applications in Rust using toolkits like **SQLx** or **Diesel**, maintaining a reliable migration history is essential for deployments, testing, and continuous integration. A reversible migration guarantees that every structural change (UP) has a corresponding counterpart (DOWN) to roll back the state cleanly.

---

## Why Reversible Migrations Matter

In production environments, automated deployment pipelines apply pending migrations during startup or release. If a deployment fails halfway through, or if a bug requires rolling back a release, irreversible migrations leave the database in an ambiguous, broken state. 

Reversible migrations ensure:
1. **Zero-Downtime Rollbacks:** Safely revert breaking schema changes during incident response.
2. **Deterministic Test Environments:** Tear down and rebuild test databases instantly.
3. **Team Synchronization:** Every developer runs the exact same forward and backward state transitions locally.

---

## Writing Reversible Migrations in SQLx

SQLx uses plain `.sql` files organized into timestamped pairs (`_up.sql` and `_down.sql`) or embedded migrations.

### Up Migration (`migrations/20261210000001_create_users_up.sql`)
```sql
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(64) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
```

### Down Migration (`migrations/20261210000001_create_users_down.sql`)
```sql
DROP INDEX IF EXISTS idx_users_email;
DROP TABLE IF EXISTS users;
```

> [!IMPORTANT]
> Always drop dependent objects (indices, triggers, foreign keys) in the `down` script *before* dropping the parent table, and mirror them in reverse order.

---

## Writing Reversible Migrations in Diesel

Diesel uses structured migration directories containing separate `up.sql` and `down.sql` files managed via the Diesel CLI (`diesel migration generate`).

### Up Migration (`migrations/2026-12-10-000001_create_posts/up.sql`)
```sql
CREATE TABLE posts (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    body TEXT,
    published BOOLEAN NOT NULL DEFAULT FALSE
);
```

### Down Migration (`migrations/2026-12-10-000001_create_posts/down.sql`)
```sql
DROP TABLE posts;
```

---

## Common Pitfalls & Best Practices

- **Destructive Operations:** Dropping columns or tables in a `down` migration is data-destructive. Ensure backups exist before running rollbacks in production.
- **Additive Changes First:** When splitting complex schema changes, add nullable columns or new tables in one migration, backfill data in the next, and enforce constraints later.
- **Idempotency Check:** Where possible, write robust guards like `DROP TABLE IF EXISTS` or `DROP INDEX IF EXISTS` to prevent partial failure panics.

---

## Open-Source References

- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
- [Diesel Migrations Guide](https://diesel.rs/guides/getting-started) (MIT / Apache-2.0)
- [Tokio Async Runtime](https://github.com/tokio-rs/tokio) (MIT)
