import express from "express";
import crypto from "node:crypto";
import { recordAttendance } from "./attendance.js";

export const signatureSheetSchema = `
create table if not exists signature_sheets (
 id uuid primary key default gen_random_uuid(), program_id uuid not null references programs(id) on delete cascade,
 title text not null, event_date date, rows jsonb not null, app_url text not null,
 created_by uuid not null references accounts(id), created_at timestamptz not null default now()
);
alter table signature_sheets add column if not exists session_id uuid references sessions(id) on delete cascade;
create index if not exists signature_sheets_session_idx on signature_sheets(session_id);
create table if not exists signature_sheet_uploads (
 id uuid primary key default gen_random_uuid(), sheet_id uuid not null references signature_sheets(id) on delete cascade,
 original_name text not null, storage_key text not null, media_type text not null,
 uploaded_by uuid not null references accounts(id), uploaded_at timestamptz not null default now()
);`;

export function signatureRow(application) {
  const answers = new Map(
    (application.answers || []).map((item) => [
      String(item.prompt).toLowerCase().trim(),
      item.answer,
    ]),
  );
  const answer = (...names) => {
    for (const name of names) {
      const value = answers.get(name);
      if (value != null && String(value).trim())
        return Array.isArray(value) ? value.join(", ") : String(value);
    }
    return "";
  };
  return {
    traineeId: application.trainee_id,
    name: answer("full name", "name") || application.name || "—",
    phone:
      answer("viber phone", "phone number", "phone") ||
      application.phone ||
      "—",
    email: answer("email", "email address") || application.email || "—",
    age: answer("age") || "—",
    education:
      answer("educational background", "education", "education background") ||
      "—",
    position:
      [
        answer("position", "position (optional)"),
        answer("organization", "organisation") || application.organization,
      ]
        .filter(Boolean)
        .join(" / ") || "—",
  };
}

async function enrolledSheetRows(db, sessionId, rows) {
  const { rows: enrolled } = await db.query(
    `select e.trainee_id, lower(a.email) as email, at.status, at.checked_in_at
    from sessions s join enrollments e on e.program_id=s.program_id and e.status='enrolled'
    join accounts a on a.id=e.trainee_id
    left join attendance at on at.session_id=s.id and at.trainee_id=e.trainee_id
    where s.id=$1`,
    [sessionId],
  );
  const byId = new Map(enrolled.map((item) => [String(item.trainee_id), item]));
  const byEmail = new Map(enrolled.map((item) => [item.email, item]));
  return rows.map((row) => {
    const current =
      byId.get(String(row.traineeId || "")) ||
      byEmail.get(String(row.email || "").toLowerCase());
    return current
      ? {
          ...row,
          traineeId: current.trainee_id,
          status: current.status,
          checked_in_at: current.checked_in_at,
        }
      : row;
  });
}

