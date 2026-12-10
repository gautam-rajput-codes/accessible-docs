# Connection Security: TLS/SSL & Least-Privilege Roles

> **In this page:** Learn how to secure database connections in Rust using TLS/SSL encryption with `sqlx` and `rustls`, enforce strict least-privilege database roles, and protect sensitive credentials in production.

---

In production backend architectures, securing the connection between your Rust application and your database is just as important as securing HTTP traffic. This requires two complementary defense-in-depth strategies: **Transport Layer Security (TLS)** to encrypt data in transit across networks, and **Least-Privilege Role-Based Access Control (RBAC)** to restrict database permissions to only what each service component requires.

In the Rust ecosystem, `sqlx` provides first-class support for TLS configurations using `rustls`, ensuring memory safety without relying on C-based OpenSSL bindings.

---

## 1. Configuring TLS/SSL in SQLx (`rustls`)

By default, database connections over untrusted networks (such as cloud VPC cross-zone links or public internet connections) are vulnerable to interception and man-in-the-middle (MITM) attacks. 

When connecting via `sqlx`, you can enforce secure TLS connections using the `rustls` backend by configuring `PgConnectOptions`:

```rust
use sqlx::postgres::{PgConnectOptions, PgPoolOptions, PgSslMode};
use std::str::FromStr;

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    // Parse connection options or build programmatically
    let mut options = PgConnectOptions::from_str("postgres://app_user:secret@db.internal:5432/production_db")?
        .ssl_mode(PgSslMode::Require); // Enforce TLS

    // For custom CA certificates (e.g. internal root CAs or self-signed certs in staging):
    // options = options.ssl_root_cert_path("/etc/ssl/certs/internal-ca.pem");

    let pool = PgPoolOptions::new()
        .max_connections(10)
        .connect_with(options)
        .await?;

    println!("Successfully connected to database with TLS enabled!");
    Ok(())
}
```

### Connection String TLS Parameters
You can also configure SSL behavior directly inside your connection string URL:
- `sslmode=disable`: Do not use TLS.
- `sslmode=prefer`: Attempt TLS if supported by server, fallback to unencrypted (avoid in production).
- `sslmode=require`: Require TLS; fail if connection cannot be encrypted.
- `sslmode=verify-ca`: Require TLS and verify the server certificate against trusted CAs.
- `sslmode=verify-full`: Require TLS, verify CA, and verify that the server hostname matches the certificate.

---

## 2. Implementing Least-Privilege Database Roles

A common security anti-pattern is connecting your web application to the database using the superuser (`postgres`) or database owner account. If an attacker achieves SQL injection or Remote Code Execution, they gain full administrative control over the entire database cluster.

Instead, enforce the principle of least privilege by creating distinct roles with granular table-level and operation-level permissions:

```sql
-- 1. Create a read-write role for the application backend
CREATE ROLE app_writer WITH LOGIN PASSWORD 'strong_app_password_here';

-- 2. Grant connection to the target database
GRANT CONNECT ON DATABASE production_db TO app_writer;
GRANT USAGE ON SCHEMA public TO app_writer;

-- 3. Grant table-specific DML privileges (SELECT, INSERT, UPDATE, DELETE)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_writer;

-- 4. Automatically grant privileges on future tables created by migrations
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_writer;

-- 5. Grant usage on sequences (crucial for auto-incrementing serial primary keys)
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_writer;
```

> [!IMPORTANT]
> Migrations (`sqlx-cli` or embedded migrations) should **not** run using the `app_writer` role. Instead, run migrations using a separate CI/CD migration user with schema definition (`DDL`) privileges, while your runtime application uses a restricted `DML`-only role.

---

## 3. Common Pitfalls & Security Checklist

When deploying database security measures in production, watch out for these frequent mistakes:

1. **Bypassing Certificate Verification**: Setting `sslmode=require` encrypts traffic but does not verify server identity against a trusted CA root, leaving connections vulnerable to sophisticated MITM spoofing. Use `verify-full` in production.
2. **Hardcoding Credentials**: Never store database passwords or TLS private keys in source code or unencrypted configuration files. Inject them via environment variables or secret managers (e.g., Vault, AWS Secrets Manager).
3. **Stale Connection Pools on Certificate Rotation**: When database TLS certificates rotate, persistent connection pools may fail or hold stale trust chains until restarted or re-initialized.

---

## Open-Source References

- [`sqlx` GitHub Repository](https://github.com/launchbadge/sqlx)
- [`rustls` TLS Library](https://github.com/rustls/rustls)
- [PostgreSQL Client Authentication & SSL Docs](https://www.postgresql.org/docs/current/ssl-tcp.html)
