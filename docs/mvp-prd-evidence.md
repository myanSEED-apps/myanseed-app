# MVP PRD evidence and verification

Reviewed 2026-12-17 against the current working tree, including pre-existing uncommitted Cycle 01 changes. App version: `0.1.0-alpha.5`; source UI label: `Slice 0.0.152`. This documentation task leaves both unchanged.

The [HTML PRD](../MVP-PRD-Template.html) owns the concise product/module requirements. This file owns audit evidence and limitations. [Reading guide](mvp-prd.md).

## Template provenance

Source: `/home/moriarty/Documents/Iteration2/Iteration 2/Excalidraw/product-development-skills/MVP-PRD-Template.html`.

The repository-root file was byte-identical to this blank before editing. Only the root copy is filled. Blank SHA-256: `45e414539dbfe36ac5ad469c827269efe0b8246850c0ee64b4f88e96fd13fd21`.

The template's editable state, goal/task diagrams, role swimlanes, manuals, add/remove controls, Save HTML and Print/PDF are retained. An evidence appendix adds project citations and critical gaps. No external scripts or fonts are required.

## Source index

Line references describe this snapshot and may move with future implementation. Follow the linked file and named route/component if they do.

| ID | File | Lines / section | Supports |
| --- | --- | --- | --- |
| E01 | [src/main.jsx](../src/main.jsx) | 110–400; 2359–3304; 6012–6476 | Role menus, registration/review, completion UI and staff/offline workspaces. |
| E02 | [server.js](../server.js) | 37–226; 364–702; 1059–1283 | Cookie auth, active-account checks, account management, assignments, lifecycle and public program reads. |
| E03 | [db/schema.sql](../db/schema.sql) | 1–48 | Fresh schema: users, assignments, applications, enrollments, sessions, forms, results and event history. |
| E04 | [server/qr-login.js](../server/qr-login.js) | 1–end | Hashed private credentials, rotation by replacement and trainee-only QR login. |
| E05 | [server.js](../server.js) | 2318–3218; 3426–3487 | Versioned forms, validated answers, assisted API, decisions, enrollment and cancellation. |
| E06 | [server.js](../server.js) | 702–965; 1345–1470; 1974–2265 | Assigned delivery operations, QR check-in, close/submit, correction and attendance export. |
| E07 | [server.js](../server.js) | 1470–1538; 3233–3356 | 100 MiB file allowance, optional session binding, upload/download authorization branches. |
| E08 | [server.js](../server.js) | 1284–1344; 1539–1960; 3652–4151 | Assessment gates, grading, completion query, publication and report APIs. |
| E09 | [src/offline-attendance.js](../src/offline-attendance.js) | 1–end | IndexedDB rosters/events, device identity and pending/failed/synced states. |
| E10 | [server/features.js](../server/features.js) | 1–end | Server-owned wallet/payment/points flags are false; disabled routes return 404. |
| E11 | [package.json](../package.json) | 1–end | App version, scripts, React/Vite/Express/pg/QR dependencies and test tools. |
| E12 | [render.yaml](../render.yaml) | 1–end | Node service, managed PostgreSQL and uploads disk declaration; not deployment evidence. |
| E13 | [test/first-version.test.js](../test/first-version.test.js) | 1–103 | Most core-workflow checks assert file existence or source strings, not runtime transactions. |
| E14 | [docs/user-stories.md](../docs/user-stories.md) | US-01–US-20 | Requirements remain planning evidence; do not treat old status headers as code inventories. |
| E15 | [docs/cycle-01/pilot-checklist.md](../docs/cycle-01/pilot-checklist.md) | entire file | Planned acceptance workflow; no completed live execution established here. |
| E16 | [server/attendance.js](../server/attendance.js) | 1–end | Assignment lookup, enrolled-only records, duplicate present handling, event/revision metadata. |
| E17 | [server/learning.js](../server/learning.js) | 1–end | Completion schema, assignment helper and migration backfill of result publication. |
| E18 | [public/sw.js](../public/sw.js) | 1–end | Shell caching excludes /api/ and /uploads/; no background attendance sync. |
| E19 | [scripts/init-db.mjs](../scripts/init-db.mjs) | 1–end | Fresh/upgrade schema paths, bootstrap and imported migrations; execution unverified. |
| E20 | [.env.example](../.env.example) | 1–end | Database URL, port, pool, uploads, admin bootstrap and cookie settings; no secret values copied. |
| E21 | [test/qr-login.test.js](../test/qr-login.test.js) | 1–141 | Mocked database verifies credential/namespace/role/rotation/inactive-account behavior. |
| E22 | [ui-tests/qr-camera.test.jsx](../ui-tests/qr-camera.test.jsx) | entire file | 15 UI tests with simulated browser/media/network boundaries; not physical-device tests. |
| E23 | [src/QrLogin.jsx](../src/QrLogin.jsx) | entire file | Private QR image sign-in and optional secure-context camera. Attendance uses AttendanceScanner.jsx. |
| E24 | [context/current-state.md](../context/current-state.md) | opening Cycle 01 entries | Historical verification claims; this PRD independently limits claims to current evidence. |
| E25 | [server/registration.js](../server/registration.js) | 1–end | Forms, immutable version-linked answer snapshots and submission revisions. |
| E26 | [docs/vision.md](../docs/vision.md) | Purpose; People and value; Boundaries | Confirmed training scope and qualitative success definition. |
| E27 | [server.js](../server.js) | 3488–3651; 833–901 | Device assignment, per-event acknowledgements, conflicts and closure timestamp guard. |

