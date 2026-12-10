# Adding Redis Caching with fred or redis-rs

> **In this page:** Learn how to integrate high-performance Redis caching into your Axum and SQLx Rust backend using either `redis-rs` or `fred`, minimizing database bottlenecks with robust asynchronous patterns.

---

## 1. Choosing a Redis Client in Rust

When adding caching to a Rust backend, two primary open-source crates dominate the ecosystem:
1. **`redis-rs`**: The most widely adopted synchronous and asynchronous Redis client. Offers a familiar API, connection pooling via `deadpool-redis`, and robust command builder macros.
2. **`fred`**: A high-performance, non-blocking asynchronous Redis client designed specifically for Tokio. It excels in heavy concurrent workloads, automatic reconnection, clustering, and multiplexing without explicit connection pools.

### `Cargo.toml` Dependencies

```toml
[dependencies]
tokio = { version = "1.38", features = ["full"] }
axum = "0.7"
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
# Option A: redis-rs with tokio support
redis = { version = "0.25", features = ["tokio-comp", "aio", "connection-manager"] }
# Option B: fred (high-performance async client)
# fred = { version = "9.0", features = ["full-features"] }
```

---

## 2. Setting Up the Redis Connection

Initialize your Redis client as part of your application state (`AppState`) alongside your database pool.

```rust
use redis::AsyncCommands;
use std::sync::Arc;

#[derive(Clone)]
pub struct AppState {
    pub redis: redis::aio::ConnectionManager,
    pub db: sqlx::PgPool,
}

pub async fn init_redis(redis_url: &str) -> Result<redis::aio::ConnectionManager, redis::RedisError> {
    let client = redis::Client::open(redis_url)?;
    let manager = redis::aio::ConnectionManager::new(client).await?;
    Ok(manager)
}
```

---

## 3. Implementing Cache-Aside Patterns

The cache-aside pattern checks Redis before querying the PostgreSQL database, populating the cache on a miss with an expiration (TTL).

```rust
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use redis::AsyncCommands;
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone)]
pub struct UserProfile {
    pub id: i64,
    pub username: String,
}

pub async fn get_user_handler(
    State(state): State<Arc<AppState>>,
    Path(user_id): Path<i64>,
) -> Result<Json<UserProfile>, StatusCode> {
    let cache_key = format!("user:{}", user_id);
    let mut redis = state.redis.clone();

    // 1. Check Redis cache
    if let Ok(Some(cached_data)) = redis.get::<_, String>(&cache_key).await {
        if let Ok(user) = serde_json::from_str(&cached_data) {
            return Ok(Json(user));
        }
    }

    // 2. Fallback to database on cache miss
    let user = sqlx::query_as!(
        UserProfile,
        "SELECT id, username FROM users WHERE id = $1",
        user_id
    )
    .fetch_optional(&state.db)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
    .ok_or(StatusCode::NOT_FOUND)?;

    // 3. Populate cache with 60-second TTL
    let serialized = serde_json::to_string(&user).unwrap();
    let _: () = redis.set_ex(&cache_key, serialized, 60).await.unwrap_or(());

    Ok(Json(user))
}
```

---

## Common Pitfalls

- **Unbounded Key Growth**: Always set a TTL (`EX`, `SETEX`) on volatile cache keys to prevent memory exhaustion in Redis.
- **Cache Stampede (Dogpile Effect)**: When a popular key expires simultaneously for many concurrent requests, all requests hit the database. Use locking, probabilistic early expiration, or single-flight patterns.
- **Serialization Overhead**: Avoid complex nested JSON serialization for high-frequency counters; use native Redis atomic increment commands (`INCR`, `HINCRBY`) instead.

---

## Open-Source References

- **`redis-rs` GitHub Repository**: [https://github.com/redis-rs/redis-rs](https://github.com/redis-rs/redis-rs) (MIT License)
- **`fred` GitHub Repository**: [https://github.com/launchbadge/fred](https://github.com/launchbadge/fred) (MIT License)
- **Redis Documentation**: [https://redis.io/docs/](https://redis.io/docs/)
