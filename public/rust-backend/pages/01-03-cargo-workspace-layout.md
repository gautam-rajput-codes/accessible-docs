# Cargo Workspaces & Project Layout for Backends

> **In this page:** Learn how to structure a production-grade Rust backend using Cargo workspaces, organizing your application into decoupled crates for domain logic, database access, and HTTP routing while maintaining clean dependency management.

---

## 1. Why Cargo Workspaces for Backends?

As a backend grows beyond a single script, dumping all code into `src/main.rs` leads to slow compilation times, tightly coupled modules, and poor separation of concerns. Cargo workspaces let you manage multiple related packages (crates) under a single root `Cargo.toml`. 

For a robust backend, separating concerns into distinct crates—such as an API server, a database persistence layer, and a shared domain/error crate—enables faster incremental builds, enforces strict boundaries, and simplifies unit/integration testing.

---

## 2. Standard Workspace Layout

A scalable backend workspace typically follows this directory structure:

```text
my-backend-service/
├── Cargo.toml
├── crates/
│   ├── api/          # Axum HTTP server & routing
│   ├── core/         # Domain models, errors, & business logic
│   └── db/           # SQLx / SeaORM persistence layer
└── migrations/       # SQL migrations (optional root level)
```

---

## 3. Defining the Root `Cargo.toml`

The root workspace `Cargo.toml` defines the workspace members and centralizes dependency versions using `[workspace.dependencies]` to ensure version consistency across all crates.

```toml
[workspace]
resolver = "2"
members = [
    "crates/api",
    "crates/core",
    "crates/db",
]

[workspace.dependencies]
tokio = { version = "1.38", features = ["full"] }
axum = "0.7"
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "chrono"] }
serde = { version = "1.0", features = ["derive"] }
thiserror = "1.0"
tracing = "0.1"
```

---

## 4. Configuring Member Crates

Each member crate references workspace dependencies using inheritance (`workspace = true`), avoiding version duplication.

### `crates/core/Cargo.toml`
```toml
[package]
name = "backend-core"
version = "0.1.0"
edition = "2021"

[dependencies]
serde = { workspace = true }
thiserror = { workspace = true }
```

### `crates/db/Cargo.toml`
```toml
[package]
name = "backend-db"
version = "0.1.0"
edition = "2021"

[dependencies]
backend-core = { path = "../core" }
sqlx = { workspace = true }
tokio = { workspace = true }
```

---

## 5. Common Pitfalls

- **Circular Dependencies:** Cargo workspaces do not allow cyclic dependencies between crates (e.g., `api` depending on `db` while `db` depends on `api`). Keep domain models in `core` and depend downwards.
- **Inconsistent Feature Flags:** Forgetting to enable required features (like `postgres` in SQLx) in member crates will cause compile errors. Centralize feature definitions where possible.

---

## ## Open-Source References

- [Cargo Workspaces Documentation](https://doc.rust-lang.org/cargo/reference/workspaces.html)
- [Tokio Async Runtime](https://github.com/tokio-rs/tokio) (MIT)
- [Axum Web Framework](https://github.com/tokio-rs/axum) (MIT)
- [SQLx SQL Toolkit](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
