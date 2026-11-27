# Roadmap

Status: planned; no phase is implemented. This is a dependency order, not a dated delivery commitment. Actual completion is recorded only in [Progress tracker](../context/progress-tracker.md).

| Phase | Deliverable | Exit criteria | Depends on |
| --- | --- | --- | --- |
| 0. Resolve setup choices | Confirm backend tooling, local service startup, phone access, first admin setup, and storage paths | Setup decisions recorded; actual office environment checked | Approved requirements |
| 1. Foundation and accounts | App shell, database migrations, authentication, role restrictions, profiles, admin account management | Role isolation, password reset, and deactivation verified | Phase 0 |
| 2. Programs and admissions | Public program browsing, application dates, application history, approval, seat reservation, acceptance | Complete application-to-enrollment flow; concurrent capacity enforcement verified | Phase 1 |
| 3. Sessions and attendance | Sessions, multiple trainer assignments, conflict warnings, rotating QR, attendance corrections | Check-in verified on a phone over office Wi-Fi; attendance closure and duplicates tested | Phase 2 |
| 4. Materials | Program file uploads and authorized downloads | Permitted file types, size limit, and access restrictions verified | Phase 2 |
| 5. Assessments and feedback | Admin forms, submissions, scoring, finalization, and feedback | Admin/trainee separation and attendance-dependent feedback verified | Phases 2–3 |
| 6. Exports and backups | Exportable records and manual database/file backups | Exports reviewed; backup restored in an isolated environment | Phases 3–5 |
| 7. Office pilot | Complete training cycle, phone layouts, error recovery, operator instructions | User stories demonstrated with test accounts; known limits documented | Phases 1–6 |

## Pilot acceptance

Use one program with several sessions and multiple trainer assignments. Exercise approval, resubmission, acceptance, attendance, material access, assessments, feedback, exports, and a backup. Include negative permission checks and an application that cannot be approved because capacity is full.

No real trainee records are needed for development fixtures. Production readiness must not be claimed from a clickable demo or mocked data.

## Before implementation

Resolve the open items in [Goals, tasks, and tools](goals-tasks-tools.md#open-decisions). Map tasks to the story IDs in [User stories](user-stories.md), and update affected context files with actual verification at the end of each implementation task.
