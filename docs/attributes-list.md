# Attributes list

Status: proposed logical data dictionary, not an existing SQL schema or API contract. Attribute names, types, and enum labels below are implementation proposals. Business rules are authoritative in [User stories](user-stories.md); unresolved choices are in [Goals, tasks, and tools](goals-tasks-tools.md#open-decisions).

Use stable identifiers and creation/update timestamps for persisted entities. Store relationships by identifiers. Exact PostgreSQL types, indexes, constraints, API shapes, and migration tooling require implementation design.

| Entity | Proposed attributes | Relationships / purpose |
| --- | --- | --- |
| Account | `id`, `email`, `password_hash`, `role`, `is_active`, `created_at`, `updated_at` | Role: admin, trainer, or trainee; password hashes never exposed in responses |
| Auth session | `id`, `account_id`, `expires_at`, `revoked_at` | Supports sign-in lifecycle and deactivation/reset invalidation; token implementation unresolved |
| Profile | `account_id`, `full_name`, `phone`, `organization` | Email belongs to account; avoid duplicate live email fields |
| Program | `id`, `title`, `description`, `eligibility`, `learning_objectives`, `cover_file_id`, `publication_status`, `application_opens_at`, `application_closes_at`, `seat_limit` | Publication proposal: draft/published/archived; null seat limit means no configured limit |
| Application | `id`, `program_id`, `trainee_id`, `reason_for_joining`, `status`, `submitted_at`, `reviewed_by`, `reviewed_at`, `rejection_reason` | Status proposal: pending/rejected/withdrawn/approved; current profile resolved live |
| Application revision | `id`, `application_id`, `revision_number`, `profile_snapshot`, `reason_snapshot`, `submitted_at`, `decision`, `decision_reason`, `decided_at`, `decided_by` | Immutable submitted versions and review history |
| Enrollment / offer | `id`, `application_id`, `program_id`, `trainee_id`, `status`, `offered_at`, `accepted_at`, `ended_at`, `changed_by` | Status proposal: offered/enrolled/revoked/canceled; offered and enrolled consume capacity |
| Session | `id`, `program_id`, `title`, `starts_at`, `ends_at`, `location`, `description`, `status`, `cancellation_reason`, `check_in_status`, `check_in_opened_at`, `check_in_closed_at` | Status proposal: scheduled/canceled/completed; check-in lifecycle separate |
| Session trainer | `session_id`, `trainer_id` | Many trainers per session; supports program-level access derived from assignments |
| Check-in token | `id`, `session_id`, `token_hash`, `issued_at`, `expires_at`, `revoked_at` | Rotation and validation metadata; no raw token logging |
| Attendance | `id`, `session_id`, `trainee_id`, `status`, `checked_in_at`, `recorded_by`, `source` | Status: present/absent; no row before recording/closure represents unmarked; unique session/trainee |
| Attendance correction | `id`, `attendance_id`, `previous_status`, `new_status`, `reason`, `admin_id`, `changed_at` | Append-only correction record |
| Stored file | `id`, `original_name`, `storage_key`, `media_type`, `size_bytes`, `uploaded_by`, `uploaded_at` | Local storage metadata; internal path not exposed as a public download URL |
| Program material | `id`, `program_id`, `file_id`, `title`, `uploaded_by` | Materials belong to a program; cover-image files are separate from learning materials |
| Assessment | `id`, `program_id`, `session_id`, `kind`, `title`, `instructions`, `publication_status`, `submission_status`, `created_by`, `opened_at`, `closed_at` | Kind: test/evaluation; optional session ref must belong to program; admin-controlled states |
| Question | `id`, `assessment_id`, `position`, `prompt`, `question_type`, `is_required`, `max_points` | Types: single_choice/short_text/rating; numeric rating weights not established |
| Choice | `id`, `question_id`, `label`, `position`, `is_correct` | Single-choice options and admin answer key; correctness must be hidden from trainee APIs |
| Submission | `id`, `assessment_id`, `trainee_id`, `submitted_at`, `review_status`, `total_score`, `finalized_by`, `finalized_at` | Final trainee submission and admin review are separate events |
| Answer | `id`, `submission_id`, `question_id`, `choice_id`, `text_value`, `rating_value`, `awarded_points`, `reviewed_by` | Only value matching question type is populated; ratings Good/Neutral/Poor |
| Feedback | `id`, `program_id`, `session_id`, `trainee_id`, `responses`, `submitted_at` | Optional session reference determines session/program target; exact feedback questions unresolved |
| Backup run | `id`, `requested_by`, `started_at`, `finished_at`, `status`, `archive_path`, `error_summary` | Manual operation record; status proposal: running/succeeded/failed |

## Integrity requirements

- Enforce one admin account and one role per account through an explicit provisioning/authorization design.
- Keep current profile data separate from immutable application snapshots.
- Capacity decisions must be transactional; calculate occupancy from active offers/enrollments, not an independently editable count.
- Revalidate application dates and all state transitions on the server.
- Enforce uniqueness for attendance and trainer assignment pairs; prevent duplicate active application threads and duplicate submissions under the proposed single-submission rule.
- Keep program/session references consistent for assessments, feedback, assignments, and attendance.
- Submission answer values must match the question type; clients cannot set marks, finalization, or another trainee's identity.
- Keep published question definitions stable for submitted answers through versioning or edit restrictions; exact mechanism remains a technical choice.
- Finalized score exposure must follow US-16; hidden fields cannot be protected merely by omitting them from the screen.
- File access, backup operations, and export access require authorization outside the database field definitions.

## Missing policy details

Required/optional profile fields, text lengths, timezone, upload byte interpretation, score weights, feedback schema, and retention rules are not verified implementation facts. Resolve the relevant open decisions before finalizing schema constraints.
