# Progress tracker

## Slice 0.0.192

Removed Print missing list and reorganized the session check-in controls into a labeled responsive workspace with a session selector and grouped Records/Print session sheet actions. Verification is recorded with the implementation; browser rendering remains unverified.

## Slice 0.0.191

Replaced native browser confirmation with inline confirm/cancel actions and added a specific stale-backend message when sheet deletion returns 404. Confirmed no API server is listening on port 3001 in this workspace; the source registers the route, while an active runtime needs an API process restart. Added success and 404 UI regression coverage.

## Slice 0.0.190

Removed the manual date input and derive the printed date from the session schedule. Localhost QR address now starts blank with phone-reachability guidance. Reworked the attendance sheet manager into a responsive creation panel and sheet-history panel, clarified API errors, fixed the session edit card overflow, and changed its reorder glyph to three dots. `npm test`, all UI tests, build, formatting, syntax, and diff checks pass; build output reports a 548 KB JavaScript chunk. Live DB and browser rendering remain unverified.

## Slice 0.0.189

Fixed PostgreSQL attendance status parameter typing for signature-confirmed manual check-in, improved check-in form layout and touch targets, and added admin deletion for generated sheets with linked upload cleanup. Added server and UI regression coverage. Automated verification passes; live DB and browser behavior remain unverified.

## Slice 0.0.188

Fixed manual check-in for earlier attendance sheets by resolving their trainee identity from saved email and the current enrolled session roster. Added the admin session edit form for title, time, location, description, and assigned program trainers, and constrained backend trainer assignment to active trainers assigned to that program. `npm test`, all UI tests, production build, formatting, syntax, and diff checks pass; live DB validation remains unverified.

## Slice 0.0.187

Changed the printed sheet QR to open an admin-only session check-in page. The coordinator confirms a handwritten signature before the API records the enrolled trainee as present with the manual source. Kept the trainee QR check-in method. Added endpoint and UI tests. `npm test`, all UI tests, production build, formatting, syntax, and diff checks pass; live database and phone behavior remain unverified.

## Slice 0.0.186

Added CI for formatting, server tests, all Vitest UI tests, and production build on pull requests and pushes to `main`. Added Cloudflare Worker deployment after successful verification on `main` and manual dispatch on `main`. Requires the `CLOUDFLARE_API_TOKEN` secret. Database migration is excluded. Local workflow validation, GitHub Actions execution, and live deployment are unverified.

## Slice 0.0.185

Moved generation into session Attendance, changed the snapshot query to enrolled participants, and scoped sheet history to a session. Updated the existing database migration for session association and adjusted coordinator navigation. `npm test`, the focused signature-sheet UI test, production build, formatting, server syntax, and diff checks pass; live migration and phone/print behavior remain unverified.

## Slice 0.0.184

Implemented signature sheet snapshots, enrolled-participant field mapping, paginated print layout, coordinator QR upload and protected scan viewing. Added route/field/upload and UI flow coverage. Live phone scanning and physical printing remain unverified.

## Slice 0.0.183

- Moved the complete dashboard and CSV/Excel exports to Reports; removed all chart and registration response content from Applications. Added profile organization fallback and a real dependency-free `.xlsx` workbook export alongside CSV, both containing dynamic registration-answer columns. `npm test`, targeted UI tests, camera tests, build, formatting, server syntax, generated-workbook ZIP validation, and diff checks pass; live database export and browser visual rendering remain unverified.

## Slice 0.0.182

- Removed the duplicate seven-day submission line chart, leaving one daily bar chart. Expanded the application CSV with dynamic registration-question columns and latest-submission answers; added CSV escaping, formula neutralization, ISO timestamps, and export tests. Targeted UI tests, npm test, camera tests, build, format check, server syntax, and diff check pass; live database export and browser visual rendering remain unverified.

## Slice 0.0.181

- Removed the application status pie from the program Applications screen and moved analytics into Reports. Reports now shows application KPIs, gender distribution, and organization, position, and other registration response bars using latest submitted registration answers. Added trainee withdrawal for owned pending applications with an API status guard and Explore action. Targeted UI tests, npm test, camera tests, build, format check, server syntax, and diff check pass; live database behavior and browser visual rendering remain unverified.

