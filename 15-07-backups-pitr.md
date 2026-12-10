# Automated Backups, PITR & Restores

> **In this page:** Learn how to design robust automated database backup strategies, implement Point-In-Time Recovery (PITR) using PostgreSQL WAL (Write-Ahead Logging), schedule backups with Tokio background tasks or cron, and safely execute restore drills in production Rust backends.

Reliable data persistence requires more than daily database dumps. While simple logical backups (`pg_dump`) protect against catastrophic server failure, high-availability production environments require **Point-In-Time Recovery (PITR)** to recover from accidental data corruption, dropped tables, or malicious updates down to the exact second.

---

## 1. Logical vs. Physical Backups

In a Rust backend architecture relying on PostgreSQL and `sqlx`, backup strategies generally fall into two categories:

- **Logical Backups (`pg_dump` / `pg_restore`)**: Exports database schema and data as SQL statements or custom archive formats. Ideal for smaller datasets, staging environments, and rapid developer restores.
- **Physical Backups & WAL Archiving**: Continuous base backups combined with continuous archiving of Write-Ahead Logs (WAL). Essential for production databases exceeding tens of gigabytes and strict Recovery Point Objectives (RPO).

---

## 2. Automating Logical Backups via Tokio

For smaller workloads or SQLite/PostgreSQL supplementary snapshots, you can orchestrate backups directly within a Tokio background task or trigger external CLI tools via `tokio::process::Command`.

```rust
use tokio::process::Command;
use tokio::time::{self, Duration};
use tracing::{error, info};

pub async fn start_backup_scheduler(database_url: String, backup_dir: String) {
    let mut interval = time::interval(Duration::from_secs(86400)); // Daily backup

    tokio::spawn(async move {
        loop {
            interval.tick().await;
            let timestamp = chrono::Utc::now().format("%Y%m%d_%H%M%S");
            let backup_path = format!("{}/backup_{}.sql.gz", backup_dir, timestamp);

            info!(path = %backup_path, "starting automated logical database backup");

            let status = Command::new("sh")
                .arg("-c")
                .arg(format!("pg_dump {} | gzip > {}", database_url, backup_path))
                .status()
                .await;

            match status {
                Ok(s) if s.success() => info!("database backup completed successfully"),
                Ok(s) => error!(exit_code = ?s.code(), "database backup failed with non-zero exit code"),
                Err(e) => error!(error = %e, "failed to spawn backup process"),
            }
        }
    });
}
```

---

## 3. Configuring PostgreSQL PITR & WAL Archiving

To achieve true Point-In-Time Recovery in PostgreSQL, configure `postgresql.conf` to enable WAL archiving:

```ini
# postgresql.conf settings for PITR
wal_level = replica
archive_mode = on
archive_command = 'test ! -f /mnt/backups/wal/%f && cp %f /mnt/backups/wal/%f'
archive_timeout = 300
```

- **`wal_level = replica`**: Ensures WAL records contain sufficient information for archiving and replication.
- **`archive_command`**: Specifies the shell command executed whenever a 16MB WAL segment is filled, copying it to durable network storage or object storage (e.g., AWS S3).

---

## 4. Executing Restores and Recovery Verification

A backup policy is incomplete without regular automated restore drills. To perform a PITR recovery to a specific timestamp (e.g., right before an accidental deletion):

1. Stop the PostgreSQL instance.
2. Restore the base backup to the data directory.
3. Configure `recovery.signal` (PostgreSQL 12+) or `recovery.conf` with target recovery settings:

```ini
# recovery.signal (empty file required in data directory for PostgreSQL 12+)
# postgresql.conf target settings:
restore_command = 'cp /mnt/backups/wal/%f "%p"'
recovery_target_time = '2026-12-10 14:30:00 UTC'
recovery_target_action = 'pause'
```

---

## Common Pitfalls

- **Unmonitored Backup Failures**: Failing to alert when `pg_dump` or `archive_command` fails results in silent data loss during disaster recovery. Always integrate metrics and health checks.
- **Ignoring Disk Space on WAL Archive**: High write throughput can fill up storage partitions if `archive_command` hangs or fails. Implement log rotation and monitoring on WAL staging directories.
- **Untested Restores**: Assuming backups work without performing periodic automated restore drills in staging environments.

---

## Open-Source References

- [PostgreSQL Continuous Archiving and PITR Docs](https://www.postgresql.org/docs/current/continuous-archiving.html)
- [Tokio Process Documentation](https://docs.rs/tokio/latest/tokio/process/index.html)
- [sqlx Crate Repository](https://github.com/launchbadge/sqlx)
