# Cargo Workspaces & Project Layout for Backends

> **In this page:** Learn how to structure a production-grade Rust backend using Cargo workspaces, organizing crates by domain logic, shared error types, database layers, and binary entrypoints while maintaining fast compilation and clean boundaries.

---

As a Rust backend scales beyond a single binary, organizing code into a **Cargo Workspace** becomes essential. A well-structured workspace separates your HTTP transport layer, database operations, shared domain models, and background workers into discrete crates, improving compilation times, testability, and code maintainability.

## Why Cargo Workspaces for Backends?

A monolithic Rust backend often ends up with a giant `src/` directory containing mixed concerns—axum handlers, SQLx queries, and domain logic tangled together. By splitting your project into multiple workspace crates:
- **Compilation Speed**: Cargo only recompiles crates whose dependencies or source files have changed.
- **Enforced Boundaries**: Rust's module system and crate visibility rules prevent your database layer from accidentally depending on your HTTP router.
- **Independent Testing**: You can test your core domain logic and database queries without spinning up an HTTP server.

## Recommended Backend Project Layout

A production-grade Rust backend workspace typically follows a clean layered architecture:

```text
my-backend/
├── Cargo.toml                  # Workspace manifest
├── crates/
│   ├── api/                    # HTTP Server (Axum / Tower)
│   │   ├── Cargo.toml
│   │   └── src/main.rs
│   ├── core/                   # Domain logic & business rules
│   │   ├── Cargo.toml
│   │   └── src/lib.rs
│   ├── db/                     # Database access layer (SQLx / SeaORM)
│   │   ├── Cargo.toml
│   │   └── src/lib.rs
│   └── common/                 # Shared errors, config, & utilities
│       ├── Cargo.toml
│       └── src/lib.rs
└── migrations/                 # SQL database migrations
```

## Configuring the Workspace Manifest

The root `Cargo.toml` defines the workspace members, shared compiler profiles, and common dependency versions (using workspace inheritance to keep versions synchronized).

```toml
[workspace]
resolver = "2"
members = [
    "crates/api",
    "crates/core",
    "crates/db",
    "crates/common",
]

[workspace.package]
edition = "2021"
authors = ["Backend Team <engineering@example.com>"]
license = "MIT"
repository = "https://github.com/example/my-backend"

[workspace.dependencies]
tokio = { version = "1.38", features = ["full"] }
axum = "0.7"
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "chrono", "uuid"] }
serde = { version = "1.0", features = ["derive"] }
thiserror = "2.0"
tracing = "0.1"
uuid = { version = "1.8", features = ["v4", "serde"] }
chrono = { version = "0.4", features = ["serde"] }

[profile.release]
opt-level = 3
lto = true
codegen-units = 1
panic = "abort"
```

## Defining Workspace Crates

### 1. Common Crate (`crates/common`)
Houses shared error types, logging configuration, and environment setup. Other crates depend on `common` but `common` depends on minimal external infrastructure.

```toml
[package]
name = "backend-common"
version.workspace = true
edition.workspace = true

[dependencies]
serde.workspace = true
thiserror.workspace = true
tracing.workspace = true
```

### 2. Database Crate (`crates/db`)
Encapsulates database connection pooling and SQL queries (using [sqlx](https://github.com/launchbadge/sqlx)). It exposes repository traits or functions without knowing anything about HTTP requests.

```toml
[package]
name = "backend-db"
version.workspace = true
edition.workspace = true

[dependencies]
sqlx.workspace = true
tokio.workspace = true
backend-common = { path = "../common" }
uuid.workspace = true
chrono.workspace = true
```

### 3. Core Domain Crate (`crates/core`)
Contains core business logic, domain entities, and service traits. It depends on `backend-db` for data access interfaces and `backend-common` for shared errors.

```toml
[package]
name = "backend-core"
version.workspace = true
edition.workspace = true

[dependencies]
backend-common = { path = "../common" }
backend-db = { path = "../db" }
serde.workspace = true
tokio.workspace = true
```

### 4. API Crate (`crates/api`)
The binary entrypoint (`src/main.rs`) that wires together [axum](https://github.com/tokio-rs/axum), [tokio](https://github.com/tokio-rs/tokio), and middleware layers from [tower](https://github.com/tower-rs/tower). It depends on all other crates.

```toml
[package]
name = "backend-api"
version.workspace = true
edition.workspace = true

[dependencies]
axum.workspace = true
tokio.workspace = true
tower.version = "0.5"
tower-http = { version = "0.6", features = ["trace", "cors"] }
backend-common = { path = "../common" }
backend-core = { path = "../core" }
backend-db = { path = "../db" }
tracing.workspace = true
```

## Common Pitfalls

- **Circular Dependencies**: Cargo workspaces strictly prohibit circular dependencies between crates (e.g., `api` depending on `core` while `core` depends on `api`). Push shared types down into `common` or `db`.
- **Duplicate Dependency Versions**: Avoid specifying different versions of the same crate in individual `Cargo.toml` files. Always use `version.workspace = true` to inherit versions from the root workspace manifest.
- **Over-Splitting**: Don't create a new crate for every single file. Group by functional boundaries (database, core logic, HTTP transport).

## Open-Source References

- [Cargo Workspaces Documentation](https://doc.rust-lang.org/cargo/reference/workspaces.html)
- [Tokio Async Runtime](https://github.com/tokio-rs/tokio)
- [Axum Web Framework](https://github.com/tokio-rs/axum)
- [SQLx Database Toolkit](https://github.com/launchbadge/sqlx)
- [Tower Service Abstractions](https://github.com/tower-rs/tower)
