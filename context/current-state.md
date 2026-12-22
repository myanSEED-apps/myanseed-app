# Current state

## Slice 0.0.192 — Streamline session attendance actions

Removed the redundant Print missing list control from attendance records. The scan view now groups the check-in heading, labeled session selector, Attendance records action, and primary Print session sheet action in a bordered responsive workspace. Actions stack cleanly on narrow screens. Verification is recorded after this slice; browser rendering remains unverified.

## Slice 0.0.191 — Identify stale API for sheet deletion

Generated-sheet deletion uses inline confirmation and preserves the sheet on failure. A DELETE 404 reports that the backend process must be restarted to load the registered route. The current workspace has no API server listening on port 3001; live deletion is therefore unverified. Regression tests cover successful deletion and the stale-server 404 message.

## Slice 0.0.190 — Use session dates and refine attendance sheet management

Attendance sheets now take their date from the selected session start time in Asia/Yangon; the generator no longer asks for a separate date. Localhost is no longer prefilled as the QR address because phones cannot use the coordinator computer’s localhost; local users get clear guidance to enter the computer’s reachable network address. The generator and sheet history use separate responsive panels, and errors preserve HTTP status when the server reply is not JSON. Admin session edit cards use a bounded grid and a vertical three-dot reorder handle. `npm test`, all UI tests, production build, formatting, syntax, and diff checks pass; live database and browser rendering remain unverified. The build reports a 548 KB JavaScript chunk.

## Slice 0.0.189 — Repair manual check-in and manage generated sheets

Manual attendance writes explicitly cast their status to PostgreSQL's `attendance_status` enum, resolving parameter type ambiguity. The coordinator check-in row uses a labeled responsive form with a prominent full-width Mark present action. Admins can delete generated session sheets; the delete API removes the sheet and its linked scan files. Server/UI regression tests, build, formatting, syntax, and diff checks pass; live database behavior and browser rendering remain unverified.

## Slice 0.0.188 — Repair signature check-in and edit session assignments

The admin-only manual check-in resolves older sheet snapshots without trainee IDs by matching their saved email to the current enrolled session roster. It confirms the trainee still belongs to the session and requires the coordinator’s signature confirmation before marking present. Admin session cards now edit title, dates, location, description, and trainer assignments; create and edit assignments accept active trainers assigned to the program. `npm test`, all UI tests, production build, formatting, syntax, and diff checks pass; live database and phone behavior remain unverified.

## Slice 0.0.187 — Use the printed roster for coordinator check-in

The session attendance sheet has a corner QR that opens an admin-only check-in page for that sheet’s session. Its roster snapshots enrolled trainees; the coordinator confirms each handwritten signature before marking that trainee present. The sheet does not ask for or upload scans. QR check-in remains the other method. `npm test`, all UI tests, build, formatting, syntax, and diff checks pass; live authorization/database behavior and phone scanning remain unverified.

## Slice 0.0.186 — CI verification and Cloudflare deployment

Added `.github/workflows/main.yml`: pull requests and pushes to `main` run formatting, Node tests, Vitest UI tests, and a production build. Successful pushes to `main` and manual runs on `main` deploy the Worker and static assets to Cloudflare using the repository’s Wrangler configuration. Deployment requires the `CLOUDFLARE_API_TOKEN` GitHub secret; GitHub Actions execution and live deployment remain unverified. Database migration is not part of this workflow.

## Slice 0.0.185 — Move signature sheets to session attendance

Moved the generator out of Applications and into session Attendance. It snapshots enrolled participants for the selected session’s program, labels each sheet with the session title, and links back to Attendance. Existing signature-sheet records gain a nullable session link through an idempotent startup/db:init migration. Slice 0.0.187 later changed the QR destination to coordinator manual check-in. `npm test`, the focused signature-sheet UI test, production build, formatting, server syntax, and diff checks pass; live migration and phone/print behavior remain unverified.

## Slice 0.0.184 — Printable session attendance sheets

Introduced session attendance sheet snapshots, A4 landscape printing, and coordinator QR uploads. Slice 0.0.187 replaced the upload-oriented QR flow with signature-confirmed manual check-in. Backend startup and db:init install the supporting tables. Live database migration, phone scanning, and physical print layout remain unverified.

## Slice 0.0.183 — Put analytics and exports in Reports

The Reports page owns the selected program's complete application dashboard and CSV/Excel download actions. Both exports share the standard applicant fields and dynamic registration-question columns populated from the latest application submission; Excel is a real `.xlsx` workbook. Organization reporting falls back to the applicant profile organization where registration data has no organization answers. The Applications screen has no chart or response accordion. npm tests, targeted UI tests, camera tests, build, formatting, server syntax, ZIP validation, and diff checks pass; live database exports and browser visual rendering remain unverified.

## Slice 0.0.182 — Remove duplicate chart and complete application export

The Applications screen briefly displayed only one daily bar chart. Slice 0.0.183 moved dashboard analytics and export actions to Reports and removed that remaining chart. Both CSV and Excel exports include standard applicant columns and dynamic registration question fields.

## Slice 0.0.181 — Report demographics dashboard and trainee withdrawal

