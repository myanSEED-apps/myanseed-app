# Screens list

Status: proposed screen inventory; no screens exist yet. Screen IDs identify responsibilities, not necessarily separate pages. Small edit/review actions may use an accessible dialog or inline form. Business rules remain in [User stories](user-stories.md).

| ID | Screen | Audience | Minimum content and actions | Stories |
| --- | --- | --- | --- | --- |
| P01 | Program catalog | Visitor, signed-in users | Search/list published training, availability, program links | US-01, US-04 |
| P02 | Public program details | Visitor, signed-in users | Description, eligibility, objectives, cover image, dates, application action | US-04, US-05 |
| P03 | Sign in | All account holders | Email, password, error message, contact-admin reset guidance | US-01, US-02 |
| P04 | Trainee signup | Visitor | Account and profile fields, validation | US-01, US-03 |
| S01 | My profile | Signed-in users | View/edit own permitted profile fields | US-03 |
| S02 | Access/error states | All | Session expired, deactivated account, forbidden, missing record, server unreachable | Shared |
| A01 | Coordinator home | Admin | Compact pending-work list and upcoming sessions; no charts required | US-06, US-09 |
| A02 | People | Admin | Trainee/trainer lists, trainer creation, password reset, activation status | US-02 |
| A03 | Programs | Admin | List, create/edit, publication, dates, capacity | US-04 |
| A04 | Applications | Admin | Current profile, reason, revision history, approve/reject, reservation/enrollment status | US-06–08 |
| A05 | Session management | Admin | Session list/editor, trainer assignments, conflicts, cancellation | US-09 |
| A06 | Attendance | Admin | Roster, open/close controls, rotating QR display, manual corrections/reasons | US-10–11 |
| A07 | Tests and evaluations | Admin | Form list/editor, questions, program/session target, open/close | US-14 |
| A08 | Assessment review | Admin | Responses, automatic/manual marks, review, finalize | US-16 |
| A09 | Feedback | Admin | Named responses filtered by program/session | US-17 |
| A10 | Exports and backups | Admin | Export categories/scope, backup action and outcome | US-18–19 |
| R01 | Trainer schedule | Trainer | Assigned upcoming sessions and details | US-12 |
| R02 | Trainer program | Trainer | Relevant sessions and roster, program materials, upload action | US-12–13 |
| R03 | Trainer feedback | Trainer | Named feedback within authorized assignments | US-17 |
| T01 | My training | Trainee | Applications, offered places, enrolled programs, next actions | US-05–08 |
| T02 | Application | Trainee | Reused profile, reason, submission, rejection reason, resubmit/withdraw | US-03, US-05–06 |
| T03 | Offer and enrollment | Trainee | Confirm offered place, enrollment details, contact-admin cancellation guidance | US-07–08 |
| T04 | My schedule | Trainee | Enrolled session dates, trainers, location, cancellation labels, own attendance | US-09–12 |
| T05 | Check-in landing | Trainee | Session identity, sign-in if needed, check-in success/already recorded/closed/invalid states | US-10 |
| T06 | Program materials | Trainee | Program file list and authorized downloads | US-13 |
| T07 | My assessments | Trainee | Open forms, submitted status, finalized total score | US-14–16 |
| T08 | Answer assessment | Trainee | Question inputs, final-submission confirmation, submission receipt | US-15 |
| T09 | Give feedback | Trainee | Program/session target, eligibility state, named feedback form | US-17 |

## Presentation requirements

Use [UI context](../context/ui-context.md) for appearance and layout. Every data-backed screen needs loading, empty, error, and permission-denied handling. Disabled actions should explain why they are unavailable. Avoid presenting drafts or backend details as trainee-facing tasks.

Proposed URL paths and navigation placement are owned by [Navigation list](navigation-list.md).
