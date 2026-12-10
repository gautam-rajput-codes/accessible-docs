# Multi-Stage Dockerfiles with cargo-chef

> **In this page:** Learn how to optimize Rust Docker image build times using multi-stage builds and `cargo-chef`, caching dependency compilation separately from application source code.

---

## Why Standard Rust Docker Builds are Slow

By default, running `docker build` on a Rust project copies all source files and runs `cargo build --release`. Every time a single line of code changes, Docker invalidates the layer caching for the entire source tree, forcing Cargo to recompile all external dependencies (`tokio`, `sqlx`, `axum`, etc.) from scratch. 

For modern backend projects with heavy asynchronous and database dependencies, this can turn a simple code tweak into a 10-minute container build.

---

## Introducing `cargo-chef`

[`cargo-chef`](https://github.com/LukeMathWalker/cargo-chef) solves this by computing a recipe file (`recipe.json`) containing dependency metadata (`Cargo.lock` and `Cargo.toml` structure across all workspace members) without requiring actual source files. 

The build process is split into four distinct stages:
1. **Chef (Compute Recipe):** Analyzes the workspace structure.
2. **Planner (Cook Dependencies):** Builds only the external dependencies based on `recipe.json`.
3. **Builder (Compile Application):** Copies the actual source code and builds the final binary.
4. **Runtime (Minimal Image):** Copies the binary into a slim production image (e.g., Debian slim or Alpine) with zero build tools.

---

## Production Dockerfile Example

Here is a complete, production-ready multi-stage Dockerfile utilizing `cargo-chef` for a Rust backend:

```dockerfile
# Stage 1: Compute a recipe file for dependency caching
FROM rust:1.75-slim AS chef
RUN cargo install cargo-chef
WORKDIR /app

FROM chef AS planner
COPY . .
RUN cargo chef prepare --recipe-path recipe.json

# Stage 2: Build dependencies - this layer is cached until Cargo.toml/Cargo.lock change
FROM chef AS builder
COPY --from=planner /app/recipe.json recipe.json
# Build dependencies - this is the heavy caching step
RUN cargo chef cook --release --recipe-path recipe.json
# Copy source code
COPY . .
RUN cargo build --release --bin my_backend

# Stage 3: Runtime image
FROM debian:bookworm-slim AS runtime
WORKDIR /app

# Install runtime dependencies if needed (e.g., openssl, ca-certificates, sqlite3)
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    libssl3 \
    && rm -rf /var/lib/apt/lists/*

# Copy compiled binary from builder stage
COPY --from=builder /app/target/release/my_backend /usr/local/bin/my_backend

EXPOSE 8080
CMD ["my_backend"]
```

---

## Building and Managing Images

Build your container locally using standard Docker build commands:

```bash
docker build -t my_backend:latest .
```

To optimize CI/CD pipelines (such as GitHub Actions or GitLab CI), you can push and pull cache layers using Docker Buildx cache remotes (`type=gha` or `type=registry`).

---

## Common Pitfalls

1. **Forgetting to Copy `.dockerignore`:**
   Always include a `.dockerignore` file excluding `target/`, `.git`, and `.env` files. If `target/` is copied into the planner stage, it corrupts dependency analysis and invalidates caching.

   ```dockerignore
   target/
   **/.git
   .env
   Dockerfile
   README.md
   ```

2. **Mismatched Rust Toolchains:**
   Ensure the base image version tag (`rust:1.75-slim`) matches your local `rust-toolchain.toml` or MSRV (Minimum Supported Rust Version) to prevent unexpected compiler feature mismatches.

3. **Dynamic Workspace Changes:**
   Adding or removing crates in a Cargo workspace modifies the `recipe.json` structure, temporarily invalidating the cached dependency layer until the new recipe is cooked once.

---

## Open-Source References

- [`cargo-chef` GitHub Repository](https://github.com/LukeMathWalker/cargo-chef)
- [Official Rust Docker Container Documentation](https://hub.docker.com/_/rust)
- [Docker Multi-Stage Builds Guide](https://docs.docker.com/build/building/multi-stage/)
