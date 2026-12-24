# Participant UAT cases

Environment and tester details are blank until an authorised session is scheduled. **Every case is Pending UAT.** Use fictional test identities or approved testers only.

| ID | Objective / preconditions | Test steps | Expected result | Actual result | Status | Remarks / defect |
|---|---|---|---|---|---|---|
| P-UAT-01 | Public access; landing route available | Open `/`; inspect name, programme summary and navigation | Page loads; public content is readable; no private participant records appear | — | Pending | — |
| P-UAT-02 | Approved test mailbox and unused valid invitation | Open `/register`; enter email and code; validate | Code is accepted; displayed Business and Department match the code | — | Pending | — |
| P-UAT-03 | P-UAT-02 passed | Confirm assignment and privacy acknowledgement; submit registration; complete delivered email verification | Exactly one active participant is created with the selected organisation; confirmation appears | — | Pending | Requires approved email integration on shared staging; local mailbox is development-only |
| P-UAT-04 | Registered active participant | Sign in and open `/dashboard` | Authenticated participant dashboard shows only permitted personal/team data | — | Pending | — |
| P-UAT-05 | Participant has an individual assignment | Open allocation/tracker routes | Personal Juzuk and status are correct; no other participant's private data is exposed | — | Pending | — |
| P-UAT-06 | Department has an available shared Juzuk | Claim it; have a second fictional participant concurrently claim same Juzuk | One claim succeeds; competing claim is rejected; no duplicate active claim exists | — | Pending | Concurrency also covered by automated backend test, not UAT evidence |
| P-UAT-07 | Participant owns an eligible assigned or claimed Juzuk | Submit completion date and self-verification | One reading log is saved; allocation becomes completed; progress updates | — | Pending | — |
| P-UAT-08 | P-UAT-07 completed | Submit same completion again and inspect history | Duplicate completion is rejected; original record remains visible once | — | Pending | — |
| P-UAT-09 | Participant has individual and team activity | Open `/my-tracker`, `/my-team` | Reading history and team progress agree with saved records and disclose only allowed data | — | Pending | — |
| P-UAT-10 | Leaderboard category enabled; fixture contains ranked rows | Open leaderboard; compare shown ranking with agreed fixture | Visibility setting is honoured; ordering/ties and completion totals match agreed rules | — | Pending | Server endpoints exist; frontend remains partly client-calculated, so verify carefully |
| P-UAT-11 | Authenticated participant | Log out; revisit protected route; reopen browser | Logout revokes session; protected route requires sign-in; persistence follows approved session policy | — | Pending | — |
