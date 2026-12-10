# Performance Profiling & Production Checklists

> **In this page:** Master Rust backend performance profiling with `pprof`, `tokio-console`, and flamegraphs, paired with a bulletproof production deployment and security checklist for Axum, Tokio, and SQLx.

---

## 1. Profiling Async Rust Backends

Performance optimization in async Rust requires understanding both CPU bottlenecks and asynchronous task scheduling latency. 

### Tokio Console
`tokio-console` provides real-time diagnostics for async tasks, resources, and worker threads.

```toml
[dependencies]
tokio = { version = "1.38", features = ["full", "tracing"] }
console-subscriber = "0.4"
```

Initialize the subscriber in `main.rs`:

```rust
#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    console_subscriber::init();
    // Start your Axum server here...
    Ok(())
}
```

### CPU Profiling with pprof
To locate CPU hot spots without external agents, integrate `pprof-rs`:

```rust
use pprof::ProfilerGuardBuilder;
use std::fs::File;

fn start_profiler() -> pprof::ProfilerGuard<'static> {
    ProfilerGuardBuilder::default()
        .frequency(100)
        .blocklist(&[".sig", ".rustc"])
        .build()
        .expect("Failed to build profiler")
}

// In an admin endpoint or signal handler:
fn dump_flamegraph(guard: pprof::ProfilerGuard<'static>) {
    if let Ok(report) = guard.report().build() {
        let file = File::create("profile.svg").unwrap();
        report.flamegraph(file).unwrap();
    }
}
```

---

## 2. Micro-benchmarking with Criterion

For critical database queries or parsing routines, use `criterion`:

```rust
use criterion::{black_box, criterion_group, criterion_main, Criterion};

fn bench_serialization(c: &mut Criterion) {
    let payload = vec![1, 2, 3, 4, 5];
    c.bench_function("serde json serialization", |b| {
        b.iter(|| serde_json::to_string(black_box(&payload)).unwrap())
    });
}

criterion_group!(benches, bench_serialization);
criterion_main!(benches);
```

---

## 3. Production Deployment Checklist

Ensure your backend is robust, scalable, and secure before hitting production:

- [ ] **Connection Pooling**: Configure SQLx / SeaORM pool sizes (`max_connections`, `min_connections`, `acquire_timeout`) to match database limits.
- [ ] **Graceful Shutdown**: Handle `SIGTERM` / `SIGINT` signals in Axum to finish active HTTP requests cleanly.
- [ ] **Timeouts & Backpressure**: Set timeouts on tower layers (`TimeoutLayer`) and database queries to avoid hanging requests.
- [ ] **Structured Logging**: Use `tracing` and `tracing-subscriber` in JSON format for aggregation in Loki/Elasticsearch.
- [ ] **Health & Readiness Checks**: Expose `/healthz` (service alive) and `/readyz` (database connectivity verified) endpoints.
- [ ] **Release Profile**: Optimize for performance in `Cargo.toml`:

```toml
[profile.release]
opt-level = 3
lto = "fat"
codegen-units = 1
strip = true
```

---

## 4. Common Pitfalls

1. **Blocking the Tokio Runtime**: Running heavy cryptography, synchronous I/O, or blocking database drivers directly inside async handlers starves worker threads. Use `tokio::task::spawn_blocking`.
2. **Unbounded Connection Pools**: Setting `max_connections` too high overwhelms PostgreSQL or SQLite, leading to connection exhaustion and `PoolTimedOut` errors.
3. **Ignoring Backpressure**: Failing to rate-limit endpoints leaves services vulnerable to memory exhaustion under heavy traffic bursts.

---

## Open-Source References

- [Tokio Console Repository](https://github.com/tokio-rs/console)
- [Pprof-rs Profiler](https://github.com/tikv/pprof-rs)
- [Criterion.rs Benchmarking](https://github.com/bheisler/criterion.rs)
- [Axum Web Framework](https://github.com/tokio-rs/axum)
- [SQLx Async SQL Toolkit](https://github.com/launchbadge/sqlx)
