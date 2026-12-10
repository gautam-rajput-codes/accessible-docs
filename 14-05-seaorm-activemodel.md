# Getting Started with SeaORM & ActiveModel

> **In this page:** Learn how to use SeaORM—an async, dynamic ORM for Rust—alongside SQLite, and explore `ActiveModel` for inserting, updating, and deleting database records with type safety.

## What is SeaORM?

**[SeaORM](https://github.com/SeaQL/sea-orm)** is an async, dynamic ORM for Rust built on top of SQLx. It allows you to build maintainable web applications by mapping database tables to Rust structs (Entities) and handling mutations through `ActiveModel`.

Unlike static query builders, SeaORM provides rich abstractions for relationships, pagination, and transaction management while remaining fully asynchronous and compatible with SQLite, PostgreSQL, and MySQL.

## Defining Entities and ActiveModels

In SeaORM, an **Entity** represents a database table structure and query interface, while an **ActiveModel** represents a mutable record state used for inserts and updates.

Here is how you define a simple `user` entity and insert a record using `ActiveModel`:

```rust
use sea_orm::entity::prelude::*;
use sea_orm::{ActiveValue, Database, DbErr};

pub mod user {
    use super::*;

    #[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
    #[sea_orm(table_name = "users")]
    pub struct Model {
        #[sea_orm(primary_key)]
        pub id: i32,
        pub username: String,
        pub email: String,
    }

    #[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
    pub enum Relation {}

    impl ActiveModelBehavior for ActiveModel {}
}

#[tokio::main]
async fn main() -> Result<(), DbErr> {
    let db = Database::connect("sqlite::memory:").await?;

    db.execute(sea_orm::Statement::from_string(
        db.get_database_backend(),
        r#"CREATE TABLE users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            email TEXT NOT NULL
        );"#,
    )).await?;

    let mut new_user = user::ActiveModel {
        username: ActiveValue::Set("alice".to_owned()),
        email: ActiveValue::Set("alice@example.com".to_owned()),
        ..Default::default()
    };

    let inserted_user: user::Model = new_user.insert(&db).await?;
    println!("Inserted user ID: {}, Username: {}", inserted_user.id, inserted_user.username);

    Ok(())
}
```

## Updating and Deleting Records

`ActiveModel` also handles mutations. To update an existing record, fetch it as a standard model, convert it into an `ActiveModel` via `.into()`, modify the fields, and call `.update(&db)`.

```rust
use sea_orm::ActiveValue;

async fn update_user_email(db: &DatabaseConnection, user_id: i32, new_email: &str) -> Result<(), DbErr> {
    let mut user: user::ActiveModel = user::Entity::find_by_id(user_id)
        .one(db)
        .await?
        .ok_or(DbErr::RecordNotFound("User not found".into()))?
        .into();

    user.email = ActiveValue::Set(new_email.to_owned());
    user.update(db).await?;
    
    Ok(())
}
```

## Common Pitfalls

- **Forgetting `..Default::default()`**: When inserting new records with auto-incrementing primary keys, always omit or set the primary key field using `..Default::default()` so SeaORM knows to generate the ID.
- **Unchanged Fields**: If you mutate an `ActiveModel` without setting a field via `ActiveValue::Set`, SeaORM treats it as `Unchanged` and omits it from SQL `UPDATE` statements, avoiding unnecessary writes.

## Open-Source References

- **SeaORM Repository**: [https://github.com/SeaQL/sea-orm](https://github.com/SeaQL/sea-orm) (MIT / Apache-2.0)
- **SeaORM Documentation**: [https://www.sea-ql.org/SeaORM/](https://www.sea-ql.org/SeaORM/)
- **SQLx Repository**: [https://github.com/launchbadge/sqlx](https://github.com/launchbadge/sqlx) (MIT / Apache-2.0)