The Reports Activity tab now shows program application KPIs, a gender distribution donut chart, and horizontal response bars for organization, position, and other registration questions. The Applications screen no longer shows the zero-total status pie card; one daily submission bar chart and registration response details remain. Trainees can withdraw their own pending applications from Explore; the API only changes an owned pending application to withdrawn. Targeted UI tests, npm test, camera tests, build, formatting, server syntax, and diff checks pass; live database behavior and browser visual rendering remain unverified.

## Slice 0.0.180 — Expanded registration analytics

The Applications screen briefly showed the last seven days as both a line trend and a column chart; the duplicate line chart was removed in Slice 0.0.182. The earlier status pie and comparison bars were removed in Slice 0.0.181. The remaining daily chart uses the current mint/forest palette and exposes an accessible summary.

## Slice 0.0.179 — Edit questions in place

Clicking Edit reveals the question editor directly beneath that question card; the add-question editor stays below the list when no item is being edited. The reorder handle uses a vertical three-dot mark. npm test, build, formatting, server syntax, and diff checks pass; browser interaction remains unverified.

## Slice 0.0.178 — JSON defaults and inline registration setup

The default registration questions are loaded from a separate JSON definition. The question editor stays below the question list; Publish is the final control after it. Existing questions load into this editor for inline changes, and choice options have separate fields with add/remove controls. Program banners use the program cover with a pale left fade. My programs excludes pending and rejected applications, showing approved/accepted/enrolled entries only. npm test, build, format check, server syntax, and diff check pass; live DB and browser behavior remain unverified.

## Slice 0.0.177 — Inline registration editor, JSON defaults, and accepted programs

The default registration form is defined in a separate JSON file and loaded by the API. The question editor appears directly below the question list, choice options remain separate rows, and Publish is at the bottom. The program banner uses the selected program cover with a pale white gradient from the left. My programs now lists only approved, accepted, or enrolled applications, so pending and rejected applications remain in Explore and the application list. npm test, build, formatting, syntax, and diff checks pass; live API migration and browser behavior remain unverified.

## Slice 0.0.176 — Registration question drawer and choice options

Editing a registration question opens a right-side drawer over a dimmed backdrop with a close button, question prompt, answer type, required control, and separate editable answer-option rows with add/remove actions. The default Gender question is single-choice with Male and Female options. Existing version-one default forms matching the original template are upgraded by creating a published version two; the original version is closed and retained for submissions. npm test, build, formatting, syntax, and diff checks pass; live migration and browser interactions remain unverified.

## Slice 0.0.175 — Use registration questions from Explore Apply

Explore’s Apply modal now loads the program’s published registration form, renders all supported question types with requiredness, and submits answers through the versioned registration endpoint. The default form is created by the existing registration GET when no custom form exists, so its requested questions appear in this modal. A retry and readable error are shown if the form fails to load. npm test, npm run build, npm run format:check, node --check server.js, and git diff --check pass; live submission and browser interaction remain unverified.

## Slice 0.0.174 — Show uploaded resources as previewable cards

Admin program resources appear as two-column cards on desktop and one column on narrow screens. A successful upload is added immediately from the upload response and retained if the subsequent listing response omits it. Resource cards provide labeled Preview and Download actions with icons; Preview opens the existing authorized in-app preview. npm test, npm run build, npm run format:check, node --check server.js, and git diff --check pass; live uploads and browser rendering remain unverified.

## Slice 0.0.173 — Hide the quick dock at desktop widths

Removed the desktop styles that re-enabled the compact quick-navigation dock after its hide rule. The dock is now rendered only through compact-screen styles; desktop navigation uses the retractable sidebar and hamburger. Slice marker is 0.0.173. npm test, npm run build, npm run format:check, node --check server.js, and git diff --check pass; browser layout remains unverified.

## Slice 0.0.172 — Show uploaded resources after refresh

The program resource list now keeps uploaded files visible when the uploader has no matching profile row. Upload feedback waits for a successful list refresh; if that refresh fails, the message distinguishes the successful upload from the failed reload. Removal also reports refresh failures. npm test, npm run build, npm run format:check, node --check server.js, and git diff --check pass; live database rows and browser upload behavior remain unverified.

## Slice 0.0.171 — Keep the quick dock on compact screens

The fixed horizontal quick-navigation dock is hidden at desktop widths; desktop navigation uses the retractable sidebar and header hamburger. The dock remains available on compact screens. Desktop main content no longer reserves space for the hidden dock. Slice marker is 0.0.171. npm test, npm run build, npm run format:check, node --check server.js, and git diff --check pass; responsive browser rendering remains unverified.

## Slice 0.0.170 — Hamburger-controlled retractable sidebar

The forest-green sidebar opens by default on desktop and can be tucked away or restored with the hamburger control in the page header. Main content expands into the released space and the desktop navigation dock follows the content width. On compact screens, the same control opens the slide-in drawer and navigation actions close it. The hamburger exposes its expanded state and controlled navigation region to assistive technology. Slice marker is 0.0.170. npm test, npm run build, npm run format:check, node --check server.js, and git diff --check pass; browser layout and keyboard/screen-reader behavior remain unverified.

## Slice 0.0.169 — Default registration form and draggable mobile navigation

