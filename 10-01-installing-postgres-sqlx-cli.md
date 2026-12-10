# Installing PostgreSQL & sqlx-cli

> **In this page:** Learn how to install PostgreSQL, configure local database credentials, and set up `sqlx-cli` for compile-time verified database migrations in Rust using open-source tooling.

---

## 1. Introduction to PostgreSQL and SQLx

When building robust backend services in Rust, **PostgreSQL** is widely chosen as a production-grade relational database due to its reliability, rich feature set, and ACID compliance. To interact with PostgreSQL safely and efficiently, we use **SQLx** (`launchbadge/sqlx`), an async, pure-Rust SQL crate that performs query validation at compile time without relying on a Domain-Specific Language (DSL).

To manage database migrations and inspect schema changes, SQLx provides a companion CLI tool: `sqlx-cli`.

---

## 2. Installing PostgreSQL

Depending on your operating system, you can install PostgreSQL using your system's package manager:

### Ubuntu / Debian
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
```

### macOS (Homebrew)
```bash
brew install postgresql@15
brew services start postgresql@15
```

### Starting and Verifying the Service
Ensure the PostgreSQL server is running and accessible:
```bash
# On systemd-based Linux distributions
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Verify connection
psql --version
```

---

## 3. Configuring Database User and Credentials

By default, PostgreSQL creates a `postgres` superuser. For local development, it is best practice to create a dedicated database user and a local development database:

```bash
# Connect to the default postgres shell
sudo -u postgres psql
```

Inside the `psql` prompt, execute the following SQL commands:

```sql
-- Create a new database user
CREATE USER rust_user WITH PASSWORD 'secure_password_123';

-- Create the application database
CREATE DATABASE rust_app_dev OWNER rust_user;

-- Grant all privileges on the database to the user
GRANT ALL PRIVILEGES ON DATABASE rust_app_dev TO rust_user;

\q
```

---

## 4. Installing `sqlx-cli`

`sqlx-cli` is the command-line utility used for creating databases, running migrations, and preparing offline query data (`sqlx-data.json`). 

Install it via Cargo, explicitly disabling default features and enabling only `postgres` and `rustls-tls` (or `native-tls`) to keep compilation lean:

```bash
cargo install sqlx-cli --no-default-features --features rustls,postgres
```

Verify the installation:
```bash
sqlx --version
```

---

## 5. Configuring Environment Variables

SQLx commands and your Rust application require a database connection URL. Create a `.env` file in the root of your Rust workspace:

```toml
# .env
DATABASE_URL=postgres://rust_user:secure_password_123@localhost:5432/rust_app_dev
```

> [!IMPORTANT]
> Never commit your `.env` file containing production credentials to version control. Add `.env` to your `.gitignore` file.

---

## 6. Common Pitfalls

- **Authentication Failure (`SCRAM-SHA-256` or `peer` authentication):** On Linux, `psql` defaults to `peer` authentication for the system user. If SQLx fails to connect with password credentials, ensure your `pg_hba.conf` allows `md5` or `scram-sha-256` local connections, or set the correct `DATABASE_URL` with explicit credentials.
- **Mismatched CLI Version:** Always ensure your globally installed `sqlx-cli` version closely matches the `sqlx` crate version specified in your `Cargo.toml` to prevent migration format or offline metadata discrepancies.

---

## ## Open-Source References

- [launchbadge/sqlx GitHub Repository](https://github.com/launchbadge/sqlx)
- [PostgreSQL Official Documentation](https://www.postgresql.org/docs/)
- [Rust `sqlx` crate on crates.io](https://crates.io/crates/sqlx)
