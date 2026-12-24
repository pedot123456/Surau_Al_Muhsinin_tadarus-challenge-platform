# Management Demonstration Script

**Suggested duration:** 12 minutes  
**Purpose:** Show how the prototype connects programme information, registration, reading participation, administration and reporting. Use fictional data only.

## Before the meeting

- Start the local app with `npm run dev` and open the Vite URL.
- Use the reset action only if a clean local demo state is wanted. Reset replaces data in that browser and signs out.
- Keep the [demo access guide](DEMO_DATA_AND_ACCESS_GUIDE.md) available. Verify the local build and route before presenting.
- Explain at the start that email verification is simulated, records are browser-local and all sample identities and activity are fictional.

| Part / time | What to display | Action | What to explain | Management takeaway |
|---|---|---|---|---|
| 1. Programme introduction — 0:45 | Landing page `/` | Point out the programme proposition and join call to action. | The concept uses a common digital entry point for a shared Ramadan reading journey. The page describes a proposal, not an approved programme. | A single experience can connect communication and participation. |
| 2. Public portal — 1:15 | Landing page sections: About, How it works, Business participation and challenge preview | Scroll to the journey steps and Business cards; open FAQ if useful. | Business and Department structure is configurable sample data. The public preview responds to local settings and records. | Participants can understand the proposed journey before registering. |
| 3. Registration — 1:30 | `/register` | Enter a fictional name/email, then a valid code such as `DOWN26-TECH`; show assigned Business and Department and submit. | Invitation validation maps the code to Downstream / Technology in the local prototype. The code is not emailed, and `123456` is a displayed demo verification code. | A code-based entry flow can route participants into an organisational unit; production identity and validation still need a backend. |
| 4. Participant experience — 2:00 | `/dashboard`, `/my-allocation`, `/my-tracker`, `/my-team` | Sign in as Ahmad; inspect his individual Juzuk 1–2 and shared Downstream / Operations pool. Claim an available shared Juzuk before recording it. | Completion requires the participant’s self-verification. The interface records that declaration; it cannot independently verify reading. | The prototype connects personal and team views through shared local records. |
| 5. Leaderboard — 1:15 | `/leaderboard`, then Business, Department and individual views | Show categories enabled by the current settings and point out a ranked versus unranked unit. | Business shared progress is weighted from shared allocation totals; an entity without a denominator remains unranked. The visible values come from seed/demo activity. | Rules can be explained transparently; programme owners must approve ranking policy and visibility. |
| 6. Admin management — 2:00 | `/admin`, `/admin/participants`, `/admin/organisation`, `/admin/invitation-codes`, `/admin/allocations`, `/admin/reading-monitoring` | Show a participant record, organisation setup, code list, allocation screen and reading monitoring. Avoid making persistent demo changes unless reset is planned. | These operations update browser-local data and expose a local activity trail. Role checks are in frontend code, not a server security boundary. | The admin workflow illustrates operational needs to validate before implementation. |
| 7. Management analytics — 2:00 | `/admin/analytics` | Apply a Business or date filter, review participation and completion cards, charts/tables, then show Export and Print controls. | Metrics use the same local records as participant and admin pages. Export/print controls are present, but browser dialogs were not part of the service smoke checks. | A shared reporting view can support monitoring, subject to agreed KPI definitions and governed production data. |
| 8. Close and decision — 1:15 | Analytics page or slide 12 | Recap demonstrated flow and show the next-step decision list. | A production pilot requires requirements, data, identity, architecture, security, privacy, hosting, operating model and cost decisions. | Seek approval for structured discovery and assessment, not deployment of this prototype. |

## Demo recovery

If an interaction fails, return to a known route, use the seeded account shortcuts, and describe the intended flow without claiming the failed step succeeded. If changes have affected the sample state, reset only in the development demo and explain that reset is destructive to that browser’s local changes. Never enter actual employee records.
