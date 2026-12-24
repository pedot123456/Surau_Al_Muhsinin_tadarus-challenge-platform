# Demo Data and Access Guide

## Local setup

From the project root:

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. The demo is intended for local presentation with fictional sample data.

## Accounts and verification

| Role | Demo email | Code |
|---|---|---|
| Participant | `ahmad@demo.test` | `123456` |
| Administrator | `admin@demo.test` | `123456` |

The login interface displays the demo code. No email is sent. Other seeded participant records include Sarah, Amir, Aisyah and Danish under Downstream / Operations; only Ahmad and the admin have login shortcuts described here.

## Invitation code examples

Valid seeded examples include `DOWN26-OPS`, `DOWN26-TECH`, `UP26-EXP`, `GAS26-OPS` and `MAR26-OPS`. The broader seed set also contains department variants. Validation examples include:

- `EXPIRED26-OPS` — expired.
- `FULL26-OPS` — usage limit reached.
- `INACTIVE26-OPS` — inactive code.
- `INACTIVE-BUSINESS26` — code maps to an inactive Business.
- `INACTIVE-DEPT26` — code maps to an inactive Department.

These are local sample cases, not production-issued credentials. Use fictional names and `@demo.test` addresses only.

## Useful routes

- Public: `/`, `/about`, `/how-it-works`, `/faq`.
- Registration/login: `/register`, `/login`.
- Participant: `/dashboard`, `/my-allocation`, `/my-tracker`, `/my-team`, `/profile`.
- Admin: `/admin`, `/admin/participants`, `/admin/organisation`, `/admin/invitation-codes`, `/admin/allocations`, `/admin/reading-monitoring`, `/admin/leaderboard`, `/admin/analytics`, `/admin/reports`, `/admin/settings`, `/admin/activity`.
- Public leaderboard: `/leaderboard`, `/leaderboard/business`, `/leaderboard/departments`, `/leaderboard/individual`.

## Reset and data boundary

Development builds expose **Reset Demo Environment**. After confirmation, it clears changes in that browser, restores the predefined fictional sample records and signs out. It is destructive to local demo changes and is not a production data tool. Browser `localStorage` can be viewed or changed by its user; role checks and demo authentication do not secure it.

The captured screenshots in `screenshots/` show seeded, illustrative records. For example, visible participation and completion figures are fixture-derived and must not be presented as actual programme performance.
