# Installing PostgreSQL & sqlx-cli

> **In this page:** Setting up a local PostgreSQL database instance, installing the `sqlx-cli` migration and introspection tool using Cargo, configuring environment variables, and avoiding common setup pitfalls.

---

## 1. Introduction to PostgreSQL & SQLx CLI

When building robust backend applications in Rust, **PostgreSQL** provides a battle-tested, ACID-compliant relational database backend, while **SQLx** (`launchbadge/sqlx`) offers compile-time checked queries without an ORM overhead. To manage database migrations, create databases, and run introspection, SQLx provides a dedicated command-line utility: `sqlx-cli`.

---

## 2. Installing PostgreSQL

Before using `sqlx-cli`, you need a running PostgreSQL server instance. Depending on your operating system, you can install PostgreSQL via your system package manager:

### Ubuntu / Debian
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl enable --now postgresql
```

### macOS (Homebrew)
```bash
brew update
brew install postgresql@15
brew services start postgresql@15
```

### Verifying Installation & Creating a User
Once installed, connect to the default postgres shell to create a dedicated developer user and database:

```bash
sudo -u postgres psql
```

Inside the SQL prompt:
```sql
CREATE USER rust_user WITH CREATEDB PASSWORD 'secure_password';
CREATE DATABASE my_app_db OWNER rust_user;
\q
```

---

## 3. Installing `sqlx-cli`

The `sqlx-cli` tool manages database lifecycles and migrations. Because SQLx supports multiple database drivers (PostgreSQL, SQLite, MySQL), installing it with *only* PostgreSQL support significantly reduces compilation time and avoids optional heavy dependencies (like SQLite or libmysqlclient).

Install `sqlx-cli` using Cargo with the appropriate feature flags:

```bash
cargo install sqlx-cli --no-default-features --features postgres
```

> [!TIP]
> If you encounter compilation issues related to OpenSSL or libpq on Linux, ensure development headers are installed (`sudo apt install libpq-dev libssl-dev`).

---

## 4. Configuring Environment Variables

SQLx commands (`sqlx database create`, `sqlx migrate run`) look for a `DATABASE_URL` environment variable. Create a `.env` file in the root of your Rust workspace:

```toml
# .env
DATABASE_URL=postgres://rust_user:secure_password@localhost:5432/my_app_db
```

To ensure your application automatically loads this file during development, you can use crates like `dotenvy`:

```toml
# Cargo.toml
[dependencies]
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "macros"] }
tokio = { version = "1.0", features = ["full"] }
dotenvy = "0.15"
```

---

## 5. Common Pitfalls

- **Missing Feature Flags:** Installing `sqlx-cli` with default features attempts to build SQLite, MySQL, and TLS backends simultaneously, which can fail if system libraries are missing. Always specify `--no-default-features --features postgres`.
- **Incorrect Connection URL:** Ensure the role permissions match the credentials in `DATABASE_URL`. If authentication fails, check `pg_hba.conf` to verify local connections allow `md5` or `scram-sha-256` password authentication.
- **Forgetting to Create the Database:** Running migrations before creating the database results in connection refused or database does not exist errors. Always run `sqlx database create` first.

---

## Open-Source References

- **SQLx Repository:** [https://github.com/launchbadge/sqlx](https://github.com/launchbadge/sqlx)
- **PostgreSQL Official Documentation:** [https://www.postgresql.org/docs/](https://www.postgresql.org/docs/)
- **Tokio Async Runtime:** [https://github.com/tokio-rs/tokio](https://github.com/tokio-rs/tokio)
