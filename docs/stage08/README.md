# Stage 08 — Production Architecture & Backend Readiness

**Version:** 1.0 · **Status:** Architecture proposal for review · **Scope:** Documentation only; no backend, credential, integration or deployment changes.

This blueprint is based on the current React 18 / TypeScript / Vite prototype, its localStorage model and the Stage 02–06 service smoke suite. It is not an approved PETRONAS architecture, security design, privacy assessment or cost estimate. Names of hosting providers, identity platforms and approval authorities are intentionally not assumed.

## Technical documents

1. [Production architecture](PRODUCTION_ARCHITECTURE.md)
2. [Database design](DATABASE_DESIGN.md)
3. [API specification](API_SPECIFICATION.md)
4. [Security and privacy assessment](SECURITY_AND_PRIVACY_ASSESSMENT.md)
5. [Data migration plan](DATA_MIGRATION_PLAN.md)
6. [Deployment architecture](DEPLOYMENT_ARCHITECTURE.md)
7. [Production cost framework](PRODUCTION_COST_FRAMEWORK.md)
8. [Production implementation roadmap](PRODUCTION_IMPLEMENTATION_ROADMAP.md)

## Readiness summary

- **What exists now:** a browser-only demonstration with public, participant, admin, leaderboard and analytics screens; fictional seed records; invitation, allocation, reading and shared analytics service logic; passing service smoke checks.
- **What must be built:** production API, database, server-side identity/session/authorization, transactional invitation and claim logic, protected audit, operating controls, testing and deployment pipeline.
- **What requires approval:** data purposes and policies, organisation source, identity and email approach, hosting, security/privacy treatment, service operations, brand use, procurement and pilot scope.
- **What is not known:** internal hosting and data residency requirements, approved identity/email services, applicable security standards, data classification, target availability, retention, support model, programme dates, funding and decision owners.

No production readiness or formal compliance claim is made.
