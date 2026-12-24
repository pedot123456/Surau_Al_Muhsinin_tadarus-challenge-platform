# Operational readiness

## Current status

A development-only API exposes `/health`; there is no staging monitoring stack, on-call schedule, support team, alert routing, SLO, or service ownership configured. Do not treat terminal logs as an operational monitoring service.

## Monitoring requirements for approved staging

| Signal | Suggested check | Privacy / handling |
|---|---|---|
| Availability | Separate liveness and database/schema readiness probes | Return non-sensitive state only |
| API | Request rate, latency percentiles, 4xx/5xx, saturation by route | Avoid request bodies and tokens in telemetry |
| Database | Connection health, query latency, lock/contention, storage, backup status | Restrict DB metrics and logs |
| Authentication | Success/failure and throttling counts, challenge expiry | Never log OTP, raw session, CSRF token or full email |
| Business workflows | Invitation validation, registration, reading submission outcomes | Aggregate counts; minimise identifiers |
| Security | Admin changes, denied access, unusual request volume | Audit access, retention and alert thresholds to be approved |
| Runtime | CPU, memory, restarts, dependency health | Define thresholds with platform owner |

Alert thresholds, retention, dashboards and contacts must be agreed by the platform/security owners. Development console logs are not a substitute.

## Incident outline (roles are placeholders)

1. **Report:** Tester/support role reports time, environment, route, impact and redacted evidence through the approved incident channel.
2. **Classify:** Incident coordinator (TBD) sets severity: SEV1 suspected data exposure/integrity loss or total outage; SEV2 major workflow outage; SEV3 partial degradation; SEV4 minor issue.
3. **Contain:** Technical owner (TBD) limits access or disables affected workflow; preserve relevant logs and avoid destructive reset.
4. **Investigate:** Application/database owner (TBD) checks build, audit events and metrics with least privilege; privacy/security role (TBD) assesses exposure obligations.
5. **Recover:** Restore service or backup only under approved runbook; verify integrity and access controls before reopening.
6. **Communicate:** Incident coordinator gives factual updates to authorised stakeholders and records timestamps/actions; no team names or escalation contacts are assumed here.
7. **Close:** Record root cause, remediation, retest, data-handling decision and preventive action; update defect and issue registers.

## Required before staging/pilot

Name the accountable service owner and incident contacts; agree severity SLAs, escalation tree, maintenance windows, release/rollback process, alert routing, log retention, backup ownership, access review and user communications. All owners currently TBD.
