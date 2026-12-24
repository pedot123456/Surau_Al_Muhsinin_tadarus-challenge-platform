# Backup and recovery plan

## Scope

This procedure applies only to the fictional local SQLite development database. No production data exists in this exercise and no production backup is claimed. Staging/production backup technology and retention must be approved by the platform/data owner after a database service is selected.

## Development policy proposal

- Frequency: before schema migrations and before destructive test/reset activities; scheduled daily while the local demo is actively used.
- Retention: seven daily snapshots, stored outside the active database directory on an access-controlled development volume. This is a proposal, not a configured job.
- Protection: restrict file permissions; encrypt storage using approved host-volume encryption. Do not attach DB or backups to issues/screenshots. Current helper does not encrypt backup files.
- Consistency: use the Node `node:sqlite` online `backup()` API while the connection is open. Do not copy only the live main DB file when WAL is active.

## Tested local restoration

On 2026-12-20, created a disposable source DB under `.data`, migrated and seeded it with fictional rows, created an online backup using `node:sqlite` `backup()`, opened the backup as a new DB, compared user counts, and ran `PRAGMA foreign_key_check`. Result: 7 source users, 7 restored users, 0 FK violations. Temporary source/copy and sidecar files were removed after the check. This validates a small local restore path only; no recovery-time or production recovery-point target was measured.

## Operator procedure (local)

1. Stop the API process or use SQLite's online backup API against the live connection.
2. Store the backup in an access-restricted location, outside the active DB path, and record timestamp/schema version.
3. To restore, stop the API, preserve the current DB for investigation, restore the backup to a new path, open it with the matching migration code, and run `PRAGMA integrity_check` and `PRAGMA foreign_key_check`.
4. Compare expected seed/record counts and perform health plus fictional login, allocation and reading checks.
5. Switch `DATABASE_PATH` only after validation; retain the prior copy until the owner accepts recovery.
6. Record operator, source, target, validation, duration and exceptions without including credentials.

## Staging/production requirements

Agree RPO/RTO with stakeholders. Use the selected managed database's encrypted backups/PITR, access controls, key rotation, retention, regional/residency policy and restore runbook. Test restore into an isolated environment before launch and after material architecture changes. A backup is not verified until the restored service passes integrity, migration, access-control and workflow checks. Owners and targets are TBD.