When an admin opens registration for a program with no form, or a trainee opens registration for a published program with no form, the API creates and publishes the default form. It asks Gender, Organization, Position (optional), Expertise, Age, Full name, Viber phone, Email, Telegram username, and Interested in .... Existing form versions are preserved. The compact role-aware navigation dock scrolls horizontally with touch, supports mouse dragging without activating a nav item after a drag, centers the active item, and shows edge fades only while more items are available in that direction. Slice marker is 0.0.169. npm test, npm run build, npm run format:check, node --check server.js, and git diff --check pass; live registration and browser/device behavior remain unverified.

## Slice 0.0.168 — Logo watermark, profile fit, and mobile dock

The supplied MyanSeed logo appears as a faint watermark behind app content. Profile inputs and selects are constrained to their grid columns; the form uses two columns on desktop and one on mobile. A fixed role-aware navigation dock is visible on compact screens, while the slide-out sidebar remains available for full navigation. Build, tests, formatting, and diff checks pass; browser rendering across device widths remains unverified.

## Slice 0.0.167 — Shared empty states across data screens

Data-backed lists now use a consistent mint-and-green empty-state panel with an inbox icon, heading, explanation, and optional next action. The admin Programs screen explains when there are no programs and offers Create program. Applications, sessions, people, reports, rosters, assessments, resources, trainer views, staff attendance, browse, and my-program lists show a visible empty state rather than an empty content region. Build, tests, formatting, and diff checks pass; browser layout remains unverified.

## Slice 0.0.166 — Delete programs with dependent records

Confirmed related-record cleanup now deletes program feedback and enrollments before their referenced sessions and applications, then removes the program within the same transaction. This addresses the foreign-key ordering in the schema that previously rolled back the cleanup. Automated tests, build, formatting, syntax, and diff checks pass; a live deletion against the user's database remains unverified.

## Slice 0.0.165 — Role-authorized resource previews

Admins, assigned trainers, and enrolled trainees can preview program resources from their resource lists. PDF, image, and text files open in an in-app preview; other supported file types show a download fallback. Preview and download endpoints enforce admin, trainer assignment, and trainee enrollment checks. `npm test`, `npm run build`, `npm run format:check`, and `git diff --check` pass; live role authorization and browser preview rendering remain unverified.

## Slice 0.0.164 — Solid green drawer and mint workflow cards

The sidebar is solid forest green, and the mobile navigation opens as a sliding left drawer with a dimmed close scrim. Admin workflow cards retain white bodies and use a shared solid pale-mint artwork panel instead of category gradients. Mint page surfaces and forest-green primary actions carry the brand palette through the shared app shell. `npm test`, `npm run build`, `npm run format:check`, and `git diff --check` pass; visual browser verification remains unverified.

## Slice 0.0.163 — MyanSeed mint and forest-green branding

The shared application theme uses pale mint surfaces, sage borders, and forest-green primary actions. The sidebar uses a mint-to-forest gradient and displays the supplied MyanSeed Agri-Business Consulting logo. The sidebar slice marker is 0.0.163. `npm test`, `npm run build`, and `git diff --check` pass. `npm run format:check` still reports a formatting issue in `src/main.jsx` from surrounding existing code; browser rendering and responsive logo fit remain unverified.

## Slice 0.0.162 — Hover-only navigation highlights

Workflow cards and action buttons now use neutral borders at rest. Green borders and glow appear only on hover for navigation and action controls, while the New program control follows the same hover-only treatment. Automated formatting and diff checks pass; browser rendering remains unverified.

## Slice 0.0.161 — Refined admin card and navigation styling

Admin workflow cards now use a yellow, blue, green and orange palette with green highlight borders. The program banner uses a pale green-to-yellow surface, and New program appears below the program list in the sidebar. Corner radii were reduced slightly for a tighter layout. Automated formatting and diff checks pass; browser rendering remains unverified.

## Slice 0.0.160 — Workflow card color system

The four admin workflow cards now use distinct red, blue, green and orange gradient artwork for faster visual scanning. The existing pale green banner and accessible dark card labels remain unchanged. Automated verification is recorded after implementation; browser color rendering remains unverified.

## Slice 0.0.159 — Program deletion confirmation and navigation action

Admin program deletion now keeps the existing dependency guard and, after a related-record warning, offers an explicit transactional “Delete related records and program” action. The related cleanup removes program assessments, sessions and applications before deleting the program. “New program” is available from the left Programs navigation and no longer appears on the program home banner. The banner uses a pale green surface. Automated tests, build, formatting, Node syntax and diff checks pass; live destructive deletion remains unverified.

## Slice 0.0.158 — Registration review and insights

Applications shows program-wide status counts, a seven-day trend by latest submission date and choice breakdowns when answers exist. The form editor remains in the same group. Review loads submitted answers newest revision first. Pending decisions appear after loading, with a reason required for changes or rejection. Acceptance still offers a seat and enrollment is separate. The decision API rejects repeated decisions on non-pending records.

## Slice 0.0.157 — Roster and program cleanup

Program home now has Applications, Participants, Sessions and Learning. Payment, wallet and monetary points are removed from active workflows. Roster shows the enrolled count and searches name, ID, organization, email and phone. Confirmed Unenroll cancels the enrollment and withdraws the application. Withdrawn applications leave My programs and can be resubmitted when registration is open.

