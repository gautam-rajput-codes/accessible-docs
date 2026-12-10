# Ephemeral Test Databases with testcontainers

> **In this page:** Learn how to spin up isolated, containerized PostgreSQL or SQLite databases for integration testing in Rust using testcontainers-rs and SQLx, ensuring reproducible, deterministic test suites without polluting shared development databases.

---

## Why Ephemeral Test Databases?

Integration tests that interact with a database often suffer from state leakage, race conditions when run in parallel, and stale data. Mocking databases hides real SQL dialect issues and driver behaviors, leading to false confidence in production. 

Using **testcontainers-rs** allows your Rust test suite to programmatically spin up real, containerized database instances (like PostgreSQL or SQLite) inside lightweight Docker containers during test startup. Your tests run against a pristine, isolated database instance, and the container is automatically destroyed when the test scope exits—even if the test panics.

---

## 1. Cargo Dependencies

To integrate containerized databases into your Rust crate, add the necessary dependencies under `[dev-dependencies]` in your `Cargo.toml`:

```toml
[dev-dependencies]
tokio = { version = "1.38", features = ["full"] }
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "macros", "chrono"] }
testcontainers = "0.23"
testcontainers-modules = { version = "0.7", features = ["postgres"] }
```

---

## 2. Writing an Integration Test with SQLx

Here is a complete, idiomatic example of spinning up a PostgreSQL container using `testcontainers`, connecting via SQLx, running database migrations, and verifying data persistence:

```rust
use sqlx::PgPool;
use testcontainers::runners::AsyncRunner;
use testcontainers_modules::postgres::Postgres;

#[tokio::test]
async fn test_user_repository_creation() -> Result<(), Box<dyn std::error::Error>> {
    // 1. Start the ephemeral PostgreSQL container asynchronously
    let container = Postgres::default().start().await;
    
    // 2. Retrieve the dynamically mapped host and port
    let host = container.get_host().await?;
    let port = container.get_host_port_ipv4(5432).await?;
    
    let connection_string = format!("postgres://postgres:postgres@{}:{}/postgres", host, port);
    
    // 3. Connect via SQLx connection pool
    let pool = PgPool::connect(&connection_string).await?;
    
    // 4. Run schema migrations programmatically
    sqlx::migrate!("./migrations").run(&pool).await?;
    
    // 5. Perform repository operations against the clean database
    sqlx::query("INSERT INTO users (name, email) VALUES ($1, $2)")
        .bind("Alice")
        .bind("alice@example.com")
        .execute(&pool)
        .await?;
        
    // 6. Assert correct state
    let count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM users")
        .fetch_one(&pool)
        .await?;
        
    assert_eq!(count.0, 1);
    
    Ok(())
}
```

---

## Common Pitfalls & Best Practices

- **Docker Daemon Access in CI**: Ensure your CI/CD runner (such as GitHub Actions) has access to the Docker daemon or supports Docker-in-Docker services.
- **Dynamic Port Allocation**: Always use `container.get_host_port_ipv4(...)` to obtain dynamic ports rather than hardcoding standard ports like `5432`. This prevents port collision failures when running multiple test functions in parallel.
- **Image Caching & Pull Times**: First-time test runs may take longer as Docker pulls container images. Use lightweight Alpine-based images (`postgres:16-alpine`) and cache Docker layers in CI pipelines to keep feedback loops fast.
- **Connection Pool Lifetimes**: Ensure the connection pool and container handle are tied together so that the container stays alive for the duration of the test execution.

---

## Open-Source References

- [testcontainers/testcontainers-rs (MIT)](https://github.com/testcontainers/testcontainers-rs)
- [launchbadge/sqlx (MIT / Apache-2.0)](https://github.com/launchbadge/sqlx)
- [Tokio Asynchronous Runtime (MIT)](https://tokio.rs/)
