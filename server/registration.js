export const registrationSchema = `
create table if not exists registration_forms (id uuid primary key default gen_random_uuid(), program_id uuid not null unique references programs(id) on delete cascade, title text not null default 'Registration', description text not null default '', created_by uuid not null references accounts(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists registration_form_versions (id uuid primary key default gen_random_uuid(), form_id uuid not null references registration_forms(id) on delete cascade, version_number integer not null, status text not null default 'draft' check (status in ('draft','published','closed')), created_by uuid not null references accounts(id), published_at timestamptz, closed_at timestamptz, created_at timestamptz not null default now(), unique (form_id, version_number));
create unique index if not exists registration_one_published_version on registration_form_versions(form_id) where status = 'published';
create table if not exists registration_questions (id uuid primary key default gen_random_uuid(), version_id uuid not null references registration_form_versions(id) on delete cascade, position integer not null, field_type text not null check (field_type in ('short_text','long_text','number','single_choice','multiple_choice','dropdown','date')), prompt text not null, is_required boolean not null default false, created_at timestamptz not null default now(), unique (version_id, position));
create table if not exists registration_question_options (id uuid primary key default gen_random_uuid(), question_id uuid not null references registration_questions(id) on delete cascade, position integer not null, label text not null, value text not null, unique (question_id, position));
alter table applications add column if not exists registration_version_id uuid references registration_form_versions(id);
create table if not exists application_registration_submissions (id uuid primary key default gen_random_uuid(), application_id uuid not null references applications(id) on delete cascade, registration_version_id uuid not null references registration_form_versions(id), revision_number integer not null, submitted_at timestamptz not null default now(), unique (application_id, revision_number));
alter table applications add column if not exists registration_submission_id uuid references application_registration_submissions(id);
create table if not exists application_registration_answers (id uuid primary key default gen_random_uuid(), application_id uuid not null references applications(id) on delete cascade, submission_id uuid not null references application_registration_submissions(id) on delete cascade, question_id uuid not null references registration_questions(id), prompt_snapshot text not null, field_type text not null, answer jsonb not null, submitted_at timestamptz not null default now(), unique (submission_id, question_id));
create index if not exists registration_answers_application_idx on application_registration_answers(application_id);
`;

export const registrationFieldTypes = [
  "short_text",
  "long_text",
  "number",
  "single_choice",
  "multiple_choice",
  "dropdown",
  "date",
];