Completion aggregates assessment results per trainee and publishes unpublished completed or incomplete decisions for enrolled participants. The local database matching the screenshot had five offers and zero enrolled trainees. All five offers were cancelled and their approved applications withdrawn, leaving zero active assignments and two pending applications. Production was untouched.

## Slice 0.0.156 — Group program workflows

Admin program home groups ten tasks under Applications, Participants, Sessions, Learning and Payment. Each heading opens its first task. Shortcuts and in-group navigation open the selected task at `/admin/programs/:programId/:task`. Back returns to the program home. The admin applications response now includes `program_id` for scoping pending counts and applicant decisions.

Applications opens Applicants with Accept and Reject for pending submissions. Registration form opens the builder directly. Edit form clones published or closed questions into a draft through the existing API. Title and description remain shared form metadata. Live database writes and browser layout are **unverified**.

## Slice 0.0.155 — Swap admin navigation and program presentation

Admin program workspaces now show the available programs as selectable cards under the left Programs navigation. Selecting a program opens its dedicated `/admin/programs/:programId` main screen, which shows Applications, Registration, Participants, Sessions, Trainers, Resources, Assessments, Attendance, Completion, and Payment as larger workflow cards without an extra Back control. Selecting a workflow opens that screen for the selected program, and its Back control returns to the selected program main screen without clearing the selection. Browser back/forward plus refresh restore the route-selected workspace. Automated tests, production build, formatting, and diff checks pass; browser navigation and visual verification remain **unverified**.

The admin Registration builder has scoped layout styling for its header actions, form fields, question cards, drag handle, and add-question controls; the previous unstyled inline layout is corrected. Browser visual verification remains **unverified**.

## Slice 0.0.153 — Remove trainee wallet destination

The trainee shell no longer exposes Wallet, and direct wallet page rendering was removed from the frontend. Admin Payment navigation and server wallet APIs remain available for the existing admin/payment workflows. The wallet feature is not a trainee UI capability.

## Slice 0.0.154 — Stabilize program stages

Program refreshes now deduplicate records by database ID. Admin program editing uses a three-position stage lever ordered Archived, Draft, Published. The API accepts direct changes among those three stages while retaining ongoing/completed lifecycle transitions.

## Cloudflare public deployment — 2026-12-17

The production Worker now serves the Vite frontend from its static asset binding as well as the Express API. `GET /` returns the app HTML, frontend JavaScript assets return 200, and `GET /api/health` returns 200 at `https://myanseed-app.moriarty-d29.workers.dev`. Cloudflare Pages has no project in the authenticated account, so the frontend is attached to the Worker rather than deployed as a separate Pages site.

The duplicate `Test Training` rows found in production were caused by two create requests made about one second apart; the older Draft row had no applications, sessions, or enrollments and was removed. The program save form now disables itself after the first submit to prevent duplicate create requests.

## Neon production database setup — 2026-12-17

The repository is linked to Neon project `wild-heart-30129316`, branch `production`; `.neon` and `.env.local` are ignored. Neon pulled pooled/unpooled Postgres URLs and private Object Storage variables. The initially empty database now has 33 public tables from the checked-in schemas, with no sample data or admin account. Direct connection and least-privilege runtime role connectivity were verified; the production server returned `GET /api/health` 200 with the direct URL. `npm run build` passes. Cloudflare Hyperdrive `myanseed-neon-production` uses the direct `ap-southeast-1` endpoint, and `myanseed-app` has a verified `NEON` binding. Existing `main` remains unchanged on the old `us-east-1` pooled endpoint. This repo has no Worker entrypoint, so application queries through the deployed Worker remain unverified. Uploads still use the local filesystem. Details are in the [Neon/Cloudflare setup note](../docs/neon-cloudflare.md).

## PRD evidence audit — 2026-12-17

Documentation-only review of the current working tree produced an [editable MVP PRD](../MVP-PRD-Template.html). The [evidence audit](../docs/mvp-prd-evidence.md) records source-backed behavior, conflicts with planning notes, critical implementation gaps, and current verification limits. Earlier slice summaries below are historical reports; they do not override the audit's specific findings. No implementation or slice label changed.

Slice `0.0.152`: Part 05 hybrid-infrastructure foundations are implemented for target `0.1.0-alpha.5`. Production configuration now supports `npm start`, `npm run db:migrate`, environment-driven pool/upload/cookie settings, `/api/health`, graceful shutdown, structured server errors, and an un-deployed Render Blueprint. A versioned service worker caches only the application shell and never caches authenticated APIs or uploads. Staff can explicitly download an assigned session roster into IndexedDB, queue QR/manual/excused attendance locally with device/event metadata, recover after refresh/restart, and foreground-sync batches with per-event acknowledgements, duplicate handling, assignment/enrollment validation, conflict responses, and retained failures. The UI exposes Online, Offline ready, Offline, pending count, and a Sync workspace. `npm test`, camera tests, production build, formatting, Node syntax checks, and `git diff --check` pass. Live PostgreSQL/cloud deployment, browser installation, iPhone/Android, network interruption, backup/restore, and physical-device verification remain **unverified**.

