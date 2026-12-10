# Litestream & Production SQLite Backups

> **In this page:** Learn how to configure continuous, real-time SQLite replication to cloud object storage using Litestream, ensuring zero-data-loss durability and high availability for Rust backend applications.

## Why Litestream for SQLite?

SQLite is an exceptionally fast, reliable embedded database. However, running SQLite in production often raises concerns about disaster recovery, backup scheduling, and multi-instance scaling. **[Litestream](https://github.com/benbjohnson/litestream)** is an open-source (Apache 2.0) streaming WAL (Write-Ahead Log) replication tool for SQLite that runs as a lightweight sidecar process or entrypoint wrapper.

Unlike traditional nightly snapshot backups, Litestream continuously monitors SQLite's WAL file changes and streams incremental updates to cloud object storage (such as AWS S3, Cloudflare R2, or MinIO) with sub-second latency.

```
+-------------------------------------------------------------+
| Rust Application (Axum / SQLx)                              |
|   | writes                                                  |
|   v                                                         |
| SQLite Database (Local Disk) ---> Litestream Sidecar ----+  |
+----------------------------------------------------------|--+
                                                           | WAL stream
                                                           v
                                            [ Cloud Object Storage ]
                                            (S3 / R2 / MinIO / SFTP)
```

## Configuring Litestream (`litestream.yml`)

Litestream is configured via a YAML file that specifies the database path and your cloud storage replica targets. Make sure your SQLite connection string in Rust (`sqlx::SqlitePool`) points to the exact same file path monitored by Litestream.

```yaml
# litestream.yml
access-key-id: ${AWS_ACCESS_KEY_ID}
secret-access-key: ${AWS_SECRET_ACCESS_KEY}

dbs:
  - path: /data/app.db
    replicas:
      - url: s3://my-sqlite-backups-bucket/app.db
        sync-interval: 1s
        retention:
          period: 720h # 30 days retention
```

## Running Litestream with Rust Applications

In containerized environments (like Docker or Kubernetes), Litestream can be run as an entrypoint wrapper that spawns your compiled Rust application binary as a child process.

### Dockerfile Entrypoint Pattern

```dockerfile
FROM rust:1.80-slim AS builder
WORKDIR /app
COPY . .
RUN cargo build --release

FROM debian:bookworm-slim
# Install Litestream binary
ADD https://github.com/benbjohnson/litestream/releases/download/v0.3.13/litestream-v0.3.13-linux-amd64.tar.gz /tmp/litestream.tar.gz
RUN tar -C /usr/local/bin -xzf /tmp/litestream.tar.gz && rm /tmp/litestream.tar.gz

COPY --from=builder /app/target/release/rust-backend /usr/local/bin/
COPY litestream.yml /etc/litestream.yml

# Litestream wraps the Rust server binary
ENTRYPOINT ["litestream", "replicate", "-config", "/etc/litestream.yml", "-exec", "rust-backend"]
```

## Common Pitfalls & Best Practices

1. **WAL Mode Requirement**: SQLite must have WAL (Write-Ahead Log) mode enabled (`PRAGMA journal_mode=WAL;`) for Litestream to capture incremental transactions. SQLx enables WAL mode by default or via connection options (`sqlite://app.db?mode=rwc`).
2. **File System Locking**: Ensure your application and Litestream share the same persistent volume mount when running in separate containers, or use the `-exec` wrapper pattern to manage child processes cleanly.
3. **Restoring from Backups**: In the event of catastrophic failure or node migration, restore instantly from cloud storage before starting your application:
   ```bash
   litestream restore -config /etc/litestream.yml /data/app.db
   ```
4. **Read Replicas & Concurrency**: While SQLite handles high read concurrency exceptionally well in WAL mode, write operations must be handled by a single primary instance replicating via Litestream.

## Open-Source References

- **Litestream**: [GitHub Repository](https://github.com/benbjohnson/litestream)
- **SQLite WAL Documentation**: [SQLite WALing](https://www.sqlite.org/wal.html)
- **SQLx Crate**: [GitHub Repository](https://github.com/launchbadge/sqlx)
- **Axum Framework**: [GitHub Repository](https://github.com/tokio-rs/axum)
