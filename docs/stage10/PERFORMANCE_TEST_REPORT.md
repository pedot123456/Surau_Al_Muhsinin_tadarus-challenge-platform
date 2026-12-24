# Performance test report

## Actual local API sample

Run: 2026-12-24, Node 24.11.1, same-host loopback HTTP, API in one process, in-memory SQLite with fictional seed rows. Admin auth was established once for admin-only routes. Fifteen sequential requests per route were timed using `performance.now()`. Throughput is the observed request count divided by elapsed wall time for that short sequential loop. No external network, TLS, proxy, browser rendering, managed database or provider was included.

| Route | n | Mean ms | p95 ms | Observed req/s | HTTP 200 | Errors |
|---|---:|---:|---:|---:|---:|---:|
| `GET /health` | 15 | 1.31 | 2.25 | 760.4 | 15 | 0 |
| `POST /api/invitation-codes/validate` | 15 | 2.67 | 5.13 | 374.2 | 15 | 0 |
| `GET /api/leaderboard/business` | 15 | 4.33 | 22.54 | 230.8 | 15 | 0 |
| `GET /api/analytics/overview` | 15 | 2.21 | 3.83 | 450.8 | 15 | 0 |
| `GET /api/reports/export?type=allocations` | 15 | 1.20 | 2.49 | 827.4 | 15 | 0 |

A prior 40-request invitation-validation loop received 20 HTTP 429 responses after the configured per-minute limit. Those requests are excluded from the table; this confirmed the local rate limit is active and is not a capacity measurement. Login and registration response time were not sampled.

This tiny sequential sample is a functional/performance smoke check only. It does not establish sustainable throughput, concurrency, capacity, SLOs, or user counts. CPU, memory, DB latency under contention and error-rate under load were not captured.

## Proposed load profiles (not run)

| Profile | Virtual users | Proposed ramp / steady period | Measurements |
|---|---:|---|---|
| Baseline | 100 | 5 min / 15 min | mean/p95/p99, throughput, errors, CPU/RAM, DB latency |
| Intermediate | 250 | 10 min / 20 min | same; inspect pool and lock saturation |
| High | 500 | 15 min / 20 min | same; stop at agreed error/resource threshold |
| Peak | 1,000 | 20 min / 20 min | only after lower profile passes and capacity is approved |

Use only an isolated approved test environment with synthetic users and invitations. Define acceptance thresholds with the platform owner before executing. Never target official PETRONAS infrastructure without written authorisation. Record tool/version, environment, build, dataset, host resources, scenario mix, results and cleanup. No capacity claim is made.