## Evidence precedence and note conflicts

Inspected code/configuration is evidence of implementation; tests establish only what their assertions exercise. Planning documents establish intent. Historical notes and checked checklist boxes are not fresh runtime evidence.

- [Project overview](../context/project-overview.md), older [architecture](../context/architecture.md) paragraphs, [roadmap](roadmap.md), and [goals/tasks/tools](goals-tasks-tools.md) still contain “not implemented” statements. Current React/Express/PostgreSQL source supersedes those statements for this snapshot; these historical documents are preserved.
- [US-07](user-stories.md#us-07--reserve-and-accept-a-place) requires trainee acceptance. Current UI/API uses coordinator Enroll. Approval and enrollment use different capacity counts; no concurrent transaction tests establish safe seat allocation.
- [US-11](user-stories.md#us-11--close-and-correct-attendance) requires a correction reason. The admin correction endpoint passes an optional note to `recordAttendance`; no reason validation is present there.
- [US-13](user-stories.md#us-13--supply-and-access-materials) specifies 30 MB and enrolled-only access. Current API accepts up to 104857600 bytes, more extensions, optional session association, and offered trainees.
- [US-12](user-stories.md#us-12--see-assigned-work) and [US-14](user-stories.md#us-14--administer-forms) restrict trainer assessment management. Current assigned-trainer APIs create drafts, edit questions and grade. This is observed code, not a newly approved policy.
- Generic feedback-kind assessments write assessment submissions. The separate `feedback` table has admin read support; an attendance-gated feedback submission workflow is not established by inspected routes.
- [Cycle 01 acceptance](cycle-01/acceptance-criteria.md) contains both a deferred-offline checkbox and newer Part 05 implementation claims. The PRD labels queue/sync source as present but recovery/restart as unverified, with identified gaps below.
- Actual top-level menus come from `nav` and `adminProgramNav`, not the broader desired menu list in [role permissions](cycle-01/role-permissions.md). Staff account/assignment APIs do not prove an exposed management screen. Browser history paths do not prove deep-link reload support.

## Critical implementation gaps observed during documentation

These findings are source observations, not changes made by this task. Live exploit/failure reproduction was not performed.

### G1 · Access boundaries

**Code gap.** Material list/download only branch for trainee enrollment; trainer and staff reads have no assignment restriction. Legacy trainer applications endpoint reads all applications. Require scoped negative API tests before pilot. [E07; server.js:3373–3389]

### G2 · Offline recovery

**Code gap / runtime unverified.** App initializes account=null and depends on /api/auth/me before showing workspaces. Persisted queues do not establish offline reload access. Sync records last_sync_at even with failed acknowledgements; close checks time, not server knowledge of an empty client queue. [E01, E27]

### G3 · Completion accuracy

**Static defect; live failure unverified.** completionRows assessment_totals selects trainee_id alongside aggregates without GROUP BY. Average-score join can include other programs; completion/publish uses RETURNING count(*) OVER (). Validate SQL and program isolation before claiming completed workflows. [E08]

### G4 · Result release and scoring

**Code risk; live impact unverified.** learningSchema sets results_published=is_published for false values on each migration/startup use, potentially releasing intentionally withheld results. Mixed-choice/text auto submission can mark graded_at before manual grading. Test restart, mixed forms and private-result gates. [E08, E17, E19]

### G5 · Admissions and policy drift

**Code/requirement mismatch.** US-07 requires trainee acceptance; coordinator now Enrolls. Enroll API accepts any application status and counts enrolled seats only; approval counts offers too. Concurrent capacity enforcement not tested. Decide intended admission policy before changing implementation. [E05, E14]

### G6 · Remaining scope

**Planned / unverified.** Public browse UI; complete staff assignment/account UI; attendance-gated session feedback; correction reasons; backup/restore. Material size/access and trainer assessment powers differ from original stories. Preserve notes as historical intent, not completed acceptance. [E01, E07, E14]

Additional validation within these gaps: the completion average's left join does not exclude submissions outside the selected program; multiple pre/post records can duplicate comparison rows. `completion/publish` uses a window expression in `RETURNING`; PostgreSQL execution needs explicit verification. File extension checks do not establish malware/content validation. Browser roster persistence contains personal data; logout cleanup and retention behavior need verification. A generic successful build cannot establish any of these properties.

## Verification performed

- `npm test` — passed, 2 test-file subtests. `test/first-version.test.js` mainly checks artifacts/source text. `test/qr-login.test.js` uses an in-memory database stub.
- `npm run test:camera` — passed, 15 tests in one file. Real QR decoding is exercised with simulated media/network boundaries; physical phones are not tested.
- `npm run build` — passed; Vite warns about a JavaScript chunk over 500 kB. No performance target measured.
- Documentation checks — pending final rendered HTML/state/link/export and preservation checks; results will be recorded before handoff.

Not performed: live PostgreSQL initialization/upgrade, complete HTTP role journeys, concurrent admissions, device/airplane-mode/restart tests, cloud deployment, printer output, backup or isolated restore. These require a separate operational validation pass; none is needed to change the documentation. No database was mutated or deployment attempted.

## Decisions needed before later work

No answer blocks this documentation snapshot. Product-policy reconciliation (trainee acceptance versus coordinator enrollment; trainer grading powers; offered-resource access), pilot hosting/device choice, completion thresholds, and backup owner/retention require explicit decisions before implementation or release. Existing notes remain the record of intent until revised with the owner.
