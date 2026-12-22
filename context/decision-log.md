# Decision log

## Session date and phone QR address

Generated attendance sheets use the session’s scheduled start date in Asia/Yangon as the event date. The QR app address must be reachable from the coordinator’s phone; localhost is not a usable default and is left blank in local development. See [implemented behavior](current-state.md#slice-00190--use-session-date-and-refine-attendance-sheet-management).

## Generated sheet deletion cleanup

Deleting an attendance sheet also removes its associated stored scan files after the database transaction succeeds, avoiding orphaned uploaded files. The action remains admin-only and confirmation-gated in the UI. See [implemented behavior](current-state.md#slice-00189--repair-manual-check-in-and-manage-generated-sheets).

## 2026-12-21 — Scope session trainer assignments to the program

Admin can assign active program trainers to a session when creating or editing it; updating details and the assignment list is transactional. Keep generated attendance data stable, while resolving old sheet rows without IDs by matching saved email to a currently enrolled trainee for that session. Signature confirmation remains required before the manual attendance event is recorded.

## 2026-12-21 — Keep session QR and coordinator sheet check-in as the two methods

Trainees can check in with the session QR. Coordinators can print the enrolled roster; its corner QR opens an admin-only session page where a confirmed handwritten signature records present attendance. The scan identifies the session and opens the manual roster, while signature verification remains a coordinator action. Do not require digital signature uploads.

## 2026-12-21 — Verify before Cloudflare deployment

Run formatting, Node tests, UI tests, and the production build for pull requests and `main` pushes; deploy Cloudflare only after successful verification on `main`. Keep database migration out of CI/CD because the current initializer also bootstraps accounts and demo data, so automated use needs a separately reviewed production-safe migration command. Store Cloudflare credentials in GitHub settings, not the repository.

## 2026-12-21 — Generate attendance sheets from sessions

Signature sheets are generated from a selected session and snapshot its enrolled participants. The button belongs beside session attendance controls, since attendance signing is session-scoped. Program Applications no longer exposes this action.

## 2026-12-21 — Preserve generated signature sheets

Generated sheets store the enrolled participant details and selected session title at generation time. Their QR is a navigation link requiring coordinator sign-in, not an access credential. Signed pages are saved separately from trainee learning materials to keep signatures coordinator-only. Missing source details display as an em dash. An optional event date is entered explicitly; no date or title is copied from the example.

## 2026-12-21 — Keep report analytics and exports together

- Decision: place the program dashboard and CSV/Excel downloads together in Reports, and keep the Applications workspace focused on application review.
- Reason: applicants' daily charts and response accordion duplicated the report analytics and split reporting actions across screens.
- Consequence: both download formats use the same latest-submission data and dynamic registration question columns; Excel is emitted as an `.xlsx` workbook without adding a runtime dependency.

## 2026-12-21 — Keep one daily chart and export registration answers

- Decision: use one daily application chart on the Applications page; export all registration questions as dynamic application CSV columns.
- Reason: the line and bar charts repeated identical counts, while the previous CSV omitted the answers collected by the registration form.
- Consequence: CSV headers include registration question prompts, and each application row is populated from its latest submitted registration version. Formula-leading cell values are prefixed to prevent spreadsheet formula execution.

## 2026-12-21 — Put demographic reporting in Reports and allow pending withdrawal

- Decision: keep the Applications view focused on its submissions and review list; place application totals and demographic distributions in the selected program's Reports dashboard. Allow trainees to withdraw only their own pending application.
- Reason: the Reports screen is the program-wide analytics destination, and an explicit server-side pending-only rule preserves review outcomes and enrolled records.
- Consequence: Report charts aggregate the latest registration submission for each non-withdrawn application. A withdrawn application is omitted from the trainee's current applications response and can be submitted again when registration is available.

## 2026-12-21 — Keep the mobile dock beside the slide-out menu

- Decision: show a fixed role-aware quick navigation dock on compact screens while retaining the slide-out sidebar for full navigation.
- Reason: keep frequent destinations reachable without removing the existing full menu.
- Consequence: mobile content reserves space below the viewport for the dock; safe-area spacing is included for phones.

## 2026-12-21 — Retract the desktop sidebar from the header

- Decision: provide a header hamburger toggle that hides or restores the desktop sidebar; use it to open the existing drawer on compact screens.
- Reason: make the sidebar collapsible while keeping its navigation reachable from the page header.
- Consequence: desktop content expands into the sidebar's space while the navigation is closed; compact-screen navigation actions dismiss the drawer.

## 2026-12-21 — Seed a usable registration form when absent

- Decision: create and publish a standard form on first admin registration access or public registration access when a program has no form.
- Reason: trainees can apply to programs that have not had a custom form configured.
- Consequence: the first version contains Gender, Organization, optional Position, Expertise, Age, Full name, Viber phone, Email, Telegram username, and Interested in ...; later versions are preserved.
- The Explore Apply modal loads and submits this published version so the default questions are visible at the point of application.
- Gender uses separate Male and Female single-choice options, and matching legacy defaults are upgraded by publishing a new version to preserve historical submissions.
- Keep the default question definition in JSON and keep question editing inline beneath the question list so the default can change without embedding its fields in route code.
- Place an edit card directly under the selected question while leaving the new-question editor at the end of the list; use the three-dot handle for question reordering.

## 2026-12-21 — Show only accepted program applications in My programs

- Decision: include only approved, accepted, or enrolled application statuses in the trainee's My programs list.
- Reason: pending and rejected applications are not active training assignments and should remain in Explore/application history.
- Consequence: rejected and pending program cards are omitted from My programs.

## 2026-12-21 — Pair registration trend and distribution charts

- Decision: show status distribution as a pie with a count legend, retain status comparison bars, and show daily submissions as both a trend line and columns.
- Reason: provide a quick composition view and make day-to-day activity easier to compare.
- Consequence: chart labels and the legend retain the underlying counts for accessible interpretation.

## 2026-12-21 — Make compact navigation horizontally draggable

- Decision: use native horizontal scrolling for touch, mouse dragging for desktop, active-item centering, and overflow-dependent edge fades in the compact dock.
- Reason: long role menus remain reachable and visibly scrollable on narrow screens.
- Consequence: a completed mouse drag suppresses its click; edge hints follow the current scroll extent.

## 2026-12-21 — Use one empty-state pattern across data screens

- Decision: show a shared branded empty-state panel anywhere a data-backed screen has no rows, with a next-step action when one is available.
- Reason: make blank screens understandable and help users take the next relevant action.
- Consequence: empty lists share the same icon, spacing, and copy treatment while retaining screen-specific messages.

## 2026-12-21 — Remove dependent rows before their referenced program records

- Decision: confirmed program cleanup deletes feedback and enrollments before deleting their referenced sessions and applications.
- Reason: PostgreSQL foreign keys block deleting parent rows while those dependents remain.
- Consequence: program cleanup stays transactional and preserves the existing dependency warning and explicit confirmation.

## 2026-12-21 — Preview browser-readable resources in the app

- Decision: provide role-authorized in-app previews for PDFs, images, and text, and a download fallback for other resource types.
- Reason: let admin, assigned trainers, and program trainees inspect resources without removing the existing file download action.
- Consequence: preview and download both check the user's program access, and trainees must be enrolled; office document previews need a browser-side viewer or conversion service and remain unsupported.

## 2026-12-21 — Use a solid brand navigation and remove workflow art gradients

- Decision: make navigation solid forest green, use a sliding drawer on compact screens, and use one solid mint fill for admin workflow art.
- Reason: carry the requested brand palette consistently and remove unrelated gradients from the workflow cards.
- Consequence: mobile navigation is opened from the menu control and dismissed from the scrim or navigation actions; browser behavior remains unverified.

## 2026-12-21 — Apply the MyanSeed mint and forest-green brand palette

- Decision: use the supplied logo and a pale mint, sage, and forest-green theme in the application shell.
- Reason: match the user's supplied brand reference and palette.
- Consequence: primary actions and sidebar navigation use forest-green contrast; browser color rendering remains unverified.

## 2026-12-17 — Reserve green emphasis for interaction

Keep cards and controls visually quiet at rest. Use green border and glow only on hover so the interaction state is clear without making every card appear selected.

## 2026-12-17 — Use yellow as the primary application card accent

Change the first workflow card from red to yellow to keep the admin workspace closer to the requested green-yellow visual system. Use green borders consistently for focus and action affordances while retaining distinct blue, green and orange cards for the other workflow groups.

## 2026-12-17 — Use color to distinguish workflow groups

Assign red, blue, green and orange artwork to the four admin workflow cards so the cards can be scanned as distinct destinations without changing their labels or navigation behavior. Keep text dark and the card body white for readability.

## 2026-12-17 — Require explicit confirmation for destructive program cleanup

Keep ordinary deletion blocked when dependent records exist. After the database reports that dependency, expose a separate admin action that deletes the known program-owned records in one transaction before deleting the program. This preserves an intentional safety boundary while making the requested cleanup possible.

## 2026-12-17 — Review registration before deciding

Keep form editing and applicant review in Applications so a coordinator can move between setup, trends and individual submissions. Show pending decisions only after answers load to avoid treating a failed request as a blank registration. Keep enrollment explicit.

## 2026-12-17 — Preserve records when removing program access

Cancel seats and withdraw linked applications to release capacity while retaining attendance and submission history. Retire financial workflows without dropping ledger data. Assessment marks remain independent of monetary points.

## 2026-12-17 — Group program tasks by workflow

Keep related tasks together with direct shortcuts so admins can reach frequent actions in one click. Applications owns both applicant review and form setup. Keep published question history intact by creating an editable draft only when the admin chooses Edit form.

## 2026-12-17 — Use cards for admin workflows and tabs for program selection

- Decision: present admin program workflow destinations as content cards and present programs as compact tabs.
- Reason: the workflows are the primary admin choices, while programs are a repeated selector that benefits from a lighter navigation treatment.
- Consequence: the sidebar no longer duplicates the admin program sub-navigation; the existing program detail routes and workspace behavior remain unchanged.

## 2026-12-17 — Use direct Neon PostgreSQL through Cloudflare Hyperdrive when Worker backend exists

- Decision: keep the existing `pg` driver and use Cloudflare Hyperdrive with Neon’s direct (unpooled) connection for a future Worker backend.
- Reason: the app already uses `pg`; Neon and Cloudflare guidance recommends this pairing, and Hyperdrive owns connection pooling at the Worker boundary.
- Consequence: the database, schema, Hyperdrive resource, and `NEON` binding are provisioned. The repo still needs Worker code that consumes the binding, a separate migration process, and initial administrator credentials. Do not connect a Worker using the Neon pooled URL. See [Neon/Cloudflare setup](../docs/neon-cloudflare.md).

## 2026-12-16 — Use cloud-authoritative, one-device offline attendance

- Decision: keep PostgreSQL authoritative and store only explicitly downloaded session rosters plus event queues in IndexedDB on one designated staff device.
- Reason: the venue needs resilient attendance without independent writable databases or bidirectional replication.
- Consequence: foreground Sync is the supported recovery path; pending/conflicted events remain recoverable locally and a session cannot be finalized after a prepared device has unsynchronized records.

## 2026-12-16 — Separate assessment publication from grading

- Decision: an assessment can be published/open, closed, graded, and have results published as separate controls.
- Reason: trainees must not see answers or scores before coordinator review, while trainers need to prepare and grade assigned work.
- Consequence: legacy records are preserved and migrated as already published-result records; new assessments default to draft and unreleased results.

## 2026-12-16 — Store completion criteria and decisions independently

- Decision: program criteria are configurable rows and participant completion decisions are stored separately from enrollment status.
- Reason: completion policy varies by program and coordinator overrides must remain auditable without changing enrollment history.
- Consequence: eligibility is recalculated from completed non-cancelled sessions and published assessment evidence; coordinators record reasons for completion or incompletion.

## 2026-12-16 — Keep attendance current state plus append-only events

- Decision: retain a unique current attendance row per trainee/session and append each status transition to `attendance_events` with a client-compatible event UUID.
- Reason: field operations need idempotent scans and corrections now, while Part 05 needs a stable replay boundary without rewriting attendance business rules.
- Consequence: duplicate present scans return the existing check-in; coordinator corrections retain the original check-in timestamp and are auditable. Offline queueing remains deferred.

## 2026-12-16 — Bind application answers to immutable registration submissions

- Decision: every custom registration submission stores its exact form version, revision number, question identity, wording/type snapshot, and JSON answer value.
- Reason: editing a program's registration must not change the meaning or readability of historical answers.
- Consequence: published versions are closed rather than edited; new edits occur in a cloned draft version. Legacy `reason_for_joining` remains on `applications`.

## 2026-12-16 — Freeze financial features behind server flags

- Decision: keep `FEATURE_WALLET`, `FEATURE_PAYMENTS`, and `FEATURE_POINTS` false in a server-owned module and reject new paid pricing while preserving historical financial records.
- Reason: the pilot needs free training operations without deleting or rewriting obligations from the existing wallet/payment model.
- Consequence: financial routes and navigation are unavailable until an explicit later release re-enables and re-tests them.

## 2026-12-16 — Add staff as an assignment-scoped operational role

- Decision: add `staff` as a separate account role with additive `program_staff` and `session_staff` relationships; staff can record attendance only for assigned operational scope.
- Reason: shared responsibility requires attendance operations without trainer admissions authority or coordinator-wide access.
- Consequence: existing accounts and relationships remain intact; staff UI and full session-assignment administration remain partly incomplete and are recorded as unverified where not browser-tested.

## 2026-12-01 — Bound temporary admin minting with a treasury

- Decision: admin trainee minting draws from a database-backed `admin-mint` treasury seeded with `10,000,000` points.
- Reason: temporary minting must have a finite source until the future node API is available.
- Consequence: minting and treasury decrement occur in one transaction; requests above the remaining balance are rejected.

## 2026-12-01 — Show the mint treasury in Admin Wallet

- Decision: expose the temporary mint treasury and total minted points in a dedicated Admin Wallet navigation tab.
- Reason: admins need to see the seeded source balance before restoring trainee points.
- Consequence: the tab reads the existing wallet summary endpoint and can be replaced with the future funding API later.

## 2026-12-01 — Keep wallet recipients compact and invoice names descriptive

- Decision: recent recipients are a vertical scrollable list, Scan QR contracts while typing, and invoice downloads use the last four transaction-ID characters, ISO date, and recipient label.
- Reason: preserve usable transfer controls on narrow screens while making downloaded invoices identifiable without opening them.
- Consequence: the filename format is `invoice-last4transactionid-date-recipient.jpg`; the paid-program invoice uses `training-management-system` as its recipient label.

## 2026-11-27 — Group row actions and protect program deletion

- Decision: hide account actions behind a three-dot menu; make program deletion an explicit confirmed action that is blocked when related records prevent safe deletion.
- Reason: the account table was visually crowded and program deletion needs a visible destructive-action boundary.
- Consequence: common row status remains visible while secondary actions are available from the menu; related program records are preserved when deletion is rejected.

## 2026-11-27 — Migrate trainer active status before status updates

- Decision: ensure existing databases have `accounts.is_active` during startup and initialization before trainer Freeze/Restore is used.
- Reason: trainer management was built after some local databases had already been created.
- Consequence: existing accounts default to active, and status update failures now return a readable API error.

## 2026-11-27 — Surface pending password-reset requests

- Decision: show the requester's pending state with a red outlined disabled action and show admins an unresolved-request count badge on Settings navigation. Refresh the admin count every 30 seconds.
- Reason: both the requester and admin need a visible confirmation that a reset is waiting.
- Consequence: pending state is read from persisted unresolved request records; duplicate requests are prevented while one remains open.

## 2026-11-27 — Make Results a program-wide assessment report

- Decision: remove the Outcomes report tab and use Results for a program-scoped view of all trainee submissions and grading, with overall totals and average graded percentage.
- Reason: the user requested assessment insights across trainees and their data.
- Consequence: a dedicated admin-only API returns submission identities, assessment labels, statuses, and scores; ungraded submissions remain visible.

## 2026-11-27 — Use a fixed temporary password for admin account resets

- Decision: an admin reset of a trainer or trainee account sets its password to `myanseed1234!` and removes the account's current sessions.
- Reason: requested admin reset workflow uses a consistent temporary password.
- Consequence: the user must sign in with the temporary password; resets are limited to trainer and trainee roles and are reported to the admin.

## 2026-11-27 — Scope compact styling to admin report tabs

- Decision: style only the admin report tab row with compact wrapping controls.
- Reason: the screenshot showed the report subtabs rendering oversized while other tab sets use different layouts.
- Consequence: other tabs retain their existing presentation.

## 2026-11-27 — Treat Exercise as a reviewable file submission

- Decision: keep Exercise separate from question-based assessments; trainees submit one file, and admins plus trainers assigned to the program can download it for review.
- Reason: Exercise work is a document or file to inspect rather than answers to automatically graded questions.
- Consequence: the file remains in authorized local storage and is served through an authenticated assessment-submission route; trainers cannot download files for unassigned programs.

## 2026-11-27 — Release per-trainee assessment results after grading

- Decision: score single-choice answers from admin answer keys, require admin marks for short text, and release answer comparisons and totals only for the trainee's own graded submission.
- Reason: assessment results need to show the trainee what they answered, the correct answer, and how the final mark was calculated, while keeping unmarked responses and other trainees' records private.
- Consequence: ratings are excluded from numeric totals; a trainee's program Overview sums only graded assessments, the schema stores per-question grades and a grading timestamp, repeat submissions are rejected, and question/answer-key edits are locked after the first submission to preserve score consistency.

## 2026-11-27 — Enforce trainer session-level assignment

- Decision: associate each trainer-created session with its creator and use `session_trainers` as the authorization boundary for trainer session listing, attendance reads, and edits.
- Reason: program-level assignment alone allowed every trainer on a program to change every session in that program.
- Consequence: existing sessions without a session-level trainer row are hidden from trainer session listings and cannot be edited by trainers until assigned; admin session workflows remain separate.

## 2026-11-26 — Store form component variations as question options

- Decision: retain the three supported question types and store selectable labels in `questions.options` JSON.
- Reason: this supports Google-Forms-like single-choice and rating variations without separate tables per component.
- Consequence: existing databases need the additive migration; drag ordering across files and forms remains later work.

## 2026-11-26 — Migrate assessment timestamps for form creation

- Decision: add `assessments.created_at` to both the schema and existing-database startup/initializer migrations.
- Reason: the form API returns creation timestamps, but the existing table lacked that column.
- Consequence: restart the server or run `npm run db:init` before creating forms; current slice is `0.0.17`.

## 2026-11-26 — Make form creation errors visible

- Decision: parse the form-create response safely in the UI and return a clear server message when database creation fails.
- Reason: the previous form screen could fail with an opaque JSON parsing error or no useful action for the admin.
- Consequence: the admin must restart the server after backend changes; the current implementation is slice `0.0.14`.

## 2026-11-26 — Separate admin form building from program entry

- Decision: use a dedicated Forms card/screen and allow admins to choose form purpose and question input type.
- Reason: tests, evaluations, and feedback have different purposes and need configurable components.
- Consequence: admin-created forms now support Single choice, Short text, and Rating question records; detailed choice-option editing remains unverified/not implemented.

## 2026-11-26 — Use cards for admin program entry

- Decision: replace the admin program banner and tab bar with Applications, Sessions, Forms, and Materials cards.
- Reason: give each program task a clear entry point and avoid dense navigation for non-technical users.
- Consequence: each admin program task opens as a separate focused screen; Materials upload errors are shown to the user.

## 2026-11-26 — Attach trainer file uploads to sessions

- Decision: trainer uploads include the selected session ID, while Materials remains reviewable by admins at the program boundary.
- Reason: retain the simple program material model while identifying which session a trainer used to upload a file.
- Consequence: existing files can remain program-level with no session ID; newer trainer uploads can be associated with one session.

## 2026-11-26 — Limit trainer work to sessions and files

- Decision: remove trainer request/feedback navigation and use one Sessions screen for program/session date coordination and file upload.
- Reason: trainers should not administer admissions or trainee forms.
- Consequence: admin exclusively creates Test, Evaluation, and Feedback forms and manages program files; trainer session filtering by assignment remains unverified/not implemented.

## 2026-11-26 — Use admissions data for trainer requests

- Decision: trainer Requests read the same application, profile, account, and program records as the admissions workflow rather than joining session assignments.
- Reason: trainer login must reliably show trainee requests even before sessions or trainer assignments exist.
- Consequence: trainers can review and reject pending requests; assignment-based filtering is not implemented.

## 2026-11-26 — Present trainee QR in an overlay

- Decision: show the trainee attendance QR only after pressing `Show my QR`, in a centered card over a dark blurred background.
- Reason: keep Profile compact while making the QR easy to present during check-in.
- Consequence: closing the card returns to Profile; the current implementation is slice `0.0.8`.

## 2026-11-26 — Keep program navigation inside the program

- Decision: remove the outer Back-to-My-programs control and use only an arrow Back control from a content screen to the program menu.
- Reason: keep navigation focused and avoid returning to an intermediate list while working inside a program.
- Consequence: Profile owns the trainee QR action and logout action; the current implementation is slice `0.0.7`.

## 2026-11-26 — Open approved programs directly

- Decision: an approved program opened from Explore goes directly to its program menu; the program banner is omitted there and screen navigation uses an arrow Back control.
- Reason: remove an unnecessary My programs intermediary and keep the program entry screen focused.
- Consequence: My programs remains a list when opened from the trainee navigation, while Explore can open a specific program directly.

## 2026-11-26 — Make trainee program actions separate screens

- Decision: entering a program shows only Overview, Sessions, and Materials buttons; selecting one opens a focused screen with a Back control.
- Reason: avoid stacking navigation and content on one screen for non-technical users.
- Consequence: the former Schedule label is now Sessions, and attendance is shown in the Sessions table.

## 2026-11-26 — Support trainee QR identity attendance collection

- Decision: show a trainee identity QR in Profile and let an admin collect that QR from a program session.
- Reason: support the requested office check-in workflow while retaining a manual fallback for browsers without camera QR decoding.
- Consequence: the server validates that the scanned trainee is enrolled in the selected session's program before recording attendance.

## 2026-11-26 — Use a vertical trainee program menu

- Decision: present Overview, Schedule, and Materials as large vertical actions before showing program content.
- Reason: reduce navigation complexity for non-technical trainees and give each screen one clear purpose.
- Consequence: Files, Tests, Evaluations, and Feedback remain inside Materials; the current implementation is slice `0.0.2`.

## 2026-11-26 — Version implementation slices visibly

- Decision: label the current UI slice at the bottom of the sidebar, starting at `0.0.0` and incrementing through `0.0.100`.
- Reason: make incremental implementation progress visible during review.
- Consequence: future implementation tasks must update the displayed slice label and affected context records.

## 2026-11-25 — Require live identities for admissions

**Decision:** Load program/application lists from the authenticated API and require UUID program identity; remove demo/title fallback for submissions and block offline approval.

**Reason:** Stale demo records and missing post-login loading produced invalid submissions and misleading approval confirmations. Program titles are not unique identities.

**Consequences:** Load failures show an error and empty lists; reopening a page or focusing the window retries loading. Other prototype modules remain mock as recorded in current state.

## 2026-11-25 — Document the empty repository baseline

**Decision:** Create the context structure while marking product, architecture, UI, and code-convention details as `unverified`.

**Reason:** Initial repository inspection found no application source, tests, configuration, or project documentation from which to make those claims.

**Consequences:** The context files are useful for assistant workflow and evidence tracking, but they do not describe a product implementation yet. They must be updated as implementation evidence appears.

## 2026-11-25 — Keep facts in one primary context file

**Decision:** Use `current-state.md` for verified implementation status, `project-overview.md` for intended product scope, `architecture.md` for technical structure, and the remaining files for their named concerns.

**Reason:** Prevent contradictory copies of the same fact and make assistant context selection predictable.

**Consequences:** Cross-file references should link to the primary file rather than restating details.

## 2026-11-25 — Adopt user-confirmed product requirements

**Decision:** Replace unknown product intent with the planning record, while keeping implementation status separate. [User stories](../docs/user-stories.md) owns behavioral requirements; [Project overview](project-overview.md) indexes the other documents.

**Reason:** The user supplied the roles, training workflows, approval policy, and subsequent refinements.

**Consequences:** Context files can now describe intended work without guessing. This does not make any feature implemented. New assumptions and unanswered policy details remain explicitly labeled.

## 2026-11-25 — Use the local-office architecture direction

**Decision:** Adopt the planned environment in [Architecture](architecture.md), superseding the earlier hosted Nhost proposal.

**Reason:** The user requested local PostgreSQL with the app on an office computer and phones connecting over Wi-Fi.

**Consequences:** Local backend, authentication, storage, networking, backup, and operator setup must be designed and verified; hosted Nhost services cannot be presumed available.

## 2026-11-25 — Preserve minimal UI scope

**Decision:** Follow the user's [UI direction](ui-context.md) and proposed [Screen inventory](../docs/screens-list.md).

**Reason:** The user explicitly requested the simplest minimum interface.

**Consequences:** Screen design should prioritize operational tasks over decorative dashboards. Component choices are proposals until installed and verified.

## 2026-11-25 — Separate current profile data from submission history

**Decision:** Show current profile data on active applications while retaining historical submission snapshots, as described in US-03 in [User stories](../docs/user-stories.md).

**Reason:** The user requested both updated profile details and previous application/rejection history.

**Consequences:** This is a documented design interpretation, not existing persistence behavior. The schema must avoid overwriting historical snapshots when a profile changes.

## 2026-11-25 — Deliver planning documents and a draft manual

**Decision:** Create the eight requested planning documents under `docs/`, label the manual as planned, and keep detailed business rules in one main file.

**Reason:** The user requested Markdown files, while repository inspection still found documentation only.

**Consequences:** Future assistants must read the relevant documents before implementation and validate manual instructions against the eventual app before treating them as operational guidance.

## 2026-11-25 — Build the first frontend slice with a browser-local prototype boundary

**Decision:** Implement the initial React/Vite UI with seeded demo records and browser `localStorage`, alongside the PostgreSQL schema, while the backend connection remains to be built.

**Reason:** The repository was empty and did not contain a selected backend framework or configured database connection; a visible, testable first version could still establish the role flows and minimal UI.

**Consequences:** The prototype is not multi-device or production persistence. Browser-local actions must not be described as working PostgreSQL behavior. The next implementation task must replace the local data boundary with authenticated backend operations.

## 2026-11-25 — Add the first local PostgreSQL API slice

**Decision:** Use Express with `pg` for the initial local backend and expose health, published-program reads, application reads, and admin decision operations.

**Reason:** The project already selected local PostgreSQL and needed a small real persistence boundary before implementing the remaining workflows.

**Consequences:** `npm run db:init` and `npm run server` are now the local development path. The API has no authentication yet, so it must remain a development-only boundary until account/session and role authorization are added.

## 2026-11-25 — Make database initialization self-creating

**Decision:** `npm run db:init` connects to the PostgreSQL maintenance database when the configured application database is missing, creates the application database, and then applies the schema and seed programs.

**Reason:** A fresh local PostgreSQL installation reported `database "myanseed" does not exist`, preventing the documented setup command from working.

**Consequences:** The command now works without a separate `createdb` step, provided the PostgreSQL account can create databases. It still requires a reachable PostgreSQL server and suitable local credentials.

## 2026-11-25 — Create fresh databases from template0

**Decision:** The initializer uses `CREATE DATABASE ... TEMPLATE template0` when the application database does not exist.

**Reason:** PostgreSQL reported that `template1` had collation version 2.43 while the operating system provided 2.44, so creating a database from the default template failed.

**Consequences:** Fresh myanSEED databases avoid copying stale `template1` collation metadata. Existing PostgreSQL installations may still need their template databases refreshed separately for other database-management operations.

## 2026-11-25 — Use database-backed local sessions

**Decision:** Store hashed session tokens in PostgreSQL and send the raw token as an HttpOnly cookie. Seed one admin account during database initialization.

**Reason:** The app needs a real local login boundary before role-specific data can be exposed. The office setup has no external identity provider.

**Consequences:** `npm run db:init` creates the default local admin account (`admin@myanseed.local` / `admin1234` unless environment variables override it). This credential is for local development and must be changed before office use. Trainee signup is currently API-only; the UI still needs to be added.

## 2026-11-25 — Keep UI copy minimal

**Decision:** Reduce navigation labels, headings, helper text, buttons, and status copy to short words and phrases where the meaning is clear.

**Reason:** The user requested the simplest UI with fewer words.

**Consequences:** The interface is faster to scan on phones. Error, permission, and required-action messages may remain longer when clarity requires them.

## 2026-11-25 — Keep main screens free of helper text

**Decision:** Remove descriptive helper paragraphs from main screen headers and empty states. Keep only labels, actions, status, validation, and error messages.

**Reason:** The user requested an even simpler overall UI.

**Consequences:** The interface has less visual noise and is faster to scan. Longer guidance belongs in the user manual or appears only when an action fails or needs clarification.

## 2026-11-25 — Submit trainee applications from the program list

**Decision:** Add a short application form containing the trainee's reason for joining. The backend derives the trainee identity and profile from the authenticated account.

**Reason:** Profile fields are already collected during trainee signup and should be reused instead of repeated in each application form.

**Consequences:** Applications are stored as `pending`, require an authenticated trainee, and enforce published-program/date rules. Rejected, needs-changes, and withdrawn records can be resubmitted through the same application record; revision history UI remains future work.

## 2026-11-25 — Connect the program editor to PostgreSQL

**Decision:** Admin program create/edit actions use authenticated PostgreSQL API routes when the database is available; the prototype keeps a browser fallback only when the API is offline.

**Reason:** The program editor previously showed a notice instead of saving.

**Consequences:** Program changes now persist in the local database for signed-in admins. Eligibility, learning objectives, dates, capacity, cover images, and full application-window editing remain future form fields.

## 2026-11-25 — Make auth-table upgrades safe for existing local databases

**Decision:** Server startup runs `CREATE TABLE IF NOT EXISTS auth_sessions` before accepting requests.

**Reason:** Existing local databases created before authentication produced a missing-relation error during login.

**Consequences:** Restarting `npm run server` upgrades that specific missing table automatically. `npm run db:init` remains the complete schema and seed command for fresh or maintained databases.

## 2026-11-25 — Use text-only product branding and applied-programs navigation

**Decision:** Replace the logo-style sidebar/login brand with “Training Management System” and add a trainee “My programs” screen driven by existing applications.

**Reason:** The user requested the simplest UI and a clear place for programs the trainee has applied to.

**Consequences:** The applied-programs screen is a status view for applications; full enrolled-program details and session actions remain separate future work.

## 2026-11-25 — Start trainees in Explore and group admin reporting

**Decision:** Remove the trainee Home entry, make Explore the trainee starting screen, and organize admin reporting by program with Activity, Outcomes, Trainees, and Results tabs. Separate People into Trainees and Trainers with search and group filtering.

**Reason:** The user requested a direct trainee workflow and a program-level view of training activity, outcomes, people, and results.

**Consequences:** Reports currently use available program, session, and application data. Assessment results are empty until assessment storage is connected.

## 2026-11-25 — Bound admin workflows to programs

**Decision:** Make Applications, Sessions, Tests, and Feedback program-level tabs, with admin assessment creation inside the selected program.

**Reason:** The user requested program-bounded applications and sessions and program-specific tests, evaluations, and feedback.

**Consequences:** The former top-level admin Applications and Sessions navigation entries are removed. Assessment questions, answers, results, and feedback submission still require later slices.

## 2026-11-25 — Keep QR check-in inside program sessions

**Decision:** Add QR opening to each program's Sessions tab, with five-minute token expiry and enrollment-checked trainee attendance.

**Reason:** The user requested check-in in the program-bound session workflow.

**Consequences:** Admin controls QR display per session. Attendance correction and automatic absence marking remain future work.

## 2026-11-26 — Consolidate trainee program materials

**Decision:** Combine Files, Tests, Evaluations, and Feedback under one Materials tab for each trainee program.

**Reason:** The user requested one program materials area instead of separate top-level content tabs.

**Consequences:** Files are connected to the existing material service. Tests, evaluations, and feedback sub-tabs are present but their trainee submission flows remain future work.

## 2026-11-25 — Load trainee program schedules by enrollment

**Decision:** The trainee program Schedule tab reads sessions through an authenticated enrollment-scoped API route.

**Reason:** The program detail screen was showing browser-default tabs and demo schedule data instead of the program's local records.

**Consequences:** Only enrolled trainees receive session rows. Session management and attendance actions remain separate workflows.

## 2026-11-26 — Assign trainers at program level

- Decision: add `program_trainers` as the source of truth for trainer eligibility and display.
- Reason: trainers need to create sessions only for programs assigned by an admin.
- Consequence: program assignment is separate from session attendance and can be reused by multiple sessions.

## 2026-11-26 — Allow accepted trainees to view assigned content

- Decision: treat `offered` and `enrolled` enrollment states as content access for files, forms, and sessions.
- Reason: admin acceptance already makes the program visible, so its attached learning content must not disappear until a separate confirmation step.
- Consequence: QR attendance remains restricted to enrolled trainees.

## 2026-11-26 — Separate trainer work screens

- Decision: use distinct trainer screens for assigned programs, session creation, session list, and feedback.
- Reason: each trainer task needs a clear single-purpose screen.
- Consequence: feedback remains a placeholder until feedback records are connected.

## 2026-11-26 — Combine program materials and attendance

- Decision: place files and form types in one Materials workspace and make Attendance a separate program screen.
- Reason: admins need one place to organize learning content and a focused screen for check-in operations.
- Consequence: current material ordering is client-side; persistent ordering is later work.

## 2026-11-26 — Separate attendance scanning from attendance records

- Decision: use separate Scan and Record routes/screens; delay refresh after a scan by three seconds.
- Reason: scanning and reviewing records are different admin tasks, and the pause makes the saved result visible after each scan.
- Consequence: export is CSV in this slice; XLSX remains a later enhancement.

## 2026-11-26 — Open attendance directly on Scan

- Decision: Attendance defaults to the QR Scan screen; Records is a top-right action.
- Reason: scanning is the primary attendance task and should require no intermediate menu.
- Consequence: records remain a separate screen with its own Back and export actions.

## 2026-11-26 — Make attendance scanning immediate

- Decision: start the camera screen immediately and use a two-panel layout with output beside it.
- Reason: reduce interaction steps for admin check-in.
- Consequence: camera permission or unsupported-browser states are shown only when they occur.

## 2026-11-26 — Keep Attendance as a dedicated program destination

- Decision: retain Attendance as its own admin program menu destination, opening directly to Scan.
- Reason: attendance operations should not be hidden inside Sessions or Materials.

## 2026-11-26 — Restore attendance route render component

- Decision: keep Attendance as a dedicated component between the admin program route and QR scanner.
- Reason: the route referenced a missing component after the scan layout refactor, causing a blank React render.

## 2026-11-26 — Reuse trainee profile QR in applications

- Decision: generate application QR cards from the same `myanseed:trainee:<id>` value used by trainee Profile.
- Reason: admins must scan the same identity QR regardless of where it is displayed.
- Consequence: the application card adds printable identity labels and a PNG download.

## 2026-11-26 — Download printable QR identity cards

- Decision: render the QR and identity fields into one PNG card for download.
- Reason: a raw QR image does not identify the trainee or program when printed.
- Consequence: downloaded cards are image files and can be printed or saved locally.

## 2026-11-26 — Add public user IDs

- Decision: assign role-prefixed year IDs: `ADM`, `TRN`, and `TRR`, followed by a four-digit sequence.
- Reason: UUIDs are useful internally but not practical for printed trainee and staff records.
- Consequence: IDs are persistent display identifiers; the database UUID remains the internal key.

## 2026-11-26 — Print public identity and generated program on QR cards

- Decision: display the public account ID and full generating program name on every application QR card/download.
- Reason: printed QR cards must identify both the trainee and the program context.
- Consequence: the QR payload stays unchanged for scanner compatibility.

## 2026-11-26 — Standardize public ID order

- Decision: use `YYYY-ROLE-NNNN`, such as `2026-TRN-0001`.
- Reason: the year-first format is easier to sort and matches the requested printed identifier.
- Consequence: initialization rewrites/backfills display IDs while internal UUID references remain unchanged.

## 2026-11-26 — Never print internal UUIDs on QR cards

- Decision: application QR cards print only the formatted public ID and never fall back to the database UUID.
- Reason: the public ID is the user-facing identifier requested for printed cards.
- Consequence: accounts must be migrated before cards can show an ID.

## 2026-11-26 — Keep pending applications out of program content

- Decision: only approved, accepted, or enrolled application states can open a trainee program.
- Reason: program content should not be available before admin approval.
- Consequence: pending applications remain visible with a Pending action/status on Explore.

## 2026-11-26 — Add program preview images

- Decision: store admin-uploaded PNG, JPG, or WebP program covers locally and show them in rectangular cards.
- Reason: programs need a visual entry card similar to the provided reference.
- Consequence: covers are local files and limited to 8 MB; image replacement is supported through Edit.

## 2026-11-26 — Include cover metadata in program reads

- Decision: include `cover_file_key` in published program responses.
- Reason: the frontend cannot request the cover route without knowing a program has an uploaded cover.
- Consequence: the existing local cover route remains the image source.

## 2026-11-26 — Standardize spatial and concentric geometry

- Decision: add shared 8pt spacing tokens, 44px touch targets, pill controls, and explicit nested-radius calculations.
- Reason: improve consistency, optical balance, and mobile usability across the minimal UI.
- Consequence: the existing stylesheet's component rules are progressively normalized through shared overrides.

## 2026-11-26 — Share program card visual language across roles

- Decision: use the admin rectangular program card geometry for trainer and trainee program lists.
- Reason: users should recognize the same program object regardless of role.
- Consequence: role-specific actions remain different while layout and visual hierarchy match.

## 2026-11-26 — Match program card structure, not only styling

- Decision: reuse the Admin program image-block markup for all role cards.
- Reason: shared CSS alone left different markup visibly inconsistent.
- Consequence: future card changes can be made once against the shared anatomy.

## 2026-11-26 — Match shared program card grid containers

- Decision: use the same responsive card grid for Admin, trainer, and trainee program lists.
- Reason: matching card internals was insufficient while the parent list still forced one full-width column.
- Consequence: card count per row now adapts consistently to available width.

## 2026-11-26 — Use uploaded covers in every role card

- Decision: all program cards load `/api/programs/:id/cover` when `cover_file_key` exists.
- Reason: trainee and trainer cards previously rendered only initials despite sharing the Admin card styling.
- Consequence: missing covers continue to use a simple initial fallback.

## 2026-11-26 — Drag material components directly

- Decision: use native drag-and-drop cards with six-dot handles instead of move buttons.
- Reason: the admin requested a minimal control surface that communicates drag affordance visually.
- Consequence: order is currently held in the open screen and needs a persistence endpoint later.

## 2026-11-26 — Attribute uploaded program files

- Decision: store and display the uploader profile name on shared material rows.
- Reason: trainees and trainers need to know who posted a program file.
- Consequence: trainer uploads are restricted to programs assigned to that trainer.

## 2026-11-26 — Normalize incomplete API records safely

- Decision: apply defaults when program/application status values are missing.
- Reason: one malformed or legacy row should not blank the entire application.
- Consequence: missing application status displays as Pending until corrected in the database.

## 2026-11-26 — Link sessions, attendance, and trainer workspace

- Decision: make sessions the boundary for attendance and expose read-only attendance to assigned trainers.
- Reason: QR check-in must update one explicit session, while trainers need live visibility without attendance editing permission.
- Consequence: admins select the session before scanning; trainers cannot create or alter attendance records.

## 2026-11-26 — Persist admin session card order

- Decision: store session order in `sessions.sort_order` and update it from six-dot drag handles.
- Reason: admins need direct mouse ordering without move buttons.
- Consequence: existing sessions default to order zero and then retain the first saved drag order.

## 2026-11-26 — Simplify trainer workspace to three tasks

- Decision: keep only My programs, My sessions, and Materials in trainer navigation.
- Reason: session editing and shared file work are the trainer's primary responsibilities; attendance editing belongs to admins.
- Consequence: session cards are editable, while trainer attendance controls are removed.

## 2026-11-26 — Use detailed multi-file material uploads

- Decision: allow up to 20 files per picker selection, 100 MB each, with display name, author, and license metadata.
- Reason: trainer uploads need clearer limits, accepted types, and attribution.
- Consequence: existing material rows have optional metadata and continue to display their original filename when absent.

## 2026-11-26 — Separate management visibility from trainee publication

- Decision: return all programs to management/assignment views while trainee Explore continues to show only published programs.
- Reason: admins and assigned trainers need to manage draft programs, but trainees must not browse unpublished programs.
- Consequence: new admin programs default to Published for immediate availability; existing drafts require an explicit publish edit.

## 2026-11-26 — Use two-column scrollable program lists

- Decision: program lists use two columns with a vertical scroll region, switching to one column on narrow screens.
- Reason: keep program browsing compact and consistent while supporting multiple programs.
- Consequence: long lists scroll inside the program area rather than expanding the whole page.

## 2026-11-26 — Enlarge program feature cards

- Decision: use larger 24px-radius program cards with a 280px preview area.
- Reason: the previous two-column cards were too small for program browsing and image recognition.
- Consequence: fewer cards may be visible at once, but list scrolling remains available.

## 2026-11-26 — Increase program row separation

- Decision: use a 32px row gap and 16px column gap for program card grids.
- Reason: adjacent large cards visually touched at the top and bottom.
- Consequence: long lists use more vertical space but remain scrollable.

## 2026-11-26 — Stabilize program card geometry

- Decision: use block card layout, 16:10 image ratio, and max-content grid rows.
- Reason: inherited flex rules and a constrained scroll container caused clipping and apparent overlap.
- Consequence: card height follows content while image proportions remain fixed.

## 2026-11-26 — Let program pages scroll naturally

- Decision: remove the program grid's fixed viewport height and internal overflow.
- Reason: the constrained scroll region created a white clipping area over lower cards.
- Consequence: the document handles vertical scrolling while the grid keeps two columns.

## 2026-11-26 — Use question-card form editing

- Decision: separate form metadata from numbered question cards with visible options and required state.
- Reason: the previous one-line inline editor was difficult to scan and did not resemble a usable form builder.
- Consequence: existing question storage is reused; editing/deleting already-saved questions remains a later API task.

## 2026-11-26 — Separate Resources from Assessments

- Decision: use Resources for trainer files and Assessments for tests, exercise files, evaluations, and feedback.
- Reason: the previous four always-visible draggable sections mixed uploaded resources with form creation.
- Consequence: assessment creation is explicit and exercise files reuse the existing file storage path.

## 2026-11-26 — Separate Resources and Assessments destinations

- Decision: expose Resources and Assessments as independent admin program screens.
- Reason: files and assessment workflows have different purposes and should not be hidden under a generic Materials screen.
- Consequence: assessment review is being built against a dedicated submissions endpoint.

## 2026-11-26 — Keep dedicated content screens single-purpose

- Decision: do not repeat Resources navigation on Assessments or Assessments navigation on Resources.
- Reason: each program destination already has a clear purpose and duplicate tabs created visual confusion.
- Consequence: switching happens through the program menu/back navigation.

## 2026-11-26 — Separate trainee and trainer content destinations

- Decision: expose Resources and Assessments as separate destinations for trainee and trainer program views.
- Reason: keep the same single-purpose information architecture across all roles.
- Consequence: each role uses the existing APIs but no longer needs a combined Materials screen.

## 2026-11-26 — Dedicated assessment review and actions

- Decision: keep assessment actions behind a three-dot menu and open review in a separate screen.
- Reason: avoid clutter while giving admins both aggregate response comparison and individual response inspection.
- Consequence: assessment definitions can now be edited or deleted through admin API endpoints; question-level editing remains separate.

## 2026-11-26 — Confirm destructive assessment deletion

- Decision: use a dedicated red confirmation card for assessment deletion and explicitly delete dependent responses/questions first.
- Reason: deletion is destructive and existing local databases may not have reliable cascade behavior.
- Consequence: admins receive a clear second confirmation and deletion errors return the database message for diagnosis.

## 2026-11-26 — Keep destructive UI state local

- Decision: render assessment deletion confirmation only within assessment management.
- Reason: placing it in the shared Programs component caused an undefined state reference and crashed the app.
- Consequence: program browsing no longer depends on assessment action state.

## 2026-11-26 — Separate assessment review views

- Decision: use All for aggregate response comparison and Individual for readable trainee responses, with export choices on the review screen.
- Reason: admins need both a quick comparison and detailed inspection without mixing the two views.
- Consequence: local exports are generated client-side; Excel-compatible export remains a CSV-compatible file until a spreadsheet writer is added.

## 2026-11-26 — Trainer workspace is the primary navigation

- Decision: keep My programs, My sessions, Resources, and Assessments as the trainer workspace tabs; label the sidebar entry Workspace.
- Reason: the four workflow destinations should be visible together without showing a duplicate Sessions label.
- Consequence: Profile remains the only separate trainer sidebar destination.

## 2026-11-26 — Put trainer workflow in main navigation

- Decision: make My programs, My sessions, Resources, and Assessments the trainer’s main sidebar navigation entries.
- Reason: these are the trainer’s primary work areas and should not be nested inside a workspace page.
- Consequence: the trainer workspace no longer renders a duplicate in-content tab bar.

## 2026-11-26 — Route trainer work areas explicitly

- Decision: map trainer main navigation to `/trainer/my-programs`, `/trainer/my-sessions`, `/trainer/resources`, and `/trainer/assessments`.
- Reason: each trainer work area should have a stable browser destination and changing navigation must update the mounted workspace.
- Consequence: client-side navigation works without a server route change; direct reload/deep-link behavior is unverified.

## 2026-11-26 — Use role-prefixed client paths

- Decision: use role-prefixed paths for admin, trainer, and trainee navigation.
- Reason: each role’s primary destinations should have stable, understandable browser locations.
- Consequence: navigation updates the browser URL through the SPA history API; server fallback/deep reload behavior remains unverified.

## 2026-11-26 — Keep contextual menus outside clipped containers

- Decision: allow assessment list overflow and use a higher menu stacking order.
- Reason: the three-dot action menu must remain fully visible beyond the rounded list boundary.
- Consequence: the menu is no longer visually cut off by the list card.

## 2026-11-26 — Open assessment menus upward

- Decision: anchor the assessment action menu above its trigger.
- Reason: opening downward caused the menu to collide with the rounded list boundary.
- Consequence: menu actions remain visible within the available card area.

## 2026-11-29 — Gate paid training enrollment through wallet point payment

- Decision: paid programs store `program_type` (`free` or `paid`) and `price_points` on programs; applications carry `paid_at` and `paid_points`; payment deducts wallet points and writes a `program_payment` transaction.
- Reason: paid training should be paid in the trainee's own MyanSEED points, with the admin supplying the points via minting.
- Consequence: payment is required before a paid program shows as payable; admin minting and trainee point transfers remain the supply path for the wallet.

## 2026-11-26 — Elevate assessment action menus

- Decision: give the contextual menu and buttons an explicit stacking layer and visible colors.
- Reason: the menu shell was visible while its action content was hidden by surrounding layout rules.
- Consequence: the Edit and Delete actions should remain readable above the assessment list.

## 2026-11-26 — Use dedicated trainee assessment screens

- Decision: open a trainee assessment as a full-screen form instead of a modal.
- Reason: assessments are primary training tasks and need enough space for questions and clear completion flow.
- Consequence: the trainee returns to the assessment list through the form’s single back control.

## 2026-11-26 — Paginate and confirm assessment submission

- Decision: show three questions per trainee assessment page and require a final confirmation before saving.
- Reason: keep forms readable on small screens and prevent accidental final submission.
- Consequence: trainees can move between pages before choosing Completed; confirmed submissions remain final according to the existing API behavior.

## 2026-11-26 — Make assessment submission status persistent

- Decision: derive Submitted status from `assessment_submissions` and show it on trainee assessment cards.
- Reason: trainees need clear confirmation that a one-time form was completed and cannot be reopened.
- Consequence: the API returns a trainee-specific submitted flag while admin responses remain unaffected.

## 2026-11-26 — Use the nearest content back control

- Decision: hide the parent program back button while a trainee is inside Resources or Assessments.
- Reason: nested back controls caused duplicate navigation actions.
- Consequence: the dedicated content screen controls the return to the program menu; resources also expose an explicit Download action.

## 2026-11-26 — Anchor admin assessment actions beside the trigger

- Decision: position Edit/Delete beside the three-dot button instead of outside the assessment row.
- Reason: upward and downward overlays were being hidden by surrounding card geometry.
- Consequence: the action panel stays within the row’s visible stacking area.

## 2026-11-26 — Edit assessments through the form builder

- Decision: route assessment Edit to the same question-card editor used for form creation.
- Reason: changing only title and instructions did not allow admins to maintain the actual assessment components.
- Consequence: saved question prompts, input types, options, and required flags can be updated through the admin API.

## 2026-11-26 — Bind review insights to questions

- Decision: show response summaries per question and pair individual answers with their question text.
- Reason: aggregate raw values and JSON blobs were difficult to interpret in the assessment context.
- Consequence: admin review now depends on both submission and question data and remains readable without Google Forms styling.

## 2026-11-26 — Treat exercises as file assessments

- Decision: represent an Exercise file as an assessment and store the trainee upload as its one-time submission.
- Reason: exercises require trainee file input rather than admin-uploaded resource content.
- Consequence: exercise creation shares assessment publishing/open rules; admin download of submitted exercise files remains a next step.

## 2026-11-26 — Separate People role screens

- Decision: use separate trainee and trainer People destinations with role-specific rows.
- Reason: the two account types have different management actions and should not be mixed in one list.
- Consequence: trainees are sourced from application data; trainer accounts remain sourced from the admin trainer endpoint.

## 2026-11-26 — Remove combined People navigation

- Decision: expose Trainees and Trainers as separate admin main navigation entries.
- Reason: account lists must use their own identity data and should not be mixed with application records.
- Consequence: trainee and trainer screens have independent endpoints and role-specific actions.

## 2026-11-26 — Keep role filters usable

- Decision: use a two-column Search and group-filter layout that collapses on small screens.
- Reason: the previous flex sizing collapsed the search field into a small empty rectangle.
- Consequence: both account screens now expose the same usable filtering controls.

## 2026-11-26 — Use simple responsive People filters

- Decision: use a flex-based Search and group-filter row with a fixed filter width.
- Reason: grid sizing produced a collapsed search rectangle in the rendered UI.
- Consequence: the controls keep predictable widths on desktop and stack on mobile.

## 2026-11-26 — Provide account-level trainee QR cards

- Decision: add QR display/download to the admin Trainees screen without attaching a program.
- Reason: attendance identity belongs to the trainee account, while program-specific QR cards are handled in program applications.
- Consequence: the account QR uses the same trainee identity payload and public ID format.

## 2026-11-26 — Reuse trainee QR for sign-in

Superseded by the separate-credential decision below in slice 0.0.82.

- Decision: accept the existing trainee QR payload for trainee-only sign-in and issue the existing session cookie.
- Reason: previously issued profile, admin, and program QR cards must work with the new login screen.
- Consequence: possession of a copied QR grants account access until the account is disabled; QR rotation or a second factor would require a separate product decision.

## 2026-11-26 — Keep login focused on sign-in

- Decision: remove the product title and visible local admin credentials from the login and QR login screens, and center the authentication heading.
- Reason: the login card should present the action clearly without exposing development-only credentials in the public interface.
- Consequence: local administrators must use credentials supplied through the development setup or password-management process; the login screen does not display them.

## 2026-11-26 — Separate login credentials from attendance identity

- Decision: attendance identity never authenticates; personal login uses a random 256-bit token, issued only to the signed-in trainee and stored as a SHA-256 hash. Issuance replaces that account's previous token.
- Reason: users show attendance cards to admins, while login credentials must remain private, as requested.
- Consequences: existing attendance cards cannot sign in. Trainees initially use email/password to create and privately save a login QR. Hash-only storage requires explicit creation of a replacement after leaving the profile; existing authenticated sessions are not revoked by replacement. See [current behavior](current-state.md#slice-0082--separate-private-login-and-attendance-qr).

## 2026-11-26 — Decode QR camera frames without a native browser detector

- Decision: share a bundled `jsqr` camera implementation between sign-in and attendance, with explicit playback, bounded frame size, sequential scanning, cleanup, and retry controls.
- Reason: requiring `BarcodeDetector` prevented camera startup in browsers that could capture video but lacked that decoder; separate loops also had inconsistent cleanup and retry behavior.
- Consequences: the frontend bundle includes the decoder and decoding stays on the device. Browser camera permission and secure-context requirements still apply; office HTTPS configuration remains outside this fix. See [current behavior and verification](current-state.md#slice-0083--repair-qr-camera-scanning).

## 2026-11-27 — Use Prettier for source formatting

- Decision: use Prettier as a development-only formatter, with `npm run format` and `npm run format:check` covering application source, tests, scripts, and HTML.
- Reason: the prior compressed one-line JSX and CSS made routine review and maintenance difficult.
- Consequence: formatting runs during development only and does not add code to the production bundle. Formatting does not establish a runtime performance improvement; no benchmark was run.

## 2026-11-27 — Let assigned trainers read assessment content and submissions

- Decision: trainers may read published test titles, instructions, questions, choices, and submitted answers for programs assigned to them. Trainers may not manage assessments, access answer keys, score, or finalize results.
- Reason: trainers need to see assessment content and already submitted answers for their teaching programs, while form administration and scoring remain restricted.
- Consequence: assessment, question, and submission read endpoints verify trainer assignment; the trainer UI displays the content and answers read-only.

## 2026-12-01 — Require password confirmation and invoice before paid training access

- Decision: paid-program access uses an explicit Transfer screen, account-password confirmation, and Invoice screen. The paid application remains pending/locked until the payment transaction succeeds; the trainee then chooses Open training from the invoice.
- Reason: make the transfer state distinct from confirmed payment and provide a durable confirmation step before opening paid content.
- Consequence: `POST /api/applications/:id/pay` verifies the password in the same transaction that deducts points and returns an invoice number. Explore exposes the current points balance.

## 2026-12-01 — Keep paid payment UI in the wallet module

- Decision: reusable paid-program payment presentation and client payment helpers live under `src/wallet/`; Explore and My programs call the same component.
- Reason: transfer, password confirmation, and invoice behavior must stay consistent wherever a paid training is opened.
- Consequence: future wallet-backed payment entry points can reuse the component/API helper instead of duplicating the flow.

## 2026-12-01 — Paid applications are not rejectable and use no payment QR

- Decision: paid applications may be accepted but not rejected, and paid transfer confirmation does not use an admin QR.
- Reason: paid training follows the payment gate, and the payment screen should collect the transfer confirmation/password without presenting an admin QR artifact.
- Consequence: both the UI and API enforce the no-rejection rule; transfer continues directly to password confirmation and invoice.

## 2026-12-01 — Paid program management uses cost, QR, and removal

- Decision: paid cards show their point cost and paid application rows use only QR and Remove from program; the paid card keeps the normal Apply presentation.
- Reason: paid access is governed by the payment flow rather than accept/reject review actions.
- Consequence: removal is an explicit admin action through `DELETE /api/applications/:id`; payment remains Transfer → password → Invoice.

## 2026-12-01 — Removing a paid participant does not refund payment

- Decision: removing a paid participant removes access/application state but retains the payment with the admin; a later application is unpaid.
- Reason: the requested removal outcome keeps the completed payment in the admin account while resetting participation/payment status for a new application.
- Consequence: the delete application route removes application/enrollment rows only and returns `paymentRetained: true`.

## 2026-12-01 — Use transaction metadata for paid invoices

- Decision: invoice details use the wallet transaction's returned ID and creation timestamp, and the trainee can download a text invoice.
- Reason: the invoice must identify the exact transfer, including date and time, without inventing a separate payment record.
- Consequence: the payment insert returns `id` and `created_at`; the reusable wallet invoice renders and downloads those values.

## 2026-12-01 — Paid fees transfer to the active admin wallet

- Decision: paid training fees credit the first active admin account and record it as the transaction receiver.
- Reason: the payment must actually transfer points to the admin, not only deduct the trainee balance.
- Consequence: payment fails clearly if no active admin payment account exists; the debit, admin credit, application update, and transaction insert remain one transaction.

## 2026-12-01 — Paid reapplication creates a new application before payment

- Decision: Explore opens the application form when no current paid application exists; payment approves the resolved application and creates its offered enrollment in the transfer transaction.
- Reason: an admin removal deletes the old application, so payment needs a newly submitted application to charge and grant access.
- Consequence: a trainee can reapply from the paid card without a dead payment screen, and successful transfer unlocks training without admin review.

## 2026-12-01 — Show program metadata on the image and export invoices as JPG

- Decision: program status and price sit over the image corners, and the invoice downloads as a JPG card with transfer details.
- Reason: keep the card action area focused while making availability and cost visible at the image level; provide a shareable invoice image.
- Consequence: the reusable payment component renders the invoice details to a browser canvas before download.

## 2026-12-01 — Use one wallet invoice model for transfer confirmation and history

- Decision: wallet transfers use recent recipient suggestions, preset notes, and a shared JPG invoice shape containing transaction ID, date, time, receiver, amount, receiver ID, and note.
- Reason: confirmation, completion, and historical re-downloads must describe the same recorded transfer without rebuilding different metadata in each screen.
- Consequence: the transfer API returns `createdAt`, wallet history exposes the other party's public ID, and both the receipt and history invoke the same client invoice renderer.

## 2026-12-01 — Keep note selection with transfer confirmation

- Decision: note presets are selected alongside receiver/password confirmation, while invoice actions use plain `Download` labels.
- Reason: the note belongs to the payment being authorized and the file type does not need to compete with the primary action label.
- Consequence: the initial transfer form stays focused on recipient and amount, with the same invoice export behavior underneath.

## 2026-12-01 — Use Apple-style wallet hierarchy

- Decision: Wallet emphasizes balance, uses segmented section navigation, and presents transfer forms as rounded white cards on a soft neutral surface.
- Reason: the wallet is a high-frequency utility screen and needs stronger hierarchy with less visual noise than the shared administrative cards.
- Consequence: Wallet-specific styling overrides the shared controls without changing transfer, confirmation, history, or invoice behavior.

## 2026-12-01 — Combine wallet payment confirmation content

- Decision: recipient details and transfer authorization live in one confirmation card.
- Reason: the payment decision, note, password, and final action should read as one uninterrupted confirmation step.
- Consequence: the separate explanatory message panel is not rendered.

## 2026-12-01 — Keep invoice actions visually secondary and primary

- Decision: invoice download is a white secondary action, Done is the black primary action, and receipt metadata may wrap long IDs.
- Reason: downloading is optional after payment; completing the receipt flow is the primary next step, and transaction IDs must remain readable on narrow screens.
- Consequence: the invoice file uses the stable short name `wallet-invoice.jpg`.

## 2026-12-01 — Store profile township with controlled location choices

- Decision: profile location uses city and township selects, with township choices scoped to the selected city and persisted in `profiles.township`.
- Reason: structured location data is more consistent than free text and the paired controls fit the requested profile UI.
- Consequence: startup and database initialization apply the new column additively; existing profiles default to an empty township until edited.

## 2026-12-01 — Keep database initializer connection ownership local

- Decision: `scripts/init-db.mjs` uses its existing `client` for the township migration.
- Reason: the initializer does not define a pool; using the same connected client keeps migrations valid in both existing and newly created databases.
- Consequence: the previous `ReferenceError: pool is not defined` is removed.

## 2026-12-01 — Make admin work areas program-card entry points

- Decision: Applications, Sessions, Trainers, Resources, Assessments, Attendance, and Wallet & Payment are primary admin navigation entries; each opens a program-card list and then the corresponding program detail section.
- Reason: the admin workflow is organized around a selected program, so a separate Programs/Trainees layer and duplicated program tabs add navigation steps without adding context.
- Consequence: Home, Programs, and standalone Trainees are removed from admin primary navigation; Wallet and program Payment share one entry.

## 2026-12-01 — Return direct admin sections to their card list

- Decision: Back from a program opened through a primary admin section returns to that section's program-card list.
- Reason: the old section menu is no longer a primary navigation step.
- Consequence: direct Applications, Sessions, Trainers, Resources, Assessments, Attendance, and Payment views do not expose the removed intermediate menu when navigating backward.

## 2026-12-01 — Keep Payment as the admin wallet label

- Decision: the admin navigation label is `Payment`, with the seed mint balance and Mint action displayed above its program cards.
- Reason: the requested admin work area is payment-focused while minting remains an account-targeted operation.
- Consequence: the visible Mint action currently explains that a trainee account must be selected before points can be minted; the existing per-trainee mint operation remains the account-targeted implementation.

## 2026-12-01 — Mint from the seed balance through the ledger

- Decision: Payment's Mint action selects a trainee and amount, then calls the existing admin mint ledger endpoint and reloads the seed balance.
- Reason: minting must consume the temporary seed balance rather than create untracked client-side points.
- Consequence: the UI prevents empty/non-positive amounts, and the backend remains responsible for atomic treasury checks and ledger recording.

## 2026-12-01 — Group admin program work areas under Programs

- Decision: Applications, Sessions, Trainers, Resources, Assessments, Attendance, and Payment appear as Programs sub-navigation.
- Reason: these screens are all program-scoped and should share one clear navigation parent.
- Consequence: the existing direct card/detail behavior remains available while the sidebar hierarchy matches the program workflow.

## 2026-12-01 — Fund the seed treasury before trainee minting

- Decision: Payment Mint adds points to the admin seed treasury and records `treasury_funding`; trainee distribution remains a separate mint operation.
- Reason: the temporary seed balance represents the admin's external funding source and must not be confused with a trainee transfer.
- Consequence: the funding endpoint can later be replaced by a Web3/NowNodes integration, while the treasury balance remains ledger-backed; the UI can hide the balance amount when needed.

## 2026-12-01 — Make Programs sub-navigation collapsible

- Decision: the Programs sidebar parent toggles visibility of its program work-area sub-navigation and starts expanded.
- Reason: the seven program work areas need to remain available without permanently consuming sidebar space.
- Consequence: collapsing only hides the sub-navigation; the selected route and active state remain intact.

## 2026-12-01 — Put creation actions above program-scoped lists

- Decision: Applications exposes Create a program and Trainers exposes Add a trainer as cards above their program lists.
- Reason: creation is a primary admin action and should be visible before the program cards.
- Consequence: program creation reuses the existing editor; trainer creation uses the existing admin trainer API and form validation.

## 2026-12-01 — Use README as the operational architecture handoff

- Decision: the repository README documents current runtime behavior and setup while linking to context files for evidence, decisions, and planned scope.
- Reason: contributors need one practical entry point without collapsing verified implementation facts into planning documents.
- Consequence: the README explicitly labels browser, live database, office-network, and future Web3 checks that remain unverified.

## 2026-12-17 — Remove trainee wallet UI

- Decision: Wallet is not shown or rendered for trainee accounts; existing admin Payment and backend wallet routes remain unchanged.
- Reason: the requested product boundary removes trainee wallet access without removing administrative payment infrastructure.
- Consequence: a trainee cannot reach Wallet through the shell, including when the wallet feature flag is enabled; direct `/trainee/wallet` has no wallet component.

## 2026-12-17 — Use a three-position program stage lever

- Decision: the admin program editor presents Archived, Draft, and Published as one ordered control.
- Reason: the requested stage model is easier to scan and prevents status changes from appearing as separate program records.
- Consequence: program records are deduplicated by ID on refresh, and direct moves between these stages are accepted while operational ongoing/completed transitions remain supported.

## 2026-12-17 — Guard program creation against repeated submits

- Decision: disable the program save action immediately after submission until the request completes.
- Reason: production contained two identical program rows created 1.28 seconds apart, consistent with repeated form submission.
- Consequence: the UI reports `Saving…` and prevents a second create/update request.
