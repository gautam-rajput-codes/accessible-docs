# Async/Await & Tokio Runtime Basics

> **In this page:** Understand Rust's zero-cost asynchronous model, how futures evaluate lazily, and how to bootstrap and configure the Tokio runtime for high-concurrency backend services.

---

## The Asynchronous Model in Rust

In Rust, `async/await` syntax is sugar over the `Future` trait. Unlike languages with green threads or runtime-heavy async models (like Go or Node.js), Rust futures are **lazy**: they do nothing until polled. 

When you call an `async fn`, it returns a state machine implementing the `Future` trait. To drive this future to completion, you need an asynchronous runtime like **Tokio**, which acts as an event loop and task scheduler.

## Setting Up Tokio

Add Tokio to your `Cargo.toml` with the `full` feature flag (or selective features for minimal builds):

```toml
[package]
name = "my_backend"
version = "0.1.0"
edition = "2021"

[dependencies]
tokio = { version = "1.38", features = ["full"] }
```

## Writing Your First Async Main Function

Tokio provides the `#[tokio::main]` macro to transform your asynchronous `main` function into a synchronous entry point that initializes and manages the runtime.

```rust
use tokio::time::{sleep, Duration};

#[tokio::main]
async fn main() {
    println!("Starting server initialization...");

    // Spawn a concurrent background task
    let handle = tokio::spawn(async {
        sleep(Duration::from_secs(1)).await;
        println!("Background task completed!");
        42
    });

    // Perform other work concurrently
    println!("Doing main thread work...");

    // Await the spawned task's result
    match handle.await {
        Ok(result) => println!("Task returned: {}", result),
        Err(e) => eprintln!("Task failed: {}", e),
    }
}
```

## Runtime Architecture: Current-Thread vs Multi-Thread

Tokio offers two primary runtime flavors:

1. **Multi-Thread Scheduler (Default):** Spawns a worker thread per CPU core, using work-stealing to distribute tasks efficiently across threads. Ideal for I/O-bound web servers (like Axum).
2. **Current-Thread Scheduler:** Runs entirely on the thread that started it. Perfect for CLI tools, lightweight tests, or single-threaded event loops.

To explicitly configure the runtime:

```rust
fn main() -> Result<(), Box<dyn std::error::Error>> {
    let rt = tokio::runtime::Builder::new_multi_thread()
        .worker_threads(4)
        .enable_all()
        .build()?;

    rt.block_on(async {
        println!("Running inside customized Tokio runtime.");
    });

    Ok(())
}
```

## Common Pitfalls

- **Blocking the Event Loop:** Performing synchronous CPU-heavy computations or blocking I/O (like standard `std::fs`) inside an async task starves worker threads. Use `tokio::task::spawn_blocking` for CPU-bound work.
- **Forgetting to Enable Runtime Features:** If you use `tokio::time::sleep` without enabling the `"time"` feature, your code will fail to compile or panic at runtime.
- **Holding Locks Across Await Points:** Holding a standard `std::sync::MutexGuard` across an `await` boundary can cause deadlocks or compilation errors. Use `tokio::sync::Mutex` when async tasks contend for shared state across yields.

## Open-Source References

- [Tokio Repository & Documentation (MIT License)](https://github.com/tokio-rs/tokio)
- [Rust Async Book](https://rust-lang.github.io/async-book/)
