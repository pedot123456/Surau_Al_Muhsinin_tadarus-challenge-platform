# Management Package Index

Prepared for management consideration. This package describes the current demonstration prototype and a proposed path for requirements validation and production preparation. It does not constitute PETRONAS approval, a production design sign-off, a budget estimate, or a launch commitment.

## Documents

1. [Management demonstration script](MANAGEMENT_DEMO_SCRIPT.md) — timed 12-minute walkthrough with display, action, explanation and takeaway.
2. [Management proposal content](MANAGEMENT_PROPOSAL_CONTENT.md) — structured proposal narrative and decision request.
3. [Presentation slide outline](PRESENTATION_SLIDE_OUTLINE.md) — 12-slide management deck plan.
4. [System overview](SYSTEM_OVERVIEW.md) — current prototype modules, architecture and proposed production boundary.
5. [Implementation roadmap](IMPLEMENTATION_ROADMAP.md) — six proposed phases with decision gates and placeholders.
6. [Risk and governance register](RISK_AND_GOVERNANCE_REGISTER.md) — programme, data, security and operational risks for stakeholder review.
7. [Production requirements](PRODUCTION_REQUIREMENTS.md) — capability and approval checklist before a real pilot.
8. [Demo data and access guide](DEMO_DATA_AND_ACCESS_GUIDE.md) — local setup, accounts, invitation codes and reset.

Existing Stage 06 materials remain at the project root: [QA report](../FINAL_QA_REPORT.md), [production readiness gap](../PRODUCTION_READINESS_GAP.md), and [earlier demo guide](../MANAGEMENT_DEMO_GUIDE.md). This package supplements those files; it does not replace an approved memorandum.

## Prototype screenshots

The PNGs in [screenshots](screenshots/) were captured from the running local Vite application with headless Microsoft Edge at a 1440 × 1000 CSS-pixel viewport. Participant and admin screenshots use the fictional seeded accounts. They are actual prototype screens, not mock-ups. Seeded figures are illustrative and should not be interpreted as programme results.

| Screen | Route | File |
|---|---|---|
| Public landing page | `/` | [landing-page.png](screenshots/landing-page.png) |
| Registration | `/register` | [registration.png](screenshots/registration.png) |
| Participant dashboard | `/dashboard` | [participant-dashboard.png](screenshots/participant-dashboard.png) |
| Reading tracker | `/my-tracker` | [reading-tracker.png](screenshots/reading-tracker.png) |
| Team progress | `/my-team` | [team-progress.png](screenshots/team-progress.png) |
| Leaderboard | `/leaderboard` | [leaderboard.png](screenshots/leaderboard.png) |
| Admin overview | `/admin` | [admin-dashboard.png](screenshots/admin-dashboard.png) |
| Business and Department management | `/admin/organisation` | [business-management.png](screenshots/business-management.png) |
| Invitation code management | `/admin/invitation-codes` | [invitation-codes.png](screenshots/invitation-codes.png) |
| Management analytics | `/admin/analytics` | [management-analytics.png](screenshots/management-analytics.png) |

## Review caveat

The Stage 06 service smoke suite and production build passed. Screenshots establish that the listed pages render in the local prototype; they do not prove production security, multi-user concurrency, browser compatibility, accessibility conformance or formal privacy compliance. Dates, funding, programme rules, owners and approval authorities remain to be confirmed by the relevant stakeholders.
