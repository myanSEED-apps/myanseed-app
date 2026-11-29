# Current state

## Verified repository state

As inspected for the documentation task dated 2026-11-25:

- Project deliverables consist of assistant instructions, context documentation, and the new product planning documents indexed in [Project overview](project-overview.md).
- The first frontend prototype now exists under `src/`, with Vite configuration and package scripts.
- PostgreSQL schema and initialization scripts exist at `db/schema.sql` and `scripts/init-db.mjs`.
- A local Express API exists at `server.js`, and the frontend can load programs/applications from its `/api` routes when the server and database are available.
- Local account sessions use an `auth_sessions` PostgreSQL table and an HttpOnly cookie. Both `npm run db:init` and server startup ensure this table exists. The initializer seeds one admin account.
- Baseline tests exist at `test/first-version.test.js`.

## Implemented behavior

Application loading correction (2026-11-25): programs and applications now reload after login, navigation, and window focus. These lists start empty instead of using cached demo records and are cleared on load failure. Status labels are normalized for both roles; the admin SQL CASE casts its enum fallback to text. Application submission requires a database UUID; title lookup fallback is removed. Offline admin decisions are blocked. Submission transactions roll back before releasing the connection, including early validation exits.

Verification for this correction: baseline tests, production build, server syntax, and diff checks passed. The corrected status CASE query succeeded against local PostgreSQL (read-only). Browser application/acceptance flow remains unverified; no existing applications were changed during this correction.

The built prototype provides a minimal responsive React UI with Admin/Coordinator, Trainer, and Trainee areas; admin program detail tabs for Applications, Sessions, Tests, and Feedback; admin people/report views; trainer schedule/files/feedback views; trainee Explore, applied-programs, profile, and program-level schedule/materials views; short black-and-white UI copy; browser `localStorage` fallback records; program draft creation; and application approval/request-changes actions. The trainee home screen was removed; signed-in trainees open Explore. Program materials now group Files, Tests, Evaluations, and Feedback under one Materials tab. The repeated small MYANSEED page label was removed. Admin People now has separate Trainees and Trainers tabs with search and group filtering. Admin Reports has Activity, Outcomes, Trainees, and Results tabs. Admin can create program-level Test or Evaluation records. The sidebar/login branding is now text-only as “Training Management System.” On narrow screens, navigation becomes a floating bottom dock and the UI uses an SF Pro-compatible system font stack. The local API now serves published programs, lists applications with UI-compatible status labels, and persists admin application decisions with seat-capacity checks in PostgreSQL.

Login, logout, session lookup, trainee signup API/UI, trainer account creation API/UI, trainee application submission, application status/history loading, program create/edit, trainee profile read/update API/UI, trainee enrolled-session reads, trainer material upload UI/API, trainee material list/download routes, admin program-level assessment creation, program feedback reads, program session reads, admin QR generation, and trainee QR attendance submission are connected. The trainee “My programs” screen shows programs with an existing application and its current status; approved programs can open styled Overview, Schedule, and Materials tabs. Materials contains Files, Tests, Evaluations, and Feedback sub-tabs. Admin program Sessions lists sessions and opens a five-minute QR. Trainer uploads require assignment and support local files up to 30 MB. Assessment questions, assessment answers/results, feedback submission, exports, and backups are not connected. The default admin password is for local development only.

The trainee shell now applies a role-specific class so its duplicate page header is hidden. The trainee program first level is Overview, Schedule, and Materials; Materials contains Files, Tests, Evaluations, and Feedback.

## Mock and incomplete behavior

Browser-local fallback actions are mock/demo behavior. Browser-local fallback state is not shared between devices. Database-backed program/application endpoints, auth sessions, trainee signup, trainer creation, trainee application submission, and program editing are real local behavior. The [User manual](../docs/user-manual.md) remains a draft for the intended app.

Office network reachability, phone QR behavior, file storage, and the Desktop backup path are **unverified**. PostgreSQL initialization and API calls were verified locally through a temporary Unix-socket database instance.

## Verification

The current UI slice label is `0.0.90` and is shown at the bottom of the sidebar. Exercise forms use a trainee file picker and allow one file submission. Admins and assigned trainers can view exercise submissions and download the submitted file through a role-checked endpoint. Exercise files are reviewed separately and do not use question grading. Live upload, download authorization, database migration, and browser flows are **unverified**.