Slice `0.0.151`: Part 04 learning and completion foundations are implemented for target `0.1.0-alpha.4`. New assessment records support purpose (`pre_test`, `post_test`, `final_evaluation`), draft/published/closed behavior, result publication, trainer assignment checks, required-answer validation, automatic single-choice scoring, trainer grading, post-test duplication, and protected trainee results. Completion criteria are stored per program and calculate eligible sessions from completed non-cancelled sessions, with configurable excused-absence treatment and assessment/evaluation requirements. Coordinator APIs/UI support completion review, recorded completed/incomplete decisions, overrides, publication, normalized pre/post comparison, final report, and UTF-8 CSV exports. Legacy assessment kinds and historical records remain supported. `npm test`, camera tests, production build, formatting, Node syntax checks, and `git diff --check` pass. Live PostgreSQL migration, browser role flows, and the 30-participant acceptance simulation remain **unverified**.

Slice `0.0.150`: Part 03 delivery foundations are implemented for target `0.1.0-alpha.3`. Additive attendance migrations add confirmed sessions, excused attendance, event identifiers/history, correction metadata, and staff submission timestamps. Assigned staff can load sessions, open/scan/search attendance, mark present or excused, close and submit; admins can correct and verify records. Session creation/edit/status APIs and trainer confirmation/completion APIs are present. Attendance is restricted to enrolled rosters, cancelled sessions are excluded, duplicate present scans preserve the original check-in, and the trainee schedule no longer treats offered enrollments as participants. Staff UI includes Today, attendance, missing, participant search, filters, and an explicit Part 05 offline-sync notice. Print CSS and participant list/attendance printing are available. `npm test`, camera tests, production build, formatting, Node syntax checks, and `git diff --check` pass. Live PostgreSQL migration execution failed because this environment cannot connect to local port 5432; browser/device camera, physical signature-sheet printing, and real-device field testing remain **unverified**.

Slice `0.0.149`: Part 02 registration foundation is implemented for target `0.1.0-alpha.2`. Additive registration tables store forms, immutable draft/published/closed versions, normalized questions/options, submission revisions, and application answers bound to their exact version with prompt/type snapshots. Coordinators can create/update forms, create versions, add/edit/delete/duplicate/reorder questions, preview, publish/close, duplicate published forms to another program, review answers, approve/request changes/reject, enroll approved applicants transactionally, search/filter applications, export UTF-8 CSV, and view/export enrolled participants. Trainees can use `/programs/:programId/register` after authentication to load published forms and submit validated answers with duplicate/date protection. Legacy applications and `reason_for_joining` remain supported. Automated tests, camera tests, build, formatting, and syntax checks pass. Live PostgreSQL migrations, browser journeys, coordinator-assisted registration, and participant QR printing remain **unverified**.

Slice `0.0.148`: Cycle 01 foundation is implemented. The database role enum now includes `staff`; additive upgrade migrations create `program_staff` and `session_staff`, and program lifecycle values include `ongoing` and `completed`. Admin-only staff account create/list/edit/freeze/restore and program assignment routes exist. Staff session reads and attendance writes are assignment-checked. Application decisions are admin-only; trainer rejection authority was removed. Server-owned `FEATURE_WALLET=false`, `FEATURE_PAYMENTS=false`, and `FEATURE_POINTS=false` are exposed through `/api/config/features`; wallet/payment routes are disabled and paid-program creation/update pricing is rejected while existing financial tables/records remain. The UI exposes staff navigation and filters disabled wallet/payment navigation. Automated tests, build, formatting, server syntax, and diff checks pass. Fresh/upgrade database execution, browser role journeys, and live authorization flows remain **unverified**.

Slice `0.0.147`: Added a repository README with verified setup, architecture, role workflows, wallet/treasury boundaries, security considerations, development commands, and explicit verification limits. No runtime behavior changed. Automated tests, production build, formatting, server syntax, and diff checks pass.

Slice `0.0.146`: Admin Applications now has a functional Create a program card above the program list. Admin Trainers now has a functional Add a trainer card above the program list, using the existing trainer creation API. Automated tests, production build, formatting, and diff checks pass; browser/API interaction verification remains **unverified**.

Slice `0.0.145`: Programs sub-navigation is collapsible. It opens by default, can be toggled from the Programs parent item, and preserves the selected sub-navigation item. Automated tests, production build, formatting, and diff checks pass; browser verification remains **unverified**.

Slice `0.0.144`: Payment seed balance now has a hide/show display control. Mint funds the admin seed treasury through `/api/admin/wallet/fund` and records a `treasury_funding` wallet-ledger entry; it no longer transfers points to a trainee. Automated tests, production build, formatting, server syntax, and diff checks pass. Live database funding and browser verification remain **unverified**.

Slice `0.0.143`: Admin program work areas are grouped under a Programs navigation item as indented sub-navigation entries. The existing program-card and direct-detail routes are unchanged. Automated tests, production build, formatting, and diff checks pass; browser verification remains **unverified**.

Slice `0.0.142`: Payment's Seed mint balance card now opens a working Mint points card. The card loads admin trainees, accepts a whole-point amount, posts to the database-backed `/api/admin/wallet/mint` ledger endpoint, and refreshes the remaining seed balance after success. Automated tests, production build, formatting, and diff checks pass; live minting and browser verification remain **unverified**.

