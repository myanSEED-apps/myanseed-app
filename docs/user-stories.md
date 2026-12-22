# User stories and acceptance criteria

Status: agreed requirements, not implemented or tested. This is the primary home for business rules. Fields are described in [Attributes list](attributes-list.md); screens and route proposals are in [Screens list](screens-list.md) and [Navigation list](navigation-list.md).

## Accounts

### US-01 — Browse and register

As a visitor, I can browse published programs without signing in and create a trainee account using email and password when I want to apply. Signup does not grant admin or trainer access. Profile approval is not a separate step.

### US-02 — Manage accounts

As the single admin, I can create trainer accounts, reset forgotten passwords, and deactivate accounts while preserving their records. An admin-initiated trainer or trainee reset sets the temporary password to `myanseed1234!` and invalidates existing sessions. A person may be both trainer and trainee using separate accounts, never one combined-role account. Deactivated accounts cannot continue protected actions through an existing session. First-admin setup remains an open technical decision. Trainer and trainee password-reset requests remain visible as pending until resolved; the requester sees a red outlined pending state and admins see the unresolved request count in Settings navigation.

### US-03 — Reuse profile details

As a trainee, I can maintain my name, email, phone, and organization. Applications display updated profile details. Submissions also preserve historical snapshots for review; this is the documented interpretation that reconciles updated details with application history. A reason for joining belongs to each application.

## Programs and admissions

### US-04 — Publish programs

As admin, I can maintain program title, description, eligibility, learning objectives, cover image, application dates, and an optional seat limit. Only published programs are publicly visible. Program fields' exact requiredness is not yet finalized.

### US-05 — Apply and withdraw

As a signed-in trainee, I can submit a program application during its application window, reusing my profile and entering my reason for joining. From Explore, I can withdraw my own pending application; approved, rejected, and already withdrawn applications cannot use this action. Proposal: keep one application thread per trainee/program and append submission revisions, rather than creating duplicate active applications.

The Explore Apply flow displays the program's published registration questions. If a published program has no custom registration form, the system supplies a default form asking Gender, Organization, optional Position, Expertise, Age, Full name, Viber phone, Email, Telegram username, and Interested in .... Gender is a single-choice question with separate Male and Female options. Admins can add and remove choice options individually.

My programs lists approved or accepted programs and excludes pending, rejected, and withdrawn applications.

### US-06 — Review and resubmit

As admin, I can approve or reject an application. Rejection requires a reason. As a rejected trainee, I can edit and resubmit; admin can inspect prior submissions and rejection reasons. New submissions remain subject to application dates. Any exception for resubmission after the closing date needs an explicit decision.

In Reports, admin can review program application totals and a professional demographic dashboard: gender distribution and response counts for organization, position, expertise, age, interests, and other registration questions. Organization counts can use profile organization when the registration answer is unavailable. Registration charts use each applicant's latest submission and omit withdrawn applications. Admin can download the complete application dataset as CSV or Excel, with standard applicant fields and a column for every registration question in the submitted form versions, populated from each applicant's latest submission. The Applications screen focuses on reviewing submissions without dashboard charts.

Each session supports two check-in methods: QR check-in and coordinator manual check-in. The coordinator can print a roster populated with accepted/enrolled trainees and a blank signature column. Its corner QR opens an admin-only manual check-in page for that session. The coordinator confirms that a trainee signed the paper sheet before marking them present. The sheet is session-scoped and uses the session title and scheduled date.

### US-07 — Reserve and accept a place

Admin approval reserves a seat and offers a place. The trainee must confirm acceptance to become enrolled. Capacity counts both unaccepted reserved offers and confirmed enrollments; approval is blocked when the optional limit is reached. Concurrent approvals must not exceed capacity. Acceptance converts an existing reservation, rather than consuming a second seat.

Planning default: offers have no automatic expiry and admin can revoke an unaccepted offer. This default is not a user-confirmed expiry rule.

### US-08 — Cancel enrollment

As an enrolled trainee, I must ask admin to cancel my enrollment. Admin records cancellation and releases the place while preserving history. A dedicated in-app cancellation-request feature is not confirmed; the initial request may be made directly to the coordinator.

## Sessions and attendance

### US-09 — Coordinate sessions

