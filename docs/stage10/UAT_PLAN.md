# Formal UAT plan

## Purpose and control

Validate the fictional-data application and capture stakeholder acceptance evidence before any approved staging or pilot. UAT is not the automated test suite. No stakeholder session, tester, or sign-off is represented as completed here. All UAT cases begin **Pending**.

## Entry criteria

- An authorised UAT owner and named testers are assigned.
- A designated environment, URL, build identifier, date window, privacy notice, and support contact are approved.
- Test data is fictional or explicitly authorised. Never use employee records in this local demo.
- Environment is isolated, HTTPS is verified for shared staging, development mailbox is disabled on shared staging, and approved test email is available if registration is in scope.
- Current build and migration are identified; test reset, backup, and rollback are understood.
- Blocker defects are triaged before sessions begin.

Current local setup does not meet shared-staging entry criteria because there is no approved host, HTTPS endpoint, external email service, or PostgreSQL adapter. Run local technical checks only until those are supplied.

## Roles

| Role | Responsibility |
|---|---|
| UAT coordinator (TBD) | Schedule, environment, evidence, triage, sign-off pack |
| Participant tester(s) (TBD) | Run participant cases and report usability/functional defects |
| Administrator tester(s) (TBD) | Run admin cases using approved admin role |
| Management reviewer(s) (TBD) | Validate definitions and interpretation of metrics |
| Technical owner (TBD) | Logs, diagnosis, fix, deployment and rollback evidence |
| Privacy/security approver(s) (TBD) | Approve data use, security findings and environment controls |

## Execution method

For each case, record tester name and role, test date/time, environment/build, preconditions, actual result, outcome (Pass/Fail/Blocked/Pending), defect ID, evidence reference, retest result, and acceptance status. Use only screenshots approved by the UAT owner; redact email addresses and identifiers. A tester marks Pass only after comparing actual behaviour with the expected result. Retest fixed defects using a new build reference. Do not change a pending case to pass based on an automated test.

## Exit / acceptance criteria (proposed for stakeholder approval)

- All in-scope cases executed and results reviewed; no pending critical path case.
- No open Critical or High severity defects; data integrity and access control defects are closed and independently retested.
- Report numbers reconciled against an agreed test fixture.
- Security/privacy and operational owners accept their respective evidence.
- Backup and recovery, monitoring, support, rollback and incident escalation are agreed.
- Named authorised stakeholders record approval and decision date. Production Go remains an authorised stakeholder decision, not a developer decision.

## Defect and change control

Use `UAT_DEFECT_REGISTER.md`. Workflow: Reported → Reviewed → Assigned → Fixed → Retested → Closed. Severity: Critical (data exposure, integrity loss, privilege bypass, service unavailable); High (major workflow blocked, no acceptable workaround); Medium (partial function or material friction); Low (minor display/text). Usability and enhancement requests are recorded separately from defects. Preserve evidence without collecting unnecessary personal data.

## Execution status

Not started. UAT tester identities, environment, dates, results, defects and approvals are intentionally blank/pending.