Slice `0.0.141`: Admin direct program screens render only one Back control. The combined Wallet & Payment navigation label is now Payment. Payment shows the seed mint balance and a Mint action card above the program cards; the action currently directs the admin to select a trainee account. Automated tests, production build, formatting, and diff checks pass; browser verification remains **unverified**.

Slice `0.0.140`: Direct admin program-section screens no longer return to the removed intermediate Applications/Sessions/etc. menu. Their Back controls return to the originating section's program-card list. Automated tests, production build, formatting, and diff checks pass; browser navigation verification remains **unverified**.

Slice `0.0.139`: Admin navigation no longer shows Home, Programs, or the standalone Trainees entry. It now exposes Applications, Sessions, Trainers, Resources, Assessments, Attendance, and Wallet & Payment. The first six entries show program cards and open the selected program directly in the matching detail section; Wallet & Payment shows program cards and opens program payment. Automated tests, production build, formatting, server syntax, and diff checks pass. Browser navigation verification remains **unverified**.

## Verified repository state

Slice `0.0.135`: Wallet Receive uses a minimal responsive grouped layout. Wallet Transfer recent recipients are a vertically stacked, scrollable list; the Scan QR control contracts while the recipient field contains text. Wallet JPG invoice downloads use `invoice-last4transactionid-date-recipient.jpg`; paid-program invoices use the same pattern with the training recipient label. Browser visual/download verification remains **unverified**.

Slice `0.0.136`: Wallet transfer cards use a wider desktop content width and flexible recipient/search controls. Profile uses a wider desktop canvas with a two-column form that collapses to one column on mobile. Browser visual verification remains **unverified**.

Slice `0.0.137`: admin trainee minting now draws atomically from a temporary database-backed `admin-mint` treasury seeded with `10,000,000` points. Minting returns the remaining treasury balance and rejects requests larger than the balance. The future source API remains unconnected. Database migration and live mint verification are **unverified**.

Slice `0.0.138`: Admin navigation includes a Wallet tab showing the remaining temporary mint treasury and total points minted, with a refresh action. Browser visual verification remains **unverified**.

Slice `0.0.133`: Profile now presents the two trainee QR cards side by side on larger screens, removes redundant QR helper copy, and saves city plus township through responsive select controls. Server startup and database initialization add the township profile column idempotently. Browser interaction and live profile migration remain **unverified**.

Slice `0.0.134`: the database initializer uses `client.query` for all profile migrations; the previous undefined `pool` reference is removed. Script syntax is verified. Live initializer execution is **unverified** because this environment cannot connect to local PostgreSQL on port 5432.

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

## Slice 0.0.127 — Wallet recipient search and confirmation copy

Wallet Transfer searches the typed email/public ID after a short pause and shows the resolved recipient name/public ID or an error. The confirmation step includes the recipient, ID, date/time, amount, and explicit verification/password authorization text. Browser lookup and live transfer verification are **unverified**.

## Slice 0.0.126 — Apply before payment and Open after payment

Paid program cards show `Pending` as the prepayment image state and `Apply` as the action. Once the payment record has `paid_at`, the image state and action are both `Open`; paid access uses the payment record directly and does not wait for an application approval label. Browser verification is **unverified**.

## Slice 0.0.125 — Show paid payment state and Open state

Unpaid paid programs now show `Pending` on the image and a `Payment` action. After successful payment, the image state becomes `Open` and the action opens training. Image status and price remain positioned in the top left and top right corners. Browser verification is **unverified**.

## Slice 0.0.124 — Program image badges and JPG invoices

Explore and My programs place `Published` at the top left of the program image and the price at the top right. Paid access does not show an admin approval message; after payment, the application is approved and offered enrollment is created so the trainee can open training. Invoice download generates a JPG image containing invoice number, transaction ID, program, amount, transfer date, and transfer time. Browser visual/download verification is **unverified**.

## Slice 0.0.123 — Reapply from a paid program card

Explore's paid `Apply` action now opens the application form when the trainee has no current application, including after admin removal. Submitting the form creates an application and proceeds to payment. An existing unpaid application still opens payment. The payment recovery action is labeled `Reapply to this program`. Successful paid transfer updates the resolved application ID, approves it, and creates an offered enrollment in the same transaction so `Open training` can load the program. The sidebar shows `Slice 0.0.123`. Browser and live database payment verification are **unverified**.

Verification: `npm test`, `npm run build`, `npm run format:check`, and `node --check server.js` passed. `git diff --check` reports trailing whitespace on a pre-existing progress-tracker line.

## Slice 0.0.122 — Reapply directly from payment recovery

When a paid application is removed or unavailable, the payment screen's recovery action returns to the same program's application form. The trainee can enter a reason and reapply immediately; the paid submission then returns to the transfer flow. Browser interaction remains **unverified**.

## Slice 0.0.121 — Recover from stale removed applications

When a paid payment screen discovers that its application was removed or unavailable, it now offers Return to Explore, which reloads the application state before the trainee applies again. Automated tests/build passed; browser verification remains **unverified**.

## Slice 0.0.120 — Clarify removed application payment state

