# Progress tracker

## Completed

- Slice `0.0.100`: simplified Admin Home insights, standardized Reports tabs, added trainer profile/assignment menus above rows, fixed menu/card overflow, and applied the supplied login background with a 10% overlay. Browser verification remains unverified.

- Slice `0.0.101`: completed the trainee Wallet. Fixed the Wallet transfer request field so points transfers reach the `/api/wallet/transfer` endpoint and accept the public attendance QR as a recipient. Added `POST /api/applications/:id/pay` so trainees can pay a paid program's `price_points` from their wallet balance, marking the application paid. Added an admin "Mint points" action on each trainee row in Admin Trainees (uses `/api/admin/wallet/mint`). Clarified Wallet receive labeling so the public attendance QR is distinguished from the private login QR. Replaced the unavailable `Receive` lucide icon with `Download`. **Fixed "Could not load programs":** `/api/programs` selects `program_type, price_points`, but `walletSchema` was imported and never applied; it is now applied at server startup before listening and in `npm run db:init`. Wallet data fetching/transaction rendering corrected to match the `/api/wallet` response shape. `npm test`, `npm run build`, `npm run format:check`, `node --check server.js`, `node --check scripts/init-db.mjs` all pass; reproduced and verified upgrade of a non-wallet database plus `/api/programs` against a throwaway PostgreSQL instance. Browser verification remains unverified.

- Slice `0.0.99`: fixed the undefined People action-menu state that could blank the application during role screen rendering.

- Slice `0.0.98`: fixed the report result state shape that could throw during rendering and leave the application white. Automated verification passed.

- Slice `0.0.97`: moved People actions into three-dot menus, converted New trainer to a card form, and expanded Program Edit with delete confirmation and a protected delete route. Browser verification remains unverified.

- Slice `0.0.96`: repaired trainer Freeze/Restore compatibility for existing databases by migrating `accounts.is_active` and surfaced status update errors. Browser and live database verification remain unverified.

