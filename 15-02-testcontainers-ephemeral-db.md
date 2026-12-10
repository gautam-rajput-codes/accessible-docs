# Ephemeral Test Databases with testcontainers

> **In this page:** Learn how to write robust, isolated integration tests in Rust using `testcontainers` and SQLx or Diesel, spinning up ephemeral Docker containers for PostgreSQL and SQLite on demand.

Integration tests that touch a database often suffer from state pollution, flaky shared connections, or complex cleanup logic. The `testcontainers` ecosystem allows Rust tests to programmatically provision real, isolated database containers (like PostgreSQL) during test execution and tear them down automatically when tests finish.

## 1. Adding Dependencies

To use `testcontainers` alongside an async runtime and SQLx, add the required dev-dependencies to your `Cargo.toml`:

```toml
[package]
name = "my_rust_backend"
version = "0.1.0"
edition = "2021"

[dependencies]
tokio = { version = "1.0", features = ["full"] }
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "macros"] }

[dev-dependencies]
testcontainers = "0.23"
testcontainers-modules = { version = "0.7", features = ["postgres"] }
tokio-test = "4.4"
```

> [!NOTE]
> Ensure your test runner environment has access to a running Docker daemon (or compatible container runtime like Podman), as `testcontainers` communicates via the Docker API.

## 2. Writing an Ephemeral PostgreSQL Test

The following example demonstrates how to start a PostgreSQL container, run migrations against it, and test a database repository method in isolation.

```rust
use sqlx::postgres::PgPoolOptions;
use testcontainers::runners::AsyncRunner;
use testcontainers_modules::postgres::Postgres;

#[tokio::test]
async fn test_user_repository_integration() -> Result<(), Box<dyn std::error::Error>> {
    // 1. Start the ephemeral Postgres container
    let node = Postgres::default().start().await?;
    
    // 2. Extract the dynamically allocated host port
    let host = node.get_host().await?;
    let port = node.get_host_port_ipv4(5432).await?;
    
    let connection_string = format!(
        "postgres://postgres:postgres@{}:{}/postgres",
        host, port
    );

    // 3. Connect and run your database migrations
    let pool = PgPoolOptions::new()
        .max_connections(5)
        .connect(&connection_string)
        .await?;

    sqlx::migrate!("./migrations")
        .run(&pool)
        .await?;

    // 4. Exercise your application code
    sqlx::query("INSERT INTO users (id, name) VALUES ($1, $2)")
        .bind(1)
        .bind("Alice")
        .execute(&pool)
        .await?;

    let row: (String,) = sqlx::query_as("SELECT name FROM users WHERE id = $1")
        .bind(1)
        .fetch_one(&pool)
        .await?;

    assert_eq!(row.0, "Alice");

    // Container `node` goes out of scope here and is automatically stopped/removed.
    Ok(())
}
```

## 3. Best Practices for TestContainers in Rust

* **Container Reuse:** For large test suites, spinning up a container per test can add overhead. Consider using a shared `OnceCell` or lazy static setup to spin up a single container per test run, combined with database transaction rollbacks per test.
* **Randomized Ports:** Always let `testcontainers` assign dynamic host ports (`get_host_port_ipv4`) to avoid port collision errors when running tests concurrently.
* **Graceful Cleanup:** Rely on RAII (Resource Acquisition Is Initialization). When the container handle drops, `testcontainers` issues a stop and remove command to Docker.

## Common Pitfalls

* **Docker Daemon Unreachable:** If tests fail immediately with connection refused errors to `/var/run/docker.sock`, verify that the user running Cargo has permissions to access the Docker socket.
* **Slow CI Pipelines:** Running containers in resource-constrained CI environments (like standard GitHub Actions runners without caching) can slow down test suites. Use pre-pulled images where possible.

## Open-Source References

* [testcontainers-rs GitHub Repository](https://github.com/testcontainers/testcontainers-rs)
* [SQLx GitHub Repository](https://github.com/launchbadge/sqlx)
* [Tokio Async Runtime](https://github.com/tokio-rs/tokio)
