export const learningSchema = `
alter table assessments add column if not exists purpose text not null default 'legacy';
alter table assessments add column if not exists results_published boolean not null default false;
alter table assessments add column if not exists source_assessment_id uuid references assessments(id);
alter table assessments drop constraint if exists assessments_purpose_check;
alter table assessments add constraint assessments_purpose_check check (purpose in ('legacy','pre_test','post_test','final_evaluation'));
alter table assessments drop constraint if exists assessments_kind_check;
alter table assessments add constraint assessments_kind_check check (kind in ('test','evaluation','feedback','exercise'));
update assessments set results_published = is_published where results_published = false and is_published = true;
create table if not exists program_completion_criteria (
  program_id uuid primary key references programs(id) on delete cascade,
  minimum_attendance_percent numeric not null default 0 check (minimum_attendance_percent between 0 and 100),
  require_pre_test boolean not null default false,
  require_post_test boolean not null default false,
  minimum_assessment_percent numeric check (minimum_assessment_percent is null or minimum_assessment_percent between 0 and 100),
  require_evaluation boolean not null default false,
  excused_counts_as_present boolean not null default true,
  updated_by uuid references accounts(id),
  updated_at timestamptz not null default now()
);
create table if not exists participant_completion (
  program_id uuid not null references programs(id) on delete cascade,
  trainee_id uuid not null references accounts(id) on delete cascade,
  state text not null default 'in_progress' check (state in ('in_progress','eligible','completed','incomplete')),
  completed_at timestamptz,
  confirmed_by uuid references accounts(id),
  override_reason text,
  incomplete_reason text,
  criteria_snapshot jsonb,
  published boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (program_id, trainee_id)
);
create index if not exists participant_completion_program_idx on participant_completion(program_id, state);
`;

export async function assessmentAssignment(db, { assessmentId, user }) {
  if (user.role === "admin") return true;
  if (user.role !== "trainer") return false;
  const { rows } = await db.query(
    `select 1 from assessments a join program_trainers pt on pt.program_id = a.program_id where a.id = $1 and pt.trainer_id = $2`,
    [assessmentId, user.id],
  );
  return Boolean(rows[0]);
}

export function csvValue(value) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

export function csv(rows) {
  return rows.map((row) => row.map(csvValue).join(",")).join("\n") + "\n";
}