export function registerSignatureSheetRoutes(
  app,
  { pool, requireUser, requireRole, fileStore },
) {
  const admin = [requireUser, requireRole("admin")];
  app.get("/api/sessions/:id/signature-sheets", ...admin, async (req, res) => {
    const { rows } = await pool.query(
      "select id,title,event_date,created_at from signature_sheets where session_id=$1 order by created_at desc",
      [req.params.id],
    );
    res.json(rows);
  });
  app.delete("/api/signature-sheets/:id", ...admin, async (req, res) => {
    const client = await pool.connect();
    let storageKeys = [];
    try {
      await client.query("begin");
      const sheet = await client.query(
        "select id from signature_sheets where id=$1 for update",
        [req.params.id],
      );
      if (!sheet.rows[0]) {
        await client.query("rollback");
        return res.status(404).json({ error: "Attendance sheet not found" });
      }
      const uploads = await client.query(
        "select storage_key from signature_sheet_uploads where sheet_id=$1",
        [req.params.id],
      );
      storageKeys = uploads.rows.map((row) => row.storage_key);
      await client.query("delete from signature_sheets where id=$1", [
        req.params.id,
      ]);
      await client.query("commit");
      await Promise.allSettled(storageKeys.map((key) => fileStore.delete(key)));
      res.json({ ok: true });
    } catch (error) {
      console.error("Could not delete attendance sheet", error);
      await client.query("rollback").catch(() => {});
      res.status(500).json({ error: "Could not delete attendance sheet." });
    } finally {
      client.release();
    }
  });
  app.post("/api/sessions/:id/signature-sheets", ...admin, async (req, res) => {
    let appUrl;
    try {
      const url = new URL(req.body.appUrl);
      if (
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password ||
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
      )
        throw new Error();
      appUrl = url.origin;
    } catch {
      return res.status(400).json({
        error:
          "Enter the app address reachable from the coordinator’s phone (not localhost).",
      });
    }
    const { rows: programs } = await pool.query(
      "select s.id,s.program_id,s.title,to_char(s.starts_at at time zone 'Asia/Yangon','YYYY-MM-DD') as session_date,p.title as program_title from sessions s join programs p on p.id=s.program_id where s.id=$1",
      [req.params.id],
    );
    if (!programs[0])
      return res.status(404).json({ error: "Program not found" });
    const eventDate = programs[0].session_date;
    const { rows: applicants } = await pool.query(
      `select a.id,a.trainee_id,p.full_name as name,p.phone,p.organization,ac.email,
      coalesce((select jsonb_agg(jsonb_build_object('prompt',r.prompt_snapshot,'answer',r.answer)) from application_registration_answers r where r.application_id=a.id and r.submission_id=a.registration_submission_id),'[]'::jsonb) as answers
      from sessions s join enrollments e on e.program_id=s.program_id and e.status='enrolled'
      join applications a on a.id=e.application_id and a.status='approved'
      join accounts ac on ac.id=a.trainee_id left join profiles p on p.account_id=a.trainee_id
      where s.id=$1 order by p.full_name, a.id`,
      [req.params.id],
    );
    if (!applicants.length)
      return res.status(409).json({
        error:
          "Enroll participants in this session’s program before generating its attendance sheet.",
      });
    const { rows } = await pool.query(
      "insert into signature_sheets(program_id,session_id,title,event_date,rows,app_url,created_by) values($1,$2,$3,$4,$5::jsonb,$6,$7) returning id",
      [
        programs[0].program_id,
        programs[0].id,
        programs[0].title,
        eventDate,
        JSON.stringify(applicants.map(signatureRow)),
        appUrl,
        req.user.id,
      ],
    );
    res.status(201).json(rows[0]);
  });
  app.get("/api/signature-sheets/:id", ...admin, async (req, res) => {
    const { rows } = await pool.query(
      "select id,program_id,session_id,title,to_char(event_date,'YYYY-MM-DD') as event_date,rows,app_url,created_at from signature_sheets where id=$1",
      [req.params.id],
    );
    if (!rows[0])
      return res.status(404).json({ error: "Signature sheet not found" });
    const roster = await enrolledSheetRows(
      pool,
      rows[0].session_id,
      rows[0].rows,
    );
    res.setHeader("Cache-Control", "no-store");
    res.json({ ...rows[0], rows: roster });
  });
  app.post("/api/signature-sheets/:id/check-in", ...admin, async (req, res) => {
    const traineeId = String(req.body?.traineeId || "");
    if (req.body?.signaturePresent !== true)
      return res
        .status(400)
        .json({ error: "Confirm the paper signature first." });
    const { rows } = await pool.query(
      "select session_id,rows from signature_sheets where id=$1",
      [req.params.id],
    );
    if (!rows[0])
      return res.status(404).json({ error: "Attendance sheet not found" });
    const roster = await enrolledSheetRows(
      pool,
      rows[0].session_id,
      rows[0].rows,
    );
    const participant = roster.find(
      (item) => String(item.traineeId) === traineeId,
    );
    if (!participant)
      return res
        .status(400)
        .json({ error: "Trainee is not listed on this session sheet." });
    const client = await pool.connect();
    try {
      await client.query("begin");
      const session = await client.query(
        "select status,attendance_submitted_at from sessions where id=$1 for update",
        [rows[0].session_id],
      );
      if (!session.rows[0]) {
        await client.query("rollback");
        return res.status(404).json({ error: "Session not found" });
      }
      if (session.rows[0].attendance_submitted_at) {
        await client.query("rollback");
        return res
          .status(409)
          .json({ error: "Attendance has already been submitted." });
      }
      const attendance = await recordAttendance(client, {
        sessionId: rows[0].session_id,
        traineeId: participant.traineeId,
        status: "present",
        source: "manual",
        note: "Paper signature confirmed",
        recordedBy: req.user.id,
      });
      await client.query("commit");
      res.json({ ok: true, attendance });
    } catch (error) {
      await client.query("rollback").catch(() => {});
      res.status(error.status || 400).json({
        error: error.message || "Could not record signed attendance",
      });
    } finally {
      await client.release();
    }
  });
  app.post(
    "/api/signature-sheets/:id/uploads",
    ...admin,
    express.raw({ type: "*/*", limit: "20mb" }),
    async (req, res) => {
      const { rows } = await pool.query(
        "select id from signature_sheets where id=$1",
        [req.params.id],
      );
      if (!rows[0])
        return res.status(404).json({ error: "Signature sheet not found" });
      const bytes = req.body;
      if (!Buffer.isBuffer(bytes) || !bytes.length)
        return res.status(400).json({ error: "Select a PDF or photograph." });
      const type =
        bytes.subarray(0, 5).toString() === "%PDF-"
          ? ["pdf", "application/pdf"]
          : bytes
                .subarray(0, 8)
                .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
            ? ["png", "image/png"]
            : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
              ? ["jpg", "image/jpeg"]
              : null;
      if (!type)
        return res
          .status(400)
          .json({ error: "Upload a PDF, JPEG, or PNG scan (maximum 20 MB)." });
      const key = `${crypto.randomUUID()}.${type[0]}`;
      const name =
        String(req.headers["x-file-name"] || `Signed sheet.${type[0]}`)
          .replace(/[^a-zA-Z0-9._ -]/g, "")
          .slice(0, 180) || `Signed sheet.${type[0]}`;
      try {
        await fileStore.put(key, bytes, type[1]);
        const result = await pool.query(
          "insert into signature_sheet_uploads(sheet_id,original_name,storage_key,media_type,uploaded_by) values($1,$2,$3,$4,$5) returning id,original_name,uploaded_at",
          [req.params.id, name, key, type[1], req.user.id],
        );
        res.status(201).json(result.rows[0]);
      } catch {
        await fileStore.delete(key).catch(() => {});
        res
          .status(500)
          .json({ error: "Could not save signed sheet. Please retry." });
      }
    },
  );
  app.get(
    "/api/signature-sheets/:id/uploads/:uploadId",
    ...admin,
    async (req, res) => {
      const { rows } = await pool.query(
        "select storage_key,media_type from signature_sheet_uploads where id=$1 and sheet_id=$2",
        [req.params.uploadId, req.params.id],
      );
      if (!rows[0]) return res.status(404).json({ error: "Scan not found" });
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Content-Disposition", "inline");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res
        .type(rows[0].media_type)
        .send(await fileStore.get(rows[0].storage_key));
    },
  );
}
