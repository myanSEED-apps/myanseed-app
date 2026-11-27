# Goals, tasks, and tools

Status: implementation work is planned. The task inventory below is not a completion claim. [Roadmap](roadmap.md) owns sequencing; [Progress tracker](../context/progress-tracker.md) owns completed work.

## Goals and tasks

| Goal | Planned tasks | Evidence required |
| --- | --- | --- |
| Shared office access | Choose backend; configure local database and file storage; document startup; establish a phone-accessible address | Office computer and phone can complete an authenticated request |
| Correct identity and access | Bootstrap admin; add trainee signup and trainer creation; implement password reset, sessions, deactivation, role checks | Direct API permission tests, including disabled accounts |
| Reliable admissions | Build program browsing and forms; enforce dates; preserve revisions; implement approval, reservation, acceptance, and cancellation | Transition tests and concurrent seat-allocation tests |
| Usable schedules | Add session editor and multiple trainers; detect conflicts; retain cancellations | Multiple-trainer and schedule-warning tests |
| Accurate attendance | Issue rotating session tokens; validate check-in; close attendance; record correction reasons | Expired-token, duplicate, enrollment, and closure tests on backend; phone scan check |
| Accessible materials | Upload and download files; validate type/size; authorize by assignment/enrollment | File and direct-download access tests |
| Assessment ownership | Build admin form editing, submission windows, immutable submissions, scoring, finalization | Role, ownership, scoring, closed-window, and result-visibility tests |
| Useful feedback | Add program/session forms and role-scoped reads | Eligibility and privacy tests |
| Recoverable records | Produce exports; create consistent database/file backup; document and test restore | Export inspection and isolated restore evidence |

## Tools and their status

| Tool / capability | Planned purpose | Status |
| --- | --- | --- |
| React, TypeScript, Vite | Frontend implementation and development build | Selected in planning; not installed |
| shadcn/ui | Interface components | Selected in planning; not installed |
| PostgreSQL | Local relational persistence | Selected in planning; installation and version unverified |
| Local backend service | Authentication, permissions, business operations, uploads, exports, backups | Required boundary; framework and runtime not selected |
| Local filesystem | Materials and backups | Selected approach; actual directories unverified |
| Database migration tool | Reproducible schema changes | Not selected |
| QR generation/validation tools | Rotating check-in links and token handling | Not selected |
| Unit/integration/browser test tools | Behavior and permission verification | Not selected |

See [Architecture](../context/architecture.md) for integration boundaries. No package versions, installation commands, or runnable scripts have been verified.

## Open decisions

These are unresolved requirements or implementation choices, not implemented behavior.

1. Backend framework, migration tool, authentication/session implementation, and first admin provisioning.
2. Office operating system, service startup/restart approach, local address, network configuration, and phone/browser access verification. Determine whether native phone-camera links suffice or in-app camera scanning is required; validate certificate/access needs for the chosen approach.
3. Email uniqueness for a person with separate role accounts, password reset delivery procedure, and whether reset passwords must be changed on next sign-in. No email delivery service is currently selected.
4. Whether reserved offers expire. Planning default: no automatic expiry; admin can revoke an unaccepted offer. User confirmed reservation, not an expiry policy.
5. QR refresh interval, token lifetime, old-token grace, and what happens if check-in is reopened. Rotation is required; location verification is not specified.
6. Assessment point weights, total-score calculation with rating questions, passing criteria if any, and any permitted correction/reopening procedure after results are finalized. Ratings are qualitative unless a scoring mapping is explicitly adopted.
7. Feedback question set, opening/closing rules, whether trainees can edit feedback, and whether all program trainers or only session trainers can read particular feedback. Access must stay within relevant assignments.
8. CSV is the proposed export format; confirm columns and whether other formats are necessary before export implementation.
9. Verify the office account's actual Desktop path and permissions; decide backup retention, archive format, and authorized restore procedure. A backup on the same disk does not cover disk failure.
10. Application-wide timezone, precise file-size units for the 30 MB limit, requiredness of program cover images and optional profile fields, and who may change/delete uploaded material.

## Definition of done

- Final code inspected and relevant behavior verified.
- Backend permissions tested where data access changes.
- Loading, empty, error, and disabled states covered for changed screens.
- Actual behavior and remaining limits recorded in [Current state](../context/current-state.md).
- Completed work recorded in [Progress tracker](../context/progress-tracker.md); lasting choices recorded in [Decision log](../context/decision-log.md).
- Only affected documentation updated; final handoff names the files and checks.
