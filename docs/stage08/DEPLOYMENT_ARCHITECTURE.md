# Deployment Architecture

## 1. Hosting options for assessment

No hosting option is selected. Obtain internal standards, data classification/residency, integration needs, support and procurement guidance first.

| Option | Security and residency | Availability, scale and maintenance | Integration and cost considerations |
|---|---|---|---|
| PETRONAS-approved hosting environment, if available | Could align with internal identity, network, logging and data controls; exact controls and regions are unknown. | Depends on available platform services, operational ownership and service objectives. | May simplify internal integration if permitted; capacity, delivery lead time and internal chargeback are unknown. |
| Approved enterprise cloud environment | Can provide managed identity, database, key, backup and monitoring capabilities if approved/configured. Residency and control obligations must be confirmed. | Potentially scalable managed services; still requires engineering, operations, configuration and resilience design. | External/internal integration, connectivity, procurement and consumption costs need review. |
| Other organisation-approved managed hosting | May reduce platform maintenance if provider capabilities and controls fit requirements. | Provider SLA, support, portability, recovery and shared-responsibility model must be examined. | Data processing, residency, contractual, integration, exit and recurring cost considerations require procurement/legal/security review. |

## 2. Recommendation framework

Prefer the environment that satisfies approved data classification and residency, identity/network integration, security control baseline, service availability/recovery, support ownership, integration, procurement and lifecycle requirements at acceptable total cost. Do not choose based only on prototype convenience. Ask IT/platform stakeholders for approved environment catalogue, data location constraints, network patterns, logging/SIEM requirements, backup standards, recovery objectives, CI/CD standards, provider contracts and support model.

## 3. Proposed logical deployment

```mermaid
flowchart LR
  USER[Browser] --> EDGE[Approved DNS / TLS edge / WAF as required]
  EDGE --> WEB[Static React frontend hosting]
  EDGE --> API[Backend API service]
  API --> IDP[Approved identity provider]
  API --> DB[(Private managed relational DB)]
  API --> MAIL[Approved email service]
  API --> LOG[Central operational/security logging]
  DB --> BACKUP[Encrypted backup and recovery vault]
  SECRETS[Secrets and key service] --> API
```

Topology and products require approval. Restrict database network access to application identities; separate user-facing responses from internal logs; use TLS and approved key management; ensure secrets never enter the frontend bundle.

## 4. Environments and configuration

- **Development:** synthetic fixtures, isolated services, developer access, non-production credentials, rapid iteration and disposable data.
- **Testing/UAT:** isolated deployment, approved test identities/data, stable test fixtures, stakeholder validation and test evidence; no production secrets.
- **Production:** separately authorized environment, least-privilege operators, approved data only, monitored operation, backup/recovery and controlled changes.

Separate accounts/projects, databases, identity clients, email destinations, encryption keys, secrets, URLs, logging indexes and access grants. Inject runtime configuration through an approved configuration/secret service. Validate required settings at startup and fail safely. Prevent test email delivery to real addresses unless specifically approved.

## 5. Delivery pipeline

1. Source-controlled change with peer review and traceable ticket.
2. Automated formatting/type/build and unit/service/integration tests.
3. Dependency, secret and static security scans; artifact provenance and SBOM if required by standards.
4. Build an immutable artifact once; promote the same artifact through approved environments.
5. Deploy to development, then test/UAT with explicit approval and test evidence.
6. Production deployment only after security/privacy/governance and change approvals, backup/rollback plan, monitoring and support readiness.
7. Post-deployment health checks, smoke tests, audit and change record.

Use environment protection and least-privilege pipeline identities. Do not place production secrets in source control, frontend environment variables that are bundled into client code, test fixtures or build logs.

## 6. Release and rollback

Use versioned database migrations with backward-compatible expand/contract where feasible. Define health checks, traffic/feature control, stop thresholds, schema compatibility, rollback owner and data rollback/reconciliation before each release. Rollback may require forward repair if writes have occurred; this must be designed and tested, not assumed. No deployment is performed by this document.

## 7. Operations

Define service owner, support hours, incident severity and escalation, alert thresholds, availability/recovery objectives, capacity review, patch windows, backup restore drills, log access/retention and change management. Numeric objectives and support commitments are unknown and need stakeholder confirmation.
