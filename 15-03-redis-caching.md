# Adding Redis Caching with fred or redis-rs

> **In this page:** Learn how to integrate high-performance Redis caching into your Rust backend using `redis-rs` or `fred`, reducing database load and speeding up read-heavy API endpoints.

---

In high-throughput web applications, querying a relational database like **[PostgreSQL](https://www.postgresql.org/)** for every read request can become a performance bottleneck. By placing an in-memory caching layer like **[Redis](https://redis.io/)** in front of your database, you can serve frequently accessed data in microseconds.

In the Rust ecosystem, two prominent open-source crates dominate Redis integration:
1. **[redis-rs](https://github.com/redis-rs/redis-rs)** (MIT License): A feature-rich, high-level client supporting connection pooling, cluster mode, and asynchronous operations via **[Tokio](https://github.com/tokio-rs/tokio)**.
2. **[fred](https://github.com/azamfirei/fred.rs)** (MIT License): A non-blocking, high-performance Redis client designed specifically for Tokio with robust cluster and sentinel support.

This guide focuses on `redis-rs` with Tokio and connection pooling via **[BB8](https://github.com/djc/bb8)** or `redis-rs`'s built-in pooling.

---

## 1. Adding Dependencies and Configuration

To get started, add `redis` with asynchronous support and BB8 pooling to your `Cargo.toml`:

```toml
[dependencies]
axum = "0.7"
tokio = { version = "1.0", features = ["full"] }
redis = { version = "0.24", features = ["tokio-comp", "aio", "connection-manager"] }
bb8 = "0.8"
bb8-redis = "0.14"
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
```

Configure your Redis connection string in your environment or `.env` file:

```env
REDIS_URL=redis://127.0.0.1:6379/0
```

---

## 2. Setting Up the Redis Connection Pool in Axum State

In an Axum application, share the Redis connection pool across your request handlers using `State`:

```rust
use axum::{
    extract::State,
    http::StatusCode,
    response::IntoResponse,
    routing::get,
    Json, Router,
};
use bb8_redis::bb8::{Pool, PooledConnection};
use bb8_redis::RedisConnectionManager;
use redis::AsyncCommands;
use std::sync::Arc;

#[derive(Clone)]
struct AppState {
    redis_pool: Pool<RedisConnectionManager>,
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let redis_url = std::env::var("REDIS_URL").unwrap_or_else(|_| "redis://127.0.0.1:6379".into());
    let manager = RedisConnectionManager::new(redis_url)?;
    let redis_pool = Pool::builder().build(manager).await?;

    let state = AppState { redis_pool };

    let app = Router::new()
        .route("/users/:id/profile", get(get_user_profile))
        .with_state(state);

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
    axum::serve(listener, app).await?;
    Ok(())
}
```

---

## 3. Implementing Cache-Aside Pattern in Handlers

The **cache-aside** pattern checks Redis first. If a cache miss occurs, it queries the database, populates the cache with a TTL (Time-To-Live), and returns the result.

```rust
async fn get_user_profile(
    State(state): State<AppState>,
    axum::extract::Path(user_id): axum::extract::Path<u64>,
) -> impl IntoResponse {
    let cache_key = format!("user:profile:{}", user_id);
    let mut conn = match state.redis_pool.get().await {
        Ok(c) => c,
        Err(_) => return StatusCode::INTERNAL_SERVER_ERROR.into_response(),
    };

    // 1. Attempt to fetch from Redis cache
    let cached_data: Result<String, _> = conn.get(&cache_key).await;
    if let Ok(json_str) = cached_data {
        if let Ok(profile) = serde_json::from_str::<serde_json::Value>(&json_str) {
            return Json(profile).into_response();
        }
    }

    // 2. Cache miss: Query Database (Simulated here)
    let profile = fetch_user_from_db(user_id).await;
    let json_str = match serde_json::to_string(&profile) {
        Ok(s) => s,
        Err(_) => return StatusCode::INTERNAL_SERVER_ERROR.into_response(),
    };

    // 3. Store in Redis with TTL (e.g., 60 seconds)
    let _: Result<(), _> = conn.set_ex(&cache_key, json_str, 60).await;

    Json(profile).into_response()
}

async fn fetch_user_from_db(user_id: u64) -> serde_json::Value {
    serde_json::json!({ "id": user_id, "name": "Alice Developer", "plan": "Pro" })
}
```

---

## 4. Common Pitfalls & Best Practices

- **Cache Stampede (Dogpile Effect):** When a popular cache key expires, concurrent requests flood the database simultaneously. Mitigate this with probabilistic early expiration or distributed locks (e.g., Redlock).
- **Serialization Overhead:** Keep cached payloads lean. Store JSON strings or binary formats like Protocol Buffers/MessagePack for high-performance pipelines.
- **Connection Leakage:** Always use connection pools (`bb8-redis` or `redis::aio::ConnectionManager`) rather than spawning a new TCP connection per request.

---

## Open-Source References

- **[redis-rs Repository](https://github.com/redis-rs/redis-rs)**: Official asynchronous Redis client for Rust.
- **[fred.rs Repository](https://github.com/azamfirei/fred.rs)**: High-performance non-blocking Redis client for Tokio.
- **[bb8 Connection Pool](https://github.com/djc/bb8)**: Generic asynchronous connection pooling for Rust.
