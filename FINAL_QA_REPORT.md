# Final QA Report — Stage 06

**Review date:** 20 December 2026  
**Target:** local six-stage demonstration prototype  
**Result:** Build and service-level smoke suite pass. Browser-driven visual and end-to-end coverage was unavailable, so this report does not mark those checks as passed.

## Audit checklist

| Area reviewed | Finding / outcome |
|---|---|
| Architecture and dependencies | React 18, TypeScript, Vite 6, Lucide React. No server, database, chart package or browser test framework is configured. |
| Routing | App uses a small pathname switch. Public, participant, admin and leaderboard paths are present; HTTP fallback responses were checked for the main routes. |
| Data model and persistence | Shared records are in browser `localStorage`: participant, Business, Department, invitation, allocation, reading log, programme, visibility and admin activity. |
| Authentication | Email and one-time code flow is simulated. Role and account status are checked in frontend services and route components. |
| Registration / invitation | Invitation validation is reused by registration. Registration writes participant and increments successful code use. Duplicate email is rejected. |
| Allocation / reading | Individual allocations and department pools use shared records. Claims, completion and duplicate completion guards exist in the local service. Reading logs preserve the participant self-verification flag. |
| Admin portal | CRUD/configuration and audit controls use shared records. Participant role is rejected by admin mutation services. |
| Leaderboard / analytics | `src/lib/analytics.ts` is the shared calculation source. Business aggregation is weighted; group allocations are deduplicated by Department and Juzuk; unrated entities remain unranked. |
| Privacy | Public leaderboard rows omit email. Programme sample identities and organisation labels are fictional. Admin participant and reading exports are administrative local exports and include only the columns defined by each report. |
| Responsive UI | Responsive CSS breakpoints exist for participant, admin, leaderboard and analytics screens. No viewport-driven browser inspection was available. |
| Demo readiness | Login provides participant/admin shortcuts. Development UI includes account switching and confirmed demo reset. |

## Executed checks

`npm run test:smoke` passed. It exercises service-level flows for invitation validation, registration and duplicate rejection, admin Business/Department/code creation, shared data integration, admin mutation role checks, code usage, deactivation, allocation uniqueness, claim/release/completion, duplicate completion rejection, analytics filters, daily completion and unique reader counts, weighted 10/15 Business aggregation, unranked rows, individual tie breaks, correction history/self-verification, visibility persistence, CSV quoting/formula protection, and demo reset.

`npm run build` passed with TypeScript compilation and Vite production bundling. The built bundle was produced without a blocking error.

HTTP GET checks returned `200` for `/`, `/register`, `/login`, `/dashboard`, `/admin`, `/admin/analytics`, `/admin/leaderboard`, `/leaderboard`, `/leaderboard/business`, `/leaderboard/departments`, and `/leaderboard/individual` on the running local Vite server. This checks route fallback delivery; it does not validate rendered UI behavior.

## Not exercised in this environment

- Browser-driven complete registration/login/logout journeys and visual inspection after refresh.
- The requested 1440×900, 1366×768, 1024×768, 768×1024, 390×844, 375×812 and 360×800 viewport matrix.
- Actual browser CSV download and print dialogs.
- Live multi-user concurrent claims.
- Penetration testing, server/API security, formal privacy or governance review.

No test result above implies production authorization, transactional safety, independent Quran reading verification, or PETRONAS approval. See [PRODUCTION_READINESS_GAP.md](./PRODUCTION_READINESS_GAP.md).