## Slice 0.0.180

- Added a status pie chart with totals and a seven-day submission column chart alongside the existing status bars and line trend. Added a UI regression assertion for chart presence and accessible labels. npm test, targeted UI tests, camera tests, build, format check, server syntax, and diff check pass; browser visual verification remains unverified.

## Slice 0.0.179

- Moved the question editor under the selected question when Edit is clicked, kept Add question below the list, and changed the drag handle to a vertical three-dot icon. npm test, build, format check, server syntax, and diff check pass; browser interaction remains unverified.

## Slice 0.0.178

- Moved registration defaults to JSON, restored inline question editing below the list, moved Publish to the bottom, added a cover-image banner with a left white fade, and filtered My programs to approved/accepted/enrolled applications. npm test, build, format check, server syntax, and diff check pass; live and browser verification remain unverified.

## Slice 0.0.177

- Moved the default registration definition into server/default-registration-form.json, placed the editor below the question list and Publish at the bottom, added the cover image with a left white fade to the program banner, and filtered My programs to approved/accepted/enrolled applications. npm test, build, format check, server syntax, and diff check pass; live/browser verification remains unverified.

## Slice 0.0.176

- Replaced inline question editing with a drawer overlay and close/cancel actions. Added separate editable choice rows with add/remove controls. Default Gender is a single-choice question with Male and Female options; matching legacy default forms are upgraded through a new published version while preserving the old version. Automated verification recorded after implementation; live database and browser behavior remain unverified.

## Slice 0.0.175

- Connected Explore Apply to the published registration form, rendered its field types and requiredness in a scrollable modal, and submitted through the versioned registration endpoint. Added loading, retry, and error states. npm test, build, format check, server syntax, and diff check pass; live/browser submission remains unverified.

## Slice 0.0.174

- Added optimistic visibility for successful resource uploads and converted the admin resource list into responsive cards with icon-labeled Preview and Download actions. npm test, build, format check, server syntax, and diff check pass; live upload and browser preview remain unverified.

## Slice 0.0.173

- Removed the later desktop dock layout rule that overrode the hide declaration. The compact quick-navigation dock remains mobile-only; desktop uses the hamburger-controlled sidebar. npm test, build, format check, server syntax, and diff check pass; browser verification remains unverified.

## Slice 0.0.172

- Changed the resource list's uploader profile join to a left join so saved resources are not hidden when profile metadata is absent. Waited for list refresh after uploads and surfaced a clear message if the upload succeeded but refresh failed. npm test, build, format check, server syntax, and diff check pass; live and browser verification remain unverified.

## Slice 0.0.171

- Hid the fixed quick-navigation dock at desktop widths and removed its reserved content space; the dock remains on compact screens. npm test, build, format check, server syntax, and diff check pass; browser rendering remains unverified.

## Slice 0.0.170

- Added a hamburger toggle that retracts and restores the desktop sidebar, expands the content area when closed, and retains the compact slide-in drawer behavior. Added expanded-state and navigation-region accessibility attributes. npm test, build, format check, server syntax, and diff check pass; browser/responsive and assistive-technology behavior remain unverified.

## Slice 0.0.169

- Added lazy creation and publication of the default registration form for programs without one, with the requested ten fields and optional Position. Made the compact role-aware navigation dock touch-scrollable and mouse-draggable, centered its active item, and added dynamic overflow fades. Verification: npm test, build, format check, server syntax, and diff check pass; live registration and browser/device behavior remain unverified.

## Slice 0.0.168

- Added a translucent logo watermark across app content, constrained profile form fields to prevent overflow, and restored role-aware mobile dock navigation with the existing slide-out menu. Build, tests, formatting, and diff checks pass; browser rendering across phone and desktop sizes remains unverified.

## Slice 0.0.167

- Added a shared mint-and-green empty-state panel and applied it to blank data lists throughout admin, trainer, staff, and trainee screens. The empty admin Programs view includes a Create program action. Build, tests, formatting, and diff checks pass; browser layout remains unverified.

