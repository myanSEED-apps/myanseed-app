import crypto from "node:crypto";

export const attendanceSchema = `
do $$ begin alter type session_status add value if not exists 'confirmed'; exception when duplicate_object then null; end $$;
do $$ begin alter type attendance_status add value if not exists 'excused'; exception when duplicate_object then null; end $$;
alter table attendance add column if not exists event_id uuid;
update attendance set event_id = gen_random_uuid() where event_id is null;
alter table attendance alter column event_id set default gen_random_uuid();
alter table attendance alter column event_id set not null;
create unique index if not exists attendance_event_id_key on attendance(event_id);
alter table attendance add column if not exists recorded_at timestamptz not null default now();
alter table attendance add column if not exists excuse_reason text;
alter table attendance add column if not exists corrected_by uuid references accounts(id);
alter table attendance add column if not exists corrected_at timestamptz;
alter table attendance add column if not exists revision bigint not null default 1;
alter table attendance drop constraint if exists attendance_source_check;
alter table attendance add constraint attendance_source_check check (source in ('qr','manual','staff_qr','staff_manual','close_check_in','excused'));
alter table sessions add column if not exists attendance_submitted_at timestamptz;
alter table sessions add column if not exists attendance_submitted_by uuid references accounts(id);
create table if not exists attendance_events (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null unique,
  session_id uuid not null references sessions(id) on delete cascade,
  trainee_id uuid not null references accounts(id),
  previous_status attendance_status,
  new_status attendance_status not null,
  source text not null,
  note text,
  recorded_by uuid not null references accounts(id),
  recorded_at timestamptz not null default now(),
  device_id text,
  client_recorded_at timestamptz,
  base_revision bigint
);
create index if not exists attendance_events_session_idx on attendance_events(session_id, recorded_at);
alter table attendance_events add column if not exists device_id text;
alter table attendance_events add column if not exists client_recorded_at timestamptz;
alter table attendance_events add column if not exists base_revision bigint;
create table if not exists offline_session_devices (
  session_id uuid primary key references sessions(id) on delete cascade,
  device_id text not null,
  staff_id uuid not null references accounts(id),
  assigned_at timestamptz not null default now(),
  last_sync_at timestamptz,
  roster_revision bigint not null default 1
);
`;

export const attendanceEventId = (value) => {
  if (typeof value === "string" && /^[0-9a-f-]{36}$/i.test(value)) return value;
  return crypto.randomUUID();
};

export async function sessionAccess(db, { sessionId, user }) {
  if (user.role === "admin") return true;
  const { rows } = await db.query(
    `select 1 from sessions s where s.id = $1 and (
      exists (select 1 from session_trainers st where st.session_id = s.id and st.trainer_id = $2)
      or exists (select 1 from session_staff ss where ss.session_id = s.id and ss.staff_id = $2)
      or ($3 = 'staff' and exists (select 1 from program_staff ps where ps.program_id = s.program_id and ps.staff_id = $2) and not exists (select 1 from session_staff scoped where scoped.session_id = s.id))
    )`,
    [sessionId, user.id, user.role],
  );
  return Boolean(rows[0]);
}

export async function recordAttendance(
  db,
  {
    sessionId,
    traineeId,
    status,
    source,
    recordedBy,
    note = null,
    eventId = attendanceEventId(),
    deviceId = null,
    clientRecordedAt = null,
    baseRevision = null,
  },
) {
  if (!["present", "excused", "absent"].includes(status))
    throw new Error("Invalid attendance status");
  const session = await db.query(
    `select id, program_id, status, check_in_is_open from sessions where id = $1 for update`,
    [sessionId],
  );
  if (!session.rows[0])
    throw Object.assign(new Error("Session not found"), { status: 404 });
  if (session.rows[0].status === "cancelled")
    throw Object.assign(
      new Error("Cancelled sessions cannot record attendance"),
      { status: 409 },
    );
  const allowed = await db.query(
    `select 1 from enrollments where program_id = $1 and trainee_id = $2 and status = 'enrolled'`,
    [session.rows[0].program_id, traineeId],
  );
  if (!allowed.rows[0])
    throw Object.assign(new Error("Trainee is not an enrolled participant"), {
      status: 400,
    });
  const existing = await db.query(
    `select status, checked_in_at from attendance where session_id = $1 and trainee_id = $2 for update`,
    [sessionId, traineeId],
  );
  const previousStatus = existing.rows[0]?.status || null;
  if (previousStatus === status && status === "present") {
    await db.query(
      `insert into attendance_events (event_id, session_id, trainee_id, previous_status, new_status, source, note, recorded_by, device_id, client_recorded_at, base_revision) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) on conflict (event_id) do nothing`,
      [
        eventId,
        sessionId,
        traineeId,
        previousStatus,
        status,
        source,
        note,
        recordedBy,
        deviceId,
        clientRecordedAt,
        baseRevision,
      ],
    );
    return existing.rows[0];
  }
  const result = await db.query(
    `insert into attendance (event_id, session_id, trainee_id, status, checked_in_at, recorded_by, recorded_at, source, excuse_reason, corrected_by, corrected_at, revision) values ($1, $2, $3, $4::attendance_status, case when $4::attendance_status = 'present' then coalesce($5, now()) else null end, $6, now(), $7, $8, $6, case when $9 then now() else null end, 1) on conflict (session_id, trainee_id) do update set event_id = excluded.event_id, status = excluded.status, checked_in_at = case when excluded.status = 'present' then coalesce(attendance.checked_in_at, excluded.checked_in_at) else attendance.checked_in_at end, recorded_by = excluded.recorded_by, recorded_at = excluded.recorded_at, source = excluded.source, excuse_reason = excluded.excuse_reason, corrected_by = excluded.corrected_by, corrected_at = excluded.corrected_at, revision = attendance.revision + 1 returning *`,
    [
      eventId,
      sessionId,
      traineeId,
      status,
      existing.rows[0]?.checked_in_at || null,
      recordedBy,
      source,
      note,
      Boolean(previousStatus && previousStatus !== status),
    ],
  );
  await db.query(
    `insert into attendance_events (event_id, session_id, trainee_id, previous_status, new_status, source, note, recorded_by, device_id, client_recorded_at, base_revision) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) on conflict (event_id) do nothing`,
    [
      eventId,
      sessionId,
      traineeId,
      previousStatus,
      status,
      source,
      note,
      recordedBy,
      deviceId,
      clientRecordedAt,
      baseRevision,
    ],
  );
  return result.rows[0];
}
