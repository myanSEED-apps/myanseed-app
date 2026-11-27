# Architecture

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

The browser-to-backend boundary is implemented for health, published-program reads/create/update, login/session lookup, trainee signup, trainee profile, trainee application submission/status reads, enrolled trainee-session reads, enrolled trainee-material reads/downloads, trainee QR attendance, trainer creation, admin application reads/decisions, admin program session reads/QR opening, assessment question/submission reads, admin answer-key edits and grading, trainee-private graded results, and authorized Exercise file submission/review. The API uses `pg`, bcrypt password hashes, an `auth_sessions` table, an HttpOnly session cookie, and a `DATABASE_URL` connection string. Program editing, application reads/decisions, assessment management/grading, feedback reads, and session QR opening require an authenticated admin; trainee assessment submissions/results require an enrolled or offered trainee. Exercise files are stored under local uploads and can be downloaded by admins or trainers assigned to the assessment's program. Trainer material uploads require a trainer assignment to the program and are stored under the local `uploads/` directory with metadata in PostgreSQL. Server startup creates/migrates required fields for existing databases. Feedback submission, attendance correction, and password reset are not implemented. Backend startup is `npm run server`; full schema setup is `npm run db:init`.

## Data design references

[Attributes list](../docs/attributes-list.md) owns proposed entities and fields. [User stories](../docs/user-stories.md) owns authorization and business rules. [Navigation list](../docs/navigation-list.md) owns proposed browser routes; these are not backend API endpoints.

QR validation, seat reservation, submission finality, and file authorization must be enforced server-side. The actual strategy and tests belong in implementation updates.

## Local operation

Slice 0.0.83: `src/QrCamera.jsx` shares camera UI/lifecycle between `src/QrLogin.jsx` and the extracted `src/AttendanceScanner.jsx`. `src/qr-camera.js` decodes local canvas frames using bundled `jsqr`, caps the longest frame edge at 640 pixels, and schedules scans sequentially with a 150 ms interval and a pause after decoded results. No external decoding service or runtime CDN is used. `ui-tests/qr-camera.test.jsx` runs through `npm run test:camera` with Vitest/jsdom and simulated media/API boundaries; [Current state](current-state.md#slice-0083--repair-qr-camera-scanning) owns behavior and verification limits.

Slice 0.0.82: `server/qr-login.js` registers private QR issuance/login routes and exports the idempotent credential-table migration used by server startup and existing-database initialization. Fresh installations declare `login_qr_credentials` in `db/schema.sql`. It stores one unique token hash per account; the raw credential is returned only at issuance with `Cache-Control: no-store`. `src/ProfileQrs.jsx` renders the profile's two purposes. The login namespace is `myanseed:login:<random-token>`, and attendance retains `myanseed:trainee:<uuid>`. See [current behavior and verification limits](current-state.md#slice-0082--separate-private-login-and-attendance-qr).

The office computer must be available while users access the app. No offline synchronization or remote internet deployment is part of the agreed first environment. Browser/phone access and scanning must be tested on that environment before claiming readiness.

Backup behavior is specified by US-19 in [User stories](../docs/user-stories.md). The actual office Desktop path, installation, certificates, and restore tooling remain **unverified**. See [Open decisions](../docs/goals-tasks-tools.md#open-decisions).
The API now includes `POST /api/sessions/:id/attendance/scan` for an admin to record an enrolled trainee from the trainee Profile QR. Camera decoding is browser-dependent; the UI includes manual trainee-code fallback. Trainer session coordination uses `GET /api/trainer/sessions` and `PATCH /api/trainer/sessions/:id`; trainer-created sessions are assigned to their creator through `session_trainers`, which gates listing, attendance reads, and edits. Program materials optionally carry a session ID. Admin file management uses program material reads/uploads and `DELETE /api/materials/:id`. Password reset requests use `POST /api/password-reset-requests`. Assessment kinds are Test, Evaluation, and Feedback, and only admin routes create them. Admin question management uses `GET/POST /api/assessments/:id/questions`; question types are `single_choice`, `short_text`, and `rating`. Form creation is served by `POST /api/programs/:id/assessments` and logs database failures server-side. Existing databases receive the missing `assessments.created_at` column during initialization/server startup.
