# Management Demo Guide

## Demo setup

1. Run `npm install`, then `npm run dev`.
2. Open the local app at the URL Vite prints.
3. Confirm the **DEMONSTRATION ENVIRONMENT** notice in the admin portal and use only fictional demo identities.
4. On `/login`, choose either `ahmad@demo.test` (participant) or `admin@demo.test` (administrator). The displayed simulated verification code is `123456`.
5. Use **Reset Demo Environment** before a clean walkthrough if previous demo changes should be removed. Confirm the warning; the browser is restored to the predefined fictional dataset and signed out.

## Walkthrough

### 1. Programme introduction

Open `/`. Show the programme purpose, Business participation concept and the live-data preview area. The preview remains an empty state while the configured programme is upcoming or no valid shared completion records exist. Explain that Business labels and participant activity are sample data.

### 2. Registration

Open `/register`, enter a fictional name and email, and verify a valid code such as `DOWN26-OPS`. Review the automatically assigned Downstream / Operations hierarchy, accept the privacy acknowledgement, and submit. The success page confirms the local registration. Reusing the same email should be rejected. This is simulated email registration; no message is sent.

### 3. Participant experience

Use `/login` and select the new email; enter `123456`. Show `/dashboard`, `/my-allocation`, `/my-tracker`, and `/my-team`. For the seeded participant, Ahmad has individual Juzuk 1–2 and Downstream / Operations has a shared pool. On an available shared Juzuk, claim it before recording completion. Completion requires the participant self-verification checkbox and updates the local allocation and reading log. Point out that the declaration is not independent verification.

### 4. Leaderboard

Use the participant sidebar link or visit `/leaderboard`. Show the overall, Business, Department and individual categories that are currently visible. Explain weighted Business progress and the personal ranking basis (completed / assigned or personally claimed allocations). Use a valid completion to show data-derived changes. Hidden categories remain unavailable to participant routes.

### 5. Admin operations

Use the development **Switch demo account** action or return to `/login`, select `admin@demo.test`, and enter `123456`. Show `/admin` and the participant, organisation, invitation, allocation, reading monitoring, leaderboard, analytics, reports, settings and activity sections. For an admin-created Department and code, register with that code to demonstrate shared records. Admin allocation and reading correction actions update the same stored collections.

### 6. Management view

Open `/admin/analytics`. Apply Business, Department, dates or allocation type and show the separate individual and shared allocation KPIs, weighted Business chart, Department table, registration trend and daily completion/unique-reader chart. Use **Export** or **Print summary** to demonstrate the controls; actual browser dialogs are not part of the service smoke test.

## Reset / handoff

At the end, use **Reset Demo Environment** only in the development build if the browser should be left in a clean sample state. The reset removes changes made in that browser, restores fictional sample records and signs out. Do not use it for real programme records.

## Talking points and limits

- The prototype connects registration, participant reading, admin management and analytics through one browser data store.
- Business progress is weighted by shared allocations; unallocated Departments and participants are not ranked.
- Reading records are participant self-verifications, not independently checked reading.
- Local data, simulated authentication, and frontend authorization are demonstration mechanisms. Concurrent devices, backend security and production governance are not implemented.
