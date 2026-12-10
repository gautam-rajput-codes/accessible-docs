# Connection Security: TLS/SSL & Least-Privilege Roles

> **In this page:** Configure secure TLS/SSL database connections using SQLx and enforce least-privilege database user roles and permissions in PostgreSQL and SQLite to harden your Rust backend production deployments.

---

Production-ready backend services require defense-in-depth data security. Encryption in transit via TLS/SSL ensures that communication between your Rust application and the database server cannot be intercepted or tampered with. Concurrently, applying the principle of least-privilege via restricted database roles limits the blast radius if application credentials are ever compromised.

---

## Securing Database Connections with TLS/SSL

When using asynchronous database toolkits like [sqlx](https://github.com/launchbadge/sqlx), connection security is managed through connection string parameters or programmatic builder options. In production environments, you must enforce strict verification modes (`verify-full`) rather than relying on opportunistic encryption.

### Configuring SQLx with TLS (PostgreSQL)

```rust
use sqlx::postgres::PgPoolOptions;
use std::time::Duration;

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    // Enforce TLS with full certificate and hostname verification
    let database_url = "postgres://app_user:secure_password@db.internal:5432/mydb?sslmode=verify-full&sslrootcert=/etc/ssl/certs/ca-bundle.crt";

    let pool = PgPoolOptions::new()
        .max_connections(10)
        .acquire_timeout(Duration::from_secs(3))
        .connect(&database_url)
        .await?;

    println!("Successfully connected to database securely via TLS!");
    Ok(())
}
```

### Connection String Options Explained

| Parameter | Value | Description |
| :--- | :--- | :--- |
| `sslmode` | `verify-full` | Requires TLS and verifies that the server certificate is signed by a trusted CA and matches the hostname. |
| `sslrootcert` | `/path/to/ca.pem` | Path to the trusted root certificate authority bundle used to validate the database server. |

---

## Least-Privilege Database Roles and Permissions

Never connect your web backend to the database using administrative accounts (such as `postgres` or `root`). Instead, provision dedicated application roles with precise permissions restricted strictly to the tables and routines required.

### PostgreSQL Least-Privilege Setup

Execute these administrative SQL statements to set up a dedicated application role:

```sql
-- 1. Create a restricted application user
CREATE ROLE app_backend WITH LOGIN PASSWORD 'strong_application_secret';

-- 2. Revoke default public schema privileges
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON DATABASE mydb FROM PUBLIC;

-- 3. Grant connection and schema usage
GRANT CONNECT ON DATABASE mydb TO app_backend;
GRANT USAGE ON SCHEMA public TO app_backend;

-- 4. Grant table-specific CRUD permissions (Avoid GRANT ALL)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE users, posts TO app_backend;
GRANT USAGE, SELECT ON SEQUENCE users_id_seq, posts_id_seq TO app_backend;
```

### SQLite File Permissions

For embedded databases like SQLite, file system permissions enforce least-privilege access:

```bash
# Ensure only the application user owns and can read/write the SQLite database file
chown -R app_user:app_group /var/lib/myapp/
chmod 640 /var/lib/myapp/production.db
chmod 750 /var/lib/myapp/
```

---

## Common Pitfalls

- **Using `sslmode=prefer` or `disable` in Production:** Allows unencrypted fallback connections or plaintext transmission over public/internal networks. Always use `verify-full`.
- **Granting Superuser or `CREATEROLE` Rights:** Giving the application role table creation or user management capabilities allows remote code execution vulnerabilities to escalate into full server compromise.
- **Neglecting Sequence Permissions:** In PostgreSQL, granting `INSERT` on a table is insufficient if the application lacks `USAGE` and `SELECT` rights on the underlying auto-increment sequences, resulting in runtime constraint errors.
- **Hardcoding Secrets:** Storing database passwords in plain text inside source code or configuration files. Use environment variables or secure secret managers (e.g., Vault, AWS Secrets Manager).

---

## Open-Source References

- [sqlx GitHub Repository](https://github.com/launchbadge/sqlx) - Async SQL crate supporting PostgreSQL, MySQL, and SQLite with TLS support.
- [PostgreSQL Secure TCP/IP Connections](https://www.postgresql.org/docs/current/ssl-tcp.html) - Official documentation on configuring SSL certificates and verification levels.
- [Tokio Asynchronous Runtime](https://tokio.rs/) - Asynchronous runtime powering high-performance Rust network backends.
- [Diesel ORM Security Guide](https://diesel.rs/) - Safe, extensible ORM and query builder for Rust.
