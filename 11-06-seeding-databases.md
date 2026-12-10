# Seeding Development & Test Databases

> **In this page:** Learn how to populate development and test databases with realistic initial and fixture data using SQLx, Diesel, and Sea-ORM in Rust backend applications.

---

## 1. Introduction to Database Seeding

When developing backend applications in Rust, having a reliable mechanism to populate databases with initial reference data (like roles, categories, or default admin users) and test fixtures is essential. **Seeding** ensures that local development environments start with a consistent state and automated tests run against predictable datasets without relying on manual database population.

Open-source Rust database toolkits—such as `launchbadge/sqlx`, `diesel-rs/diesel`, and `SeaQL/sea-orm`—provide programmatic ways to execute seed scripts, run seed insertion queries, or load JSON/CSV fixtures during application startup or migration phases.

---

## 2. Seeding Strategies in Rust Backend Applications

There are three primary strategies for seeding databases in Rust projects:

1. **Migration-Time Seeding:** Executing SQL insert statements immediately after schema migration. Suitable for static reference data (e.g., country codes, permission flags).
2. **Application Startup Seeding:** Checking table emptiness on server boot (using `tokio` and your database crate) and inserting default configuration or admin accounts if missing.
3. **Test Fixture Seeding:** Programmatically truncating tables and inserting deterministic records inside integration test harnesses before each test execution.

---

## 3. Implementing Seed Scripts with SQLx

With `sqlx`, you can write custom Rust functions or dedicated seed binary scripts (e.g., in `src/bin/seed.rs`) to insert initial records safely using compile-time verified queries.

### Creating a Dedicated Seeding Binary (`src/bin/seed.rs`)

```rust
use sqlx::PgPool;
use std::env;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Load environment variables from .env
    dotenvy::dotenv().ok();
    let database_url = env::var("DATABASE_URL")
        .expect("DATABASE_URL must be set in environment");

    println!("Connecting to database for seeding...");
    let pool = PgPool::connect(&database_url).await?;

    // Seed default roles
    println!("Seeding user roles...");
    sqlx::query!(
        r#"
        INSERT INTO roles (name, description)
        VALUES 
            ('admin', 'Administrator with full system access'),
            ('moderator', 'Content moderator'),
            ('user', 'Standard registered user')
        ON CONFLICT (name) DO NOTHING;
        "#
    )
    .execute(&pool)
    .await?;

    // Seed a default system admin user (password hash generated via argon2)
    println!("Seeding default admin user...");
    sqlx::query!(
        r#"
        INSERT INTO users (username, email, password_hash, role_id)
        SELECT 'admin', 'admin@example.com', '$argon2id$v=19$m=19456,t=2,p=1$placeholder_hash', id
        FROM roles WHERE name = 'admin'
        ON CONFLICT (email) DO NOTHING;
        "#
    )
    .execute(&pool)
    .await?;

    println!("Database seeding completed successfully!");
    Ok(())
}
```

### Running the Seed Binary via Cargo

You can execute your seed binary directly using Cargo:

```bash
cargo run --bin seed
```

---

## 4. Test Database Fixture Management

In integration tests, isolation and determinism are critical. Using `sqlx` transaction rollbacks or explicit truncation routines ensures that tests do not interfere with each other.

### Example Test Fixture Helper

```rust
use sqlx::PgPool;

pub async fn seed_test_database(pool: &PgPool) -> Result<(), sqlx::Error> {
    // Clean existing data in correct foreign key order
    sqlx::query!("TRUNCATE TABLE users, roles RESTART IDENTITY CASCADE;")
        .execute(pool)
        .await?;

    // Insert test role
    let role_id = sqlx::query!(
        "INSERT INTO roles (name) VALUES ('test_user') RETURNING id;"
    )
    .fetch_one(pool)
    .await?
    .id;

    // Insert test user
    sqlx::query!(
        "INSERT INTO users (username, email, password_hash, role_id) VALUES ('testuser', 'test@example.com', 'hash', $1);",
        role_id
    )
    .execute(pool)
    .await?;

    Ok(())
}
```

---

## 5. Common Pitfalls

- **Foreign Key Violation Order:** When inserting or truncating records, always respect foreign key constraints. Truncate child tables before parent tables (or use `CASCADE`), and insert parent records before referencing child records.
- **Idempotency Issues:** Seed scripts should be idempotent (e.g., using `ON CONFLICT DO NOTHING` or `EXISTS` checks). Running `cargo run --bin seed` multiple times should not result in unique constraint violation errors.
- **Accidental Production Seeding:** Never run destructive seed scripts or test truncation against production databases. Guard seed binaries with environment checks (`debug_assert!` or explicit environment variables like `ENVIRONMENT=development`).

---

## ## Open-Source References

- [launchbadge/sqlx GitHub Repository](https://github.com/launchbadge/sqlx)
- [diesel-rs/diesel Official Website & Docs](https://diesel.rs/)
- [SeaQL/sea-orm GitHub Repository](https://github.com/SeaQL/sea-orm)
- [dotenvy crate on crates.io](https://crates.io/crates/dotenvy)