## Slice 0.0.166

- Fixed confirmed program cleanup ordering: remove feedback and enrollments before sessions and applications so their foreign keys do not abort the transaction. Automated tests, build, formatting, syntax, and diff checks pass; live deletion remains unverified.

## Slice 0.0.165

- Added a shared resource preview modal for admin, trainer, and trainee resource screens, with inline PDF/image/text previews and a download fallback for other file types. Added a protected preview endpoint and applied admin, trainer-assignment, and enrolled-trainee checks to preview and download access. Tests, build, formatting, and diff checks pass; live database role flows and browser rendering remain unverified.

## Slice 0.0.164

- Made the sidebar solid forest green, changed mobile navigation to a sliding left drawer, removed gradient artwork from admin workflow cards, and extended mint/green styling through the shared shell. Verification: tests, build, format check, and diff check pass; browser rendering remains unverified.

## Slice 0.0.163

- Applied the supplied mint/green visual direction, added the MyanSeed logo to the sidebar, and advanced the visible slice marker. `npm test`, `npm run build`, and `git diff --check` pass. `npm run format:check` reports `src/main.jsx`; browser rendering remains unverified.

## Slice 0.0.162

- Removed static green card/action highlights and kept the green border glow as a hover interaction. Formatting and diff checks pass; browser rendering remains unverified.

## Slice 0.0.161

- Refined admin card radii, changed Applications artwork to yellow, strengthened green borders, added a pale green-yellow banner, and moved New program below the sidebar program list. Formatting and diff checks pass; browser rendering remains unverified.

## Slice 0.0.160

- Updated the four admin workflow card artworks to red, blue, green and orange gradients while preserving the existing card layout and controls. Formatting and diff checks pass; browser color rendering remains unverified.

## Slice 0.0.159

- Added explicit related-record cleanup to admin program deletion, moved New program into the Programs navigation, and changed the program banner to pale green. `npm test`, `npm run build`, `npm run format:check`, `node --check server.js`, and `git diff --check` pass. Live destructive deletion remains unverified.

## Slice 0.0.158