Repository files and context were inspected. `npm test` passed with 3 assertions in one test file. `npm run build` passed with Vite 8.3.8. Login, `/api/auth/me`, protected application reads, trainee signup, trainee login, application submission, and PostgreSQL program reads were verified. The admin application route now maps database statuses such as `pending` to the UI label `Pending`; route syntax and frontend build passed. The trainee session/material routes, program detail tabs, admin program tabs, assessment creation route, feedback read route, session read route, QR route syntax, admin Reports, admin People tabs/search/filter, and frontend build passed. Server startup ensures `auth_sessions` exists for older databases. Profile API syntax passed `node --check server.js`; live QR scanning/attendance, material upload/download, assessment creation against the current database, feedback data, and browser flow are **unverified**. Browser-level verification and office Wi-Fi access are **unverified**.

## Requirements versus implementation

User-confirmed intent lives in [User stories](../docs/user-stories.md). Technical proposals and unresolved decisions live in [Goals, tasks, and tools](../docs/goals-tasks-tools.md#open-decisions). Neither constitutes implementation evidence.

Slice 0.0.17 adds `questions.options` for single-choice and rating variations. Admins can enter comma-separated choices or labels, and trainees now receive and answer the saved question controls. Cross-type drag ordering is unverified.

Slice 0.0.17 adds persistent program-to-trainer assignments. Admin People now loads created trainer accounts, admin program screens can assign trainers, assigned trainers appear in trainee program Overview, and assigned trainers can create sessions from the Trainer Sessions screen. Live assignment/session flow against the current database is unverified.

Slice 0.0.18 updates trainee content access so approved applications with an offered enrollment can view program files, tests, evaluations, feedback, and sessions before final enrollment confirmation. This fixes the previous mismatch where trainee screens could show a program but content APIs required only enrolled status. Live browser/database verification is unverified.

Slice 0.0.19 gives trainers a separate workspace with My programs, Create session, My sessions, and Feedbacks screens. Selecting an assigned program opens the create-session screen; trainer-created sessions are listed separately. Feedback data is still empty/unverified.

Slice 0.0.20 adds an admin program Materials workspace that groups files, tests, evaluations, and feedback, with local up/down ordering controls. It also adds a dedicated program Attendance screen listing session, trainee, status, and check-in time with QR collection. Ordering persistence and live attendance verification are unverified.

Slice 0.0.21 adds `/api/trainer/programs`, so assigned trainers see assigned programs even before sessions exist. Admin program Attendance now has separate Scan and Record screens. Record lists QR check-in data and exposes CSV export; scan UI uses the existing QR scanner and reloads records after a three-second pause. XLSX export, browser camera verification, and live attendance export are unverified.

Slice 0.0.22 makes Attendance open directly on Scan. A Records action at the top right opens the separate attendance records screen, which has Back and Export CSV actions.

Slice 0.0.23 simplifies attendance scanning: Scan opens automatically without a start button or helper copy, with a large camera panel on the left and output/record panel on the right. Manual QR entry remains as a fallback. Camera behavior is unverified.

Slice 0.0.24 confirms the admin program menu includes a dedicated Attendance entry and the Attendance component defaults to Scan with Records at the top right. If an older dev server is still serving the previous bundle, it must be restarted.

Slice 0.0.25 fixes the white Attendance screen by restoring the missing `ProgramAttendance` component that the admin program route referenced. The Scan/Records screen now renders safely in the client bundle.

Slice 0.0.26 adds a QR action to admin program Applications. The overlay uses the same trainee QR payload as Profile, prints trainee name, trainee ID, and a generated program code, and downloads a named PNG QR card. Live browser download verification is unverified.

Slice 0.0.27 changes application QR download from a raw QR image to a complete PNG card containing the system title, QR, trainee name, trainee ID, program code, and program name. Browser download rendering is unverified.

Slice 0.0.28 adds persistent public IDs to accounts. Existing users are backfilled and new users receive role-prefixed IDs (`ADM`, `TRN`, `TRR`) with year and sequence, such as `TRN-2026-0042`. Profile and trainer records display the public ID.

Slice 0.0.29 updates application QR cards and downloads to print the public ID (for example `TRN-2026-0042`), trainee name, generated program code, and full program name. The encoded QR value remains the shared trainee Profile identity value.

Slice 0.0.30 changes public IDs to `2026-TRN-0001` order for trainees (and corresponding `ADM`/`TRR` role IDs), including backfill of existing accounts. Trainee Profile QR now includes a download action and displays the trainee public ID. The trainee Profile QR has no single program context.

Slice 0.0.31 removes the internal UUID fallback from downloaded application QR cards. The printed ID now uses the formatted public ID only, such as `2026-TRN-0001`; if the server has not migrated the account, it shows `ID unavailable` instead of printing the UUID.

Slice 0.0.32 keeps a newly submitted trainee application on Explore as Pending. Pending, needs-changes, and rejected applications no longer open the program workspace; only approved/accepted/enrolled applications show Open.

Slice 0.0.33 adds admin program preview-image upload during program create/edit. Program cards now use rectangular image cards and display the uploaded local cover image; programs without an image show an initial placeholder.

Slice 0.0.34 fixes program cover display by returning `cover_file_key` from the published program API. The card image URL now resolves against the stored local cover route. Existing uploaded covers require a server restart and a fresh API refresh.

Slice 0.0.35 applies global Apple-inspired spacing and geometry tokens: primary spacing uses the 8pt grid, interactive controls have 44px minimum hit areas, controls use pill geometry, cards use 16px radii, feature modals use 24px radii, and nested image/input radii follow documented concentric calculations. Legacy component-specific CSS remains in the stylesheet and may need further visual review.

Slice 0.0.36 applies the admin rectangular program-card treatment to trainee Explore/My programs and trainer My programs. All roles now use the same image/initial area, content spacing, card radius, and action placement.

Slice 0.0.37 replaces the remaining trainee/trainer `program-letter` card anatomy with the Admin `program-card-image` anatomy. The role views now use the same image block, body spacing, and card structure rather than only similar CSS.

Slice 0.0.38 fixes the role-level program card container: trainee and trainer cards now use the same responsive multi-column grid as Admin instead of a full-width single-column list.

Slice 0.0.39 fixes cover rendering in trainee and trainer cards. Those cards now read `cover_file_key` and load the same local cover URL as Admin, with the program initial only as fallback.

Slice 0.0.40 restores the admin Materials workspace and replaces move buttons with native drag-and-drop ordering. Each component has a six-dot handle and its own editable Files, Tests, Evaluations, or Feedback area. Ordering is currently client-side and not persisted.

Trainer uploads are now available from the selected program session screen, validated against program assignment, and visible through the shared program materials API to enrolled/offered trainees and other authenticated program users. Material rows show uploader metadata at the right when rendered as a direct metadata column; nested admin file rows retain it under the filename.

Slice 0.0.42 fixes a frontend blank-screen crash when an application response contains a missing status. Program and application normalization now filters null records and applies safe status defaults.

Slice 0.0.43 reorganizes the trainer workspace into My programs, My sessions, Materials, and read-only Live attendance screens. Assigned trainers can create sessions and upload files; shared materials show uploader attribution. Admin session cards support persistent mouse drag ordering with six-dot handles. Admin attendance scanning now requires an explicit session selection, and trainer live attendance reads are restricted to assigned sessions.

Slice 0.0.44 simplifies trainer navigation to My programs, My sessions, and Materials. The duplicate trainer shell header and Live attendance controls are removed. Session cards reopen an edit screen. Materials aggregates shared files per assigned program and includes a detailed multi-file picker with display name, author, license, accepted types, 100 MB per-file limit, and 20-file selection limit. Material metadata is persisted. Live browser upload verification is unverified.

Slice 0.0.45 fixes program visibility: the program API now returns draft and published records for management/assignment views, while trainee Explore still filters to published programs. New admin programs default to Published, and program cover metadata remains included for trainer cards. Existing draft programs must be edited/published before trainees can see them.

Slice 0.0.46 fixes program lists to a fixed two-column grid with vertical scrolling across Admin, Trainer, and Trainee views. Narrow screens switch to one column.

Slice 0.0.47 increases shared program card size: feature cards now use a 480px minimum height, 280px preview area, 24px content padding, and 24px outer radius while retaining the two-column scroll layout.

Slice 0.0.48 increases vertical spacing between program card rows to 32px while keeping the two-column layout and 16px horizontal gap.

Slice 0.0.49 fixes program grid clipping/overlap by forcing shared cards to block layout, using a fixed 16:10 image ratio, content-driven card height, max-content grid rows, and scroll padding.

Slice 0.0.50 removes the fixed-height/overflow clipping from program card lists. The page now grows naturally and scrolls normally, preventing a white mask from covering lower cards while retaining the two-column layout and fixed image ratio.

Slice 0.0.51 redesigns admin form creation into a Google-Forms-inspired editor: form header, description, separate question cards, multiple-choice/short-answer/rating controls, visible option rows, add-option behavior, required toggle, and numbered saved questions.

Slice 0.0.52 replaces the old top material component drag list with Resources and Assessments tabs. Resources shows trainer-uploaded files. Assessments lists tests, evaluations, and feedback, and hides creation until Create is clicked; the chooser includes Test, Exercise file, Evaluation, and Feedback. Exercise files currently use the local file-material uploader.

Slice 0.0.53 moves Resources and Assessments out of the single Materials destination in the admin program menu. The previous heavy form-editor top bar is removed. An admin assessment-submissions API is now available for review work; full graphs, individual review, and trainee-upload exercise workflow remain incomplete/unverified.

Slice 0.0.53 also adds a View assessment action that loads saved submissions and shows a basic individual response list. Graph/diagram summaries and editing existing assessment definitions are not yet implemented.

Slice 0.0.54 removes the duplicate cross-tab strip from dedicated Resources and Assessments screens. Each screen now shows only its own content.

Slice 0.0.55 separates Resources and Assessments for trainee and trainer program views. Trainees open each as its own program menu screen, and trainers have separate workspace destinations using the existing resource and assessment APIs.

Slice 0.0.56 removes the repeated inner screen headings, adds admin assessment edit/delete actions behind a three-dot menu, and changes assessment review to a dedicated screen with response counts, answer bars, and individual response data. Assessment creation already opens new forms for enrolled trainees; submission availability depends on the database enrollment and assessment open flags.

Slice 0.0.57 uses a compact three-dot action control, a red double-confirmation card for assessment deletion, and a single review navigation path. Delete now explicitly removes submissions and questions before the assessment to handle existing database constraints. Assessment form editing currently changes the form title and instructions; question editing remains unverified.

Slice 0.0.58 fixes a client regression where the delete confirmation was rendered in the Programs component and referenced missing state. The confirmation now renders only inside assessment management. The assessment review retains one back path.

Slice 0.0.59 makes assessment review return to the assessment list through the nearest back control, adds All and Individual review views, displays aggregate answer bars and individual response text, and adds CSV/Excel export choices. The current Excel choice exports the same CSV-compatible response data for local use.

Slice 0.0.60 keeps the trainer workspace tabs as the primary trainer navigation: My programs, My sessions, Resources, and Assessments. The left sidebar workspace entry is labeled Workspace to avoid duplicating the Sessions destination name.

Slice 0.0.61 moves the trainer workspace destinations into the main sidebar navigation. The four main trainer entries now directly select My programs, My sessions, Resources, and Assessments; the duplicate in-content tab strip is removed. Profile remains separate.

Slice 0.0.62 synchronizes the trainer screen when the main navigation changes and adds browser paths for trainer destinations: `/trainer/my-programs`, `/trainer/my-sessions`, `/trainer/resources`, and `/trainer/assessments`. Direct deep-link bootstrapping beyond client navigation remains unverified.

Slice 0.0.63 fixes the trainer Assessments screen condition so it renders independently from Resources. Main navigation now creates role-prefixed paths for admin and trainee destinations as well as trainer paths. Profile forms, ID cards, and QR sections are centered with a shared width; visual verification of every profile viewport is unverified.

Slice 0.0.64 prevents assessment action menus from being clipped by rounded list borders by allowing the material list overflow to remain visible and raising the menu stacking order.

Slice 0.0.65 anchors the assessment action menu above its three-dot button so it overlays the list instead of opening into the lower card boundary.

Slice 0.0.66 explicitly raises the assessment action menu and its buttons above the material containers, forces visible menu text, and preserves overflow visibility for the upward overlay.

Slice 0.0.67 changes trainee assessment selection from a modal to a dedicated full-screen form screen with its own back control. Assessment list rows now use full-width selectable cards with clearer spacing.

Slice 0.0.68 paginates trainee assessment questions three per page with Previous/Next controls. The final action is labeled Completed and opens a confirmation card; answers are submitted only after the trainee confirms.

Slice 0.0.69 centers the trainee profile into one consistent content column. Assessment cards now show green Submitted status after a saved submission and are disabled. The form includes a red warning that submission is one-time only before Completed. The trainee assessment API now returns per-trainee submitted status.

Slice 0.0.70 removes the parent program back button inside trainee Resources and Assessments so the lower screen back control is the only return action. Resource cards now include explicit Download buttons.

Slice 0.0.71 anchors the admin assessment action menu beside its three-dot trigger and forces the Edit/Delete buttons to use a visible high-contrast panel.

Slice 0.0.72 expands assessment Edit into the form builder. Admins can edit the form title/instructions and existing question components, including prompt, type, choices, and required state. The question update API is implemented; deleting or reordering individual questions remains unverified.

Slice 0.0.73 improves assessment editing spacing and positions the Edit question control at the right of each question card. Admin review now loads the question definitions and binds All-view insights and Individual-view answers to their question prompts instead of displaying raw response JSON.

Slice 0.0.74 implements Exercise assessments as trainee file submissions. Admins can create an Exercise file assessment with title/instructions; trainees see it in Assessments and upload an allowed file through a dedicated picker. The submission is stored as a one-time assessment submission. Admin file download/review for submitted exercise files is not yet implemented.

Slice 0.0.75 moves question Edit to the right side of each saved question card and labels it simply Edit. Admin People now receives application-backed trainee rows and supports separate `/admin/people/trainees` and `/admin/people/trainers` client destinations.

Slice 0.0.76 removes People from admin navigation and adds separate Trainees and Trainers screens at `/admin/trainees` and `/admin/trainers`. Both now load account/profile records from dedicated admin APIs, preventing application-row duplicates and mismatched trainee identities.

Slice 0.0.77 reduces role-label boldness and fixes the separate Trainees/Trainers filter bar: Search is now a full input alongside the group filter instead of collapsing into a narrow rectangle. Trainee and trainer data remain account/profile-backed.

Slice 0.0.78 replaces the People filter grid with a stable flex layout: a flexible Search field and a fixed group filter on desktop, stacked full-width controls on mobile.

Slice 0.0.79 adds a QR action to each admin trainee row. The QR card contains the Training Management System title, trainee name, and public ID only; it does not include program details. The card can be downloaded.

Slice 0.0.80 originally added trainee QR login using attendance identity. This authentication behavior is superseded by slice 0.0.82 below.

Slice 0.0.81 simplifies the login screen: the visible product title and local admin credentials were removed, and the sign-in heading is centered. The same product title was removed from the QR sign-in screen. Login behavior and QR sign-in behavior are unchanged.

## Slice 0.0.82 — Separate private login and attendance QR

Trainee Profile now has Personal login QR and Attendance QR cards. Login QR issuance requires the signed-in trainee and always uses that account, never a caller-supplied identity. Creating a login QR replaces the previous credential; the screen explains this and offers a private download. The current QR can be reopened while the profile remains mounted. After leaving/reloading the profile, creating another QR invalidates the saved previous QR. Only its hash is stored, so existing private QR images cannot be retrieved from the database. Personal QR cards warn not to show or send them to anyone. Attendance cards instruct trainees to show them to the admin.

Login accepts only the random private credential; attendance QRs and public/internal account IDs cannot authenticate. Existing attendance cards still work for check-in. Private login codes are rejected by the attendance endpoint. Admin account/application QR cards remain attendance-only. Login scanner retries after a failed sign-in.

Verification: `npm test` passes both test files, including route-handler checks using an in-memory database double for rejection of attendance codes, owner-only issuance, hashed storage, replacement invalidation, valid login and inactive-account rejection. Production build and server/initializer/module syntax checks pass. Live PostgreSQL migration, phone camera scanning and browser visual verification are **unverified**. Restart `npm run server` to install the new credential table and replace the old login endpoint; `npm run db:init` also handles the new table.

## Slice 0.0.83 — Repair QR camera scanning

QR sign-in and admin attendance now use a bundled QR decoder instead of requiring `BarcodeDetector` before opening the camera. Camera startup requests video only, prefers the rear camera, and explicitly starts playback. The UI distinguishes insecure HTTP, unavailable browser camera APIs, blocked permissions, missing cameras, and busy cameras, with a Retry camera action. Camera access still requires a secure browser context (HTTPS, or localhost on the hosting computer); this slice does not configure office HTTPS.

The camera stops on navigation, successful login, retry, or attendance session changes, including permission requests that finish after navigation. Sign-in prevents concurrent submissions, explains non-JSON API failures, and continues scanning after failed camera/manual login. Attendance pauses submissions for three seconds after success, refreshes records, and continues scanning; changing sessions aborts pending client requests and cancels stale refresh timers. Manual entry and the private-login/attendance credential separation remain in place.

Verification: `npm test` passed both existing Node test files; `npm run test:camera` passed 10 Vitest/jsdom tests using real generated QR pixels with mocked camera/canvas/API boundaries; `npm run build` passed. Tests cover decoding without a native detector, successful login and track cleanup, HTTP blocking, permission retry, missing/busy cameras, delayed permission cleanup, failed manual-login recovery, non-JSON responses, repeat attendance scanning, and session-change cleanup. Final source inspection and changed-file whitespace checks passed. Physical webcam/phone scanning, office HTTPS, and live database sign-in remain **unverified** for this fix.

## Slice 0.0.85 — Add Back controls to program Resources and Assessments

Trainee program Resources and Assessments now show a Back button that returns to the program menu. The existing Back controls for Overview and Sessions use the same destination. The sidebar displays Slice 0.0.85. Browser interaction verification is **unverified**.

## Slice 0.0.86 — Format code consistently

Prettier now formats the existing JavaScript, JSX, CSS, scripts, tests, Vite config, and HTML. `npm run format` applies formatting and `npm run format:check` verifies it. This was a source-layout cleanup; no runtime code behavior was intentionally changed. Build and automated tests pass. Runtime performance was not benchmarked.

## Slice 0.0.87 — Show assigned trainers published assessments

Assigned trainers can load published tests for their assigned programs and inspect instructions, question prompts, types, choices, and submitted answers in a read-only view. The API checks the trainer's program assignment for assessment, question, and submitted-answer reads. Trainers cannot create or edit assessments, access answer keys, score, or finalize results. Live browser and database verification are **unverified**.

## Slice 0.0.88 — Restrict trainer session edits to assigned sessions

Trainer-created sessions are now linked to their creator in `session_trainers`. The trainer session list returns only sessions with that trainer assignment, and attendance reads and edits require the same session-level assignment. Session creation and trainer assignment are committed together. Program assignment is still required to create a session. Existing sessions without `session_trainers` rows are not shown or editable to trainers until assigned. Browser and database authorization behavior are **unverified**.

## Slice 0.0.89 — Grade assessments and show trainee results

Admin question editing stores correct answers and marks. Single-choice responses are scored against the key; short-text responses require an admin-entered mark before results become available. Graded totals and per-question marks are stored with each submission. Repeat submissions are rejected, and questions are locked after a submission so saved grades cannot silently diverge from changed answers. Trainees can open View results for their own graded assessment, compare answers with the key, and see the total. Program Overview sums their graded marks. Rating questions do not count toward marks. Existing databases are migrated at server startup or by `npm run db:init`. `node --check server.js`, `node --check scripts/init-db.mjs`, `npm test`, `npm run build`, and `npm run format:check` passed. Live database migration and browser grading/results flow are **unverified**.

## Slice 0.0.90 — Review Exercise file submissions

Exercise is a file-upload assessment distinct from question forms. Trainees choose one supported file and submit it once. Admin review and assigned trainer assessment review both show a protected Download action; trainer access requires assignment to the program. A trainee sees Submitted after upload. Live upload/download and trainer authorization are **unverified**.


## Slice 0.0.93 — Fix admin report tabs and reset account passwords

The admin Reports Activity/Outcomes/Trainees/Results tab row now has compact, wrapping button styling scoped to that row. In Admin Trainees and Trainers, Reset password sets the selected account's bcrypt password to `myanseed1234!`, revokes its active sessions, and reports the temporary password to the admin. The reset endpoint accepts trainer and trainee accounts only and requires an authenticated admin. Verification: `npm test` passed (2 test files), `npm run build`, `npm run format:check`, `node --check server.js`, and `git diff --check` passed. Browser layout, live reset, and session invalidation against PostgreSQL remain **unverified**.


## Slice 0.0.94 — Report all program assessment submissions

Removed Outcomes from Admin Reports. Results now loads all submitted assessments for the selected program, summarizes assessment count, program trainee count, submission count, and average graded percentage, and lists every active enrolled/offered trainee with submitted/graded counts and available total marks. Trainees with no submissions remain visible. Awaiting-review submissions remain visible without a mark. The endpoint is admin-only. Verification: `npm test`, `npm run build`, `npm run format:check`, `node --check server.js`, and `git diff --check` passed. Populated PostgreSQL report data and browser review are **unverified**.


## Slice 0.0.95 — Show pending password-reset requests

Trainer/trainee Profile checks whether their reset request is still pending and changes the action to a disabled red outlined “Password reset requested” state. A signed-in user can have one unresolved request at a time. Admin navigation displays a red numeric badge on Settings with the unresolved request count, refreshed every 30 seconds. Authenticated request status and admin-only count endpoints back the UI. Verification: automated test/build/format/syntax/whitespace checks passed. Live request-state and badge counts against PostgreSQL and browser verification are **unverified**.

## Slice 0.0.96 — Repair trainer freeze and restore

Existing databases now receive the missing `accounts.is_active` column during server startup and database initialization. Trainer Freeze/Restore reports the server error when an update fails, and the status route returns a clear error after logging the underlying database failure. The sidebar slice is `0.0.96`. Automated checks passed; live trainer status updates remain **unverified**.

## Slice 0.0.97 — Compact account actions and expand program editing

Trainer and trainee account actions now sit behind a three-dot pop-up menu. New trainer uses a spaced card form. Program editing uses a larger, more spacious modal with a Delete program action and confirmation dialog; deletion is protected by the admin API and reports related-record conflicts. Automated checks passed; browser menu and live deletion behavior remain **unverified**.

## Slice 0.0.98 — Prevent report state render crash

Normalized the Admin Reports assessment result state so loading and empty states always provide the expected submissions, trainee, and assessment arrays. This prevents an invalid state-shape exception from blanking the application. Automated tests and production build passed; browser route verification remains **unverified**.

## Slice 0.0.99 — Fix People action-menu state crash

Moved the three-dot People menu state into the People component where its handlers are rendered. This removes an undefined-state runtime exception introduced while compacting account actions. Automated tests and production build passed; browser role navigation remains **unverified**.

## Slice 0.0.100 — Simplify admin navigation and account/program actions

Admin Home keeps compact program, pending, and session insights with recent activity and frequently visited program shortcuts. Reports uses the standard tab treatment. Trainer three-dot menus open a profile card above the account row with password, status, remove, and program assignment actions. Account menus escape table clipping. Login and signup now use the supplied farm background with a 10% black overlay. Automated checks passed; browser visual verification remains **unverified**.

## Slice 0.0.101 — Trainee wallet and paid-program payment

The trainee Wallet is a sidebar/bottom-dock destination (`/trainee/wallet`). It shows the current balance, total earned, total spent, and up to 100 recent transactions. Its Transfer section accepts an email, public ID, or a pasted public attendance QR (`myanseed:trainee:<uuid>`). The API rejects private login QR values (`myanseed:login:...`) and self-transfers. The Receive section shows the public ID and the public attendance QR, and states that the attendance QR is public while the private login QR must not be shared. Points are whole numbers only.

Accounts now carry a `points` balance. Program rows carry `program_type` (`free` or `paid`) and `price_points`. When a paid program's application is Approved/Accepted/Enrolled and not yet paid, the trainee program Overview shows a program-fee card with a Pay action. `POST /api/applications/:id/pay` verifies the application belongs to the signed-in trainee, the program is paid with a positive price, the application is not already paid, and the trainee has enough points; it deducts `price_points`, records a `program_payment` transaction, and sets `paid_at`/`paid_points` on the application in one transaction. After payment the Overview shows the paid amount.

Admins mint points to trainees from the Admin Trainees row action menu (amount input, calls `POST /api/admin/wallet/mint`). Admins can also transfer points through the same API surface; the existing `mint` and `transfer` endpoints are the supply path. Wallet schema is created by `walletSchema`, which **server startup** (`start()`, applied before `app.listen`) and **`npm run db:init`** apply as additive, idempotent migrations. The `/api/programs` route selects `program_type, price_points`; it returns HTTP 500 `Could not load programs` if those columns are missing, so the schema must be applied first. This was verified by reproducing against a throwaway PostgreSQL instance: a database with only base `schema.sql` (no wallet columns) is upgraded at server startup and `/api/programs` then returns `program_type`/`price_points`; a freshly `npm run db:init`-initialized database also works.

Verification: `npm test` passed 6 tests in two files, `npm run build` passed, `npm run format:check` passed, and `node --check server.js` and `node --check scripts/init-db.mjs` passed. Live mint/transfer/pay flows and browser wallet rendering are **unverified**. The slice label is `0.0.101`.
