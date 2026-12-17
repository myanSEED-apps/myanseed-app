# Cycle 01 acceptance criteria

## Implemented in code

- Registration forms have normalized version, question, option, submission, and answer records; published answers remain bound to their historical version.
- Coordinators can build, preview, publish, close, duplicate, reorder, and review registration forms. Trainees can submit custom answers through `/programs/:programId/register`.
- Application search/filter, answer review, UTF-8 CSV export, enrollment confirmation, and enrolled participant roster/export are available through protected APIs and the coordinator UI.

- The account role model includes admin, trainer, staff, and trainee while preserving existing account rows.
- Staff accounts can be created, edited, frozen, restored, assigned to programs, and removed from programs by an admin.
- Staff session reads and attendance writes require an active staff account assigned to the program.
- Trainers cannot call application approval/rejection.
- Program statuses support Draft → Published → Ongoing → Completed → Archived, with backend transition checks. Registration dates remain separate fields.
- Financial features are server-disabled and paid program creation is rejected while free application/enrollment paths remain separate.

## Tested

See the final implementation report and `context/current-state.md` for commands and outcomes. Database upgrade execution and browser role journeys are `unverified` when the environment lacks PostgreSQL or a browser session.

## Manual pilot checks

Create one staff account, assign it to a program, sign in as staff, confirm an unassigned program is inaccessible, record attendance for an enrolled trainee, and verify the coordinator can still manage the program. Attempt trainer application decisions and paid-program creation and confirm both are rejected. Confirm existing paid records remain queryable in PostgreSQL before enabling any future financial work.
## Part 03 delivery acceptance

- [x] Sessions support scheduled, confirmed, completed, and cancelled states, with multiple sessions per program and assignment-scoped staff/trainer access.
- [x] Staff can open attendance, scan or search enrolled participants, record present/excused states, close and submit attendance, and view missing participants.
- [x] Attendance has unique participant/session rows, idempotent repeated present scans, source/actor timestamps, correction metadata, and append-only event identifiers.
- [x] Cancelled sessions and non-enrolled applicants are excluded from attendance rosters; offered enrollment is not counted as confirmed attendance.
- [x] Participant list and attendance workspaces provide CSV/print actions and print CSS; physical camera, printer, and field-device checks remain unverified.
- [ ] Offline synchronization and replay are deferred to Part 05.

## Part 04 learning acceptance

- [x] Assessment purposes, trainer assignment, draft/publish/close controls, required-question validation, automatic single-choice scoring, and controlled result publication are implemented.
- [x] Pre/post comparison normalizes scores by each assessment maximum and excludes missing submissions from averages.
- [x] Completion criteria are configurable per program and completion decisions are separate from enrollment.
- [x] Trainee results are restricted to the signed-in trainee and require published results.
- [x] Final-report, comparison, missing-attendance, assessment, evaluation, and UTF-8 CSV exports have protected routes.
- [ ] The 30-participant browser/database acceptance simulation and archived-program field verification remain unverified.

## Part 05 release acceptance

- [x] Production start/migration commands, health, shutdown, environment configuration, PWA shell, IndexedDB queue, one-device preparation, foreground synchronization, event acknowledgements, retries, and conflict responses are implemented.
- [x] Authenticated APIs and uploads are excluded from service-worker caching.
- [x] Staff synchronization UI exposes downloaded sessions, pending records, last download data, and Sync now.
- [ ] Cloud deployment, browser install, network loss/recovery, mobile Safari/Chrome, backup/restore, and complete pilot workflow remain unverified.

