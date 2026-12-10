# Local Database Setup with Docker Compose

> **In this page:** How to provision production-grade PostgreSQL and SQLite databases locally using Docker Compose for reliable Rust backend development.

Containerizing your development database ensures that every contributor runs against the exact same database version, extensions, and schema state without polluting their host machine. For Rust backend applications using open-source drivers like `sqlx`, `diesel`, or `sea-orm`, Docker Compose provides a deterministic, repeatable local environment.

---

## Defining a Docker Compose Configuration

Create a `docker-compose.yml` file in your workspace root. This configuration provisions a PostgreSQL 16 container with persistent volumes, environment variables, and health checks.

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: rust_postgres_db
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: secretpassword
      POSTGRES_DB: app_development
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d app_development"]
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  pgdata:
    driver: local
```

---

## Managing Container Lifecycles

Use standard Docker Compose CLI commands to start, inspect, and tear down your local database infrastructure:

```bash
# Start the database container in the background
docker compose up -d

# Check container health and running status
docker compose ps

# View real-time database logs
docker compose logs -f postgres

# Stop containers and preserve data volumes
docker compose stop

# Stop and wipe container data (useful for clean test resets)
docker compose down -v
```

---

## Connecting from Rust via SQLx

Once your Docker container is healthy, configure your Rust backend connection string in your `.env` file or environment variables:

```env
DATABASE_URL=postgres://postgres:secretpassword@localhost:5432/app_development
```

Initialize your connection pool in Rust using `sqlx`:

```rust
use sqlx::postgres::PgPoolOptions;
use std::env;

#[tokio::main]
async fn main() -> Result<(), sqlx::Error> {
    dotenvy::dotenv().ok();
    let database_url = env::var("DATABASE_URL")
        .expect("DATABASE_URL must be set in .env");

    let pool = PgPoolOptions::new()
        .max_connections(5)
        .connect(&database_url)
        .await?;

    println!("Successfully connected to PostgreSQL via Docker Compose!");
    
    // Run a quick sanity check query
    let row: (i64,) = sqlx::query_as("SELECT 1 + 1")
        .fetch_one(&pool)
        .await?;
        
    assert_eq!(row.0, 2);
    Ok(())
}
```

---

## Common Pitfalls

* **Port Conflicts:** If a local PostgreSQL instance is already running on port `5432`, Docker will fail to bind. Change the host port mapping (e.g., `"5433:5432"`).
* **Premature Connection:** Axum or SQLx may attempt to connect before PostgreSQL is fully ready to accept queries. Always define a `healthcheck` in Compose and configure SQLx connection retries.
* **Volume Persistence:** Forgetting to define a named volume (`pgdata`) means dropping containers via `docker compose down` will wipe all development data.

---

## Open-Source References

* [Docker Compose Documentation](https://docs.docker.com/compose/) (Apache-2.0 License)
* [PostgreSQL Official Docker Image](https://hub.docker.com/_/postgres) (PostgreSQL License)
* [SQLx Repository](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0 License)
* [Dotenvy Crate](https://github.com/allan2/dotenvy) (MIT License)
