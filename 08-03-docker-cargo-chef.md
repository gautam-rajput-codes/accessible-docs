# Multi-Stage Dockerfiles with `cargo-chef`

> **In this page:** Learn how to dramatically accelerate Rust Docker image builds by caching dependency compilation using `cargo-chef`, implementing multi-stage builds, and handling compile-time checks like SQLx offline mode.

---

Dockerizing Rust applications presents a unique challenge: compiling heavy dependencies like `tokio`, `axum`, `sqlx`, and `openssl` from source takes significant CPU time and network bandwidth. If you copy your entire source code into a container and run `cargo build --release`, Docker invalidates the build cache whenever *any* line of source code changes, forcing a full recompilation of all dependencies.

In this guide, we will explore **`cargo-chef`**, an open-source tool created by Luke Plant (LukeMathWalker) designed specifically to compute a dependency recipe and cache Rust crate compilations across Docker builds.

---

## 1. The Challenge of Rust Caching in Docker

By default, Docker caches layers sequentially. A typical naïve Dockerfile looks like this:

```dockerfile
FROM rust:1.75-bookworm
WORKDIR /app
COPY . .
RUN cargo build --release
```

**The Pitfall**: Every time you modify a single line in `src/main.rs`, Docker invalidates the `COPY . .` layer and every subsequent layer. Cargo is forced to rebuild your entire dependency tree from scratch, turning a 5-second code change into a 10-minute build pipeline.

---

## 2. How `cargo-chef` Works

`cargo-chef` splits the build process into two distinct phases using a **recipe**:
1. **Recipe Generation (`cargo chef prepare`)**: Analyzes your `Cargo.toml` and source tree to produce a `recipe.json` file containing only dependency metadata (crate names, versions, and feature flags) without any application source code.
2. **Recipe Cooking (`cargo chef cook`)**: Compiles *only* the dependencies specified in `recipe.json`. Because `recipe.json` only changes when your dependency tree changes, Docker caches this heavy compilation layer effectively.
3. **Application Build**: Copies the actual source code and compiles the binary.

---

## 3. Production Multi-Stage Dockerfile

Below is a complete, production-ready multi-stage Dockerfile utilizing `cargo-chef` and a lean Debian Bookworm slim runtime image.

```dockerfile
# Stage 1: Compute a recipe file for dependency caching
FROM lukemathwalker/cargo-chef:latest-rust-1.75-bookworm AS chef
WORKDIR /app

FROM chef AS planner
COPY . .
RUN cargo chef prepare --recipe-path recipe.json

# Stage 2: Build dependencies & application binary
FROM chef AS builder
COPY --from=planner /app/recipe.json recipe.json
# Build dependencies - this layer is cached as long as Cargo.toml/Cargo.lock remain unchanged
RUN cargo chef cook --release --recipe-path recipe.json

# Copy actual source code
COPY . .
# Build actual binary
RUN cargo build --release --bin my_backend

# Stage 3: Runtime environment
FROM debian:bookworm-slim AS runtime
WORKDIR /app

# Install runtime certificates and dependencies if required
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    libssl3 \
    && rm -rf /var/lib/apt/lists/*

# Copy compiled binary from builder stage
COPY --from=builder /app/target/release/my_backend /usr/local/bin/my_backend

EXPOSE 3000
CMD ["my_backend"]
```

---

## 4. Special Consideration: SQLx Compile-Time Checks

If your backend uses `sqlx` with compile-time query verification (`query!` or `query_as!`), the builder container needs access to either a live database connection or pre-generated query metadata via **SQLx Offline Mode**.

To enable offline mode in Docker:
1. Generate the query data JSON files locally:
   ```bash
   cargo sqlx prepare -- --all-targets
   ```
2. Commit `.sqlx/` to your version control.
3. Set the environment variable in your Dockerfile build stage:
   ```dockerfile
   ENV SQLX_OFFLINE=true
   ```

---

## 5. Essential `.dockerignore` Configuration

To prevent unnecessary cache invalidation and reduce build context transfer times, always include a robust `.dockerignore` file in your repository root:

```text
target/
**/*.rs.bk
.git
.github/
README.md
Dockerfile
docker-compose.yml
.env
.sqlx/query-cache-*
```

---

## 6. Common Pitfalls

1. **Changing `Cargo.toml` or `Cargo.lock` too often**: Any tweak to dependencies regenerates `recipe.json`, invalidating the `cargo chef cook` cache layer. Keep dependency additions deliberate.
2. **Forgetting to copy `.env` or config files**: If your application reads configuration files at startup, ensure they are copied into the runtime stage (or loaded via environment variables).
3. **Using bloated runtime images**: Avoid using the `rust` image for production runtime. Debian slim or Alpine (with musl) yield much smaller attack surfaces and image sizes.

---

## Open-Source References

- [LukeMathWalker/cargo-chef Repository](https://github.com/LukeMathWalker/cargo-chef) (MIT License)
- [Official Rust Docker Official Image](https://github.com/rust-lang/docker-rust) (MIT License)
- [Tokio & Axum Production Best Practices](https://github.com/tokio-rs/axum) (MIT License)
- [Launchbadge SQLx Offline Mode Documentation](https://github.com/launchbadge/sqlx) (MIT/Apache-2.0)
