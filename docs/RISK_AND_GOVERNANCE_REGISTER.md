# Risk and Governance Register

Initial discussion register for requirements and assessment. Proposed mitigations are not verified controls. Assign owners, likelihood, impact and residual rating during formal review.

| Risk | Potential impact | Proposed mitigation / evidence needed | Stakeholder review |
|---|---|---|---|
| Personal data handled without agreed purpose, notice or minimisation | Unnecessary exposure, loss of trust or governance breach | Inventory fields and purposes; minimise collection; review notice, access, retention, correction and deletion before pilot. | Privacy, legal/governance, programme and data owner |
| Unauthorised access to participant/admin operations | Disclosure or unauthorized changes | Approved identity, server-side authorization for every API, least privilege, secure session, access review and security testing. | Identity, application security, cybersecurity |
| Data integrity errors or unaudited corrections | Incorrect progress and unreliable decisions | Transactional validation, versioned corrections, protected append-only audit with actor/reason, reconciliation and restore tests. | Data owner, audit/governance, platform |
| Concurrent Juzuk claims | Duplicate assignment or inconsistent status | Server-side atomic transaction/constraint, conflict handling and concurrency tests. | Backend/data architecture, programme owner |
| Incorrect self-verification records | Reported completion may not reflect approved programme meaning | Clearly label as self-declaration; agree wording and review/exception process; avoid claims of independent verification. | Programme owner and relevant religious/programme advisers |
| System unavailability or data loss | Participants unable to record activity; reporting gaps | Availability objectives, monitoring, backups, recovery objectives, restore drills and incident/support process. | Platform operations and service owner |
| Incorrect Business/Department mapping | Misrouted registration and misleading group reports | Approved authoritative hierarchy, named data steward, validation, effective dates and reconciliation process. | Organisation data owner and programme owner |
| Low user adoption or accessibility barriers | Limited participation and uneven access | User research, accessible design/testing, communications, support, device/browser testing and feedback loop. | Programme, communications, accessibility and support |
| Reporting formula or data scope is misunderstood | Misleading comparisons or management decisions | Approve KPI definitions, denominators, date rules, tie-breaks, exclusions and data-quality checks; label data status. | Programme analytics/data owner and management |
| Invitation code leakage or misuse | Ineligible registration or incorrect allocation | Server-side scoped validation, expiry/usage controls, rate limits, revocation, monitoring and coordinator process. | Identity/security and programme operations |
| Local prototype mistaken for approved/secure service | Real data introduced into an unsuitable system | Prominent demo labelling, fictional-only data, controlled access and separate production readiness gates. | Sponsor, cybersecurity, privacy and communications |

## Governance questions to resolve

- Who sponsors the programme and owns participant data and KPI definitions?
- What is the authoritative organisational hierarchy and who maintains it?
- Who may create codes, change allocations, correct logs, publish leaderboards and export data?
- What consent/notice, retention, deletion, access and incident processes are required?
- Which review and approval authorities apply to branding, hosting, identity, security, privacy, procurement and programme rules?
- What pilot cohort, success measures, support model and stop conditions should be approved?