- Completed [registration review and insights](current-state.md#slice-00158--registration-review-and-insights). Chromium with mock data verified equal cards at 1280, 390 and 320 px and narrow-screen review. Local SQL checks returned empty results. Populated chart and review data were tested with mocks. Live decisions remain unverified.

## Slice 0.0.157

- Completed [program cleanup and the local assignment reset](current-state.md#slice-00157--roster-and-program-cleanup). Node tests, 17 UI tests, build, formatting, syntax and diff checks passed. Verified completion calculation, publishing and unenrollment with a rolled-back PostgreSQL transaction. Browser layout remains unverified.

## Slice 0.0.156

- Completed the [grouped program workspace](current-state.md#slice-00156--group-program-workflows) and compact registration editor. Added a mocked UI regression test covering same-name programs, applicant acceptance, draft editing and Back.

## Slice 0.0.155

- Moved program selection into cards under the left Programs navigation and added a dedicated `/admin/programs/:programId` main screen containing larger route-backed workflow cards for that program; removed the intermediate Applications screen and made workflow Back return to the selected program main screen. `npm test`, `npm run build`, `npm run format:check`, and `git diff --check` pass; browser verification remains **unverified**.
- Added scoped Registration builder styling for aligned labels, full-width fields, question cards, and responsive action groups. `npm test`, `npm run build`, `npm run format:check`, and `git diff --check` pass; browser visual verification remains **unverified**.

## Neon production database — 2026-12-17

- Linked the local checkout to Neon `wild-heart-30129316` / `production`, pulled ignored local environment values, and applied the existing PostgreSQL schemas to the previously empty database without seeds or an administrator. Direct connection and app health endpoint succeeded; production frontend build passed. Cloudflare Hyperdrive, first admin bootstrap, and S3 upload integration remain unverified/incomplete. See [Neon/Cloudflare setup](../docs/neon-cloudflare.md) and [current state](current-state.md#neon-production-database-setup--2026-12-17).
- Authenticated Wrangler, preserved existing Hyperdrive `main`, created a least-privilege direct Neon connection in Hyperdrive `myanseed-neon-production`, and attached it as the `NEON` binding to `myanseed-app`. Direct role connectivity and remote Worker binding metadata were verified. App code running through the Worker remains unverified because this repo has no Worker entrypoint. Details and limits are in [Neon/Cloudflare setup](../docs/neon-cloudflare.md).

## Completed documentation — 2026-12-17

Filled the root [MVP PRD](../MVP-PRD-Template.html) from the supplied blank template, preserving the blank and existing project content. Added an [orientation guide](../docs/mvp-prd.md) and [source/verification audit](../docs/mvp-prd-evidence.md). Eight modules include goals, tasks, responsible users, Assumed past tools, system tools, decisions, handoffs and exceptions. This is documentation completion, not pilot acceptance or a new implementation slice.

## Cycle 01 Part 05

- Slice `0.0.152`: added production runtime configuration, Render deployment template, PWA shell caching, IndexedDB offline attendance, one-device session preparation, batch synchronization, conflict/retry handling, staff connection states, operational manuals, deployment guide, pilot checklist, and known limitations. Verification remains environment-limited as recorded in [current state](current-state.md).

## Cycle 01 Part 04

- Slice `0.0.151`: added assessment ownership and publication controls, required/automatic grading behavior, pre/post comparison, configurable participant completion, trainee results, final reporting, CSV exports, and additive learning migrations. Full automated verification and live database status are recorded in [current state](current-state.md).

## Cycle 01 Part 03

- Slice `0.0.150`: implemented assignment-scoped session delivery and attendance APIs, event history/correction metadata, enrolled-only roster integrity, staff attendance workspace, session lifecycle controls, print-friendly styling, and Part 05 offline-sync boundary. Verification and live database execution are recorded in [current state](current-state.md).

## Cycle 01 Part 02

- Slice `0.0.149`: added versioned customizable registration forms, seven field types, question/options management, accessible move controls plus drag/drop, published registration route, transactional answer validation and revision history, application answer review/export, enrollment confirmation, participant roster/export, and participant attendance QR display. Target package version is `0.1.0-alpha.2`. `npm test`, `npm run test:camera`, `npm run build`, `npm run format:check`, Node syntax checks, and `git diff --check` pass. PostgreSQL migration execution and browser acceptance simulation remain **unverified**.

## Cycle 01 foundation

- Slice `0.0.148`: implemented the first pilot foundation for `0.1.0-alpha.1`: four-role schema and migration support, staff account/assignment APIs, assignment-scoped staff session/attendance APIs, coordinator-only application decisions, protected program lifecycle transitions, server-disabled wallet/payment/points flags, disabled financial navigation, staff navigation, and Cycle 01 documentation. `npm test`, `npm run build`, `npm run format:check`, `node --check server.js`, `node --check scripts/init-db.mjs`, and `git diff --check` pass. Live PostgreSQL upgrade/fresh setup and browser workflows remain **unverified**.

## Completed

- Slice `0.0.137`: replaced unlimited admin trainee minting with an atomic temporary `admin-mint` treasury seeded at `10,000,000` points; each successful mint decrements it and the API reports the remaining balance. `npm run format:check`, `npm run build`, and `npm test` passed; live database migration/mint verification remains unverified.

- Slice `0.0.138`: added an Admin Wallet navigation tab showing the remaining mint treasury and total minted points from the admin wallet summary endpoint. Browser visual verification remains unverified.

- Slice `0.0.136`: widened the wallet transfer card and made the recipient/search row flexible; expanded Profile for desktop with a two-column form and retained a single-column mobile layout. `npm run format:check`, `npm run build`, and `npm test` passed; browser visual verification remains unverified.

- Slice `0.0.135`: simplified Wallet Receive for mobile and desktop, changed recent recipients to a vertical scrollable stack, reduced the Scan QR button width while typing, and changed wallet/paid-program invoice filenames to `invoice-last4transactionid-date-recipient.jpg`. `npm run format:check`, `npm run build`, and `npm test` passed; browser visual/download verification remains unverified.

- Slice `0.0.134`: fixed `scripts/init-db.mjs` to use its declared PostgreSQL `client` for the township migration instead of an undefined `pool`. `node --check` passed; live `npm run db:init` could not connect to local PostgreSQL in the sandbox (`EPERM` on port 5432).

- Slice `0.0.133`: upgraded Profile QR cards to a parallel two-column layout on larger screens and removed redundant helper copy. Added persisted profile township data with city and township select controls, including responsive stacking on small screens. Automated tests/build/format checks passed; browser visual verification and live profile migration remain **unverified**.

- Slice `0.0.132`: fixed wallet invoice receipt spacing and long transaction-ID wrapping, added a visible gap between actions, changed `Download invoice` to a white secondary button, kept `Done` black, and simplified the downloaded filename to `wallet-invoice.jpg`. Automated tests/build/format checks passed; browser download verification remains **unverified**.

- Slice `0.0.131`: merged Wallet payment confirmation details, note selection, password authorization, and actions into one card and removed the separate verification message card. Automated tests/build/format checks passed; browser visual verification remains **unverified**.

- Slice `0.0.130`: refreshed the Wallet screens with Apple-style hierarchy: a softer balance banner, segmented Transfer/Receive/History navigation, wider breathing room, rounded controls, and a quieter transfer card. Automated tests/build/format checks passed; browser visual verification remains **unverified**.

- Slice `0.0.129`: simplified the Wallet transfer UI by moving note presets into receiver confirmation and renaming invoice actions to `Download invoice`/`Download`. Automated tests/build/format checks passed; browser visual verification remains **unverified**.

- Slice `0.0.128`: upgraded Wallet transfers with recent recipient cards, live recipient resolution, Training/Payment/Friends note presets, note-aware receiver confirmation, and a completed-transfer invoice screen. Wallet history rows can also download JPG invoices containing transaction ID, date, time, receiver, amount, receiver ID, and note. The transfer API now returns the transaction creation timestamp and exposes party public IDs. Automated tests/build/format/server syntax passed; browser download and live transfer verification remain **unverified**.

- Slice `0.0.127`: upgraded Wallet Transfer with debounced recipient lookup while typing, visible found/error feedback, and confirmation copy that identifies verification and password authorization before sending. Tests/build/syntax passed; browser recipient lookup remains unverified.

- Slice `0.0.126`: paid cards now show `Apply` before payment and `Open` immediately after `paid_at` is set. Paid access no longer depends on an application approval label, preventing a leftover Pending action after successful payment. Tests/build/syntax passed; browser verification remains unverified.

- Slice `0.0.125`: paid cards now show `Pending` and a `Payment` action before payment; after payment both the card state and action become `Open`. The image badge and price remain in the top corners. Tests/build/syntax passed; browser verification remains unverified.

- Slice `0.0.124`: moved the `Published` badge to the program image's top left and the price to the top right; paid cards no longer use an admin approval message. Invoice downloads now generate a JPG image with invoice number, transaction ID, program, amount, date, and time. Tests/build/syntax passed; browser visual/download verification remains unverified.

- Slice `0.0.123`: fixed paid Explore `Apply` to open the application form when no application exists, then continue to payment after submission. Payment now updates the resolved application and creates the offered enrollment needed to open training. Automated tests/build/format/syntax passed; browser and live database verification remain unverified. See [current state](current-state.md#slice-00123--reapply-from-a-paid-program-card).

- Slice `0.0.122`: changed the removed-application recovery action to reopen the application form for the same program, so trainees can reapply directly from the payment screen without a full reload. Tests/build passed; browser interaction remains unverified.

- Slice `0.0.121`: added a recovery action for removed/unavailable paid applications that reloads the trainee's application data and returns to Explore, allowing a fresh Apply flow instead of leaving stale payment state on screen. Tests/build passed; browser verification remains unverified.

- Slice `0.0.120`: clarified the real missing-application state in payment errors. A 404 now tells the trainee the application was removed/unavailable and to return to Explore and apply again, instead of showing a generic failure. Tests/build passed; browser workflow remains unverified.

- Slice `0.0.119`: fixed the program-ID payment fallback query so the literal `current` route marker is never compared to a UUID column. The backend now uses separate valid SQL branches for application-ID and program-ID payment resolution. Tests/build/syntax passed.

- Slice `0.0.118`: made paid payment resolution robust by allowing the payment request to identify the trainee application by program ID when the application ID is absent or stale. The server still verifies trainee ownership and paid-program data before charging. Tests/build passed; live payment verification remains unverified.

- Slice `0.0.117`: diagnosed a race where the payment screen could render before its application lookup completed. Confirmation now synchronously resolves `/api/my/applications` by program ID immediately before payment, then submits the resolved application ID. Tests/build passed; browser/live payment verification remains unverified.

- Slice `0.0.116`: fixed payment screens that received a program without an application ID by resolving the trainee's current application from `/api/my/applications` before transfer. Confirmation now proceeds when the application exists in the backend. Tests/build/syntax passed; browser/live payment verification remains unverified.

- Slice `0.0.115`: changed payment confirmation from form submission to a direct button handler, added a missing-application error, and retained inline backend errors. Tests/build/syntax passed; browser payment verification remains unverified.

- Slice `0.0.114`: advanced the visible frontend slice label to `0.0.114`, added inline payment errors to the confirmation screen, and kept the admin-recipient transfer implementation current. The supplied screenshot was serving the older `0.0.101` bundle; a fresh frontend/server reload is required to see this code. Tests/build/syntax passed.

- Slice `0.0.113`: changed the Explore card badge back to the program's `Published` status and made paid payment transfer points from the trainee account to the active admin account, recording the admin as transaction receiver. Tests/build/syntax passed; live wallet balance verification remains unverified.

- Slice `0.0.112`: fixed participant removal by deleting related enrollment rows before the application, while retaining payment transactions; removal now returns detailed status and surfaces server errors. Confirmation transfer keeps a direct single-submit handler. Tests/build/syntax passed; live wallet verification remains unverified.

- Slice `0.0.111`: made confirmation submission explicitly clickable, changed unpaid paid-program cards from Pending to Apply while preserving payment routing, and added Remove for trainees in both paid and free program application screens. Paid programs still expose no Accept/Reject actions. Tests/build passed; browser interaction remains unverified.

- Slice `0.0.110`: redesigned the reusable paid payment, confirmation, and invoice screens with an Apple-style grouped card layout and step indicator. Invoice now includes invoice number, transaction ID, program, amount, transfer date/time, and a downloadable text invoice. Payment transactions now return their wallet transaction ID and exact creation time. Tests/build/syntax passed; browser download verification remains unverified.

- Slice `0.0.109`: removing a paid participant now removes the application/enrollment while retaining the recorded payment for the admin; a later application starts unpaid and requires a new payment. The remove response explicitly reports `paymentRetained`. Tests/build/syntax passed; live wallet verification remains unverified.

- Slice `0.0.108`: paid program cards now show their points cost and use the normal Apply presentation; after submission they still enter the wallet transfer flow. Paid application management now exposes only QR and Remove from program, with no Accept/Reject controls. Added an admin remove-application endpoint and removed payment-screen QR output. Tests/build/syntax passed; browser/live API verification remains unverified.

- Slice `0.0.107`: removed the payment QR from the reusable paid-program Transfer screen and blocked rejection of paid applications in both the UI and decision API. Paid application rows retain Accept but do not expose Reject. Tests/build/syntax passed; browser/live API verification remains unverified.

- Slice `0.0.106`: paid applications now open Transfer immediately after a paid application is submitted, and existing non-rejected unpaid paid applications show Transfer regardless of approval label. Free applications retain the normal application flow. Tests, formatting, and build passed; browser payment navigation remains unverified.

- Slice `0.0.105`: normalized paid-program and application statuses case-insensitively and changed the paid action label to `Transfer`, ensuring approved paid applications direct to the reusable transfer screen instead of falling through to a pending action. Tests and build passed; browser verification remains unverified.

- Slice `0.0.104`: returned rejected Explore applications to the normal `Open`/`Apply` state instead of showing a disabled `Pending` action. Reapplying uses the existing server-supported rejected-application reset path. Tests and build passed; browser verification remains unverified.

- Slice `0.0.103`: moved the reusable paid-program payment screen and payment helpers into `src/wallet/`, wired both Explore and My programs to that shared screen, and corrected the approved-unpaid card action so it opens Transfer while the card remains `Pending` until payment completes. Automated tests and production build passed; browser navigation remains unverified.

- Slice `0.0.102`: changed paid-program access to a transfer → password confirmation → invoice flow. The payment endpoint verifies the trainee password inside the debit transaction and returns an invoice number; Explore shows the current points balance at top right. Approved unpaid paid-program applications remain `Pending` and cannot open training until the invoice is displayed and the trainee chooses Open training. Automated checks passed; browser/live payment verification remains unverified.

- Slice `0.0.100`: simplified Admin Home insights, standardized Reports tabs, added trainer profile/assignment menus above rows, fixed menu/card overflow, and applied the supplied login background with a 10% overlay. Browser verification remains unverified.

- Slice `0.0.101`: completed the trainee Wallet. Fixed the Wallet transfer request field so points transfers reach the `/api/wallet/transfer` endpoint and accept the public attendance QR as a recipient. Added `POST /api/applications/:id/pay` so trainees can pay a paid program's `price_points` from their wallet balance, marking the application paid. Added an admin "Mint points" action on each trainee row in Admin Trainees (uses `/api/admin/wallet/mint`). Clarified Wallet receive labeling so the public attendance QR is distinguished from the private login QR. Replaced the unavailable `Receive` lucide icon with `Download`. **Fixed "Could not load programs":** `/api/programs` selects `program_type, price_points`, but `walletSchema` was imported and never applied; it is now applied at server startup before listening and in `npm run db:init`. Wallet data fetching/transaction rendering corrected to match the `/api/wallet` response shape. `npm test`, `npm run build`, `npm run format:check`, `node --check server.js`, `node --check scripts/init-db.mjs` all pass; reproduced and verified upgrade of a non-wallet database plus `/api/programs` against a throwaway PostgreSQL instance. Browser verification remains unverified.

- Admin rejection: admin `Pending` applications can be **Accepted** or **Rejected** (`PATCH /api/applications/:id/decision` `status=rejected`, reason required). Reject button added to admin `Applications` and `ProgramAdmin`. `npm test`, `npm run build`, `npm run format:check` pass.

- Paid-program payment screen + status: **paid** programs require payment; paid-unpaid shows **"Payment processing"** (not Pending/free) and routes to a new **`PaidProgramPayment`** screen; **only paid can be Open**; paid → Open. Screen shows amount + simple web3-style **QR rotating every 30s** (`myanseed:pay:<id>:<amount>:<slot>`, expires/regenerates; "Complete payment within 30s"). Payment completes on **verified `POST /api/applications/:id/pay`**. **Scanning the 30s admin QR to transfer-to-admin is NOT backed by a verified backend rail** (no 30s admin-QR token validation; trainee→trainee transfer requires trainee recipient; paid payment targets system/admin via `/pay`). `npm test`, `npm run build`, `npm run format:check` pass; browser/camera/scan unverified.

- Wallet transfer hardening: transfer recipients can be entered by email, public ID, pasted public attendance QR, or **scanned with the camera** (`QrCamera`, rejects private login QR server-side). A **confirm-payment screen** shows recipient name, recipient ID, date/time, amount, and requires the sender's **account password**; the server verifies it with bcrypt before moving points. Transfer returns a `transactionId`. Added `POST /api/wallet/resolve-recipient`. Wallet UI reworked to reuse shared conventions (`.tabs`, `.detail-card`, `.profile-form`, `.table`, `.empty`, `.material-*`, `.button*`, `.qr-overlay`, `.profile-qr`, `.modal-*`, 8pt spacing, 44px targets, pill/16px radii); top section minimized to a compact sticky `.wallet-banner`; **Overview removed** (Transfer/Receive/History only); clipboard copy hardened. `npm test`, `npm run build`, `npm run format:check`, `node --check server*.js` pass; browser/camera verification unverified.

- Program pricing + payments: admin can set **program type `free`/`paid`** and a **fee in points** during program creation and editing, and on a dedicated **Payment** screen. Added `PATCH /api/programs/:id/pricing`, `GET /api/admin/programs/:id/payments`, `GET /api/admin/wallet/summary`. Admin `/admin/programs` opens a program → **Payment** tab → `ProgramPayment` screen (**not on program cards**): set free/paid + fee + **track collected points + payments**. Program creation/edit form sends `programType`/`pricePoints`. Admin dashboard adds a **Paid points** stat. `response.json()` made defensive (`.catch(()=>({}))`) and `JSON.parse`-on-non-JSON hardened; routes verified to return JSON against real PostgreSQL. `npm test`, `npm run build`, `npm run format:check`, `node --check server.js`, `node --check server/wallet.js` pass; browser/live DB unverified.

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
5. Add QR generation/validation and authorized local file storage.
6. Run browser verification on the office Wi-Fi shape and update the user manual with verified startup/operation steps.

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
- Slice `0.0.139`: replace the admin Home/Programs/Trainees navigation with Applications, Sessions, Trainers, Resources, Assessments, Attendance, and combined Wallet & Payment entries. Each program-facing entry uses program cards and opens the selected program directly in its matching detail section. Automated tests, build, formatting, server syntax, and diff checks pass; browser verification remains **unverified**.
- Slice `0.0.140`: make Back from a direct admin program section return to its originating program-card list instead of the removed intermediate section menu. Automated tests, build, formatting, and diff checks pass; browser verification remains **unverified**.
- Slice `0.0.141`: remove duplicate direct-section Back controls, rename Wallet & Payment to Payment, and show the seed mint balance plus Mint action above Payment program cards. Automated tests, build, formatting, and diff checks pass; browser verification remains **unverified**.
- Slice `0.0.142`: connect Payment's Mint action to the database-backed seed balance ledger with trainee selection, whole-point amount validation, and balance refresh after minting. Automated tests, build, formatting, and diff checks pass; live minting and browser verification remain **unverified**.
- Slice `0.0.143`: group admin Applications, Sessions, Trainers, Resources, Assessments, Attendance, and Payment under a Programs sidebar item as sub-navigation. Automated tests, build, formatting, and diff checks pass; browser verification remains **unverified**.
- Slice `0.0.144`: make the Payment seed balance hideable and change Mint to fund the admin treasury through a dedicated database-backed treasury-funding ledger route rather than minting directly to trainees. Automated tests, build, formatting, server syntax, and diff checks pass; live database funding and browser verification remain **unverified**.
- Slice `0.0.145`: make the Programs sidebar sub-navigation collapsible while preserving the selected sub-tab. Automated tests, build, formatting, and diff checks pass; browser verification remains **unverified**.
- Slice `0.0.146`: add a program-creation card above Applications and a trainer-creation card above Trainers, with the trainer card connected to the existing account creation endpoint. Automated tests, build, formatting, and diff checks pass; browser/API interaction verification remains **unverified**.
- Slice `0.0.147`: add an architecture-focused repository README covering setup, runtime boundaries, workflows, security posture, commands, and verification limits. No runtime behavior changed; automated tests, build, formatting, server syntax, and diff checks pass.
- Slice `0.0.153`: removed the trainee Wallet destination and frontend rendering while preserving admin Payment and server wallet APIs. Build and tests are recorded with this change.
- Slice `0.0.154`: deduplicated refreshed program records and replaced the status select with an Archived/Draft/Published lever; direct stage transitions are accepted by the API.
- Deployment: attached the Vite build to the Cloudflare Worker `myanseed-app`; root HTML, static assets, and API health verified at the production URL.
- Production cleanup: removed the empty duplicate `Test Training` Draft row and guarded the program save form against repeated submissions.