When the payment endpoint cannot find an application for the signed-in trainee and program, the client now reports that the application was removed or is unavailable and instructs the trainee to return to Explore and apply again. This is not a transfer/password failure. Automated tests/build passed; browser workflow remains **unverified**.

## Slice 0.0.119 — Fix UUID error in payment fallback

The payment fallback no longer compares the route marker `current` to the UUID application column. It selects by program ID when using the fallback route and by application UUID for normal requests, preserving trainee ownership and payment checks. Automated tests/build/syntax passed; live browser payment remains **unverified**.

## Slice 0.0.118 — Resolve payment by program when application ID is stale

The paid payment request now sends the program ID in addition to any application ID. If the ID is absent or stale, the server resolves the current application for the signed-in trainee and that program, then applies the same ownership, password, balance, and admin-credit checks. Browser and live payment verification are **unverified**.

## Slice 0.0.117 — Resolve the application at confirmation time

The payment screen no longer relies only on its initial application prop or an earlier lookup effect. When Confirm transfer is clicked, it fetches the trainee's applications if needed, matches the current program ID, and submits that application's ID. This addresses the observed missing-application message. Browser and live payment verification are **unverified**.

## Slice 0.0.116 — Resolve missing payment application IDs

The reusable payment screen now resolves the current trainee application by program ID when its caller does not provide an application ID. This prevents the false “payment application is missing” state and allows confirmation to call the payment endpoint for the backend application. Browser and live wallet verification are **unverified**.

## Slice 0.0.115 — Direct payment confirmation action

The reusable payment confirmation screen now uses a plain button with one direct click handler rather than relying on form submission. Missing application IDs and backend payment failures display inline. Browser payment verification remains **unverified**.

## Slice 0.0.114 — Surface payment errors and identify stale bundles

The payment confirmation screen now displays the exact backend error inline as well as through the app notice. The visible sidebar slice label is `0.0.114`; screenshots showing `0.0.101` are from an older served bundle and must be refreshed/restarted. Current source transfers paid points to the active admin account. Automated tests/build/syntax passed; live browser payment remains **unverified**.

## Slice 0.0.113 — Published badge and admin wallet recipient

Explore program cards show `Published` as the status badge; `Apply` is reserved for the action button. Paid program payment now locks an active admin account, deducts the trainee points, credits the admin points, and records the admin as `receiver_account_id` in the program-payment transaction. Browser and live wallet verification are **unverified**.

## Slice 0.0.112 — Fix removal constraints and confirmation submission

Admin removal now deletes an application's related enrollment before deleting the application, avoiding the foreign-key failure while retaining the wallet payment transaction. The UI surfaces the server error response. Payment confirmation uses an explicit single click submission path. Browser and live payment verification are **unverified**.

## Slice 0.0.111 — Apply presentation and participant removal

Unpaid paid-program cards now show `Apply` rather than `Pending`; the Apply action opens the payment flow for an existing paid application and paid application submission enters payment directly. The password confirmation button has an explicit click handler. Admin program application screens provide Remove for trainees in both paid and free programs; paid programs do not expose Accept/Reject. Browser interaction remains **unverified**.

## Slice 0.0.110 — Apple-style payment flow and downloadable invoice

The reusable wallet payment flow now uses a restrained grouped-card layout with large amount typography, step indicator, grouped confirmation input, and an invoice summary. Successful payment returns the wallet transaction ID and transaction creation time. The invoice displays invoice number, transaction ID, program, amount, transfer date, and transfer time, and can be downloaded as a text invoice. Browser visual/download verification is **unverified**.

## Slice 0.0.109 — Retain admin payment when paid participant is removed

Admin removal deletes the paid application and related enrollment but does not refund or delete the `program_payment` wallet transaction. If the trainee applies again, the new application has no `paid_at` and starts unpaid. The remove endpoint returns `paymentRetained: true`, and the UI explains this result. Live database verification is **unverified**.

## Slice 0.0.108 — Paid program cost and application controls

Explore and My programs display the paid program cost in points and retain the normal Apply presentation. Paid application management exposes QR and Remove from program only; paid applications cannot be accepted/rejected through the paid-program UI, and the backend rejects paid rejection requests. The payment screen has no admin QR. Browser and live API verification are **unverified**.

## Slice 0.0.107 — Paid applications cannot be rejected and payment has no QR

Paid-program applications cannot be rejected: the admin/trainer controls hide Reject for paid rows and the decision endpoint rejects any paid-program rejection request. The reusable paid payment screen no longer displays an admin/payment QR; it keeps the Transfer, password confirmation, and invoice steps. Browser and live API verification are **unverified**.

## Slice 0.0.106 — Open Transfer immediately for paid applications

Submitting a paid program application now opens the reusable Transfer screen immediately instead of reloading into a generic Pending card. Existing unpaid paid applications that are not rejected also show Transfer. The payment API still performs the password check and wallet debit before invoice/open-training access. Browser interaction and live payment verification are **unverified**.

## Slice 0.0.105 — Direct approved paid applications to Transfer

Explore and My programs now normalize program type and application status case-insensitively. An approved paid application without `paid_at` always exposes a `Transfer` action that opens the reusable wallet payment screen; it cannot fall through to the generic Pending action. Browser navigation is **unverified**.

## Slice 0.0.104 — Restore rejected programs to the normal Explore state

