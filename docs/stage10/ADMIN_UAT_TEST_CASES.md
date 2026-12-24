# Administrator UAT cases

All cases are **Pending UAT**. Use approved administrator test account and fictional records. Enter actual result, tester, date/build, defect and retest evidence in `UAT_RESULTS_TEMPLATE.csv`.

| ID | Objective / preconditions | Test steps | Expected result | Actual result | Status | Remarks / defect |
|---|---|---|---|---|---|---|
| A-UAT-01 | Administrator account provisioned | Sign in; open admin landing page | Admin is authenticated and permitted admin routes load | — | Pending | — |
| A-UAT-02 | Participant records seeded | Open participant list; search and inspect a profile | List/profile match fixture; role is enforced; sensitive fields limited to authorised admin | — | Pending | — |
| A-UAT-03 | Unique fictional Business name | Create a Business; reload list | New Business persists and appears once; audit entry exists | — | Pending | — |
| A-UAT-04 | Active Business selected | Create Department; change status if supported; reload | Department belongs to chosen Business; state and audit history are correct | — | Pending | — |
| A-UAT-05 | Active Business/Department | Create invitation code with limit/expiry; record one-time display securely | Code is usable only for intended organisation and limits; stored list masks secret; audit entry exists | — | Pending | One-time code handling must be checked for screenshots/logs |
| A-UAT-06 | Existing unused invitation code | Deactivate/revoke code; attempt validation and registration | Code is unavailable; no use is consumed; audit reason recorded | — | Pending | — |
| A-UAT-07 | Active participant and free Juzuk | Create individual allocation | Correct participant receives allocation; duplicate scope is rejected; audit entry exists | — | Pending | Automated regression covers creation/reassignment |
| A-UAT-08 | Active Department and free Juzuk | Create shared/group allocation; participant claims and releases it | Shared pool updates once; concurrent claim is exclusive; release returns it to available | — | Pending | — |
| A-UAT-09 | Reading history exists | Open reading monitor; correct a date with reason | Current record is updated; correction history and audit reason are retained | — | Pending | Automated backend correction test exists |
| A-UAT-10 | Admin settings access | Change leaderboard visibility; open participant/public route | Setting persists and restricted category is not exposed to participant route | — | Pending | Validate server and UI behaviour |
| A-UAT-11 | Admin settings access | Change registration/programme/allocation settings | Valid settings persist and are respected by relevant flows | — | Pending | — |
| A-UAT-12 | Filterable records exist | Apply analytics date/organisation filters | Filtered results reconcile with agreed fixture; invalid filters rejected | — | Pending | — |
| A-UAT-13 | Admin permission | Export participant, allocation and reading reports | Correct authorised rows/headers; CSV cells neutralise formula prefixes; unauthorised user is denied | — | Pending | Do not export real personal data during demo |
| A-UAT-14 | Admin permission and recorded changes | Open audit log and inspect create/update/correction | Actor, action, target, timestamp, reason and before/after where supported are accurate | — | Pending | — |
| A-UAT-15 | Participant session available | Attempt admin list/settings/API as participant and write without CSRF token | Server denies forbidden access and invalid CSRF; no state changes | — | Pending | Automated RBAC/CSRF tests exist |
