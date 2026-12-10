# Automated Backups, PITR & Restores

> **In this page:** Learn how to implement robust, automated database backups, Point-in-Time Recovery (PITR), and restore verification for SQLite and PostgreSQL backends in Rust applications using standard open-source tools and `sqlx`.

## Overview

Reliable disaster recovery relies on two pillars: regular automated physical/logical backups and continuous Write-Ahead Log (WAL) archiving for **Point-in-Time Recovery (PITR)**. In Rust backends, operational scripts or background tasks using `tokio` can orchestrate these routines safely without locking production databases.

## 1. SQLite Backup via SQLx / SQLite API

For SQLite databases managed with `sqlx`, you can perform online hot backups using SQLite's built-in `VACUUM INTO` command, which creates an independent hot snapshot safely while readers and writers operate concurrently.

```rust
use sqlx::sqlite::SqlitePool;
use std::path::Path;

pub async fn backup_sqlite_db(pool: &SqlitePool, backup_path: &Path) -> Result<(), sqlx::Error> {
    let backup_sql = format!("VACUUM INTO '{}';", backup_path.display());
    sqlx::query(&backup_sql).execute(pool).await?;
    println!("SQLite backup successfully created at: {}", backup_path.display());
    Ok(())
}
```

## 2. PostgreSQL Logical Backups & WAL Archiving

PostgreSQL supports non-blocking logical backups via `pg_dump` and continuous WAL archiving for granular PITR. A background `tokio` task can invoke scheduled backup routines:

```rust
use tokio::process::Command;

pub async fn run_postgres_backup(db_url: &str, output_file: &str) -> Result<(), Box<dyn std::error::Error>> {
    let status = Command::new("pg_dump")
        .arg("--format=custom")
        .arg("--compress=9")
        .arg(format!("--dbname={}", db_url))
        .arg(format!("--file={}", output_file))
        .status()
        .await?;

    if !status.success() {
        return Err("pg_dump failed to execute successfully".into());
    }
    
    println!("PostgreSQL custom-format backup completed: {}", output_file);
    Ok(())
}
```

## 3. Configuring Point-in-Time Recovery (PITR)

PITR allows restoring a database to an exact second before a destructive event (e.g., accidental data deletion). In PostgreSQL, this requires base backups combined with archived WAL segments configured in `postgresql.conf`:

```sql
-- PostgreSQL recovery configuration settings
restore_command = 'cp /var/lib/postgresql/wal_archive/%f "%p"'
recovery_target_time = '2026-12-10 14:30:00 UTC'
recovery_target_action = 'promote'
```

## Automated Scheduling with Tokio

To run backups periodically in your Rust service without external cron dependencies, spawn a background tokio interval:

```rust
use std::time::Duration;
use tokio::time;

pub async fn spawn_backup_scheduler() {
    let mut interval = time::interval(Duration::from_secs(86400)); // Every 24 hours
    loop {
        interval.tick().await;
        // Trigger backup logic here
        println!("Running scheduled automated database backup...");
    }
}
```

## Common Pitfalls

- **Unverified Backups:** A backup that cannot be restored is useless. Automate regular staging environment restore tests to validate backup integrity.
- **Disk Space Exhaustion:** WAL archiving without log retention policies will rapidly consume storage. Implement rotation windows (e.g., 7–30 days).
- **Inconsistent Snapshots:** Avoid copying database files raw while the database engine is writing without proper locking or checkpointing mechanisms.

## Open-Source References

- [tokio-rs/tokio](https://github.com/tokio-rs/tokio) - Asynchronous runtime for scheduling backup tasks
- [launchbadge/sqlx](https://github.com/launchbadge/sqlx) - Async SQL toolkit and database abstractions
- [PostgreSQL Documentation](https://www.postgresql.org/docs/current/backup.html) - Official guide on PITR and WAL archiving
- [SQLite Documentation](https://www.sqlite.org/backup.html) - Online Backup API reference
