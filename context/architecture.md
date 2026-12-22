# Architecture

## CI/CD

`.github/workflows/main.yml` verifies formatting, Node tests, Vitest UI tests, and the Vite production build on pull requests and pushes to `main`. A successful `main` push or manual dispatch deploys the Cloudflare Worker and `dist` assets with Wrangler. GitHub configuration requires `CLOUDFLARE_API_TOKEN` as a secret; Wrangler reads the account ID from the repository configuration. The workflow does not run database migrations.

## Signature sheet storage

server/signature-sheets.js registers admin-only generation, listing, retrieval, deletion, signature-confirmed check-in, and legacy scan-upload/view routes. Session-scoped `signature_sheets` records store the selected session ID and immutable JSON snapshots of its program’s enrolled participants. The event date comes from the session start time converted to `Asia/Yangon`. The printed sheet QR opens `/admin/signature-sheets/:id#checkin`; the check-in endpoint resolves snapshot identity against current enrollment (including older snapshots without IDs), verifies signature confirmation, and records present attendance with source `manual`. Deleting a sheet removes linked upload metadata through the foreign key and then deletes its stored scan files. Backend startup and scripts/init-db.mjs create the tables and add the session association to existing installations.

Admin session reads include assigned trainer IDs and names. Session create/update accepts only active trainers assigned to that program; update replaces the session assignment list and session details in one transaction.

## Resource listing

Program material listings preserve resource rows even when uploader profile metadata is missing. Upload responses and list refresh are separate requests; the client reports an upload as complete and distinguishes a subsequent list refresh failure.

## Default registration

The registration API loads the default form definition from [default-registration-form.json](../server/default-registration-form.json) and lazily creates and publishes it when an admin loads registration for a program without a form or a trainee opens registration for a published program without a form. Gender is a single-choice question with Male and Female options. A matching legacy version-one default is superseded by a new published version; the original is closed and retained. Field types and answer validation use the existing registration schema.

## Program deletion

The admin DELETE `/api/programs/:id` route remains guarded by foreign-key dependency errors. With `removeRelated=true`, it uses a PostgreSQL transaction to remove assessment source references and assessments, then program feedback and enrollments before their referenced sessions and applications, then deletes the program. The client exposes this path only after the guarded delete returns a dependency conflict.

## Registration insights

The admin-only registration-insights query aggregates distinct applicants per registration prompt/value using the current submission pointer, excluding withdrawn applications; Reports charts those responses by gender, organization, position, and remaining questions. Profile organization is used when no organization registration answers are available. Individual response history loads separately on Review. Admin CSV and Excel application exports share the standard applicant fields and dynamic registration-question columns, with values from each application's current submission pointer.

## Program participation