- Slice `0.0.95`: show pending password-reset state to requesters and add a red pending-count badge to admin Settings navigation. Verification limits are recorded in [current state](current-state.md#slice-0095--show-pending-password-reset-requests).

- Slice `0.0.94`: removed Outcomes and implemented selected-program assessment summaries and trainee submission details in Results. See [current state](current-state.md#slice-0094--report-all-program-assessment-submissions).

- Slice `0.0.93`: fixed oversized admin report tabs, added admin reset actions for trainer and trainee passwords using `myanseed1234!`, and invalidated existing sessions. Verification and limits are recorded in [current state](current-state.md#slice-0093--fix-admin-report-tabs-and-reset-account-passwords).

- Corrected admin enum-to-text list query and post-login record loading; removed cached/demo program IDs from application lists. See [current behavior and verification](current-state.md#implemented-behavior). This supersedes the earlier title-fallback fix.

- Established the original context structure and assistant instructions.
- Captured the user's product planning answers in eight Markdown documents, indexed in [Project overview](project-overview.md).
- Distinguished confirmed requirements, proposed interfaces/fields, unresolved decisions, and actual repository state.
- Updated context routing for future planning and implementation work.
- Validated document inventory, relative links/anchors, Markdown structure, and requirement consistency; evidence is recorded in [Current state](current-state.md).
- Built the first frontend prototype with three role modes and documented demo interactions.
- Added the initial PostgreSQL schema and baseline tests.
- Verified `npm test`, `npm run build`, and `git diff --check`.
- Added the Express API and database initializer.
- Initialized a temporary local PostgreSQL database and verified health, programs, and applications API responses.
- Fixed `npm run db:init` so a fresh PostgreSQL server automatically creates the configured database before applying the schema.
- Updated database creation to use `template0` and verified it against a fresh database on a server with the reported `template1` collation mismatch.
- Reduced visible UI copy across role navigation, headings, helper text, buttons, and status labels.
- Added PostgreSQL-backed login sessions, admin bootstrap, trainee signup API, logout, and admin protection for application routes.
- Verified admin login, session lookup, and protected application reads.
- Added trainee signup UI and admin trainer-account creation UI.
- Removed main-screen helper paragraphs and shortened remaining action copy.
- Added server-startup compatibility for databases created before `auth_sessions` existed.
- Added trainee application form and PostgreSQL submission endpoint.
- Verified trainee signup, login, program lookup, and application creation end to end.
- Connected the admin program editor to PostgreSQL create/update routes.
- Added trainee application status/history loading and resubmission support in the application endpoint.
- Replaced the logo-style brand with “Training Management System” text.
- Added trainee “My programs” navigation showing every program with an application and its current status.
- Styled the text-only branding to match the compact sidebar and login UI.
- Added a narrow-screen floating navigation dock and SF Pro-compatible system font stack.
- Renamed trainee browsing to Explore, added Profile, and moved Schedule/Tests into tabs inside each approved My programs item.
- Connected the trainee Profile page to PostgreSQL profile read/update routes for name, phone, and organization.
- Fixed admin application status formatting so pending database records display as `Pending` in the admin UI.
- Hardened admin approval transactions with rollback on early exits and actionable local database errors.
- Fixed trainee application submission when the UI uses a legacy/demo program ID by sending the program title as a database lookup fallback.
- Renamed the admin pending-application action to `Accept`; the existing PostgreSQL decision transaction creates the trainee's offered enrollment.
- Reproduced and verified admin Accept through the live local API for both pending applications; each now has `approved` application status and `offered` enrollment status.
- Prevented dashboard crashes when an applications API request returns an error object instead of a list.
- Restyled trainee program detail tabs and connected the Schedule tab to enrolled session records from PostgreSQL.
- Removed the visible database status banner and account email chip from the application shell.
- Added trainee program Files tab with enrollment-protected material listing/downloads and a trainer/admin upload API with 30 MB type/size checks.
- Added the trainer Files upload form with program selection and supported file input.
- Added program session QR opening for admins and a trainee QR attendance endpoint.
- Consolidated trainee program Files, Tests, Evaluations, and Feedback under Materials and removed the repeated page label.
- Connected admin-created Test/Evaluation records to trainee Materials and added final short-answer submission storage.
- Removed trainee Home navigation so trainees start in Explore.
- Added Admin Reports tabs for activity, learning outcomes, trainees, and results.
- Split Admin People into Trainees and Trainers views with search and group filtering.
- Moved admin program workflow into program detail tabs for Applications, Sessions, Tests, and Feedback.
- Added admin creation/listing of program-level Test and Evaluation records.
- Simplified trainee program navigation to Overview, Schedule, and Materials; applied the trainee shell class to remove duplicate page headers; added the bottom `0.0.2` slice label.
- Added the missing program-level application `Accept` action and advanced the visible slice label to `0.0.2`.
- Reworked the trainee program view into a vertical three-action menu and made the admin session QR action explicit as `Show QR`.
- Added trainee Profile identity QR, admin session attendance collection with camera/manual fallback, trainer request rejection, and changed accepted Explore actions from `Sent` to `Open`; advanced the slice label to `0.0.3`.
- Changed trainee program navigation to separate focused screens: Overview, Sessions, and Materials; the Sessions screen now labels attendance directly. Advanced the slice label to `0.0.4`.
- Connected trainee session attendance status to the Sessions query and advanced the slice label to `0.0.5`.
- Removed the program banner from the trainee menu, replaced text back controls with arrow buttons, and opened approved Explore programs directly in their menu; advanced the slice label to `0.0.6`.
- Removed the outer program back control, changed Profile QR to `Show my QR` with attendance text, and added Profile logout; advanced the slice label to `0.0.7`.
- Added a dark blurred QR overlay card and hardened login response parsing for trainer/API failures; advanced the slice label to `0.0.8`.
- Reworked trainer Requests to use the existing trainee application/profile/program data flow without session-trainer joins; advanced the slice label to `0.0.9`.
- Removed trainer Requests and Feedback navigation; added trainer Sessions program/session/date workflow with file upload. Added admin Forms (Test, Evaluation, Feedback) and Materials file management. Advanced the slice label to `0.0.10`.
- Fixed trainer global loading to use Sessions, added trainer Profile and password-reset request, and attached trainer uploads to the selected session. Advanced the slice label to `0.0.11`.
- Replaced admin program banner/tabs with focused card entry screens and clarified admin Materials upload feedback; advanced the slice label to `0.0.12`.
- Removed the duplicate admin shell header, added admin program Back navigation, and added the admin form builder with purpose and question input types; advanced the slice label to `0.0.13`.
- Fixed the form-create API path and added readable non-JSON/error handling for form creation; advanced the slice label to `0.0.14`.
- Added the existing-database migration for the missing assessments `created_at` column and assessment kind constraint; advanced the slice label to `0.0.17`.

## Active work

- Slice `0.0.17`: connect admin question options to trainee form rendering and submission.

The first PostgreSQL-backed API slice, minimal-copy UI slice, initial authentication slice, trainee signup UI, trainer provisioning UI, application form, application status loading, program editor, applied-programs view, and auth-table compatibility fix are complete. Full account management, complete permissions, application history display, and the remaining workflows remain active work.

## Open dependencies

Remaining setup and policy choices are tracked in [Goals, tasks, and tools](../docs/goals-tasks-tools.md#open-decisions). The local backend and database are now available for development; the main implementation gap is authentication and authorization.

## Next steps

1. Add password reset and account-management screens.
2. Complete role authorization across all backend routes.
3. Add application rejection reasons and richer resubmission UI.
4. Connect sessions, attendance, materials, assessments, and feedback to PostgreSQL.
3. Add QR generation/validation and authorized local file storage.
4. Run browser verification on the office Wi-Fi shape and update the user manual with verified startup/operation steps.

- Slice `0.0.17`: connect created trainer accounts to admin assignment, trainer-created sessions, and trainee program overview trainer names.

- Slice `0.0.18`: align trainee content visibility with the accepted/offered enrollment state.

- Slice `0.0.19`: reorganize trainer navigation into separate My programs, Create session, My sessions, and Feedbacks screens.

- Slice `0.0.20`: combine admin program materials and add dedicated QR attendance/check-in time screen.

- Slice `0.0.21`: show all trainer-assigned programs and split admin attendance into Scan/Record screens with CSV export.

- Slice `0.0.22`: make attendance open directly on Scan and move Records to a top-right action.

- Slice `0.0.23`: simplify attendance Scan into an automatic two-panel camera/output screen.

- Slice `0.0.24`: verify and expose the dedicated admin program Attendance route.

- Slice `0.0.25`: restore the missing Attendance component causing the admin screen runtime blank state.

- Slice `0.0.26`: add shared trainee QR display/download to admin application rows.

- Slice `0.0.27`: make downloaded application QR files complete identity cards.

- Slice `0.0.28`: add persistent unique public IDs for all account roles.

- Slice `0.0.29`: use public IDs and the exact program name on generated trainee QR cards.

- Slice `0.0.30`: switch public ID order to year-role-sequence and add trainee Profile QR download.

- Slice `0.0.31`: prevent QR cards from printing internal UUIDs as the trainee ID.

- Slice `0.0.32`: prevent pending applications from opening program content and show Pending instead.

- Slice `0.0.33`: add admin program preview upload and rectangular image cards.

- Slice `0.0.34`: return stored program cover metadata so uploaded card images render.

- Slice `0.0.35`: apply global 8pt spacing, concentric radius, pill control, and touch-target rules.

- Slice `0.0.36`: unify program cards across admin, trainer, and trainee interfaces.

- Slice `0.0.37`: make trainee and trainer program card markup match the admin card anatomy.

- Slice `0.0.38`: match trainee/trainer program card grid layout to Admin.

- Slice `0.0.39`: render uploaded program cover images in trainee and trainer cards.

- Slice `0.0.40`: make admin program materials visible/editable and reorderable by mouse drag with six-dot handles.

- Slice `0.0.41`: enable assigned trainer uploads and show uploader attribution on material cards.

- Slice `0.0.42`: prevent incomplete application rows from crashing the shared app refresh.

- Slice `0.0.43`: redesign trainer workspace, add assigned-session live attendance, session-linked scanning, and persistent admin session drag ordering.

- Slice `0.0.44`: simplify trainer tabs, add editable session cards, and replace upload with a detailed shared-material file picker.

- Slice `0.0.45`: fix admin-created program visibility and preserve preview-image visibility for assigned trainers.

- Slice `0.0.46`: standardize program lists as scrollable two-column grids.

- Slice `0.0.47`: enlarge shared program cards for stronger visual presence.

- Slice `0.0.48`: add clearer vertical separation between program card rows.

- Slice `0.0.49`: fix clipped and overlapping program card rows while preserving fixed image proportions.

- Slice `0.0.50`: remove program-list clipping that masked lower card content.

- Slice `0.0.51`: upgrade form creation to a structured question-card editor inspired by Google Forms.

- Slice `0.0.52`: reorganize admin Materials into Resources and Assessments tabs with hidden-on-load creation choices.

- Slice `0.0.53`: separate admin Resources and Assessments destinations and remove the form editor overlay treatment.

- Slice `0.0.54`: remove duplicate Resources/Assessments navigation from dedicated screens.
- Slice `0.0.55`: separate Resources and Assessments into dedicated trainee and trainer destinations.
- Slice `0.0.56`: remove duplicate headings and add assessment actions plus a dedicated response review screen.
- Slice `0.0.57`: compact assessment actions, add red double-confirm deletion, fix assessment deletion, and remove duplicate back navigation.
- Slice `0.0.58`: fix the undefined delete-confirmation state regression.
- Slice `0.0.59`: improve assessment review navigation, add All/Individual views, and add response export choices.
- Slice `0.0.60`: clarify trainer navigation around the four workspace tabs and remove the duplicate Sessions label.
- Slice `0.0.61`: move trainer workspace destinations into the main sidebar navigation and remove duplicate workspace tabs.
- Slice `0.0.62`: fix blank trainer destinations by synchronizing workspace state and add trainer browser routes.
- Slice `0.0.63`: fix independent trainer Assessments rendering, add admin/trainee role-prefixed paths, and center profile cards.
- Slice `0.0.64`: prevent assessment action menus from being clipped by container borders.
- Slice `0.0.65`: position assessment action menus upward over the list card.
- Slice `0.0.66`: ensure upward assessment menus render above containers with visible actions.
- Slice `0.0.67`: make trainee assessment completion a dedicated full-screen form route within the program flow.
- Slice `0.0.68`: paginate trainee assessments to three questions per page and require submission confirmation after Completed.
- Slice `0.0.69`: align trainee profile content and show persistent one-time assessment submission status and warning.
- Slice `0.0.70`: remove duplicate trainee content back navigation and add explicit resource Download buttons.
- Slice `0.0.71`: make admin assessment Edit/Delete actions visible beside the action trigger.
- Slice `0.0.72`: make assessment Edit open the full form builder and support editing saved question components.
- Slice `0.0.73`: improve question-card layout and bind assessment review insights to question prompts and trainee answers.
- Slice `0.0.74`: implement exercise assessment creation and trainee file upload submissions.
- Slice `0.0.75`: right-align question Edit controls and separate admin People trainee/trainer screens.
- Slice `0.0.76`: replace People with separate admin Trainees and Trainers navigation and account-backed data.
- Slice `0.0.77`: lighten role labels and fix Search/group filter layout on trainee and trainer screens.
- Slice `0.0.78`: replace the collapsing People filter grid with stable responsive Search and group controls.
- Slice `0.0.79`: add admin trainee QR display and download without program information.
- Slice `0.0.80`: add trainee QR login screen, camera/manual input, and trainee-only session endpoint. Live scanning and database login remain unverified.

- Slice `0.0.81`: simplify the login and QR login screens by removing visible branding and admin credentials and centering the heading.
- Slice `0.0.82`: completed separate private login and attendance QRs, profile controls, credential migration and regression checks. See [current behavior and verification](current-state.md#slice-0082--separate-private-login-and-attendance-qr). Remaining: verify migration and camera flow on the office computer/phone.
- Slice `0.0.83`: repaired QR camera startup and scan recovery, added a shared decoder and retry controls, and passed camera regression checks. See [behavior and verification limits](current-state.md#slice-0083--repair-qr-camera-scanning).
- Slice `0.0.85`: added Back controls on trainee program Resources and Assessments, returning to the program menu. Browser interaction verification is **unverified**.
- Slice `0.0.86`: formatted JavaScript, JSX, CSS, scripts, tests, and HTML with Prettier; added `format` and `format:check` commands. Build and automated tests passed; runtime performance was not benchmarked.
- Slice `0.0.87`: enabled assigned trainers to read published tests and already submitted answers for their programs; assessment management, answer keys, scoring, and finalization remain admin-only. Browser/database verification is **unverified**.
- Slice `0.0.88`: link trainer-created sessions to their creator and require session-level assignment for listing, attendance reads, and editing. Browser/database verification is **unverified**.
- Slice `0.0.89`: add answer keys, automatic choice scoring, manual short-text marks, trainee answer comparisons, and Overview totals. Browser/database verification is **unverified**.
- Slice `0.0.90`: show trainee Exercise file selection/submission and let admins and program-assigned trainers download submitted files for review. Browser/database verification is **unverified**.
