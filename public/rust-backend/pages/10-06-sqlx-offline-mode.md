# Offline Mode & .sqlx Metadata for CI/CD

> **In this page:** Learn how SQLx verifies queries at compile time without a running database, leveraging `.sqlx` metadata files for seamless, secure CI/CD pipelines.

By default, SQLx requires a live database connection during compilation (`cargo build`) to verify your SQL queries against your database schema (`sqlx::query!` and `sqlx::query_as!`). However, in CI/CD environments or secure build containers, a running database server is often unavailable or undesirable. 

SQLx solves this with **Offline Mode**, caching query metadata into a `.sqlx/` directory so compilation can happen entirely offline.

---

## 1. Preparing and Generating `.sqlx` Metadata

To use offline mode, you must first generate the query metadata file while connected to a development database.

### Step A: Set the Database URL
Ensure your environment variable points to a running database:
```bash
export DATABASE_URL="postgres://postgres:password@localhost:5432/my_app_db"
```

### Step B: Run the Prepare Command
Run cargo sqlx prepare to inspect all `query!` and `query_as!` macros in your codebase, querying the database to record input/output types into `.sqlx/`:
```bash
cargo sqlx prepare
```
This generates a `.sqlx` folder containing JSON metadata files for each query. Commit this directory into version control (Git):
```bash
git add .sqlx/
git commit -m "chore: update SQLx offline query metadata"
```

---

## 2. Enabling Offline Mode in Cargo & Code

To instruct SQLx to skip live database checks and rely exclusively on the cached `.sqlx/` metadata during compilation, set the environment variable:

```bash
export SQLX_OFFLINE=true
```

You can also configure this persistently in your `.cargo/config.toml` so developers and CI pipelines automatically build offline when needed:

```toml
# .cargo/config.toml
[env]
SQLX_OFFLINE = "true"
```

---

## 3. Integrating into GitHub Actions CI/CD

Here is a streamlined GitHub Actions workflow snippet demonstrating how to build your Rust backend securely without spinning up a live PostgreSQL service container:

```yaml
name: Rust CI

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Set up Rust
        uses: dtolnay/rust-toolchain@stable

      - name: Build in SQLx Offline Mode
        env:
          SQLX_OFFLINE: "true"
        run: cargo build --verbose
```

---

## Common Pitfalls

- **Stale Metadata:** If you modify a SQL query or migrate your database schema, compilation will fail in offline mode until you regenerate the metadata (`cargo sqlx prepare` against a live DB and commit the updated `.sqlx` files).
- **Ignored `.sqlx` Directory:** Ensure your `.gitignore` does not inadvertently exclude the `.sqlx/` folder; it must be checked into git for CI/CD pipelines to access it.

---

## Open-Source References

- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx)
- [SQLx CLI Prepare Documentation](https://docs.rs/sqlx-cli/latest/sqlx_cli/)