The admin-only participant DELETE endpoint uses one PostgreSQL statement to cancel an enrolled seat and withdraw the linked application. The API and database initializer no longer load wallet code or provision financial tables. Existing financial storage is retained. See [program cleanup](current-state.md#slice-00157--roster-and-program-cleanup).

## Neon and Cloudflare boundary

The linked PostgreSQL database is Neon project `wild-heart-30129316`, branch `production`. Cloudflare Hyperdrive `myanseed-neon-production` uses its direct endpoint and a least-privilege database role; `myanseed-app` has the `NEON` binding. `worker/index.js` adapts the Express API to the Worker runtime and serves the Vite build through the `ASSETS` binding configured in `wrangler.jsonc`. See [Neon/Cloudflare setup](../docs/neon-cloudflare.md) for remaining limits.

## Cycle 01 Part 05 hybrid boundary

PostgreSQL remains authoritative. A designated staff browser downloads only one assigned session roster into IndexedDB; attendance events carry event ID, program/session/participant/staff/device IDs, status, source, client time, and base revision. The foreground sync endpoint validates assignment and enrollment, applies idempotently, returns per-event acknowledgements, reports conflicts, and never caches authenticated API responses in the service worker. Session closure rejects a prepared session until the device has synchronized successfully. This is a one-device offline workflow, not database replication or multi-device live state.

## Cycle 01 Part 04 learning model

Assessments retain legacy `kind` values and add a `purpose` plus result-publication gate. Trainer ownership is checked through `program_trainers`; coordinators control publication, closure, and release of results. Completion criteria are normalized per program, while participant completion stores a criteria snapshot and coordinator decision separately from enrollment. Comparison scores use each submission's own maximum and only matched published pre/post submissions contribute to averages. Final-report and CSV routes remain backend-authorized.

## Cycle 01 Part 03 delivery model

Sessions retain the lifecycle `scheduled` → `confirmed` → `completed` (or `cancelled`) and use `Asia/Yangon` only for user-facing formatting; PostgreSQL stores `timestamptz`. Attendance has one current row per enrolled trainee/session plus append-only `attendance_events` with an event UUID, source, actor, timestamp, and status transition. Staff access is assignment-scoped through program/session relationships. Closing a session derives missing enrolled participants as absent; cancelled sessions never enter attendance rosters. The event shape is the future Part 05 synchronization boundary, but offline storage and replay are not implemented.

## Cycle 01 Part 02 registration model

Registration is normalized as `registration_forms` → `registration_form_versions` → `registration_questions` → `registration_question_options`. Each application submission gets an `application_registration_submissions` row bound to one published version; answer rows retain question wording/type snapshots and are never overwritten by later versions. The legacy application row and `reason_for_joining` remain the compatibility boundary. Browser registration is served at `/programs/:programId/register`; backend validation and duplicate/date checks are authoritative. Live migration and browser verification are **unverified**.

## Cycle 01 verified additions

The implemented role boundary now includes `staff` alongside admin, trainer, and trainee. Existing-database startup and `npm run db:init` apply additive enum/table migrations for staff and program/session assignments. `server/features.js` owns the pilot financial freeze; `server/permissions.js` contains reusable role/assignment predicates for future route extraction. Staff account and assignment routes are in `server.js`, and staff session/attendance APIs require assignment checks. Browser and live PostgreSQL authorization verification are **unverified**.

## Implemented architecture

The repository now contains a Vite React frontend in JavaScript JSX at `src/main.jsx` and `src/styles.css`, an Express API in `server.js`, a PostgreSQL schema in `db/schema.sql`, and a database initializer in `scripts/init-db.mjs`. The frontend reads programs/applications from the API when available and falls back to browser demo data. Authentication, sessions, file service, and full role authorization are not implemented.

## Selected direction — not implemented

The planning direction is React + TypeScript + Vite with shadcn/ui for the frontend, a local backend service, local PostgreSQL, and local file storage. The first slice uses React JSX rather than TypeScript; PostgreSQL, the backend service, and file storage remain unimplemented.

One office computer will host the app, backend, database, and materials. Browsers on the same office Wi-Fi will connect to its application address. Database access belongs behind the backend; browsers must not receive database credentials.

## Intended flow and boundaries

1. Browser sends authenticated application requests to the backend.
2. Backend checks account status, role, record ownership/assignment, and workflow rules.
3. Backend reads/writes PostgreSQL and serves authorized local files.
4. Admin-only export and backup operations run through backend authorization.

The browser-to-backend boundary is implemented for health, published-program reads/create/update, login/session lookup, trainee signup, trainee profile, trainee application submission/status reads, enrolled trainee-session reads, enrolled trainee-material reads/downloads/previews, trainee QR attendance, trainer creation, admin application reads/decisions, admin program session reads/QR opening, assessment question/submission reads, admin answer-key edits and grading, trainee-private graded results, and authorized Exercise file submission/review. The API uses `pg`, bcrypt password hashes, an `auth_sessions` table, an HttpOnly session cookie, and a `DATABASE_URL` connection string. Program editing, application reads/decisions, assessment management/grading, feedback reads, and session QR opening require an authenticated admin; trainee assessment submissions/results require an enrolled or offered trainee. Exercise files are stored under local uploads and can be downloaded by admins or trainers assigned to the assessment's program. Resource previews and downloads require admin access, trainer assignment, or trainee enrollment; PDFs, images, and text are served inline for previews. Trainer material uploads require a trainer assignment to the program and are stored under the local `uploads/` directory with metadata in PostgreSQL. Server startup creates/migrates required fields for existing databases. Feedback submission, attendance correction, and password reset are not implemented. Backend startup is `npm run server`; full schema setup is `npm run db:init`.

## Data design references

[Attributes list](../docs/attributes-list.md) owns proposed entities and fields. [User stories](../docs/user-stories.md) owns authorization and business rules. [Navigation list](../docs/navigation-list.md) owns proposed browser routes; these are not backend API endpoints.

QR validation, seat reservation, submission finality, and file authorization must be enforced server-side. The actual strategy and tests belong in implementation updates.

## Local operation

Slice 0.0.83: `src/QrCamera.jsx` shares camera UI/lifecycle between `src/QrLogin.jsx` and the extracted `src/AttendanceScanner.jsx`. `src/qr-camera.js` decodes local canvas frames using bundled `jsqr`, caps the longest frame edge at 640 pixels, and schedules scans sequentially with a 150 ms interval and a pause after decoded results. No external decoding service or runtime CDN is used. `ui-tests/qr-camera.test.jsx` runs through `npm run test:camera` with Vitest/jsdom and simulated media/API boundaries; [Current state](current-state.md#slice-0083--repair-qr-camera-scanning) owns behavior and verification limits.

Slice 0.0.82: `server/qr-login.js` registers private QR issuance/login routes and exports the idempotent credential-table migration used by server startup and existing-database initialization. Fresh installations declare `login_qr_credentials` in `db/schema.sql`. It stores one unique token hash per account; the raw credential is returned only at issuance with `Cache-Control: no-store`. `src/ProfileQrs.jsx` renders the profile's two purposes. The login namespace is `myanseed:login:<random-token>`, and attendance retains `myanseed:trainee:<uuid>`. See [current behavior and verification limits](current-state.md#slice-0082--separate-private-login-and-attendance-qr).

The office computer must be available while users access the app. No offline synchronization or remote internet deployment is part of the agreed first environment. Browser/phone access and scanning must be tested on that environment before claiming readiness.

Backup behavior is specified by US-19 in [User stories](../docs/user-stories.md). The actual office Desktop path, installation, certificates, and restore tooling remain **unverified**. See [Open decisions](../docs/goals-tasks-tools.md#open-decisions).
The API now includes `POST /api/sessions/:id/attendance/scan` for an admin to record an enrolled trainee from the trainee Profile QR. Camera decoding is browser-dependent; the UI includes manual trainee-code fallback. Trainer session coordination uses `GET /api/trainer/sessions` and `PATCH /api/trainer/sessions/:id`; trainer-created sessions are assigned to their creator through `session_trainers`, which gates listing, attendance reads, and edits. Program materials optionally carry a session ID. Admin file management uses program material reads/uploads and `DELETE /api/materials/:id`. Password reset requests use `POST /api/password-reset-requests`. Assessment kinds are Test, Evaluation, and Feedback, and only admin routes create them. Admin question management uses `GET/POST /api/assessments/:id/questions`; question types are `single_choice`, `short_text`, and `rating`. Form creation is served by `POST /api/programs/:id/assessments` and logs database failures server-side. Existing databases receive the missing `assessments.created_at` column during initialization/server startup.
