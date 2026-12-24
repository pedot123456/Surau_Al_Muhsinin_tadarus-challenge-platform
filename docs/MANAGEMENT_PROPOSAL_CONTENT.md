# PETRONAS Tadarus Challenge — Proposal Content for Consideration

**Status:** Concept proposal based on a local demonstration prototype. Subject to programme, technology, privacy, security, governance, funding and brand review.

## 1. Executive summary

The PETRONAS Tadarus Challenge prototype demonstrates a digital journey for a proposed shared Ramadan reading programme. It connects a public information page, invitation-code registration, participant allocation and reading views, administrative management, leaderboards and analytics. A shared browser data store supports the demonstration; authentication and role checks are simulated or client-side.

The prototype is suitable for stakeholder discussion and requirements discovery. It is not suitable for real employee data or production operation. The recommended next step is a time-boxed requirements and feasibility phase, followed by architecture, privacy and security assessment. Any pilot should be considered only after those gates and management decisions are complete.

## 2. Background and programme rationale

A centrally communicated digital programme may make participation steps easier to understand and provide programme coordinators with a consistent way to view registrations, allocations and reported activity. A shared reading journey can offer an organised channel for reflection and connection during Ramadan. These are proposed programme outcomes, not measured benefits of the prototype.

## 3. Programme objectives

- Provide a clear, accessible entry point and participation instructions.
- Organise participation through an approved Business and Department structure.
- Offer individual and shared Juzuk allocation options, subject to agreed programme rules.
- Let participants record completion with a clearly described self-verification statement.
- Give authorised programme administrators a consistent view of registration, allocation and activity.
- Provide transparent, agreed participation and completion measures for programme monitoring.

## 4. Proposed digital solution and platform overview

The demonstrated solution has six connected modules: public programme information; invitation-based registration; participant dashboard and tracker; admin management; leaderboards; and analytics/reporting. In the prototype, those modules share `localStorage` in one browser. A proposed production service would replace browser persistence and frontend-only checks with managed APIs, server-side authorization and a durable transactional data store. Production architecture and hosting have not yet been selected.

## 5. Participant journey

The demonstrated journey is: review programme information → enter a name, email and invitation code → receive a local demo verification step → view Business/Department assignment → view individual/shared allocations → claim an available shared allocation where permitted → record completion with self-verification → review personal/team progress and available leaderboard categories. Production identity, email delivery, eligibility, support and exception handling require validation.

## 6. Business and Department participation model

The prototype represents a Business with Departments and associates invitation codes with an organisational unit. Registration assigns a participant using the selected code. Sample labels such as Downstream, Upstream, Gas and Maritime are demo records and are not an authoritative organisational taxonomy. Programme owners must provide and approve the correct scope, hierarchy, naming, ownership and effective-date rules.

## 7. Juzuk allocation mechanism

The prototype supports individual allocations and Department-shared allocations. Participants can claim available shared allocations; duplicate completion is guarded in the local service. Analytics aggregate shared progress and use a weighted Business calculation. Production rules must define the allocation inventory, balancing, assignment authority, release/reassignment, corrections, time boundaries and atomic claims across concurrent users.

## 8. Reading verification approach

The prototype records a participant self-verification flag when completion is submitted. This is a declaration and not independent confirmation of reading. Programme sponsors should decide whether self-verification is appropriate, how the language is presented, whether any review is needed, and what the record means. The system should not imply religious or reading verification beyond the approved process.

## 9. Leaderboard and analytics

The application demonstrates overall, Business, Department and individual views with configurable visibility. Shared Business progress is weighted using completed shared allocations over the shared allocation total in scope; entities without a valid denominator are unranked. Individual progress is based on assigned and personally claimed allocations. Before production, owners should approve formulas, tie-breaks, date windows, exclusions, opt-outs, visibility, correction treatment and report definitions. Analytics in screenshots use fictional seed activity.

## 10. Administration and governance

The admin prototype includes participant, organisation, invitation, allocation, reading monitoring, leaderboard settings, reports, programme settings and activity screens. Governance should define who can perform each operation, separation of duties, approval for corrections and configuration changes, audit retention, escalation, data stewardship and operational support. Current frontend access checks do not provide secure authorization.

## 11. Data privacy and security considerations

The demonstration uses fictional sample records and browser-local storage. It has no server-side session, backend access control, managed database, encryption service, backup, central audit integrity, retention workflow or formal security/privacy assessment. A production proposal requires data inventory and minimisation, purpose and notice review, access/retention/deletion decisions, threat modelling, secure identity, server-side authorization, secure transport and storage, incident response, security testing and relevant stakeholder approvals. No formal PDPA compliance or PETRONAS cybersecurity approval is claimed.

## 12. Implementation roadmap

The proposed sequence is prototype completion and evidence review; stakeholder requirements validation; backend and infrastructure preparation; privacy/security/governance assessment; controlled pilot preparation and operation; then evaluation and a separate decision on possible wider deployment. See [Implementation Roadmap](IMPLEMENTATION_ROADMAP.md). Dates, accountable owners and stage gates are placeholders pending approval.

## 13. Proposed programme KPIs

Candidate measures for definition and approval include eligible population, registrations, active participants, Business/Department coverage, allocation assignment and claim rate, completed Juzuk, completion rate by allocation type, participation over time, returning participation, code utilisation, support requests and user feedback. Definitions, denominators, reporting periods, data quality and privacy thresholds should be agreed before use. No target values are proposed here.

## 14. Resource and cost considerations

No prices or budgets are estimated. One-time categories may include product/UX refinement, backend and integration development, data migration/setup, identity and email integration, accessibility work, security/privacy assessment and test preparation. Recurring categories may include hosting, database, email/authentication services, monitoring, support, maintenance and security operations. Internal effort may include programme ownership, Business/Department data stewardship, communications, administration, technical delivery, cybersecurity, privacy/legal and user support. Scope, procurement route and technical assessment are prerequisites to estimates.

## 15. Risks and mitigation

Principal risks include inappropriate personal-data processing, unauthorized access, data integrity errors, concurrent allocation claims, inaccurate self-verification, service availability, incorrect organisational mapping, low adoption and misleading reports. Proposed treatments and stakeholder reviews are in the [Risk and Governance Register](RISK_AND_GOVERNANCE_REGISTER.md). These treatments are recommendations, not completed controls.

## 16. Expected benefits for consideration

If validated and implemented with suitable controls, a digital service could make participation steps more consistent, reduce manual collation, provide more timely programme monitoring and make allocation and reporting rules easier to communicate. These are hypotheses to evaluate in a pilot. No quantified efficiency, engagement or business impact has been established.

## 17. Management decision required

For consideration, management is asked to decide whether to:

1. Sponsor a structured requirements and feasibility assessment.
2. Nominate a programme owner and confirm participating organisational scope.
3. Authorise discovery with technology, identity, infrastructure, privacy, cybersecurity, legal/governance and procurement stakeholders.
4. Confirm whether a controlled pilot should be developed for later consideration, subject to defined entry gates.
5. Defer any production launch, live data use, budget commitment or broad rollout decision until scope, controls, costs and approvals are presented for a separate decision.
