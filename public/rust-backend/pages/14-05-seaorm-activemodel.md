# Getting Started with SeaORM & ActiveModel

> **In this page:** Learn how to bootstrap SeaORM with SQLite, define entity models, and utilize `ActiveModel` for ergonomic CRUD operations in asynchronous Rust backends.

## Introduction to SeaORM & ActiveModel

SeaORM is an async, dynamic ORM for Rust built on top of SQLx, designed for building web services with relational databases like SQLite, PostgreSQL, and MySQL. Unlike static or purely synchronous ORMs, SeaORM distinguishes between immutable database records (`Model`) and mutable entities (`ActiveModel`). 

An `ActiveModel` wraps a model and tracks changes made to its attributes, making it exceptionally safe and ergonomic for insert and update operations without writing raw SQL queries.

## Cargo.toml Dependencies

To get started with SeaORM and SQLite in your Rust project, configure your `Cargo.toml` with the necessary features enabled:

```toml
[dependencies]
sea-orm = { version = "1.1", features = [
    "sqlx-sqlite",
    "runtime-tokio-native-tls",
    "macros",
    "with-chrono"
] }
tokio = { version = "1.0", features = ["full"] }
serde = { version = "1.0", features = ["derive"] }
chrono = { version = "0.4", features = ["serde"] }
```

## Defining Entities and Using ActiveModel

SeaORM entities map database tables to Rust structs. Below is an example of setting up a simple `post` entity and using `ActiveModel` to insert a new record.

```rust
use sea_orm::entity::prelude::*;
use sea_orm::{Database, Set, ActiveModelTrait};

// 1. Entity Definition
mod post {
    use super::*;

    #[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
    #[sea-orm(table_name = "posts")]
    pub struct Model {
        #[sea-orm(primary_key)]
        pub id: i32,
        pub title: String,
        pub text: String,
    }

    #[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
    pub enum Relation {}

    impl ActiveModelBehavior for ActiveModel {}
}

#[tokio::main]
async fn main() -> Result<(), DbErr> {
    // 2. Establish connection to SQLite
    let db = Database::connect("sqlite::memory:").await?;

    // In a real application, run migrations or schema creation here...

    // 3. Create an ActiveModel for insertion
    let new_post = post::ActiveModel {
        title: Set("Getting Started with SeaORM".to_owned()),
        text: Set("ActiveModel makes database mutations safe and explicit.".to_owned()),
        ..Default::default() // id is auto-incrementing, defaults to NotSet
    };

    // 4. Insert into the database
    let insert_result = new_post.insert(&db).await?;
    println!("Inserted post with ID: {}", insert_result.id);

    Ok(())
}
```

## Performing CRUD Operations

Once your entity is defined, querying and mutating data is handled through straightforward async method calls:

- **Select All:** `post::Entity::find().all(&db).await?`
- **Find by ID:** `post::Entity::find_by_id(1).one(&db).await?`
- **Update:** Modify an existing model, convert it into an `ActiveModel` using `into_active_model()`, change fields with `Set`, and call `.update(&db).await?`.
- **Delete:** Call `.delete(&db).await?` on an `ActiveModel` or use `post::Entity::delete_by_id(1).exec(&db).await?`.

## Common Pitfalls

1. **Forgetting `..Default::default()` on Auto-Increment PKs:** If your primary key is auto-incrementing in SQLite, failing to set it to `NotSet` (which `..Default::default()` handles) can result in constraint violations or type mismatches.
2. **Ignoring Transaction Boundaries:** When performing multiple dependent mutations, always wrap your `ActiveModel` operations inside a database transaction (`db.transaction(...)`) to maintain data integrity.
3. **Feature Flag Mismatches:** Ensure your `sea-orm` SQLx runtime and database driver feature flags match your connection URI and async runtime.

## Open-Source References

- [SeaORM Official Repository](https://github.com/SeaQL/sea-orm) - MIT/Apache-2.0
- [SeaORM Documentation & Tutorial](https://www.sea-ql.org/SeaORM/) - Comprehensive guides on ActiveModel and relations.
- [SQLx Repository](https://github.com/launchbadge/sqlx) - MIT/Apache-2.0 async SQL toolkit powering SeaORM.