Rejected applications no longer render as `Pending` in Explore. They show the normal `Open` label and `Apply` action, allowing the trainee to submit again through the existing rejected-application resubmission endpoint. Browser verification is **unverified**.

## Slice 0.0.103 — Reuse wallet payment screen and open transfer correctly

The paid-program payment UI is now reusable from `src/wallet/PaidProgramPayment.jsx`, with shared payment predicates/API logic in `src/wallet/payment.js`. Explore and My programs use the shared component. Approved paid applications display `Pending`, but their Payment action opens the Transfer screen; successful payment continues to password confirmation and invoice before training access. Browser navigation is **unverified**.

Verification: `npm run format`, `npm test`, `npm run build`, `node --check server.js`, and `git diff --check` were run. Tests, build, and syntax passed; diff check still reports the pre-existing trailing whitespace in `context/progress-tracker.md`.

## Slice 0.0.102 — Gate paid training behind transfer confirmation and invoice

Paid approved applications now remain `Pending` until payment succeeds. The trainee payment screen shows the transfer amount and QR, then requires the account password on a separate confirmation step. `POST /api/applications/:id/pay` verifies that password with bcrypt while holding the trainee account/application transaction lock, deducts the program fee, records the program payment, marks the application paid, and returns a generated invoice number. The invoice screen is shown before the trainee can reload into the training workspace. Explore displays the current wallet points at the top right. Browser interaction and live database payment verification are **unverified**.

Verification for this slice: `npm run format`, `npm test`, `npm run build`, `node --check server.js`, and `git diff --check` were run; tests/build/syntax passed. `git diff --check` reported an existing trailing-whitespace line in `context/progress-tracker.md`.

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

The trainee Wallet is a sidebar/bottom-dock destination (`/trainee/wallet`). It shows the current balance, total earned, total spent, and up to 100 recent transactions. Its Transfer section accepts an email, public ID, a pasted public attendance QR (`myanseed:trainee:<uuid>`), or a **camera-scanned QR** (`QrCamera`, rejects private login QR server-side). A **confirm-payment screen** shows recipient name, recipient ID, date/time, and amount and requires the sender's **account password**; the server verifies it with bcrypt before moving points. Transfer returns a `transactionId`. `POST /api/wallet/resolve-recipient` resolves recipient name/public-id. The API rejects private login QR values (`myanseed:login:...`) and self-transfers. The Receive section shows the public ID and the public attendance QR, and states that the attendance QR is public while the private login QR must not be shared. Points are whole numbers only. Wallet UI uses shared conventions (`.tabs`, `.detail-card`, `.profile-form`, `.table`, `.empty`, `.material-*`, `.button*`, `.qr-overlay`, `.profile-qr`, `.modal-*`, 8pt spacing, 44px targets, pill/16px radii); top section is a compact sticky `.wallet-banner`; Overview removed (Transfer/Receive/History only); clipboard copy hardened.

Accounts now carry a `points` balance. Program rows carry `program_type` (`free` or `paid`) and `price_points`. Admin can set program type + paid fee (points) on program creation and editing, and on a dedicated **Payment** tab (not on program cards) reached by opening a program on `/admin/programs`. The Payment screen relies on the nearest screen's single Back control; the inner duplicate back button was removed. `PATCH /api/programs/:id/pricing` updates only `program_type`/`price_points`. `GET /api/admin/programs/:id/payments` returns per-program payments + total. `GET /api/admin/wallet/summary` returns `pointsCollectedFromPaidPrograms`, `paidPaymentCount`, `totalPointsMinted`, `pointsInCirculation`, `paidProgramCount`; admin dashboard shows a **Paid points** stat. `response.json()` is defensive (`.catch(() => ({}))`); routes verified to return JSON. When a paid program's application is Approved/Accepted/Enrolled and not yet paid, the trainee program Overview shows a program-fee card with a Pay action. `POST /api/applications/:id/pay` verifies the application belongs to the signed-in trainee, the program is paid with a positive price, the application is not already paid, and the trainee has enough points; it deducts `price_points`, records a `program_payment` transaction, and sets `paid_at`/`paid_points` on the application in one transaction. After payment the Overview shows the paid amount.

Admins mint points to trainees from the Admin Trainees row action menu (amount input, calls `POST /api/admin/wallet/mint`). Admins can also transfer points through the same API surface; the existing `mint` and `transfer` endpoints are the supply path. Wallet schema is created by `walletSchema`, which **server startup** (`start()`, applied before `app.listen`) and **`npm run db:init`** apply as additive, idempotent migrations. The `/api/programs` route selects `program_type, price_points`; it returns HTTP 500 `Could not load programs` if those columns are missing, so the schema must be applied first. This was verified by reproducing against a throwaway PostgreSQL instance: a database with only base `schema.sql` (no wallet columns) is upgraded at server startup and `/api/programs` then returns `program_type`/`price_points`; a freshly `npm run db:init`-initialized database also works.

Verification: `npm test` passed 6 tests in two files, `npm run build` passed, `npm run format:check` passed, and `node --check server.js` and `node --check scripts/init-db.mjs` passed. Live mint/transfer/pay flows and browser wallet rendering are **unverified**. The slice label is `0.0.101`.
