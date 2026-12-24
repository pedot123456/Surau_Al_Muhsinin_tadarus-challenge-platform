# Production Readiness Gap

The current application is a local interactive prototype. It stores records and the simulated session in `localStorage`. Frontend route checks and visibility preferences are demonstrations, not a security boundary.

| Area | Prototype status | Production implementation needed | Dependency / approval | Priority |
|---|---|---|---|---|
| Backend database | Not implemented; browser storage only | Select, design and operate a durable relational or equivalent database with migrations and integrity constraints | Platform architecture and data owner | Blocker |
| Real email authentication | Simulated; code `123456` is displayed | Approved identity/email provider, delivery, verification expiry and abuse controls | Identity, email and cybersecurity teams | Blocker |
| Server-side sessions | Not implemented | Secure server-managed sessions, expiry, renewal and revocation | Identity architecture | Blocker |
| Server-side role authorization | Not implemented; client role checks only | Authorize every API operation using trusted server-side roles | Application security and identity owners | Blocker |
| Invitation validation | Client-side validation and local usage counts | Validate code, dates, status, department and limits transactionally on the server | Programme/data owner | Blocker |
| Concurrent team claims | Local single-browser check only | Atomic transaction or lock preventing concurrent duplicate claims | Backend/data architecture | Blocker |
| Reading log storage | Local self-verified records | Durable access-controlled records, integrity rules and correction history | Programme/data owner | High |
| Encryption | No application-managed encryption; browser storage is readable by its user | TLS and managed encryption at rest, key management and secrets handling | PETRONAS cybersecurity standards | Blocker |
| Backup and recovery | No backup service | Defined backup schedule, retention, recovery objectives and restore drills | Platform operations/data owner | High |
| Audit integrity | Local array, editable through browser storage | Append-only server audit events with actor, before/after data, retention and access controls | Audit/compliance and platform owners | High |
| Hosting and deployment | Local Vite development/preview only | Approved hosting, environments, CI/CD, configuration, domain and operations | PETRONAS infrastructure approval | Blocker |
| Security assessment | No penetration test or threat-model signoff | Threat model, code review, dependency scanning, penetration test and remediation | Cybersecurity approval | Blocker |
| Privacy and governance | Fictional demo data; no formal review | Purpose/necessity review, notice/consent, access rules, data classification and governance | Relevant privacy/legal/programme stakeholders | Blocker |
| Retention and deletion | No lifecycle policy; demo reset is local and destructive to local changes | Define retention, correction, export and deletion processes and legal holds | Data owner/privacy/legal | High |
| Monitoring and maintenance | No production telemetry or support process | Health/error monitoring, alerting, incident response, patching and service ownership | Platform operations | High |

## Demonstration boundary

The demo can illustrate participant journeys, local admin operations, calculations and reports with fictional data. It does not establish production security, concurrency control, service availability, formal PDPA compliance, PETRONAS cybersecurity approval or operational readiness. A server/API, approved identity provider, hosting environment, data governance decisions and stakeholder signoffs are prerequisites to any real deployment.
