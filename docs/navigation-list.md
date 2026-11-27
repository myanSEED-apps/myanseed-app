# Navigation list

Status: proposed frontend routes; not implemented public interfaces. Screen IDs refer to [Screens list](screens-list.md). Backend permissions are required independently of route guards.

## Public and shared

| Route | Screen | Access |
| --- | --- | --- |
| `/programs` | P01 | Public; proposed landing destination for `/` |
| `/programs/:programId` | P02 | Public published program only |
| `/login` | P03 | Public |
| `/register` | P04 | Public trainee signup |
| `/profile` | S01 | Signed-in active account |
| `/check-in/:token` | T05 | Validated trainee flow; sign in first if needed |

## Admin navigation

Primary items: Home, People, Programs, Sessions, Assessments, Feedback, Records.

| Route | Screen |
| --- | --- |
| `/admin` | A01 |
| `/admin/people` | A02 |
| `/admin/programs` | A03 |
| `/admin/programs/:programId` | A03 with program details |
| `/admin/programs/:programId/applications` | A04 |
| `/admin/sessions` | A05 |
| `/admin/sessions/:sessionId/attendance` | A06 |
| `/admin/assessments` | A07 |
| `/admin/assessments/:assessmentId/review` | A08 |
| `/admin/feedback` | A09 |
| `/admin/records` | A10 |

## Trainer navigation

Primary items: Schedule, Programs, Feedback.

| Route | Screen |
| --- | --- |
| `/trainer` | R01 |
| `/trainer/programs` | Assigned-program list leading to R02 |
| `/trainer/programs/:programId` | R02, including program materials |
| `/trainer/feedback` | R03 |

## Trainee navigation

Primary items: Browse, My training, Schedule, Assessments. Feedback and materials are accessed from the relevant program/session.

| Route | Screen |
| --- | --- |
| `/trainee` | T01 |
| `/trainee/programs/:programId/application` | T02 |
| `/trainee/programs/:programId` | T03 |
| `/trainee/schedule` | T04 |
| `/trainee/programs/:programId/materials` | T06 |
| `/trainee/assessments` | T07 |
| `/trainee/assessments/:assessmentId` | T08 |
| `/trainee/programs/:programId/feedback` | T09, program target |
| `/trainee/sessions/:sessionId/feedback` | T09, session target |

## Navigation behavior

- Signed-in entry goes to the account role's home. Separate role accounts require signing out and signing in again; no combined-role switcher is planned.
- Keep Profile and Sign out in a shared account menu.
- Public program details lead to signup/sign-in and then the intended application.
- A QR link leads to check-in, preserving its destination through sign-in, then validating the token again. Authentication must not extend token validity.
- Use a compact menu on phones and a simple sidebar or header on larger screens, following [UI context](../context/ui-context.md).
- Unknown, unauthorized, disabled-account, and expired-link states must not reveal protected records.