As admin, I can create and edit multiple dated sessions within a program, each with a title, start/end time, location, description, and multiple trainers assigned from the program’s trainer list. Trainer schedule overlaps produce warnings rather than hard blocks. Canceled sessions remain visible with a cancellation label and reason.

### US-10 — Check in

As admin, I can open check-in and display a periodically refreshing session QR. As an enrolled trainee, I can scan a valid QR and record my own attendance while check-in is open. Backend checks must reject invalid/expired tokens, unauthorized trainees, and closed-session submissions. Repeated scans must not create duplicate attendance.

QR rotation reduces stale-code reuse but is not proof of physical presence. Refresh/lifetime values are undecided.

### US-11 — Close and correct attendance

Closing check-in automatically marks enrolled trainees without attendance as absent. Admin alone can manually record or correct attendance, and must give a reason. There is no late status and no check-out feature in the current scope. Preserve actor, time, and previous/new status for corrections. Reopening behavior remains undecided.

### US-12 — See assigned work

As trainer, I can view my assigned sessions and relevant rosters and attendance. A trainer can edit only sessions assigned to that trainer; creating a session assigns it to its creator. I cannot generate admin actions, correct attendance, approve applications, or manage assessments. As trainee, I see my own program schedule and attendance, not other trainees' private records.

## Materials

### US-13 — Supply and access materials

As trainer, I can upload files for programs in which I have a teaching assignment. Materials belong to the whole program, not individual sessions. Enrolled trainees can access them immediately after upload. Supported formats are PPT/PPTX, PDF, and Word DOC/DOCX; maximum file size is 30 MB. Pending applicants and unaccepted offer holders do not gain enrolled-only access.

Files must be served through authorized access; a guessed file URL must not bypass enrollment or assignment checks. Update/delete permissions remain undecided.

## Assessments and feedback

### US-14 — Administer forms

Only admin can create, edit, publish, open, close, score, and finalize tests/evaluations. Each form belongs to either a program or a session. Admin manually opens and closes submissions. Questions support single-choice, short text, and the categorical ratings Good, Neutral, Poor. Admin sets the correct answer and marks for scorable questions. Single-choice answers are scored automatically; admin manually checks and marks short-text answers. An Exercise is a separate file-upload form: trainees choose and submit a file, and admins plus trainers assigned to that program can download and review it. Trainers can view published assessment content and submissions, but cannot manage forms, access answer keys, score, or finalize results.

### US-15 — Submit answers

As an eligible enrolled trainee, I can answer an open assigned form. Submission makes my answers final; I cannot edit them afterward. Submission to a closed form or on behalf of another trainee must be rejected. Proposal: one final submission per trainee/form; retakes are outside the confirmed scope.

### US-16 — Score and publish results

Single-choice questions use admin-defined correct answers for automatic scoring; admin manually scores short text and reviews responses before releasing each trainee's results. Trainees can open View results to compare their own answers with the correct answers and see question marks and total marks. Their program Overview shows the sum of their released marks. They cannot see other trainees' scores. Qualitative ratings do not contribute marks.

### US-17 — Give and read feedback

Feedback is named and can target a session or an entire program. Session feedback requires recorded attendance for that session. Program feedback requires enrollment but does not require attendance. Admin and the relevant assigned trainer(s) can read feedback. Feedback is not public and is not visible to unrelated trainers or other trainees. Exact read scope for multiple trainers and feedback submission windows remain open.

## Records and operations

### US-20 — Review program-wide assessment results

As admin, I can select a program and review all program trainees, their submitted and graded assessment counts and marks, plus overall submission and average-score summaries. Trainees without submissions remain visible.

### US-18 — Export records

As admin, I can export applicant lists, enrollments, attendance, assessment results, and feedback. Exports must obey admin access controls and reflect the chosen program/session scope. CSV is the proposed format, not yet expressly confirmed.

### US-19 — Back up records

As admin, I can manually trigger a backup of PostgreSQL and uploaded files into a dedicated directory on the office computer's Desktop. A backup must report success only after database and files are captured consistently; failures must be visible. Retention and restore procedures remain open. A same-disk backup does not protect against disk failure.

## Shared acceptance

All stories are subject to backend authorization, understandable error states, and the [UI requirements](../context/ui-context.md). No story is completed until implementation and relevant tests provide evidence in [Current state](../context/current-state.md).
