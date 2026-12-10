# Performance Profiling & Production Checklists

> **In this page:** Learn how to profile Rust backend services using `pprof`, flamegraphs, and tracing, followed by a comprehensive production readiness checklist covering security, database migrations, connection pooling, and health checks.

---

## 1. Performance Profiling in Rust

Production performance tuning requires accurate instrumentation rather than guesswork. Rust integrates tightly with modern profiling tools thanks to its lack of a garbage collector and predictable runtime overhead.

### CPU Profiling with `pprof-rs`

The [`pprof`](https://github.com/tikv/pprof-rs) crate enables sampling CPU profilers for multi-threaded Tokio applications. It supports exporting flamegraphs compatible with inferno and Speedscope.

```rust
// Cargo.toml dependency: pprof = { version = "0.13", features = ["prost-codec", "tokio"] }
use pprof::profiler::ProfilerGuardBuilder;
use std::fs::File;
use std::io::Write;
use std::time::Duration;

pub fn init_profiler(sample_duration_secs: u64) {
    let guard = ProfilerGuardBuilder::default()
        .frequency(100)
        .blocklist(&["libc", "libpthread", "ld-linux"])
        .build()
        .expect("Failed to initialize CPU profiler");

    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(sample_duration_secs));
        if let Ok(report) = guard.report().build() {
            let file = File::create("flamegraph.svg").unwrap();
            let mut writer = std::io::BufWriter::new(file);
            report.flamegraph(&mut writer).unwrap();
            println!("Profiler report written to flamegraph.svg");
        }
    });
}
```

### Asynchronous Tracing with `tokio-console`

For asynchronous task scheduling overhead, lock contention, and poll duration metrics, use [`tokio-console`](https://github.com/tokio-rs/console).

```toml
[dependencies]
console-subscriber = "0.4"
tokio = { version = "1.0", features = ["full", "tracing"] }
```

```rust
#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    console_subscriber::init();

    // Application server logic...
    Ok(())
}
```

---

## 2. Production Readiness Checklist

Before releasing a Rust backend and database service to production, verify the following configuration items:

### A. Database & Connection Pooling
* **Connection Limits:** Configure [`sqlx`](https://github.com/launchbadge/sqlx) or [`diesel`](https://github.com/diesel-rs/diesel) pool sizes correctly relative to database `max_connections`.
* **Timeouts:** Set explicit connection acquire timeouts and statement timeouts (`idle_timeout`, `max_lifetime`).
* **Migrations:** Run database migrations (`sqlx migrate run`) as an init container or part of the deployment pipeline, never automatically inside application worker threads during scale-out.

### B. Security & Hardening
* **Environment Variables:** Never hardcode secrets; use secure secret managers and validate configuration at startup using [`validator`](https://github.com/Keats/validator) or [`figment`](https://github.com/jhaudin/figment).
* **TLS & HTTPS:** Terminate TLS at the load balancer or via Rust-native [`rustls`](https://github.com/rustls/rustls).
* **Dependency Auditing:** Run `cargo audit` in CI pipelines to detect vulnerabilities in dependencies.

### C. Observability & Health Checks
* **Structured Logging:** Use [`tracing`](https://github.com/tokio-rs/tracing) with JSON formatting for log aggregation systems.
* **Liveness & Readiness Probes:** Implement `/health/live` (process is alive) and `/health/ready` (database and dependencies are reachable) endpoints in [Axum](https://github.com/tokio-rs/axum).

---

## Common Pitfalls

* **Blocking the Tokio Runtime:** Executing synchronous database drivers or heavy computations inside `.await` points without `tokio::task::spawn_blocking`.
* **Unbounded Connection Pools:** Setting `max_connections` too high, causing database thrashing under load spikes.
* **Missing Error Context:** Returning opaque 500 Internal Server Errors instead of structured error responses with correlation IDs.

---

## Open-Source References

* [`tokio-rs/axum`](https://github.com/tokio-rs/axum) - Ergonomic web framework for Rust
* [`tokio-rs/tokio`](https://github.com/tokio-rs/tokio) - Asynchronous runtime for Rust
* [`launchbadge/sqlx`](https://github.com/launchbadge/sqlx) - Async, pure-Rust SQL gem
* [`tikv/pprof-rs`](https://github.com/tikv/pprof-rs) - CPU profiler for Rust
* [`tokio-rs/console`](https://github.com/tokio-rs/console) - Diagnostic tool for async Rust
