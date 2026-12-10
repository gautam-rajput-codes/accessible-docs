# Local Database Setup with Docker Compose

> **In this page:** Learn how to spin up a production-like PostgreSQL development database using Docker Compose, configure connection pooling with SQLx in Rust, manage environment variables, and avoid common local development pitfalls.

## Introduction to Containerized Local Databases

When building robust backend services in Rust using crates like `sqlx`, `diesel`, or `sea-orm`, having a reliable, isolated database instance is essential. Docker Compose allows you to define and run multi-container Docker applications with a single command (`docker compose up`), ensuring your development environment mirrors production closely without installing heavy database engines directly on your host machine.

---

## 1. Defining `docker-compose.yml`

Create a `docker-compose.yml` file in your workspace root. This configuration provisions a PostgreSQL 16 container, sets up root credentials, creates a default database, and mounts a named volume for persistent data storage across restarts.

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: rust_postgres_db
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password123
      POSTGRES_DB: app_db
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d app_db"]
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  pgdata:
```

---

## 2. Managing Environment Configuration (`.env`)

Keep your database connection string externalized using a `.env` file. This integrates seamlessly with SQLx compile-time query verification (`DATABASE_URL`).

```toml
# .env
DATABASE_URL=postgres://postgres:password123@localhost:5432/app_db
```

To load `.env` variables automatically in Rust during development, use the `dotenvy` crate alongside `sqlx`:

```toml
# Cargo.toml
[dependencies]
tokio = { version = "1.38", features = ["full"] }
sqlx = { version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "chrono"] }
dotenvy = "0.15"
```

---

## 3. Connecting from Rust with SQLx

Here is how you initialize your connection pool and verify connectivity on startup:

```rust
use sqlx::PgPool;
use dotenvy::dotenv;
use std::env;

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    dotenv().ok();
    let database_url = env::var("DATABASE_URL")
        .expect("DATABASE_URL must be set in .env");

    // Establish connection pool
    let pool = PgPool::connect(&database_url).await?;
    
    // Quick health check query
    let row: (i64,) = sqlx::query_as("SELECT 1 + 1")
        .fetch_one(&pool)
        .await?;
    
    println!("Successfully connected to PostgreSQL! Test query result: {}", row.0);

    Ok(())
}
```

---

## Common Pitfalls

- **Ephemeral Data Loss**: Forgetting to define a named volume (`pgdata`) causes all database tables and rows to vanish whenever the container is destroyed (`docker compose down`).
- **Race Conditions on Startup**: Your Rust backend might start faster than PostgreSQL initializes its internal socket. Always use healthchecks (`pg_isready`) or retry logic in your backend startup sequence.
- **Hardcoded Credentials**: Never commit raw database passwords into version control; use `.env` files combined with `.gitignore`.

---

## Open-Source References

- [Docker Compose Documentation](https://docs.docker.com/compose/) (Apache-2.0)
- [PostgreSQL Official Image on Docker Hub](https://hub.docker.com/_/postgres) (PostgreSQL License)
- [SQLx GitHub Repository](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
- [Tokio Asynchronous Runtime](https://github.com/tokio-rs/tokio) (MIT)
- [Dotenvy Crate](https://github.com/allan2/dotenvy) (MIT)
