# Offline Mode & .sqlx Metadata for CI/CD

> **In this page:** Learn how to configure SQLx offline mode and generate `.sqlx` query metadata so that CI/CD pipelines can build compile-time checked queries without needing a running PostgreSQL instance.

---

SQLx's compile-time checked macros (`query!` and `query_as!`) provide incredible type safety by inspecting your database schema during compilation. However, this introduces a major challenge in CI/CD pipelines: your CI server must spin up a live PostgreSQL container, run migrations, and maintain database state before `cargo build` or `cargo test` can even run.

**SQLx Offline Mode** solves this by caching query metadata into a `.sqlx/` directory in your project repository. During offline builds (such as in restricted CI environments), SQLx reads from these cached query representations instead of connecting to a live database.

---

## How Offline Mode Works

Normally, when you run `cargo build`, SQLx queries the database specified in `DATABASE_URL` to verify SQL validity. When offline mode is enabled:

1. **Query Preparation**: You run `cargo sqlx prepare` while connected to a running database. SQLx inspects all macro queries in your codebase and serializes their expected inputs and outputs into JSON files inside a `.sqlx/` folder.
2. **Offline Compilation**: When `SQLX_OFFLINE=true` is set (or configured in `Cargo.toml`), SQLx bypasses live database connection attempts and uses the cached `.sqlx` metadata files to validate queries.

---

## Preparing and Storing `.sqlx` Metadata

To prepare your project for offline compilation, ensure you have the `sqlx-cli` installed and a running database containing your latest migrations.

### Step 1: Ensure a Running Database & Migrations
Make sure your local development database is up to date:

```bash
# Run database migrations
sqlx migrate run
```

### Step 2: Generate the Metadata Files
Run the `cargo sqlx prepare` command. This compiles your crate and writes query metadata JSON files into the `.sqlx` directory:

```bash
cargo sqlx prepare
```

> [!IMPORTANT]
> Always commit the `.sqlx/` directory into version control (Git). Your CI/CD pipeline relies on these files to compile the application without a database.

---

## Configuring Cargo for Automatic Offline Fallback

You can configure Cargo to automatically enable offline mode by setting `SQLX_OFFLINE = true` in your `.cargo/config.toml` file. This prevents developers or CI runners from needing manual environment variable exports:

```toml
# .cargo/config.toml
[env]
SQLX_OFFLINE = "true"
```

Alternatively, you can pass the environment variable directly in your build commands:

```bash
SQLX_OFFLINE=true cargo build --release
```

---

## Integrating with CI/CD Pipelines (GitHub Actions)

In a typical CI/CD workflow, you do not need to install PostgreSQL or run migrations just to compile your Rust backend. Here is an idiomatic GitHub Actions workflow snippet:

```yaml
name: CI

on:
  push:
    branches: [ "main" ]
  pull_request:
    branches: [ "main" ]

env:
  CARGO_TERM_COLOR: always

jobs:
  build:
    name: Build & Test (SQLx Offline)
    runs-on: ubuntu-latest
    
    steps:
      - name: Checkout Repository
        uses: actions/checkout@v4

      - name: Install Rust Toolchain
        uses: dtolnay/rust-toolchain@stable

      - name: Cache Cargo Dependencies
        uses: Swatinem/rust-cache@v2

      - name: Build with SQLx Offline Mode
        # Explicitly set SQLX_OFFLINE=true to avoid requiring a live Postgres instance
        env:
          SQLX_OFFLINE: true
        run: cargo build --verbose

      - name: Run Tests
        env:
          SQLX_OFFLINE: true
        run: cargo test --verbose
```

---

## Common Pitfalls & Troubleshooting

1. **"Mismatched Query Metadata" Error**:
   If you modify a SQL query in your Rust code (e.g., adding a column or changing a WHERE clause) and forget to run `cargo sqlx prepare`, your CI build will fail with a metadata mismatch error. Always run `cargo sqlx prepare` after modifying any query macro.
   
2. **Ignoring `.sqlx/` in `.gitignore`**:
   Never add `.sqlx/` to your `.gitignore` file. If the `.sqlx` folder is missing in CI, offline compilation will fail because the cached metadata cannot be found.

3. **Schema Drift**:
   Ensure that your migration files match your development database when running `cargo sqlx prepare`. Running prepare against an outdated schema will cache stale query definitions.

---

## Open-Source References

- **SQLx GitHub Repository**: [launchbadge/sqlx](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
- **SQLx Offline Guide**: [SQLx Documentation - Offline Mode](https://docs.rs/sqlx/latest/sqlx/macro.query.html#offline-mode)
