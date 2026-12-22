import {
  signatureSheetSchema,
  registerSignatureSheetRoutes,
} from "./server/signature-sheets.js";
import express from "express";
import pg from "pg";
import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import defaultRegistrationForm from "./server/default-registration-form.json" with { type: "json" };
import { loginQrSchema, registerLoginQrRoutes } from "./server/qr-login.js";
import { featureFlags } from "./server/features.js";
import {
  registrationFieldTypes,
  registrationSchema,
} from "./server/registration.js";
import {
  attendanceEventId,
  attendanceSchema,
  recordAttendance,
  sessionAccess,
} from "./server/attendance.js";
import {
  assessmentAssignment,
  csv,
  learningSchema,
} from "./server/learning.js";
import {
  buildApplicationsCsv,
  buildApplicationsXlsx,
} from "./server/application-export.js";

export function createApp({ databaseUrl, storage } = {}) {
  const { Pool, Client } = pg;
  const app = express();
  const port = Number(process.env.PORT || 3001);
  const isProduction =
    Boolean(databaseUrl) || process.env.NODE_ENV === "production";
  if (isProduction && !databaseUrl && !process.env.DATABASE_URL)
    throw new Error("DATABASE_URL is required in production");
  if (!Number.isInteger(port) || port < 1)
    throw new Error("PORT must be a positive integer");
  const poolOptions = {
    connectionString:
      databaseUrl ||
      process.env.DATABASE_URL ||
      "postgresql://localhost/myanseed",
    max: Number(process.env.POOL_MAX || 10),
    connectionTimeoutMillis: Number(
      process.env.DB_CONNECTION_TIMEOUT_MS || 5000,
    ),
    idleTimeoutMillis: Number(process.env.DB_IDLE_TIMEOUT_MS || 30000),
  };
  const pool = databaseUrl
    ? {
        async query(...args) {
          const client = new Client(poolOptions);
          await client.connect();
          try {
            return await client.query(...args);
          } finally {
            await client.end();
          }
        },
        async connect() {
          const client = new Client(poolOptions);
          await client.connect();
          client.release = () => client.end();
          return client;
        },
      }
    : new Pool(poolOptions);
  const loadApplicationExport = async (programId) => {
    const { rows: applications } = await pool.query(
      `select a.id, p.full_name, ac.email, ac.public_id, p.phone, p.organization, a.status, a.reason_for_joining, a.submitted_at from applications a join accounts ac on ac.id = a.trainee_id join profiles p on p.account_id = a.trainee_id where a.program_id = $1 order by a.submitted_at`,
      [programId],
    );
    const { rows: questions } = await pool.query(
      `select distinct q.id, q.prompt, q.position
       from applications a
       join application_registration_submissions s on s.id = a.registration_submission_id
       join registration_questions q on q.version_id = s.registration_version_id
       where a.program_id = $1
       order by q.position, q.prompt`,
      [programId],
    );
    const { rows: answers } = await pool.query(
      `select a.id as application_id, r.question_id, r.prompt_snapshot, r.answer
       from applications a
       join application_registration_answers r
         on r.application_id = a.id and r.submission_id = a.registration_submission_id
       where a.program_id = $1`,
      [programId],
    );
    return { applications, questions, answers };
  };
  app.disable("x-powered-by");
  if (isProduction) app.set("trust proxy", 1);
  app.use(express.json());
  const uploadsDir = path.resolve(
    process.env.UPLOADS_DIR ||
      path.join(path.dirname(fileURLToPath(import.meta.url)), "uploads"),
  );
  const fileStore = storage || {
    async put(key, bytes) {
      await fs.mkdir(uploadsDir, { recursive: true });
      await fs.writeFile(path.join(uploadsDir, key), bytes);
    },
    async get(key) {
      return fs.readFile(path.join(uploadsDir, key));
    },
    async delete(key) {
      await fs.unlink(path.join(uploadsDir, key)).catch(() => {});
    },
  };

  const hashToken = (value) =>
    crypto.createHash("sha256").update(value).digest("hex");
  const setSession = (res, token) =>
    res.setHeader(
      "Set-Cookie",
      `myanseed_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=86400${isProduction || process.env.SESSION_COOKIE_SECURE === "true" ? "; Secure" : ""}`,
    );
  const readCookie = (req, name) =>
    String(req.headers.cookie || "")
      .split(";")
      .map((x) => x.trim().split("="))
      .find(([key]) => key === name)?.[1];
  async function requireUser(req, res, next) {
    const token = readCookie(req, "myanseed_session");
    if (!token) return res.status(401).json({ error: "Sign in required" });
    const { rows } = await pool.query(
      `select a.id, a.email, a.public_id, a.role, a.is_active, p.full_name from auth_sessions s join accounts a on a.id = s.account_id left join profiles p on p.account_id = a.id where s.token_hash = $1 and s.expires_at > now()`,
      [hashToken(token)],
    );
    if (!rows[0] || !rows[0].is_active)
      return res.status(401).json({ error: "Session expired" });
    req.user = rows[0];
    next();
  }
  const requireRole =
    (...roles) =>
    (req, res, next) =>
      roles.includes(req.user?.role)
        ? next()
        : res.status(403).json({ error: "Permission required" });
  registerSignatureSheetRoutes(app, {
    pool,
    requireUser,
    requireRole,
    fileStore,
  });
  const publicPrefix = (role) =>
    role === "admin"
      ? "ADM"
      : role === "trainer"
        ? "TRR"
        : role === "staff"
          ? "STF"
          : "TRN";
  async function createPublicId(client, role) {
    const { rows } = await client.query(
      `select count(*)::int + 1 as next from accounts where role = $1`,
      [role],
    );
    return `${new Date().getFullYear()}-${publicPrefix(role)}-${String(rows[0].next).padStart(4, "0")}`;
  }
  const lifecycleTransitions = {
    draft: ["draft", "published", "archived"],
    published: ["published", "archived", "ongoing"],
    ongoing: ["ongoing", "completed"],
    completed: ["completed", "archived"],
    archived: ["archived", "draft"],
  };
  function validProgramStatus(status) {
    return ["draft", "published", "ongoing", "completed", "archived"].includes(
      status,
    );
  }

  app.post("/api/auth/signup", async (req, res) => {
    const { email, password, name, phone, organization } = req.body || {};
    if (!email || !password || !name || !phone || !organization)
      return res.status(400).json({ error: "All fields are required" });
    const client = await pool.connect();
    try {
      await client.query("begin");
      const publicId = await createPublicId(client, "trainee");
      const { rows } = await client.query(
        `insert into accounts (email, public_id, password_hash, role) values ($1, $2, $3, 'trainee') returning id, email, public_id, role`,
        [email.toLowerCase(), publicId, await bcrypt.hash(password, 10)],
      );
      await client.query(
        `insert into profiles (account_id, full_name, phone, organization) values ($1, $2, $3, $4)`,
        [rows[0].id, name, phone, organization],
      );
      await client.query("commit");
      res.status(201).json({ ok: true, account: rows[0] });
    } catch (error) {
      await client.query("rollback");
      res.status(error.code === "23505" ? 409 : 500).json({
        error:
          error.code === "23505"
            ? "Email already exists"
            : "Could not create account",
      });
    } finally {
      await client.release();
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body || {};
    const { rows } = await pool.query(
      `select id, email, public_id, password_hash, role, is_active from accounts where email = $1`,
      [String(email || "").toLowerCase()],
    );
    if (
      !rows[0] ||
      !rows[0].is_active ||
      !(await bcrypt.compare(String(password || ""), rows[0].password_hash))
    )
      return res.status(401).json({ error: "Invalid email or password" });
    const token = crypto.randomBytes(32).toString("hex");
    await pool.query(
      `insert into auth_sessions (account_id, token_hash, expires_at) values ($1, $2, now() + interval '1 day')`,
      [rows[0].id, hashToken(token)],
    );
    setSession(res, token);
    res.json({
      ok: true,
      account: {
        id: rows[0].id,
        public_id: rows[0].public_id,
        email: rows[0].email,
        role: rows[0].role,
      },
    });
  });

  registerLoginQrRoutes(app, { pool, requireUser, requireRole, setSession });
  app.get("/api/config/features", (_req, res) => res.json(featureFlags));

  app.get("/api/auth/me", requireUser, (req, res) =>
    res.json({ account: req.user }),
  );
  app.get("/api/profile", requireUser, async (req, res) => {
    const { rows } = await pool.query(
      `select a.email, a.public_id, a.role, p.full_name, p.phone, p.organization, p.city, p.township from accounts a left join profiles p on p.account_id = a.id where a.id = $1`,
      [req.user.id],
    );
    res.json(rows[0]);
  });
  app.patch("/api/profile", requireUser, async (req, res) => {
    const {
      name,
      phone,
      organization,
      city = "",
      township = "",
    } = req.body || {};
    if (!name || !phone || !organization || !city.trim() || !township.trim())
      return res.status(400).json({ error: "All fields are required" });
    const { rows } = await pool.query(
      `update profiles set full_name=$1, phone=$2, organization=$3, city=$4, township=$5, updated_at=now() where account_id=$6 returning full_name, phone, organization, city, township`,
      [
        name.trim(),
        phone.trim(),
        organization.trim(),
        city.trim(),
        township.trim(),
        req.user.id,
      ],
    );
    if (!rows[0]) return res.status(404).json({ error: "Profile not found" });
    res.json(rows[0]);
  });

  app.post("/api/password-reset-requests", requireUser, async (req, res) => {
    const pending = await pool.query(
      `select id from password_reset_requests where account_id = $1 and resolved_at is null limit 1`,
      [req.user.id],
    );
    if (pending.rows[0])
      return res
        .status(409)
        .json({ error: "A reset request is already pending" });
    const { rows } = await pool.query(
      `insert into password_reset_requests (account_id) values ($1) returning id, requested_at`,
      [req.user.id],
    );
    res.status(201).json({ ok: true, request: rows[0] });
  });
  app.get(
    "/api/password-reset-requests/mine",
    requireUser,
    async (req, res) => {
      const { rows } = await pool.query(
        `select id, requested_at from password_reset_requests where account_id = $1 and resolved_at is null order by requested_at desc limit 1`,
        [req.user.id],
      );
      res.json({ pending: Boolean(rows[0]), request: rows[0] || null });
    },
  );
  app.get(
    "/api/admin/password-reset-requests/count",
    requireUser,
    requireRole("admin"),
    async (_req, res) => {
      const { rows } = await pool.query(
        `select count(*)::int as count from password_reset_requests where resolved_at is null`,
      );
      res.json({ count: rows[0]?.count || 0 });
    },
  );
  app.patch(
    "/api/admin/settings/password",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { currentPassword, newPassword } = req.body || {};
      if (!currentPassword || String(newPassword || "").length < 8)
        return res.status(400).json({
          error:
            "Enter your current password and a new password of at least 8 characters",
        });
      const { rows } = await pool.query(
        `select password_hash from accounts where id = $1 and role = 'admin'`,
        [req.user.id],
      );
      if (
        !rows[0] ||
        !(await bcrypt.compare(currentPassword, rows[0].password_hash))
      )
        return res.status(403).json({ error: "Current password is incorrect" });
      await pool.query(`update accounts set password_hash = $1 where id = $2`, [
        await bcrypt.hash(newPassword, 10),
        req.user.id,
      ]);
      res.json({ ok: true });
    },
  );
  app.post("/api/auth/logout", async (req, res) => {
    const token = readCookie(req, "myanseed_session");
    if (token)
      await pool.query("delete from auth_sessions where token_hash = $1", [
        hashToken(token),
      ]);
    res.setHeader(
      "Set-Cookie",
      "myanseed_session=; HttpOnly; Path=/; Max-Age=0",
    );
    res.json({ ok: true });
  });

  app.post(
    "/api/admin/trainers",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { email, password, name, phone, organization } = req.body || {};
      if (!email || !password || !name || !phone || !organization)
        return res.status(400).json({ error: "All fields are required" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const publicId = await createPublicId(client, "trainer");
        const { rows } = await client.query(
          `insert into accounts (email, public_id, password_hash, role) values ($1, $2, $3, 'trainer') returning id, email, public_id, role`,
          [email.toLowerCase(), publicId, await bcrypt.hash(password, 10)],
        );
        await client.query(
          `insert into profiles (account_id, full_name, phone, organization) values ($1, $2, $3, $4)`,
          [rows[0].id, name, phone, organization],
        );
        await client.query("commit");
        res.status(201).json({ ok: true, account: rows[0] });
      } catch (error) {
        await client.query("rollback");
        res.status(error.code === "23505" ? 409 : 500).json({
          error:
            error.code === "23505"
              ? "Email already exists"
              : "Could not create trainer",
        });
      } finally {
        await client.release();
      }
    },
  );

  app.get(
    "/api/admin/trainers",
    requireUser,
    requireRole("admin"),
    async (_req, res) => {
      const { rows } = await pool.query(
        `select a.id, a.public_id, a.email, a.is_active, p.full_name as name, p.phone, p.organization from accounts a join profiles p on p.account_id = a.id where a.role = 'trainer' order by p.full_name`,
      );
      res.json(rows);
    },
  );
  app.patch(
    "/api/admin/trainers/:id/status",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      try {
        const { rows } = await pool.query(
          `update accounts set is_active = $1 where id = $2 and role = 'trainer' returning id, is_active`,
          [Boolean(req.body?.active), req.params.id],
        );
        if (!rows[0])
          return res.status(404).json({ error: "Trainer not found" });
        await pool.query(`delete from auth_sessions where account_id = $1`, [
          req.params.id,
        ]);
        res.json(rows[0]);
      } catch (error) {
        console.error("Trainer status update failed:", error.message);
        res.status(500).json({ error: "Could not update trainer status" });
      }
    },
  );
  app.delete(
    "/api/admin/trainers/:id",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const result = await pool.query(
        `delete from accounts where id = $1 and role = 'trainer'`,
        [req.params.id],
      );
      if (!result.rowCount)
        return res.status(404).json({ error: "Trainer not found" });
      res.status(204).end();
    },
  );

  app.post(
    "/api/admin/staff",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const {
        email,
        password,
        name,
        phone = "",
        organization = "",
      } = req.body || {};
      if (!email || !password || !name)
        return res
          .status(400)
          .json({ error: "Email, password, and name are required" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const publicId = await createPublicId(client, "staff");
        const { rows } = await client.query(
          `insert into accounts (email, public_id, password_hash, role) values ($1, $2, $3, 'staff') returning id, email, public_id, role, is_active`,
          [email.toLowerCase(), publicId, await bcrypt.hash(password, 10)],
        );
        await client.query(
          `insert into profiles (account_id, full_name, phone, organization) values ($1, $2, $3, $4)`,
          [rows[0].id, name, phone, organization],
        );
        await client.query("commit");
        res.status(201).json({ ok: true, account: rows[0] });
      } catch (error) {
        await client.query("rollback");
        res.status(error.code === "23505" ? 409 : 500).json({
          error:
            error.code === "23505"
              ? "Email already exists"
              : "Could not create staff account",
        });
      } finally {
        await client.release();
      }
    },
  );

  app.get(
    "/api/admin/staff",
    requireUser,
    requireRole("admin"),
    async (_req, res) => {
      const { rows } = await pool.query(
        `select a.id, a.public_id, a.email, a.is_active, p.full_name as name, p.phone, p.organization from accounts a join profiles p on p.account_id = a.id where a.role = 'staff' order by p.full_name`,
      );
      res.json(rows);
    },
  );

  app.patch(
    "/api/admin/staff/:id",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { name, phone, organization } = req.body || {};
      const client = await pool.connect();
      try {
        await client.query("begin");
        const account = await client.query(
          `update accounts set is_active = coalesce($1, is_active), updated_at = now() where id = $2 and role = 'staff' returning id, is_active`,
          [
            typeof req.body?.active === "boolean" ? req.body.active : null,
            req.params.id,
          ],
        );
        if (!account.rows[0]) {
          await client.query("rollback");
          return res.status(404).json({ error: "Staff account not found" });
        }
        await client.query(
          `update profiles set full_name = coalesce(nullif($1, ''), full_name), phone = coalesce($2, phone), organization = coalesce($3, organization), updated_at = now() where account_id = $4`,
          [name, phone, organization, req.params.id],
        );
        if (typeof req.body?.active === "boolean")
          await client.query(
            `delete from auth_sessions where account_id = $1`,
            [req.params.id],
          );
        await client.query("commit");
        res.json(account.rows[0]);
      } catch {
        await client.query("rollback");
        res.status(500).json({ error: "Could not update staff account" });
      } finally {
        await client.release();
      }
    },
  );

  app.get("/api/programs/:id/staff", requireUser, async (req, res) => {
    if (!["admin", "staff"].includes(req.user.role))
      return res.status(403).json({ error: "Staff access required" });
    if (req.user.role === "staff") {
      const access = await pool.query(
        `select 1 from program_staff where program_id = $1 and staff_id = $2`,
        [req.params.id, req.user.id],
      );
      if (!access.rows[0])
        return res.status(403).json({ error: "Program assignment required" });
    }
    const { rows } = await pool.query(
      `select a.id, a.public_id, p.full_name as name, a.email from program_staff ps join accounts a on a.id = ps.staff_id join profiles p on p.account_id = a.id where ps.program_id = $1 order by p.full_name`,
      [req.params.id],
    );
    res.json(rows);
  });

  app.post(
    "/api/programs/:id/staff",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const check = await pool.query(
        `select id from accounts where id = $1 and role = 'staff' and is_active`,
        [req.body?.staffId],
      );
      if (!check.rows[0])
        return res.status(400).json({ error: "Staff account not found" });
      await pool.query(
        `insert into program_staff (program_id, staff_id, assigned_by) values ($1, $2, $3) on conflict do nothing`,
        [req.params.id, req.body.staffId, req.user.id],
      );
      res.status(201).json({ ok: true });
    },
  );

  app.delete(
    "/api/programs/:id/staff/:staffId",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const result = await pool.query(
        `delete from program_staff where program_id = $1 and staff_id = $2`,
        [req.params.id, req.params.staffId],
      );
      if (!result.rowCount)
        return res.status(404).json({ error: "Staff assignment not found" });
      res.status(204).end();
    },
  );

  app.post(
    "/api/sessions/:id/staff",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const check = await pool.query(
        `select a.id from accounts a join sessions s on s.id = $1 join program_staff ps on ps.program_id = s.program_id and ps.staff_id = a.id where a.id = $2 and a.role = 'staff' and a.is_active`,
        [req.params.id, req.body?.staffId],
      );
      if (!check.rows[0])
        return res
          .status(400)
          .json({ error: "Staff must be active and assigned to the program" });
      await pool.query(
        `insert into session_staff (session_id, staff_id, assigned_by) values ($1, $2, $3) on conflict do nothing`,
        [req.params.id, req.body.staffId, req.user.id],
      );
      res.status(201).json({ ok: true });
    },
  );

  app.delete(
    "/api/sessions/:id/staff/:staffId",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const result = await pool.query(
        `delete from session_staff where session_id = $1 and staff_id = $2`,
        [req.params.id, req.params.staffId],
      );
      if (!result.rowCount)
        return res
          .status(404)
          .json({ error: "Staff session assignment not found" });
      res.status(204).end();
    },
  );

  app.get(
    "/api/staff/sessions",
    requireUser,
    requireRole("staff"),
    async (req, res) => {
      const { rows } = await pool.query(
        `select s.id, s.program_id, p.title as program, s.title, s.starts_at, s.ends_at, s.location, s.status, s.check_in_is_open, count(distinct e.trainee_id)::int as expected_participants, count(distinct at.trainee_id) filter (where at.status = 'present')::int as present_participants from sessions s join programs p on p.id = s.program_id join program_staff ps on ps.program_id = s.program_id and ps.staff_id = $1 left join enrollments e on e.program_id = s.program_id and e.status = 'enrolled' left join attendance at on at.session_id = s.id and at.status = 'present' where (exists (select 1 from session_staff scoped_ss where scoped_ss.session_id = s.id and scoped_ss.staff_id = $1) or not exists (select 1 from session_staff any_ss where any_ss.session_id = s.id)) group by s.id, p.title order by s.starts_at`,
        [req.user.id],
      );
      res.json(rows);
    },
  );

  app.get(
    "/api/staff/sessions/:id/attendance",
    requireUser,
    requireRole("staff"),
    async (req, res) => {
      if (
        !(await sessionAccess(pool, {
          sessionId: req.params.id,
          user: req.user,
        }))
      )
        return res.status(403).json({ error: "Session assignment required" });
      const { rows } = await pool.query(
        `select a.id as trainee_id, p.full_name as name, a.public_id, a.email, p.phone, at.status, at.checked_in_at, at.recorded_at, at.source, case when s.status = 'cancelled' then 'Cancelled' when at.status is not null then initcap(at.status::text) when not s.check_in_is_open then 'Upcoming' when s.attendance_submitted_at is not null then 'Absent' else 'Unmarked' end as attendance_state from sessions s join enrollments e on e.program_id = s.program_id and e.status = 'enrolled' join accounts a on a.id = e.trainee_id join profiles p on p.account_id = a.id left join attendance at on at.session_id = s.id and at.trainee_id = e.trainee_id where s.id = $1 order by p.full_name`,
        [req.params.id],
      );
      res.json(rows);
    },
  );

  app.post(
    "/api/staff/sessions/:id/attendance",
    requireUser,
    requireRole("staff"),
    async (req, res) => {
      if (
        !(await sessionAccess(pool, {
          sessionId: req.params.id,
          user: req.user,
        }))
      )
        return res.status(403).json({ error: "Session assignment required" });
      if (
        !["present", "excused", "absent"].includes(req.body?.status) ||
        !req.body?.traineeId
      )
        return res
          .status(400)
          .json({ error: "Trainee and attendance status are required" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const session = await client.query(
          `select check_in_is_open, attendance_submitted_at from sessions where id = $1 for update`,
          [req.params.id],
        );
        if (!session.rows[0]) {
          await client.query("rollback");
          return res.status(404).json({ error: "Session not found" });
        }
        if (
          !session.rows[0].check_in_is_open ||
          session.rows[0].attendance_submitted_at
        ) {
          await client.query("rollback");
          return res.status(409).json({ error: "Attendance is not open" });
        }
        const row = await recordAttendance(client, {
          sessionId: req.params.id,
          traineeId: req.body.traineeId,
          status: req.body.status,
          source: req.body.status === "excused" ? "excused" : "staff_manual",
          recordedBy: req.user.id,
          note: req.body.note,
          eventId: attendanceEventId(req.body.eventId),
        });
        await client.query("commit");
        res.json(row);
      } catch (error) {
        await client.query("rollback").catch(() => {});
        res
          .status(error.status || 500)
          .json({ error: error.message || "Could not record attendance" });
      } finally {
        await client.release();
      }
    },
  );

  app.post(
    "/api/staff/sessions/:id/attendance/scan",
    requireUser,
    requireRole("staff"),
    async (req, res) => {
      if (
        !(await sessionAccess(pool, {
          sessionId: req.params.id,
          user: req.user,
        }))
      )
        return res.status(403).json({ error: "Session assignment required" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const session = await client.query(
          `select check_in_is_open, attendance_submitted_at from sessions where id = $1 for update`,
          [req.params.id],
        );
        if (
          !session.rows[0] ||
          !session.rows[0].check_in_is_open ||
          session.rows[0].attendance_submitted_at
        ) {
          await client.query("rollback");
          return res.status(409).json({ error: "Attendance is not open" });
        }
        const row = await recordAttendance(client, {
          sessionId: req.params.id,
          traineeId: req.body?.traineeId,
          status: "present",
          source: "staff_qr",
          recordedBy: req.user.id,
          eventId: attendanceEventId(req.body?.eventId),
        });
        await client.query("commit");
        res.json(row);
      } catch (error) {
        await client.query("rollback").catch(() => {});
        res
          .status(error.status || 400)
          .json({ error: error.message || "Could not record QR attendance" });
      } finally {
        await client.release();
      }
    },
  );

  app.post(
    "/api/staff/sessions/:id/attendance/close",
    requireUser,
    requireRole("staff"),
    async (req, res) => {
      if (
        !(await sessionAccess(pool, {
          sessionId: req.params.id,
          user: req.user,
        }))
      )
        return res.status(403).json({ error: "Session assignment required" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const session = await client.query(
          `select s.id, s.program_id, s.check_in_is_open, s.status, od.device_id, od.last_sync_at, s.check_in_opened_at from sessions s left join offline_session_devices od on od.session_id = s.id where s.id = $1 for update`,
          [req.params.id],
        );
        if (
          !session.rows[0] ||
          !session.rows[0].check_in_is_open ||
          session.rows[0].status === "cancelled"
        ) {
          await client.query("rollback");
          return res.status(409).json({ error: "Attendance cannot be closed" });
        }
        if (
          session.rows[0].device_id &&
          (!session.rows[0].last_sync_at ||
            session.rows[0].check_in_opened_at > session.rows[0].last_sync_at)
        ) {
          await client.query("rollback");
          return res.status(409).json({
            error: "Synchronize pending offline attendance before closing",
          });
        }
        const roster = await client.query(
          `select trainee_id from enrollments where program_id = $1 and status = 'enrolled'`,
          [session.rows[0].program_id],
        );
        for (const row of roster.rows) {
          const existing = await client.query(
            `select 1 from attendance where session_id = $1 and trainee_id = $2`,
            [req.params.id, row.trainee_id],
          );
          if (!existing.rows[0])
            await recordAttendance(client, {
              sessionId: req.params.id,
              traineeId: row.trainee_id,
              status: "absent",
              source: "close_check_in",
              recordedBy: req.user.id,
            });
        }
        await client.query(
          `update sessions set check_in_is_open = false, check_in_closed_at = now() where id = $1`,
          [req.params.id],
        );
        await client.query("commit");
        res.json({ ok: true });
      } catch (error) {
        await client.query("rollback").catch(() => {});
        res
          .status(error.status || 500)
          .json({ error: error.message || "Could not close attendance" });
      } finally {
        await client.release();
      }
    },
  );

  app.post(
    "/api/staff/sessions/:id/attendance/submit",
    requireUser,
    requireRole("staff"),
    async (req, res) => {
      if (
        !(await sessionAccess(pool, {
          sessionId: req.params.id,
          user: req.user,
        }))
      )
        return res.status(403).json({ error: "Session assignment required" });
      const { rows } = await pool.query(
        `update sessions set attendance_submitted_at = now(), attendance_submitted_by = $2 where id = $1 and check_in_is_open = false returning id, attendance_submitted_at`,
        [req.params.id, req.user.id],
      );
      if (!rows[0])
        return res
          .status(409)
          .json({ error: "Close attendance before submitting" });
      res.json(rows[0]);
    },
  );

  app.patch(
    "/api/sessions/:id/attendance/:traineeId",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const row = await recordAttendance(client, {
          sessionId: req.params.id,
          traineeId: req.params.traineeId,
          status: req.body?.status,
          source: req.body?.status === "excused" ? "excused" : "manual",
          recordedBy: req.user.id,
          note: req.body?.note,
          eventId: attendanceEventId(req.body?.eventId),
        });
        await client.query("commit");
        res.json(row);
      } catch (error) {
        await client.query("rollback").catch(() => {});
        res
          .status(error.status || 400)
          .json({ error: error.message || "Could not correct attendance" });
      } finally {
        await client.release();
      }
    },
  );

  app.post(
    "/api/sessions/:id/attendance/verify",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `update sessions set attendance_submitted_at = coalesce(attendance_submitted_at, now()) where id = $1 and status <> 'cancelled' returning id, attendance_submitted_at`,
        [req.params.id],
      );
      if (!rows[0]) return res.status(404).json({ error: "Session not found" });
      res.json({ ok: true, session: rows[0] });
    },
  );
  app.get(
    "/api/admin/trainees",
    requireUser,
    requireRole("admin"),
    async (_req, res) => {
      const { rows } = await pool.query(
        `select a.id, a.public_id, a.email, p.full_name as name, p.phone, p.organization from accounts a join profiles p on p.account_id = a.id where a.role = 'trainee' and a.is_active order by p.full_name`,
      );
      res.json(rows);
    },
  );
  app.get(
    "/api/admin/programs/:id/assessment-results",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const [submissionResult, traineeResult, assessmentResult] =
        await Promise.all([
          pool.query(
            `select s.id as submission_id, s.assessment_id, form.title as assessment_title, form.kind as assessment_kind, s.trainee_id, a.public_id, p.full_name as trainee_name, p.organization, s.score, s.max_score, s.graded_at, s.submitted_at from assessment_submissions s join assessments form on form.id = s.assessment_id join accounts a on a.id = s.trainee_id join profiles p on p.account_id = s.trainee_id where form.program_id = $1 order by p.full_name, form.created_at, s.submitted_at`,
            [req.params.id],
          ),
          pool.query(
            `select a.id, a.public_id, p.full_name as trainee_name, p.organization from enrollments e join accounts a on a.id = e.trainee_id join profiles p on p.account_id = a.id where e.program_id = $1 and e.status in ('offered','enrolled') and a.is_active order by p.full_name`,
            [req.params.id],
          ),
          pool.query(
            `select id, title, kind from assessments where program_id = $1 order by created_at`,
            [req.params.id],
          ),
        ]);
      res.json({
        submissions: submissionResult.rows,
        trainees: traineeResult.rows,
        assessments: assessmentResult.rows,
      });
    },
  );
  app.post(
    "/api/admin/accounts/:id/reset-password",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const temporaryPassword = "myanseed1234!";
      const { rows } = await pool.query(
        `update accounts set password_hash = $1 where id = $2 and role in ('trainer', 'trainee') returning id, role`,
        [await bcrypt.hash(temporaryPassword, 10), req.params.id],
      );
      if (!rows[0]) return res.status(404).json({ error: "Account not found" });
      await pool.query(`delete from auth_sessions where account_id = $1`, [
        req.params.id,
      ]);
      res.json({ ok: true, temporaryPassword });
    },
  );

  app.get("/api/programs/:id/trainers", requireUser, async (req, res) => {
    const { rows } = await pool.query(
      `select a.id, p.full_name as name, a.email, a.is_active from program_trainers pt join accounts a on a.id = pt.trainer_id join profiles p on p.account_id = a.id where pt.program_id = $1 order by p.full_name`,
      [req.params.id],
    );
    res.json(rows);
  });

  app.post(
    "/api/programs/:id/trainers",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { trainerId } = req.body || {};
      const check = await pool.query(
        `select id from accounts where id = $1 and role = 'trainer' and is_active`,
        [trainerId],
      );
      if (!check.rows[0])
        return res.status(400).json({ error: "Trainer not found" });
      await pool.query(
        `insert into program_trainers (program_id, trainer_id) values ($1,$2) on conflict do nothing`,
        [req.params.id, trainerId],
      );
      res.status(201).json({ ok: true });
    },
  );

  app.get("/api/health", async (_req, res) => {
    try {
      await pool.query("select 1");
      res.json({ ok: true, database: "postgresql" });
    } catch (error) {
      res.status(503).json({ ok: false, error: "Database unavailable" });
    }
  });

  if (storage?.health)
    app.get("/api/health/storage", async (_req, res) => {
      try {
        await storage.health();
        res.json({ ok: true, storage: "object-storage" });
      } catch {
        res.status(503).json({ ok: false, error: "Storage unavailable" });
      }
    });

  app.get("/api/programs", async (req, res) => {
    try {
      const token = readCookie(req, "myanseed_session");
      let viewer = null;
      if (token) {
        const session = await pool.query(
          `select a.id, a.role from auth_sessions s join accounts a on a.id = s.account_id where s.token_hash = $1 and s.expires_at > now() and a.is_active`,
          [hashToken(token)],
        );
        viewer = session.rows[0] || null;
      }
      const visibility =
        viewer?.role === "admin"
          ? ""
          : viewer?.role === "trainer"
            ? " where exists (select 1 from program_trainers pt where pt.program_id = programs.id and pt.trainer_id = $1)"
            : viewer?.role === "staff"
              ? " where exists (select 1 from program_staff ps where ps.program_id = programs.id and ps.staff_id = $1)"
              : " where status = 'published'";
      const { rows } = await pool.query(
        `select id, title, description, eligibility, learning_objectives, status, application_opens_at, application_closes_at, seat_limit, cover_file_key from programs${visibility} order by created_at desc`,
        viewer?.role === "trainer" || viewer?.role === "staff"
          ? [viewer.id]
          : [],
      );
      res.json(rows);
    } catch {
      res.status(500).json({ error: "Could not load programs" });
    }
  });

  app.post(
    "/api/programs",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const {
        title,
        description = "",
        eligibility = "",
        learningObjectives = "",
        status = "draft",
        applicationClosesAt = null,
        seatLimit = null,
      } = req.body || {};
      if (!String(title || "").trim())
        return res.status(400).json({ error: "Title is required" });
      if (!validProgramStatus(status))
        return res.status(400).json({ error: "Invalid program status" });
      try {
        const { rows } = await pool.query(
          `insert into programs (title, description, eligibility, learning_objectives, status, application_closes_at, seat_limit) values ($1,$2,$3,$4,$5,$6,$7) returning id,title,status,description,seat_limit,cover_file_key`,
          [
            title.trim(),
            description,
            eligibility,
            learningObjectives,
            status,
            applicationClosesAt || null,
            seatLimit || null,
          ],
        );
        res.status(201).json(rows[0]);
      } catch {
        res.status(500).json({ error: "Could not create program" });
      }
    },
  );

  app.patch(
    "/api/programs/:id",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const {
        title,
        description = "",
        eligibility = "",
        learningObjectives = "",
        status = "draft",
        applicationClosesAt = null,
        seatLimit = null,
      } = req.body || {};
      if (!String(title || "").trim())
        return res.status(400).json({ error: "Title is required" });
      if (!validProgramStatus(status))
        return res.status(400).json({ error: "Invalid program status" });
      try {
        const current = await pool.query(
          `select status from programs where id = $1`,
          [req.params.id],
        );
        if (!current.rows[0])
          return res.status(404).json({ error: "Program not found" });
        if (!lifecycleTransitions[current.rows[0].status]?.includes(status))
          return res.status(409).json({
            error: `Cannot change program from ${current.rows[0].status} to ${status}`,
          });
        const { rows } = await pool.query(
          `update programs set title=$1, description=$2, eligibility=$3, learning_objectives=$4, status=$5, application_closes_at=$6, seat_limit=$7, updated_at=now() where id=$8 returning id,title,status,description,seat_limit,cover_file_key`,
          [
            title.trim(),
            description,
            eligibility,
            learningObjectives,
            status,
            applicationClosesAt || null,
            seatLimit || null,
            req.params.id,
          ],
        );
        if (!rows[0])
          return res.status(404).json({ error: "Program not found" });
        res.json(rows[0]);
      } catch {
        res.status(500).json({ error: "Could not update program" });
      }
    },
  );
  app.delete(
    "/api/programs/:id",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      if (req.query.removeRelated === "true") {
        const client = await pool.connect();
        try {
          await client.query("begin");
          await client.query(
            `update assessments set source_assessment_id = null where program_id = $1`,
            [req.params.id],
          );
          await client.query(`delete from assessments where program_id = $1`, [
            req.params.id,
          ]);
          await client.query(`delete from feedback where program_id = $1`, [
            req.params.id,
          ]);
          await client.query(`delete from enrollments where program_id = $1`, [
            req.params.id,
          ]);
          await client.query(`delete from sessions where program_id = $1`, [
            req.params.id,
          ]);
          await client.query(`delete from applications where program_id = $1`, [
            req.params.id,
          ]);
          const result = await client.query(
            `delete from programs where id = $1 returning id`,
            [req.params.id],
          );
          if (!result.rowCount) {
            await client.query("rollback");
            return res.status(404).json({ error: "Program not found" });
          }
          await client.query("commit");
          return res.json({ ok: true, removedRelated: true });
        } catch (error) {
          await client.query("rollback").catch(() => {});
          console.error("Could not delete program and related records", error);
          return res.status(500).json({
            error: "Could not delete program and related records",
          });
        } finally {
          client.release();
        }
      }
      try {
        const result = await pool.query(
          `delete from programs where id = $1 returning id`,
          [req.params.id],
        );
        if (!result.rowCount)
          return res.status(404).json({ error: "Program not found" });
        res.json({ ok: true });
      } catch (error) {
        if (error.code === "23503")
          return res.status(409).json({
            error: "Remove related records before deleting this program",
          });
        res.status(500).json({ error: "Could not delete program" });
      }
    },
  );

  app.post(
    "/api/programs/:id/cover",
    requireUser,
    requireRole("admin"),
    express.raw({ type: "*/*", limit: "8mb" }),
    async (req, res) => {
      if (!req.body?.length)
        return res.status(400).json({ error: "Image is required" });
      const type = String(req.headers["content-type"] || "");
      if (!/^image\/(png|jpeg|webp)$/.test(type))
        return res.status(400).json({ error: "Use PNG, JPG, or WebP" });
      const key = `${crypto.randomUUID()}.${type.split("/")[1].replace("jpeg", "jpg")}`;
      await fileStore.put(key, req.body, type);
      await pool.query(
        `update programs set cover_file_key = $1, updated_at = now() where id = $2`,
        [key, req.params.id],
      );
      res.status(201).json({ cover_file_key: key });
    },
  );

  app.get("/api/programs/:id/cover", async (req, res) => {
    const { rows } = await pool.query(
      `select cover_file_key from programs where id = $1`,
      [req.params.id],
    );
    if (!rows[0]?.cover_file_key) return res.status(404).end();
    res
      .type(path.extname(rows[0].cover_file_key))
      .send(await fileStore.get(rows[0].cover_file_key));
  });

  app.get("/api/programs/:id/assessments", requireUser, async (req, res) => {
    if (req.user.role === "trainee") {
      const access = await pool.query(
        `select 1 from enrollments where program_id = $1 and trainee_id = $2 and status = 'enrolled'`,
        [req.params.id, req.user.id],
      );
      if (!access.rows[0])
        return res.status(403).json({ error: "Enrollment required" });
    } else if (req.user.role === "trainer") {
      const access = await pool.query(
        `select 1 from program_trainers where program_id = $1 and trainer_id = $2`,
        [req.params.id, req.user.id],
      );
      if (!access.rows[0])
        return res.status(403).json({ error: "Program assignment required" });
    } else if (req.user.role !== "admin")
      return res.status(403).json({ error: "Admin access required" });
    const { rows } = await pool.query(
      req.user.role === "trainee"
        ? `select a.id, a.kind, a.purpose, a.title, a.instructions, a.is_published, a.is_open, a.is_finalized, a.results_published, a.created_at, s.id is not null as submitted, s.graded_at is not null as graded, s.score, s.max_score from assessments a left join assessment_submissions s on s.assessment_id = a.id and s.trainee_id = $2 where a.program_id = $1 order by a.created_at desc`
        : `select id, kind, purpose, title, instructions, is_published, is_open, is_finalized, results_published, created_at from assessments where program_id = $1${req.user.role === "trainer" ? " and kind in ('test', 'exercise')" : ""} order by created_at desc`,
      req.user.role === "trainee"
        ? [req.params.id, req.user.id]
        : [req.params.id],
    );
    res.json(rows);
  });

  app.post(
    "/api/programs/:id/assessments",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const {
        title,
        kind = "test",
        purpose = kind === "evaluation" ? "final_evaluation" : "legacy",
        instructions = "",
      } = req.body || {};
      if (
        !String(title || "").trim() ||
        !["test", "evaluation", "feedback", "exercise"].includes(kind) ||
        !["legacy", "pre_test", "post_test", "final_evaluation"].includes(
          purpose,
        )
      )
        return res.status(400).json({ error: "Title and type are required" });
      try {
        const { rows } = await pool.query(
          `insert into assessments (program_id, kind, purpose, title, instructions, is_published, is_open, created_by) values ($1,$2,$3,$4,$5,false,false,$6) returning id, kind, purpose, title, instructions, is_published, is_open, is_finalized, results_published, created_at`,
          [
            req.params.id,
            kind,
            purpose,
            title.trim(),
            instructions,
            req.user.id,
          ],
        );
        res.status(201).json(rows[0]);
      } catch (error) {
        console.error("Could not create form:", error.message);
        res.status(500).json({
          error:
            "Could not create form. Restart npm run server and run npm run db:init if needed.",
        });
      }
    },
  );

  app.get(
    "/api/trainer/sessions",
    requireUser,
    requireRole("trainer"),
    async (req, res) => {
      try {
        const { rows } = await pool.query(
          `select s.id, s.program_id, p.title as program, s.title, s.starts_at, s.ends_at, s.location, s.status, s.check_in_is_open from sessions s join programs p on p.id = s.program_id join session_trainers st on st.session_id = s.id and st.trainer_id = $1 where s.status <> 'cancelled' order by s.starts_at`,
          [req.user.id],
        );
        res.json(rows);
      } catch {
        res.status(500).json({ error: "Could not load sessions" });
      }
    },
  );

  app.get(
    "/api/trainer/programs",
    requireUser,
    requireRole("trainer"),
    async (req, res) => {
      const { rows } = await pool.query(
        `select p.id, p.title, p.description, p.cover_file_key from programs p join program_trainers pt on pt.program_id = p.id where pt.trainer_id = $1 order by p.title`,
        [req.user.id],
      );
      res.json(rows);
    },
  );

  app.post(
    "/api/trainer/sessions",
    requireUser,
    requireRole("trainer"),
    async (req, res) => {
      const {
        programId,
        title,
        startsAt,
        endsAt,
        location = "",
      } = req.body || {};
      if (
        !programId ||
        !String(title || "").trim() ||
        !startsAt ||
        !endsAt ||
        new Date(endsAt) <= new Date(startsAt)
      )
        return res
          .status(400)
          .json({ error: "Program, title, and valid times are required" });
      const assigned = await pool.query(
        `select 1 from program_trainers where program_id = $1 and trainer_id = $2`,
        [programId, req.user.id],
      );
      if (!assigned.rows[0])
        return res
          .status(403)
          .json({ error: "You are not assigned to this program" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const { rows } = await client.query(
          `insert into sessions (program_id, title, starts_at, ends_at, location) values ($1,$2,$3,$4,$5) returning id, program_id, title, starts_at, ends_at, location`,
          [programId, title.trim(), startsAt, endsAt, location],
        );
        await client.query(
          `insert into session_trainers (session_id, trainer_id) values ($1, $2)`,
          [rows[0].id, req.user.id],
        );
        await client.query("commit");
        res.status(201).json(rows[0]);
      } catch (error) {
        await client.query("rollback");
        throw error;
      } finally {
        await client.release();
      }
    },
  );

  app.get(
    "/api/trainer/sessions/:id/attendance",
    requireUser,
    requireRole("trainer"),
    async (req, res) => {
      const allowed = await pool.query(
        `select 1 from session_trainers where session_id = $1 and trainer_id = $2`,
        [req.params.id, req.user.id],
      );
      if (!allowed.rows[0])
        return res.status(403).json({ error: "Session access required" });
      const { rows } = await pool.query(
        `select p.full_name as trainee, a.public_id, at.status, at.checked_in_at from attendance at join accounts a on a.id = at.trainee_id join profiles p on p.account_id = a.id where at.session_id = $1 order by at.checked_in_at desc`,
        [req.params.id],
      );
      res.json(rows);
    },
  );

  app.patch(
    "/api/trainer/sessions/:id",
    requireUser,
    requireRole("trainer"),
    async (req, res) => {
      const { title, startsAt, endsAt, location = "" } = req.body || {};
      if (!startsAt || !endsAt || new Date(endsAt) <= new Date(startsAt))
        return res
          .status(400)
          .json({ error: "Use a valid start and end time" });
      const { rows } = await pool.query(
        `update sessions s set title = coalesce(nullif($1,''), s.title), starts_at = $2, ends_at = $3, location = $4 where s.id = $5 and exists (select 1 from session_trainers st where st.session_id = s.id and st.trainer_id = $6) returning s.id, s.program_id, s.title, s.starts_at, s.ends_at, s.location`,
        [
          String(title || "").trim(),
          startsAt,
          endsAt,
          location,
          req.params.id,
          req.user.id,
        ],
      );
      if (!rows[0]) return res.status(404).json({ error: "Session not found" });
      res.json(rows[0]);
    },
  );

  app.post(
    "/api/assessments/:id/file-submission",
    requireUser,
    express.raw({ type: "*/*", limit: "100mb" }),
    async (req, res) => {
      if (req.user.role !== "trainee")
        return res.status(403).json({ error: "Trainee access required" });
      const access = await pool.query(
        `select a.id from assessments a join enrollments e on e.program_id = a.program_id and e.trainee_id = $2 and e.status in ('offered','enrolled') where a.id = $1 and a.kind = 'exercise' and a.is_published and a.is_open and not a.is_finalized`,
        [req.params.id, req.user.id],
      );
      if (!access.rows[0])
        return res.status(400).json({ error: "Exercise is not available" });
      const fileName = String(req.headers["x-file-name"] || "")
        .trim()
        .replace(/[^a-zA-Z0-9._ -]/g, "");
      if (!fileName || !req.body?.length)
        return res.status(400).json({ error: "File is required" });
      const allowed =
        /\.(ppt|pptx|pdf|doc|docx|xls|xlsx|csv|txt|png|jpg|jpeg|webp|zip)$/i;
      if (!allowed.test(fileName))
        return res.status(400).json({ error: "Unsupported file type" });
      const storageKey = `${crypto.randomUUID()}-${fileName}`;
      await fileStore.put(
        storageKey,
        req.body,
        req.headers["content-type"] || "application/octet-stream",
      );
      const inserted = await pool.query(
        `insert into assessment_submissions (assessment_id, trainee_id, responses) values ($1,$2,$3) on conflict (assessment_id, trainee_id) do nothing returning id`,
        [req.params.id, req.user.id, JSON.stringify({ fileName, storageKey })],
      );
      if (!inserted.rows[0]) {
        await fileStore.delete(storageKey);
        return res
          .status(409)
          .json({ error: "Assessment was already submitted" });
      }
      res.status(201).json({ ok: true, fileName });
    },
  );

  app.get(
    "/api/assessments/:id/submissions/:submissionId/file",
    requireUser,
    async (req, res) => {
      if (!["admin", "trainer"].includes(req.user.role))
        return res.status(403).json({ error: "Staff access required" });
      const { rows } = await pool.query(
        `select a.program_id, s.responses ->> 'fileName' as file_name, s.responses ->> 'storageKey' as storage_key from assessments a join assessment_submissions s on s.assessment_id = a.id where a.id = $1 and s.id = $2 and a.kind = 'exercise'`,
        [req.params.id, req.params.submissionId],
      );
      const submission = rows[0];
      if (!submission?.storage_key || !submission.file_name)
        return res.status(404).json({ error: "Exercise file not found" });
      if (req.user.role === "trainer") {
        const assignment = await pool.query(
          `select 1 from program_trainers where program_id = $1 and trainer_id = $2`,
          [submission.program_id, req.user.id],
        );
        if (!assignment.rows[0])
          return res.status(403).json({ error: "Program assignment required" });
      }
      if (path.basename(submission.storage_key) !== submission.storage_key)
        return res.status(404).json({ error: "Exercise file not found" });
      res
        .attachment(submission.file_name)
        .send(await fileStore.get(submission.storage_key));
    },
  );

  app.post(
    "/api/assessments/:id/submissions",
    requireUser,
    async (req, res) => {
      if (req.user.role !== "trainee")
        return res.status(403).json({ error: "Trainee access required" });
      const { responses = {} } = req.body || {};
      const { rows } = await pool.query(
        `select a.id, a.program_id from assessments a join enrollments e on e.program_id = a.program_id and e.trainee_id = $2 and e.status = 'enrolled' where a.id = $1 and a.is_published and a.is_open and not a.is_finalized`,
        [req.params.id, req.user.id],
      );
      if (!rows[0])
        return res.status(400).json({ error: "Form is not available" });
      const questions = await pool.query(
        `select id, type, is_required, correct_answer, points from questions where assessment_id = $1 order by position`,
        [req.params.id],
      );
      const missing = questions.rows.filter(
        (question) =>
          question.is_required &&
          (responses[question.id] === undefined ||
            responses[question.id] === null ||
            String(responses[question.id]).trim() === ""),
      );
      if (missing.length)
        return res.status(400).json({
          error: "Complete all required questions",
          questionIds: missing.map((question) => question.id),
        });
      const autoQuestions = questions.rows.filter(
        (question) => question.type === "single_choice",
      );
      const autoMax = autoQuestions.reduce(
        (sum, question) => sum + Number(question.points || 0),
        0,
      );
      const autoScore = autoQuestions.reduce(
        (sum, question) =>
          sum +
          (String(responses[question.id] ?? "") ===
          String(question.correct_answer ?? "")
            ? Number(question.points || 0)
            : 0),
        0,
      );
      const autoGrades = Object.fromEntries(
        autoQuestions.map((question) => [
          question.id,
          String(responses[question.id] ?? "") ===
          String(question.correct_answer ?? "")
            ? Number(question.points || 0)
            : 0,
        ]),
      );
      const inserted = await pool.query(
        `insert into assessment_submissions (assessment_id, trainee_id, responses, grades, score, max_score, graded_at) values ($1,$2,$3,$4,$5,$6,case when $6 > 0 and $6 = (select coalesce(sum(points) filter (where type = 'single_choice'),0) from questions where assessment_id = $1) then now() else null end) on conflict (assessment_id, trainee_id) do nothing returning id`,
        [
          req.params.id,
          req.user.id,
          responses,
          JSON.stringify(autoGrades),
          autoScore,
          autoMax,
        ],
      );
      if (!inserted.rows[0])
        return res
          .status(409)
          .json({ error: "Assessment was already submitted" });
      res.status(201).json({ ok: true });
    },
  );

  app.get("/api/assessments/:id/questions", requireUser, async (req, res) => {
    if (req.user.role === "trainer") {
      const access = await pool.query(
        `select 1 from assessments a join program_trainers pt on pt.program_id = a.program_id where a.id = $1 and pt.trainer_id = $2`,
        [req.params.id, req.user.id],
      );
      if (!access.rows[0])
        return res.status(403).json({ error: "Program assignment required" });
    }
    if (req.user.role === "trainee") {
      const access = await pool.query(
        `select 1 from assessments a join enrollments e on e.program_id = a.program_id and e.trainee_id = $2 and e.status in ('offered','enrolled') where a.id = $1 and a.is_published = true`,
        [req.params.id, req.user.id],
      );
      if (!access.rows[0])
        return res.status(403).json({ error: "Assessment access required" });
    } else if (req.user.role !== "admin" && req.user.role !== "trainer") {
      return res.status(403).json({ error: "Assessment access required" });
    }
    const { rows } = await pool.query(
      `select id, position, prompt, type, options, ${req.user.role === "trainee" ? "" : "correct_answer, points,"} is_required from questions where assessment_id = $1 order by position`,
      [req.params.id],
    );
    res.json(rows);
  });

  app.post(
    "/api/assessments/:id/questions",
    requireUser,
    requireRole("admin", "trainer"),
    async (req, res) => {
      if (
        !(await assessmentAssignment(pool, {
          assessmentId: req.params.id,
          user: req.user,
        }))
      )
        return res
          .status(403)
          .json({ error: "Assessment assignment required" });
      const {
        prompt,
        type = "short_text",
        options = [],
        correctAnswer = "",
        points = 1,
        required = true,
      } = req.body || {};
      if (
        !String(prompt || "").trim() ||
        !["single_choice", "short_text", "rating"].includes(type)
      )
        return res
          .status(400)
          .json({ error: "Question and input type are required" });
      const cleanOptions = Array.isArray(options)
        ? options.map((value) => String(value).trim()).filter(Boolean)
        : [];
      const answerKey = String(correctAnswer || "").trim();
      if (type === "single_choice" && cleanOptions.length < 2)
        return res.status(400).json({ error: "Add at least two choices" });
      if (type === "single_choice" && !cleanOptions.includes(answerKey))
        return res.status(400).json({ error: "Select the correct answer" });
      const existingSubmission = await pool.query(
        `select 1 from assessment_submissions where assessment_id = $1 limit 1`,
        [req.params.id],
      );
      if (existingSubmission.rows[0])
        return res
          .status(409)
          .json({ error: "Questions are locked after submission" });
      const { rows } = await pool.query(
        `insert into questions (assessment_id, position, prompt, type, options, correct_answer, points, is_required) values ($1, coalesce((select max(position) + 1 from questions where assessment_id = $1), 1), $2, $3, $4::jsonb, $5, $6, $7) returning id, position, prompt, type, options, correct_answer, points, is_required`,
        [
          req.params.id,
          prompt.trim(),
          type,
          JSON.stringify(cleanOptions),
          type === "rating" ? null : answerKey || null,
          Math.max(0, Number(points) || 0),
          required,
        ],
      );
      res.status(201).json(rows[0]);
    },
  );

  app.patch(
    "/api/assessments/:id",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { title, instructions = "" } = req.body || {};
      if (!String(title || "").trim())
        return res.status(400).json({ error: "Title is required" });
      const { rows } = await pool.query(
        `update assessments set title = $1, instructions = $2 where id = $3 returning id, kind, title, instructions, is_published, is_open, is_finalized, created_at`,
        [String(title).trim(), String(instructions), req.params.id],
      );
      if (!rows[0])
        return res.status(404).json({ error: "Assessment not found" });
      res.json(rows[0]);
    },
  );
  app.delete(
    "/api/assessments/:id",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const client = await pool.connect();
      try {
        await client.query("begin");
        await client.query(
          "delete from assessment_submissions where assessment_id = $1",
          [req.params.id],
        );
        await client.query("delete from questions where assessment_id = $1", [
          req.params.id,
        ]);
        const result = await client.query(
          "delete from assessments where id = $1",
          [req.params.id],
        );
        if (!result.rowCount) {
          await client.query("rollback");
          return res.status(404).json({ error: "Assessment not found" });
        }
        await client.query("commit");
        res.status(204).end();
      } catch (error) {
        await client.query("rollback");
        console.error("Could not delete assessment:", error.message);
        res
          .status(500)
          .json({ error: error.message || "Could not delete assessment" });
      } finally {
        await client.release();
      }
    },
  );

  app.patch(
    "/api/assessments/:assessmentId/questions/:id",
    requireUser,
    requireRole("admin", "trainer"),
    async (req, res) => {
      if (
        !(await assessmentAssignment(pool, {
          assessmentId: req.params.assessmentId,
          user: req.user,
        }))
      )
        return res
          .status(403)
          .json({ error: "Assessment assignment required" });
      const {
        prompt,
        type = "short_text",
        options = [],
        correctAnswer = "",
        points = 1,
        required = true,
      } = req.body || {};
      const clean = Array.isArray(options)
        ? options.map((value) => String(value).trim()).filter(Boolean)
        : [];
      const answerKey = String(correctAnswer || "").trim();
      if (!String(prompt || "").trim())
        return res.status(400).json({ error: "Question is required" });
      if (
        !["single_choice", "short_text", "rating"].includes(type) ||
        (type === "single_choice" &&
          (clean.length < 2 || !clean.includes(answerKey)))
      )
        return res
          .status(400)
          .json({ error: "Set valid choices and a correct answer" });
      const existingSubmission = await pool.query(
        `select 1 from assessment_submissions where assessment_id = $1 limit 1`,
        [req.params.assessmentId],
      );
      if (existingSubmission.rows[0])
        return res
          .status(409)
          .json({ error: "Questions are locked after submission" });
      const { rows } = await pool.query(
        `update questions set prompt = $1, type = $2, options = $3::jsonb, correct_answer = $4, points = $5, is_required = $6 where id = $7 and assessment_id = $8 returning id, position, prompt, type, options, correct_answer, points, is_required`,
        [
          String(prompt).trim(),
          type,
          JSON.stringify(clean),
          type === "rating" ? null : answerKey || null,
          Math.max(0, Number(points) || 0),
          required,
          req.params.id,
          req.params.assessmentId,
        ],
      );
      if (!rows[0])
        return res.status(404).json({ error: "Question not found" });
      res.json(rows[0]);
    },
  );

  app.get("/api/assessments/:id/submissions", requireUser, async (req, res) => {
    if (req.user.role === "trainer") {
      const access = await pool.query(
        `select 1 from assessments a join program_trainers pt on pt.program_id = a.program_id where a.id = $1 and pt.trainer_id = $2 and a.kind in ('test', 'exercise')`,
        [req.params.id, req.user.id],
      );
      if (!access.rows[0])
        return res.status(403).json({ error: "Program assignment required" });
    } else if (req.user.role !== "admin") {
      return res.status(403).json({ error: "Admin access required" });
    }
    const { rows } = await pool.query(
      `select s.id, a.public_id, p.full_name as trainee, case when form.kind = 'exercise' then jsonb_build_object('fileName', s.responses ->> 'fileName') else s.responses end as responses, s.grades, s.score, s.max_score, s.graded_at, s.submitted_at from assessment_submissions s join assessments form on form.id = s.assessment_id join accounts a on a.id = s.trainee_id join profiles p on p.account_id = s.trainee_id where s.assessment_id = $1 order by s.submitted_at desc`,
      [req.params.id],
    );
    res.json(rows);
  });

  app.patch(
    "/api/assessments/:id/submissions/:submissionId/grade",
    requireUser,
    requireRole("admin", "trainer"),
    async (req, res) => {
      if (
        !(await assessmentAssignment(pool, {
          assessmentId: req.params.id,
          user: req.user,
        }))
      )
        return res
          .status(403)
          .json({ error: "Assessment assignment required" });
      const { manualScores = {} } = req.body || {};
      const client = await pool.connect();
      try {
        await client.query("begin");
        const submissionResult = await client.query(
          `select id, responses from assessment_submissions where id = $1 and assessment_id = $2 for update`,
          [req.params.submissionId, req.params.id],
        );
        if (!submissionResult.rows[0]) {
          await client.query("rollback");
          return res.status(404).json({ error: "Submission not found" });
        }
        const { rows: questions } = await client.query(
          `select id, type, correct_answer, points from questions where assessment_id = $1 order by position`,
          [req.params.id],
        );
        if (
          !questions.some((question) =>
            ["single_choice", "short_text"].includes(question.type),
          )
        ) {
          await client.query("rollback");
          return res
            .status(400)
            .json({ error: "Add scorable questions before marking" });
        }
        const responses = submissionResult.rows[0].responses || {};
        const grades = {};
        let score = 0;
        let maxScore = 0;
        for (const question of questions) {
          if (!["single_choice", "short_text"].includes(question.type))
            continue;
          if (question.type === "single_choice" && !question.correct_answer) {
            await client.query("rollback");
            return res
              .status(400)
              .json({ error: "Set every correct answer first" });
          }
          const points = Number(question.points) || 0;
          maxScore += points;
          let awarded = 0;
          if (question.type === "single_choice") {
            awarded =
              String(responses[question.id] ?? "") ===
              String(question.correct_answer ?? "")
                ? points
                : 0;
          } else {
            const requested = Number(manualScores[question.id]);
            if (
              !Number.isFinite(requested) ||
              requested < 0 ||
              requested > points
            ) {
              await client.query("rollback");
              return res.status(400).json({
                error: `Enter a mark from 0 to ${points} for each text answer`,
              });
            }
            awarded = requested;
          }
          grades[question.id] = awarded;
          score += awarded;
        }
        const { rows } = await client.query(
          `update assessment_submissions set grades = $1::jsonb, score = $2, max_score = $3, graded_at = now() where id = $4 returning id, score, max_score, graded_at`,
          [JSON.stringify(grades), score, maxScore, req.params.submissionId],
        );
        await client.query("commit");
        res.json(rows[0]);
      } catch (error) {
        await client.query("rollback");
        throw error;
      } finally {
        await client.release();
      }
    },
  );

  app.get("/api/assessments/:id/results", requireUser, async (req, res) => {
    if (req.user.role !== "trainee")
      return res.status(403).json({ error: "Trainee access required" });
    const { rows } = await pool.query(
      `select s.score, s.max_score, s.graded_at, q.id as question_id, q.prompt, q.type, q.correct_answer, case when q.type = 'rating' then 0 else q.points end as points, s.responses ->> q.id::text as answer, coalesce((s.grades ->> q.id::text)::numeric, 0) as awarded from assessment_submissions s join assessments a on a.id = s.assessment_id join enrollments e on e.program_id = a.program_id and e.trainee_id = s.trainee_id and e.status = 'enrolled' join questions q on q.assessment_id = a.id where s.assessment_id = $1 and s.trainee_id = $2 and s.graded_at is not null and a.results_published order by q.position`,
      [req.params.id, req.user.id],
    );
    if (!rows.length)
      return res.status(404).json({ error: "Results are not available yet" });
    res.json({
      score: rows[0].score,
      maxScore: rows[0].max_score,
      gradedAt: rows[0].graded_at,
      answers: rows.map(
        ({
          question_id,
          prompt,
          type,
          correct_answer,
          points,
          answer,
          awarded,
        }) => ({
          id: question_id,
          prompt,
          type,
          correctAnswer: correct_answer,
          answer,
          points,
          awarded,
        }),
      ),
    });
  });

  app.get(
    "/api/programs/:id/feedback",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `select f.id, f.response, f.submitted_at, p.full_name as trainee from feedback f join profiles p on p.account_id = f.trainee_id where f.program_id = $1 order by f.submitted_at desc`,
        [req.params.id],
      );
      res.json(rows);
    },
  );

  app.get(
    "/api/programs/:id/sessions",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `select s.id, s.program_id, p.title as program, s.title, s.starts_at, s.ends_at, s.location, s.description, s.status, s.sort_order, s.check_in_is_open, s.check_in_opened_at, s.check_in_closed_at, s.attendance_submitted_at,
          coalesce((select array_agg(st.trainer_id order by trp.full_name) from session_trainers st join accounts tra on tra.id=st.trainer_id join profiles trp on trp.account_id=tra.id where st.session_id=s.id),'{}') as trainer_ids,
          coalesce((select array_agg(trp.full_name order by trp.full_name) from session_trainers st join accounts tra on tra.id=st.trainer_id join profiles trp on trp.account_id=tra.id where st.session_id=s.id),'{}') as trainer_names
        from sessions s join programs p on p.id = s.program_id where s.program_id = $1 order by s.sort_order, s.starts_at`,
        [req.params.id],
      );
      res.json(rows);
    },
  );

  app.post(
    "/api/programs/:id/sessions",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const {
        title,
        startsAt,
        endsAt,
        location = "",
        description = "",
        trainerIds = [],
        staffIds = [],
      } = req.body || {};
      if (
        !String(title || "").trim() ||
        !startsAt ||
        !endsAt ||
        new Date(endsAt) <= new Date(startsAt)
      )
        return res
          .status(400)
          .json({ error: "Title and valid times are required" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const requestedTrainerIds = [
          ...new Set(Array.isArray(trainerIds) ? trainerIds.map(String) : []),
        ];
        if (trainerIds != null && !Array.isArray(trainerIds)) {
          await client.query("rollback");
          return res
            .status(400)
            .json({ error: "Trainer assignments are invalid" });
        }
        if (
          requestedTrainerIds.some(
            (id) =>
              !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
                id,
              ),
          )
        ) {
          await client.query("rollback");
          return res
            .status(400)
            .json({ error: "Trainer assignments are invalid" });
        }
        if (requestedTrainerIds.length) {
          const eligible = await client.query(
            `select pt.trainer_id from program_trainers pt join accounts a on a.id=pt.trainer_id where pt.program_id=$1 and pt.trainer_id=any($2::uuid[]) and a.role='trainer' and a.is_active`,
            [req.params.id, requestedTrainerIds],
          );
          if (eligible.rows.length !== requestedTrainerIds.length) {
            await client.query("rollback");
            return res.status(400).json({
              error: "Assign only active trainers from this program",
            });
          }
        }
        const session = await client.query(
          `insert into sessions (program_id, title, starts_at, ends_at, location, description, status) values ($1,$2,$3,$4,$5,$6,'scheduled') returning *`,
          [
            req.params.id,
            title.trim(),
            startsAt,
            endsAt,
            location,
            description,
          ],
        );
        for (const trainerId of requestedTrainerIds)
          await client.query(
            `insert into session_trainers (session_id, trainer_id) values ($1,$2) on conflict do nothing`,
            [session.rows[0].id, trainerId],
          );
        for (const staffId of Array.isArray(staffIds) ? staffIds : [])
          await client.query(
            `insert into session_staff (session_id, staff_id, assigned_by) select $1, id, $3 from accounts where id = $2 and role = 'staff' and is_active and exists (select 1 from program_staff where program_id = $4 and staff_id = id) on conflict do nothing`,
            [session.rows[0].id, staffId, req.user.id, req.params.id],
          );
        await client.query("commit");
        res.status(201).json(session.rows[0]);
      } catch (error) {
        await client.query("rollback");
        res.status(500).json({ error: "Could not create session" });
      } finally {
        await client.release();
      }
    },
  );

  app.patch(
    "/api/sessions/:id",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const {
        title,
        startsAt,
        endsAt,
        location,
        description,
        status,
        trainerIds,
      } = req.body || {};
      if (
        status &&
        !["scheduled", "confirmed", "completed", "cancelled"].includes(status)
      )
        return res.status(400).json({ error: "Invalid session status" });
      if (
        (startsAt && !endsAt) ||
        (!startsAt && endsAt) ||
        (startsAt &&
          (!Number.isFinite(new Date(startsAt).getTime()) ||
            !Number.isFinite(new Date(endsAt).getTime()) ||
            new Date(endsAt) <= new Date(startsAt)))
      )
        return res
          .status(400)
          .json({ error: "End time must be after start time" });
      if (trainerIds != null && !Array.isArray(trainerIds))
        return res
          .status(400)
          .json({ error: "Trainer assignments are invalid" });
      if (
        trainerIds?.some(
          (id) =>
            typeof id !== "string" ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
              id,
            ),
        )
      )
        return res
          .status(400)
          .json({ error: "Trainer assignments are invalid" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const session = await client.query(
          "select id,program_id from sessions where id=$1 for update",
          [req.params.id],
        );
        if (!session.rows[0]) {
          await client.query("rollback");
          return res.status(404).json({ error: "Session not found" });
        }
        const requestedTrainerIds =
          trainerIds == null ? null : [...new Set(trainerIds.map(String))];
        if (requestedTrainerIds?.length) {
          const eligible = await client.query(
            `select pt.trainer_id from program_trainers pt join accounts a on a.id=pt.trainer_id where pt.program_id=$1 and pt.trainer_id=any($2::uuid[]) and a.role='trainer' and a.is_active`,
            [session.rows[0].program_id, requestedTrainerIds],
          );
          if (eligible.rows.length !== requestedTrainerIds.length) {
            await client.query("rollback");
            return res.status(400).json({
              error: "Assign only active trainers from this program",
            });
          }
        }
        const { rows } = await client.query(
          `update sessions set title = coalesce(nullif($1,''), title), starts_at = coalesce($2, starts_at), ends_at = coalesce($3, ends_at), location = coalesce($4, location), description = coalesce($5, description), status = coalesce($6::session_status, status) where id = $7 returning *`,
          [
            title,
            startsAt,
            endsAt,
            location,
            description,
            status || null,
            req.params.id,
          ],
        );
        if (requestedTrainerIds !== null) {
          await client.query(
            "delete from session_trainers where session_id=$1",
            [req.params.id],
          );
          for (const trainerId of requestedTrainerIds)
            await client.query(
              "insert into session_trainers(session_id,trainer_id) values($1,$2)",
              [req.params.id, trainerId],
            );
        }
        await client.query("commit");
        res.json(rows[0]);
      } catch (error) {
        await client.query("rollback").catch(() => {});
        res.status(500).json({ error: "Could not update session" });
      } finally {
        await client.release();
      }
    },
  );

  app.patch(
    "/api/trainer/sessions/:id/status",
    requireUser,
    requireRole("trainer"),
    async (req, res) => {
      if (!["confirmed", "completed"].includes(req.body?.status))
        return res.status(400).json({
          error: "Trainer can confirm or complete an assigned session",
        });
      const { rows } = await pool.query(
        `update sessions set status = $1 where id = $2 and exists (select 1 from session_trainers where session_id = $2 and trainer_id = $3) and status <> 'cancelled' returning id, status`,
        [req.body.status, req.params.id, req.user.id],
      );
      if (!rows[0])
        return res.status(404).json({ error: "Assigned session not found" });
      res.json(rows[0]);
    },
  );

  app.patch(
    "/api/programs/:id/sessions/order",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { sessionIds = [] } = req.body || {};
      if (!Array.isArray(sessionIds))
        return res.status(400).json({ error: "Session order is required" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        for (const [index, id] of sessionIds.entries())
          await client.query(
            `update sessions set sort_order = $1 where id = $2 and program_id = $3`,
            [index, id, req.params.id],
          );
        await client.query("commit");
        res.json({ ok: true });
      } catch {
        await client.query("rollback");
        res.status(500).json({ error: "Could not save session order" });
      } finally {
        await client.release();
      }
    },
  );

  app.post(
    "/api/sessions/:id/check-in/open",
    requireUser,
    requireRole("admin", "staff"),
    async (req, res) => {
      if (
        req.user.role === "staff" &&
        !(await sessionAccess(pool, {
          sessionId: req.params.id,
          user: req.user,
        }))
      )
        return res.status(403).json({ error: "Session assignment required" });
      const token = crypto.randomBytes(24).toString("hex");
      const expires = new Date(Date.now() + 5 * 60 * 1000);
      const client = await pool.connect();
      try {
        await client.query("begin");
        const session = await client.query(
          `update sessions set check_in_is_open = true, check_in_opened_at = now(), check_in_closed_at = null, attendance_submitted_at = null, attendance_submitted_by = null where id = $1 and status <> 'cancelled' returning id`,
          [req.params.id],
        );
        if (!session.rows[0]) {
          await client.query("rollback");
          return res
            .status(409)
            .json({ error: "Cancelled or missing session" });
        }
        await client.query(
          `insert into check_in_tokens (session_id, token_hash, expires_at) values ($1, $2, $3)`,
          [req.params.id, hashToken(token), expires],
        );
        await client.query("commit");
        res.json({ token, expiresAt: expires.toISOString() });
      } catch (error) {
        await client.query("rollback");
        res.status(500).json({ error: "Could not open check-in" });
      } finally {
        await client.release();
      }
    },
  );

  app.post("/api/check-in", requireUser, async (req, res) => {
    if (req.user.role !== "trainee")
      return res.status(403).json({ error: "Trainee access required" });
    const { token } = req.body || {};
    const { rows } = await pool.query(
      `select t.session_id, s.program_id from check_in_tokens t join sessions s on s.id = t.session_id join enrollments e on e.program_id = s.program_id and e.trainee_id = $2 and e.status = 'enrolled' where t.token_hash = $1 and t.expires_at > now() and t.revoked_at is null and s.check_in_is_open and s.status <> 'cancelled'`,
      [hashToken(String(token || "")), req.user.id],
    );
    if (!rows[0])
      return res.status(400).json({ error: "QR is invalid or expired" });
    const client = await pool.connect();
    try {
      await client.query("begin");
      const row = await recordAttendance(client, {
        sessionId: rows[0].session_id,
        traineeId: req.user.id,
        status: "present",
        source: "qr",
        recordedBy: req.user.id,
      });
      await client.query("commit");
      res.json({ ok: true, attendance: row });
    } catch (error) {
      await client.query("rollback").catch(() => {});
      res
        .status(error.status || 400)
        .json({ error: error.message || "Could not record attendance" });
    } finally {
      await client.release();
    }
  });

  app.post(
    "/api/sessions/:id/attendance/scan",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { traineeId } = req.body || {};
      if (
        typeof traineeId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          traineeId,
        )
      )
        return res
          .status(400)
          .json({ error: "Use the attendance QR, not the personal login QR." });
      const { rows } = await pool.query(
        `select s.id from sessions s join enrollments e on e.program_id = s.program_id and e.trainee_id = $2 and e.status = 'enrolled' where s.id = $1`,
        [req.params.id, traineeId],
      );
      if (!rows[0])
        return res
          .status(400)
          .json({ error: "Trainee is not enrolled in this program" });
      if (
        !(await sessionAccess(pool, {
          sessionId: req.params.id,
          user: req.user,
        }))
      )
        return res.status(403).json({ error: "Session access required" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const session = await client.query(
          `select check_in_is_open, attendance_submitted_at from sessions where id = $1 for update`,
          [req.params.id],
        );
        if (
          !session.rows[0]?.check_in_is_open ||
          session.rows[0].attendance_submitted_at
        ) {
          await client.query("rollback");
          return res.status(409).json({ error: "Attendance is not open" });
        }
        const row = await recordAttendance(client, {
          sessionId: req.params.id,
          traineeId,
          status: "present",
          source: "qr",
          recordedBy: req.user.id,
        });
        await client.query("commit");
        res.json({ ok: true, attendance: row });
      } catch (error) {
        await client.query("rollback").catch(() => {});
        res
          .status(error.status || 400)
          .json({ error: error.message || "Could not record attendance" });
      } finally {
        await client.release();
      }
    },
  );

  app.get(
    "/api/programs/:id/attendance",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `select s.id as session_id, s.title as session, p.full_name as trainee, a.email, a.public_id, at.status, at.checked_in_at, at.recorded_at, at.source, case when s.status = 'cancelled' then 'Cancelled' when at.status is not null then initcap(at.status::text) when not s.check_in_is_open then 'Upcoming' when s.attendance_submitted_at is not null then 'Absent' else 'Unmarked' end as attendance_state from sessions s join enrollments e on e.program_id = s.program_id and e.status = 'enrolled' join accounts a on a.id = e.trainee_id join profiles p on p.account_id = e.trainee_id left join attendance at on at.session_id = s.id and at.trainee_id = e.trainee_id where s.program_id = $1 and s.status <> 'cancelled' order by s.starts_at, p.full_name`,
        [req.params.id],
      );
      res.json(rows);
    },
  );

  app.get(
    "/api/programs/:id/attendance.csv",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `select s.title as session, p.full_name as trainee, a.email, a.public_id, case when s.status = 'cancelled' then 'Cancelled' when at.status is not null then at.status::text when not s.check_in_is_open then 'upcoming' when s.attendance_submitted_at is not null then 'absent' else 'unmarked' end as status, at.checked_in_at, at.recorded_at, at.source from sessions s join enrollments e on e.program_id = s.program_id and e.status = 'enrolled' join accounts a on a.id = e.trainee_id join profiles p on p.account_id = e.trainee_id left join attendance at on at.session_id = s.id and at.trainee_id = e.trainee_id where s.program_id = $1 order by s.starts_at, p.full_name`,
        [req.params.id],
      );
      const escape = (value) =>
        `"${String(value ?? "").replaceAll('"', '""')}"`;
      const csv = [
        "Session,Trainee,Email,Participant ID,Status,Check-in time,Recorded at,Source",
        ...rows.map((row) =>
          [
            row.session,
            row.trainee,
            row.email,
            row.public_id,
            row.status,
            row.checked_in_at ? new Date(row.checked_in_at).toISOString() : "",
            row.recorded_at ? new Date(row.recorded_at).toISOString() : "",
            row.source,
          ]
            .map(escape)
            .join(","),
        ),
      ].join("\n");
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${String(req.params.id)}-attendance.csv"`,
      );
      res.send(csv);
    },
  );

  function registrationAnswerIsValid(question, value) {
    const options = (question.options || []).map((option) => option.value);
    if (
      question.field_type === "short_text" ||
      question.field_type === "long_text"
    )
      return typeof value === "string";
    if (question.field_type === "number")
      return value !== "" && Number.isFinite(Number(value));
    if (question.field_type === "date")
      return typeof value === "string" && !Number.isNaN(Date.parse(value));
    if (question.field_type === "multiple_choice")
      return (
        Array.isArray(value) &&
        value.every((item) => options.includes(String(item)))
      );
    return options.includes(String(value));
  }

  async function registrationQuestions(db, versionId) {
    const { rows } = await db.query(
      `select id, position, field_type, prompt, is_required from registration_questions where version_id = $1 order by position`,
      [versionId],
    );
    for (const question of rows) {
      const options = await db.query(
        `select id, position, label, value from registration_question_options where question_id = $1 order by position`,
        [question.id],
      );
      question.options = options.rows;
    }
    return rows;
  }

  async function ensureDefaultRegistrationForm(programId, requestedBy) {
    const client = await pool.connect();
    try {
      await client.query("begin");
      const program = await client.query(
        `select id from programs where id = $1`,
        [programId],
      );
      if (!program.rows[0]) {
        await client.query("rollback");
        return null;
      }
      const actor = requestedBy
        ? { id: requestedBy }
        : (
            await client.query(
              `select id from accounts where role = 'admin' and is_active = true order by created_at limit 1`,
            )
          ).rows[0];
      if (!actor?.id) {
        await client.query("rollback");
        return null;
      }
      await client.query(
        `insert into registration_forms (program_id, title, description, created_by) values ($1, $2, $3, $4) on conflict (program_id) do nothing`,
        [
          programId,
          defaultRegistrationForm.title,
          defaultRegistrationForm.description,
          actor.id,
        ],
      );
      const form = await client.query(
        `select id from registration_forms where program_id = $1 for update`,
        [programId],
      );
      const questions = defaultRegistrationForm.questions;
      const latest = await client.query(
        `select id, version_number, status from registration_form_versions where form_id = $1 order by version_number desc limit 1`,
        [form.rows[0].id],
      );
      if (latest.rows[0]) {
        if (
          latest.rows[0].status === "published" &&
          Number(latest.rows[0].version_number) === 1
        ) {
          const existingQuestions = await client.query(
            `select id, position, prompt, field_type, is_required from registration_questions where version_id = $1 order by position`,
            [latest.rows[0].id],
          );
          const isLegacyDefault =
            existingQuestions.rows.length === questions.length &&
            existingQuestions.rows.every((item, index) => {
              const expected = questions[index];
              return (
                Number(item.position) === index + 1 &&
                item.prompt === expected.prompt &&
                item.is_required === expected.required &&
                item.field_type ===
                  (expected.prompt === questions[0].prompt
                    ? "short_text"
                    : expected.fieldType)
              );
            });
          if (isLegacyDefault) {
            const upgraded = await client.query(
              `insert into registration_form_versions (form_id, version_number, status, created_by, published_at) values ($1, 2, 'published', $2, now()) returning id`,
              [form.rows[0].id, actor.id],
            );
            await client.query(
              `insert into registration_questions (version_id, position, field_type, prompt, is_required) select $1, position, case when prompt = $3 then $4 else field_type end, prompt, is_required from registration_questions where version_id = $2 order by position`,
              [
                upgraded.rows[0].id,
                latest.rows[0].id,
                questions[0].prompt,
                questions[0].fieldType,
              ],
            );
            await client.query(
              `insert into registration_question_options (question_id, position, label, value) select newq.id, oldo.position, oldo.label, oldo.value from registration_questions oldq join registration_question_options oldo on oldo.question_id = oldq.id join registration_questions newq on newq.version_id = $1 and newq.position = oldq.position where oldq.version_id = $2`,
              [upgraded.rows[0].id, latest.rows[0].id],
            );
            const gender = await client.query(
              `select id from registration_questions where version_id = $1 and prompt = $2`,
              [upgraded.rows[0].id, questions[0].prompt],
            );
            for (const [position, option] of questions[0].options.entries()) {
              await client.query(
                `insert into registration_question_options (question_id, position, label, value) values ($1, $2, $3, $3)`,
                [gender.rows[0].id, position, option],
              );
            }
            await client.query(
              `update registration_form_versions set status = 'closed', closed_at = now() where id = $1 and status = 'published'`,
              [latest.rows[0].id],
            );
            await client.query("commit");
            return { formId: form.rows[0].id, versionId: upgraded.rows[0].id };
          }
        }
        await client.query("commit");
        return { formId: form.rows[0].id, versionId: latest.rows[0].id };
      }
      const version = await client.query(
        `insert into registration_form_versions (form_id, version_number, status, created_by, published_at) values ($1, 1, 'published', $2, now()) returning id`,
        [form.rows[0].id, actor.id],
      );
      for (const [index, question] of questions.entries()) {
        const inserted = await client.query(
          `insert into registration_questions (version_id, position, field_type, prompt, is_required) values ($1, $2, $3, $4, $5) returning id`,
          [
            version.rows[0].id,
            index + 1,
            question.fieldType,
            question.prompt,
            question.required,
          ],
        );
        for (const [optionPosition, option] of (
          question.options || []
        ).entries()) {
          await client.query(
            `insert into registration_question_options (question_id, position, label, value) values ($1, $2, $3, $3)`,
            [inserted.rows[0].id, optionPosition, option],
          );
        }
      }
      await client.query("commit");
      return { formId: form.rows[0].id, versionId: version.rows[0].id };
    } catch (error) {
      await client.query("rollback").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  app.get(
    "/api/programs/:id/registration",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      await ensureDefaultRegistrationForm(req.params.id, req.user.id);
      const { rows } = await pool.query(
        `select f.id, f.program_id, f.title, f.description, v.id as version_id, v.version_number, v.status, v.created_at from registration_forms f left join lateral (select * from registration_form_versions where form_id = f.id order by version_number desc limit 1) v on true where f.program_id = $1`,
        [req.params.id],
      );
      if (!rows[0]) return res.json({ form: null });
      res.json({
        form: {
          id: rows[0].id,
          program_id: rows[0].program_id,
          title: rows[0].title,
          description: rows[0].description,
        },
        version: rows[0].version_id
          ? {
              id: rows[0].version_id,
              version_number: rows[0].version_number,
              status: rows[0].status,
              created_at: rows[0].created_at,
              questions: await registrationQuestions(pool, rows[0].version_id),
            }
          : null,
      });
    },
  );

  app.post(
    "/api/programs/:id/registration",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const title = String(req.body?.title || "Registration").trim();
      const description = String(req.body?.description || "");
      const client = await pool.connect();
      try {
        await client.query("begin");
        const existing = await client.query(
          `select id from registration_forms where program_id = $1 for update`,
          [req.params.id],
        );
        let formId = existing.rows[0]?.id;
        if (formId)
          await client.query(
            `update registration_forms set title = $1, description = $2, updated_at = now() where id = $3`,
            [title, description, formId],
          );
        else {
          const created = await client.query(
            `insert into registration_forms (program_id, title, description, created_by) values ($1, $2, $3, $4) returning id`,
            [req.params.id, title, description, req.user.id],
          );
          formId = created.rows[0].id;
          await client.query(
            `insert into registration_form_versions (form_id, version_number, created_by) values ($1, 1, $2)`,
            [formId, req.user.id],
          );
        }
        await client.query("commit");
        res.status(201).json({ ok: true, formId });
      } catch (error) {
        await client.query("rollback");
        res.status(500).json({ error: "Could not save registration form" });
      } finally {
        await client.release();
      }
    },
  );

  app.post(
    "/api/programs/:id/registration/versions",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const form = await client.query(
          `select id from registration_forms where program_id = $1 for update`,
          [req.params.id],
        );
        if (!form.rows[0]) {
          await client.query("rollback");
          return res.status(404).json({ error: "Registration form not found" });
        }
        const draft = await client.query(
          `select id from registration_form_versions where form_id = $1 and status = 'draft'`,
          [form.rows[0].id],
        );
        if (draft.rows[0]) {
          await client.query("commit");
          return res.json({ id: draft.rows[0].id });
        }
        const latest = await client.query(
          `select id, version_number from registration_form_versions where form_id = $1 order by version_number desc limit 1`,
          [form.rows[0].id],
        );
        const created = await client.query(
          `insert into registration_form_versions (form_id, version_number, created_by) values ($1, $2, $3) returning id`,
          [
            form.rows[0].id,
            Number(latest.rows[0]?.version_number || 0) + 1,
            req.user.id,
          ],
        );
        if (latest.rows[0]) {
          await client.query(
            `insert into registration_questions (version_id, position, field_type, prompt, is_required) select $1, position, field_type, prompt, is_required from registration_questions where version_id = $2`,
            [created.rows[0].id, latest.rows[0].id],
          );
          await client.query(
            `insert into registration_question_options (question_id, position, label, value) select newq.id, oldo.position, oldo.label, oldo.value from registration_questions oldq join registration_question_options oldo on oldo.question_id = oldq.id join registration_questions newq on newq.version_id = $1 and newq.position = oldq.position where oldq.version_id = $2`,
            [created.rows[0].id, latest.rows[0].id],
          );
        }
        await client.query("commit");
        res.status(201).json({ id: created.rows[0].id });
      } catch (error) {
        await client.query("rollback");
        res
          .status(500)
          .json({ error: "Could not create registration version" });
      } finally {
        await client.release();
      }
    },
  );

  app.post(
    "/api/programs/:id/registration/duplicate",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const sourceProgramId = req.body?.sourceProgramId;
      if (!sourceProgramId || sourceProgramId === req.params.id)
        return res.status(400).json({ error: "Choose another program" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const source = await client.query(
          `select f.title, f.description, v.id from registration_forms f join registration_form_versions v on v.form_id = f.id where f.program_id = $1 and v.status = 'published'`,
          [sourceProgramId],
        );
        if (!source.rows[0]) {
          await client.query("rollback");
          return res
            .status(404)
            .json({ error: "Published source registration not found" });
        }
        const form = await client.query(
          `insert into registration_forms (program_id, title, description, created_by) values ($1, $2, $3, $4) on conflict (program_id) do nothing returning id`,
          [
            req.params.id,
            source.rows[0].title,
            source.rows[0].description,
            req.user.id,
          ],
        );
        if (!form.rows[0]) {
          await client.query("rollback");
          return res
            .status(409)
            .json({ error: "This program already has a registration form" });
        }
        const version = await client.query(
          `insert into registration_form_versions (form_id, version_number, created_by) values ($1, 1, $2) returning id`,
          [form.rows[0].id, req.user.id],
        );
        await client.query(
          `insert into registration_questions (version_id, position, field_type, prompt, is_required) select $1, position, field_type, prompt, is_required from registration_questions where version_id = $2`,
          [version.rows[0].id, source.rows[0].id],
        );
        await client.query(
          `insert into registration_question_options (question_id, position, label, value) select newq.id, oldo.position, oldo.label, oldo.value from registration_questions oldq join registration_question_options oldo on oldo.question_id = oldq.id join registration_questions newq on newq.version_id = $1 and newq.position = oldq.position where oldq.version_id = $2`,
          [version.rows[0].id, source.rows[0].id],
        );
        await client.query("commit");
        res
          .status(201)
          .json({ formId: form.rows[0].id, versionId: version.rows[0].id });
      } catch (error) {
        await client.query("rollback");
        res.status(500).json({ error: "Could not duplicate registration" });
      } finally {
        await client.release();
      }
    },
  );

  app.post(
    "/api/registration-versions/:id/questions",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const {
        fieldType = "short_text",
        prompt,
        required = false,
        options = [],
      } = req.body || {};
      if (
        !registrationFieldTypes.includes(fieldType) ||
        !String(prompt || "").trim()
      )
        return res
          .status(400)
          .json({ error: "Question type and prompt are required" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const version = await client.query(
          `select id from registration_form_versions where id = $1 and status = 'draft'`,
          [req.params.id],
        );
        if (!version.rows[0]) {
          await client.query("rollback");
          return res
            .status(409)
            .json({ error: "Only draft registration forms can be edited" });
        }
        const question = await client.query(
          `insert into registration_questions (version_id, position, field_type, prompt, is_required) values ($1, coalesce((select max(position) + 1 from registration_questions where version_id = $1), 1), $2, $3, $4) returning id, position, field_type, prompt, is_required`,
          [req.params.id, fieldType, String(prompt).trim(), Boolean(required)],
        );
        const clean = Array.isArray(options)
          ? options.map((value) => String(value).trim()).filter(Boolean)
          : [];
        for (const [position, value] of clean.entries())
          await client.query(
            `insert into registration_question_options (question_id, position, label, value) values ($1, $2, $3, $3)`,
            [question.rows[0].id, position, value],
          );
        await client.query("commit");
        res.status(201).json({
          ...question.rows[0],
          options: clean.map((value, position) => ({
            position,
            label: value,
            value,
          })),
        });
      } catch (error) {
        await client.query("rollback");
        res.status(500).json({ error: "Could not add registration question" });
      } finally {
        await client.release();
      }
    },
  );

  app.patch(
    "/api/registration-questions/:id",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const {
        fieldType,
        prompt,
        required = false,
        options = [],
      } = req.body || {};
      if (
        !registrationFieldTypes.includes(fieldType) ||
        !String(prompt || "").trim()
      )
        return res
          .status(400)
          .json({ error: "Question type and prompt are required" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const version = await client.query(
          `select q.version_id from registration_questions q join registration_form_versions v on v.id = q.version_id where q.id = $1 and v.status = 'draft'`,
          [req.params.id],
        );
        if (!version.rows[0]) {
          await client.query("rollback");
          return res
            .status(409)
            .json({ error: "Only draft registration forms can be edited" });
        }
        await client.query(
          `update registration_questions set field_type = $1, prompt = $2, is_required = $3 where id = $4`,
          [fieldType, String(prompt).trim(), Boolean(required), req.params.id],
        );
        await client.query(
          `delete from registration_question_options where question_id = $1`,
          [req.params.id],
        );
        const clean = Array.isArray(options)
          ? options.map((value) => String(value).trim()).filter(Boolean)
          : [];
        for (const [position, value] of clean.entries())
          await client.query(
            `insert into registration_question_options (question_id, position, label, value) values ($1, $2, $3, $3)`,
            [req.params.id, position, value],
          );
        await client.query("commit");
        res.json({ ok: true });
      } catch (error) {
        await client.query("rollback");
        res
          .status(500)
          .json({ error: "Could not update registration question" });
      } finally {
        await client.release();
      }
    },
  );

  app.delete(
    "/api/registration-questions/:id",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const result = await pool.query(
        `delete from registration_questions q using registration_form_versions v where q.id = $1 and q.version_id = v.id and v.status = 'draft' returning q.id`,
        [req.params.id],
      );
      if (!result.rows[0])
        return res.status(404).json({ error: "Draft question not found" });
      res.status(204).end();
    },
  );

  app.post(
    "/api/registration-questions/:id/duplicate",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const source = await client.query(
          `select q.* from registration_questions q join registration_form_versions v on v.id = q.version_id where q.id = $1 and v.status = 'draft'`,
          [req.params.id],
        );
        if (!source.rows[0]) {
          await client.query("rollback");
          return res.status(404).json({ error: "Draft question not found" });
        }
        const copy = await client.query(
          `insert into registration_questions (version_id, position, field_type, prompt, is_required) values ($1, (select coalesce(max(position) + 1, 1) from registration_questions where version_id = $1), $2, $3, $4) returning id`,
          [
            source.rows[0].version_id,
            source.rows[0].field_type,
            source.rows[0].prompt,
            source.rows[0].is_required,
          ],
        );
        await client.query(
          `insert into registration_question_options (question_id, position, label, value) select $1, position, label, value from registration_question_options where question_id = $2`,
          [copy.rows[0].id, req.params.id],
        );
        await client.query("commit");
        res.status(201).json(copy.rows[0]);
      } catch (error) {
        await client.query("rollback");
        res.status(500).json({ error: "Could not duplicate question" });
      } finally {
        await client.release();
      }
    },
  );

  app.patch(
    "/api/registration-versions/:id/reorder",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      if (!Array.isArray(req.body?.questionIds))
        return res.status(400).json({ error: "Question order is required" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const version = await client.query(
          `select id from registration_form_versions where id = $1 and status = 'draft'`,
          [req.params.id],
        );
        if (!version.rows[0]) {
          await client.query("rollback");
          return res
            .status(409)
            .json({ error: "Only draft registration forms can be edited" });
        }
        await client.query(
          `update registration_questions set position = position + 1000 where version_id = $1`,
          [req.params.id],
        );
        for (const [position, id] of req.body.questionIds.entries())
          await client.query(
            `update registration_questions set position = $1 where id = $2 and version_id = $3`,
            [position + 1, id, req.params.id],
          );
        await client.query("commit");
        res.json({ ok: true });
      } catch (error) {
        await client.query("rollback");
        res.status(500).json({ error: "Could not reorder questions" });
      } finally {
        await client.release();
      }
    },
  );

  app.post(
    "/api/registration-versions/:id/publish",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const version = await client.query(
          `select id, form_id from registration_form_versions where id = $1 and status = 'draft' for update`,
          [req.params.id],
        );
        if (!version.rows[0]) {
          await client.query("rollback");
          return res
            .status(404)
            .json({ error: "Draft registration version not found" });
        }
        await client.query(
          `update registration_form_versions set status = 'closed', closed_at = now() where form_id = $1 and status = 'published'`,
          [version.rows[0].form_id],
        );
        await client.query(
          `update registration_form_versions set status = 'published', published_at = now() where id = $1`,
          [req.params.id],
        );
        await client.query("commit");
        res.json({ ok: true });
      } catch (error) {
        await client.query("rollback");
        res.status(500).json({ error: "Could not publish registration" });
      } finally {
        await client.release();
      }
    },
  );

  app.post(
    "/api/registration-versions/:id/close",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `update registration_form_versions set status = 'closed', closed_at = now() where id = $1 and status = 'published' returning id`,
        [req.params.id],
      );
      if (!rows[0])
        return res
          .status(404)
          .json({ error: "Published registration not found" });
      res.json({ ok: true });
    },
  );

  app.get("/api/programs/:id/register", async (req, res) => {
    const program = await pool.query(
      `select id, title, description, eligibility, application_opens_at, application_closes_at, (select string_agg(distinct location, ', ') from sessions where program_id = programs.id) as location, status from programs where id = $1 and status = 'published'`,
      [req.params.id],
    );
    if (!program.rows[0])
      return res.status(404).json({ error: "Registration is not available" });
    await ensureDefaultRegistrationForm(req.params.id);
    const version = await pool.query(
      `select v.id, v.version_number, f.title, f.description from registration_form_versions v join registration_forms f on f.id = v.form_id where f.program_id = $1 and v.status = 'published'`,
      [req.params.id],
    );
    if (!version.rows[0])
      return res.status(404).json({ error: "Registration is not available" });
    res.json({
      program: program.rows[0],
      form: version.rows[0],
      questions: await registrationQuestions(pool, version.rows[0].id),
    });
  });

  app.post("/api/programs/:id/register", requireUser, async (req, res) => {
    if (req.user.role !== "trainee")
      return res.status(403).json({ error: "Trainee access required" });
    const { reason = "", answers = {} } = req.body || {};
    const client = await pool.connect();
    try {
      await client.query("begin");
      const program = await client.query(
        `select id, application_opens_at, application_closes_at, status from programs where id = $1 and status = 'published' for update`,
        [req.params.id],
      );
      const version = await client.query(
        `select v.id from registration_form_versions v join registration_forms f on f.id = v.form_id where f.program_id = $1 and v.status = 'published' for update`,
        [req.params.id],
      );
      if (!program.rows[0] || !version.rows[0]) {
        await client.query("rollback");
        return res.status(404).json({ error: "Registration is not available" });
      }
      const now = Date.now();
      if (
        (program.rows[0].application_opens_at &&
          now < new Date(program.rows[0].application_opens_at).getTime()) ||
        (program.rows[0].application_closes_at &&
          now > new Date(program.rows[0].application_closes_at).getTime())
      ) {
        await client.query("rollback");
        return res
          .status(409)
          .json({ error: "Applications are closed or not open" });
      }
      const questions = await registrationQuestions(client, version.rows[0].id);
      for (const question of questions) {
        const value = answers[question.id];
        const empty =
          value === undefined ||
          value === null ||
          value === "" ||
          (Array.isArray(value) && value.length === 0);
        if (question.is_required && empty) {
          await client.query("rollback");
          return res
            .status(400)
            .json({ error: `${question.prompt} is required` });
        }
        if (!empty && !registrationAnswerIsValid(question, value)) {
          await client.query("rollback");
          return res
            .status(400)
            .json({ error: `Invalid answer for ${question.prompt}` });
        }
      }
      const existing = await client.query(
        `select id, status from applications where program_id = $1 and trainee_id = $2 for update`,
        [req.params.id, req.user.id],
      );
      if (
        existing.rows[0] &&
        !["rejected", "needs_changes", "withdrawn"].includes(
          existing.rows[0].status,
        )
      ) {
        await client.query("rollback");
        return res.status(409).json({ error: "You already applied" });
      }
      const application = existing.rows[0]
        ? await client.query(
            `update applications set reason_for_joining = $1, status = 'pending', rejection_reason = null, submitted_at = now(), reviewed_by = null, reviewed_at = null, registration_version_id = $2 where id = $3 returning id`,
            [String(reason), version.rows[0].id, existing.rows[0].id],
          )
        : await client.query(
            `insert into applications (program_id, trainee_id, reason_for_joining, registration_version_id) values ($1, $2, $3, $4) returning id`,
            [req.params.id, req.user.id, String(reason), version.rows[0].id],
          );
      const revision = await client.query(
        `select coalesce(max(revision_number), 0) + 1 as next from application_registration_submissions where application_id = $1`,
        [application.rows[0].id],
      );
      const submission = await client.query(
        `insert into application_registration_submissions (application_id, registration_version_id, revision_number) values ($1, $2, $3) returning id`,
        [application.rows[0].id, version.rows[0].id, revision.rows[0].next],
      );
      await client.query(
        `update applications set registration_submission_id = $1 where id = $2`,
        [submission.rows[0].id, application.rows[0].id],
      );
      for (const question of questions)
        if (answers[question.id] !== undefined && answers[question.id] !== "")
          await client.query(
            `insert into application_registration_answers (application_id, submission_id, question_id, prompt_snapshot, field_type, answer) values ($1, $2, $3, $4, $5, $6::jsonb)`,
            [
              application.rows[0].id,
              submission.rows[0].id,
              question.id,
              question.prompt,
              question.field_type,
              JSON.stringify(answers[question.id]),
            ],
          );
      await client.query("commit");
      res.status(201).json({
        ok: true,
        application: { id: application.rows[0].id, status: "pending" },
      });
    } catch (error) {
      await client.query("rollback");
      res.status(500).json({ error: "Could not submit registration" });
    } finally {
      await client.release();
    }
  });

  app.post(
    "/api/programs/:id/registration/assisted",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { traineeId, reason = "", answers = {} } = req.body || {};
      if (!traineeId)
        return res.status(400).json({ error: "Trainee is required" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const trainee = await client.query(
          `select id from accounts where id = $1 and role = 'trainee' and is_active`,
          [traineeId],
        );
        const version = await client.query(
          `select v.id from registration_form_versions v join registration_forms f on f.id = v.form_id join programs p on p.id = f.program_id where f.program_id = $1 and v.status = 'published' and p.status = 'published' and (p.application_opens_at is null or p.application_opens_at <= now()) and (p.application_closes_at is null or p.application_closes_at >= now())`,
          [req.params.id],
        );
        if (!trainee.rows[0] || !version.rows[0]) {
          await client.query("rollback");
          return res
            .status(404)
            .json({ error: "Trainee or registration not available" });
        }
        const questions = await registrationQuestions(
          client,
          version.rows[0].id,
        );
        for (const question of questions) {
          const value = answers[question.id];
          const empty =
            value === undefined ||
            value === null ||
            value === "" ||
            (Array.isArray(value) && value.length === 0);
          if (question.is_required && empty) {
            await client.query("rollback");
            return res
              .status(400)
              .json({ error: `${question.prompt} is required` });
          }
          if (!empty && !registrationAnswerIsValid(question, value)) {
            await client.query("rollback");
            return res
              .status(400)
              .json({ error: `Invalid answer for ${question.prompt}` });
          }
        }
        const existing = await client.query(
          `select id, status from applications where program_id = $1 and trainee_id = $2 for update`,
          [req.params.id, traineeId],
        );
        if (
          existing.rows[0] &&
          !["rejected", "needs_changes", "withdrawn"].includes(
            existing.rows[0].status,
          )
        ) {
          await client.query("rollback");
          return res.status(409).json({ error: "Trainee already applied" });
        }
        const application = existing.rows[0]
          ? await client.query(
              `update applications set reason_for_joining = $1, status = 'pending', rejection_reason = null, submitted_at = now(), registration_version_id = $2 where id = $3 returning id`,
              [String(reason), version.rows[0].id, existing.rows[0].id],
            )
          : await client.query(
              `insert into applications (program_id, trainee_id, reason_for_joining, registration_version_id) values ($1, $2, $3, $4) returning id`,
              [req.params.id, traineeId, String(reason), version.rows[0].id],
            );
        const revision = await client.query(
          `select coalesce(max(revision_number), 0) + 1 as next from application_registration_submissions where application_id = $1`,
          [application.rows[0].id],
        );
        const submission = await client.query(
          `insert into application_registration_submissions (application_id, registration_version_id, revision_number) values ($1, $2, $3) returning id`,
          [application.rows[0].id, version.rows[0].id, revision.rows[0].next],
        );
        await client.query(
          `update applications set registration_submission_id = $1 where id = $2`,
          [submission.rows[0].id, application.rows[0].id],
        );
        for (const question of questions)
          if (answers[question.id] !== undefined && answers[question.id] !== "")
            await client.query(
              `insert into application_registration_answers (application_id, submission_id, question_id, prompt_snapshot, field_type, answer) values ($1, $2, $3, $4, $5, $6::jsonb)`,
              [
                application.rows[0].id,
                submission.rows[0].id,
                question.id,
                question.prompt,
                question.field_type,
                JSON.stringify(answers[question.id]),
              ],
            );
        await client.query("commit");
        res.status(201).json({
          ok: true,
          application: { id: application.rows[0].id, status: "pending" },
        });
      } catch (error) {
        await client.query("rollback");
        res
          .status(500)
          .json({ error: "Could not submit assisted registration" });
      } finally {
        await client.release();
      }
    },
  );

  app.post(
    "/api/applications/:id/enroll",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const application = await client.query(
          `select a.id, a.program_id, a.trainee_id, p.seat_limit, (select count(*) from enrollments where program_id = a.program_id and status = 'enrolled') as enrolled_count from applications a join programs p on p.id = a.program_id where a.id = $1 and a.status='approved' for update`,
          [req.params.id],
        );
        if (!application.rows[0]) {
          await client.query("rollback");
          return res.status(404).json({ error: "Application not found" });
        }
        if (
          application.rows[0].seat_limit !== null &&
          Number(application.rows[0].enrolled_count) >=
            application.rows[0].seat_limit
        ) {
          await client.query("rollback");
          return res.status(409).json({ error: "No seats remaining" });
        }
        await client.query(
          `update applications set status = 'approved', reviewed_by = $1, reviewed_at = now() where id = $2`,
          [req.user.id, req.params.id],
        );
        await client.query(
          `insert into enrollments (application_id, program_id, trainee_id, status, accepted_at) values ($1, $2, $3, 'enrolled', now()) on conflict (application_id) do update set status = 'enrolled', accepted_at = now(), cancelled_at = null`,
          [
            req.params.id,
            application.rows[0].program_id,
            application.rows[0].trainee_id,
          ],
        );
        await client.query("commit");
        res.json({ ok: true, status: "enrolled" });
      } catch (error) {
        await client.query("rollback");
        res.status(500).json({ error: "Could not enroll participant" });
      } finally {
        await client.release();
      }
    },
  );

  app.get(
    "/api/programs/:id/registration-insights",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `select r.question_id, r.prompt_snapshot, v.version_number,
              choice.value, count(distinct a.id)::int as responses
       from applications a
       join application_registration_answers r on r.application_id=a.id and r.submission_id=a.registration_submission_id
       join registration_questions q on q.id=r.question_id
       join registration_form_versions v on v.id=q.version_id
       cross join lateral jsonb_array_elements_text(
         case when jsonb_typeof(r.answer)='array' then r.answer else jsonb_build_array(r.answer) end
       ) choice(value)
       where a.program_id=$1 and a.status <> 'withdrawn'
         and jsonb_typeof(r.answer) in ('array','string','number','boolean')
         and nullif(trim(choice.value),'') is not null
       group by r.question_id,r.prompt_snapshot,v.version_number,q.position,choice.value
       order by v.version_number desc,q.position,responses desc,choice.value`,
        [req.params.id],
      );
      res.json(rows);
    },
  );

  app.get(
    "/api/applications/:id/registration-answers",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `select a.question_id,s.revision_number, s.submitted_at, a.prompt_snapshot, a.field_type, a.answer from application_registration_answers a join application_registration_submissions s on s.id = a.submission_id join registration_questions q on q.id=a.question_id where a.application_id = $1 order by s.revision_number desc, q.position`,
        [req.params.id],
      );
      res.json(rows);
    },
  );

  app.get(
    "/api/programs/:id/participants",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `select a.id, a.public_id, a.email, p.full_name as name, p.phone, p.organization, e.application_id, e.status, e.accepted_at from enrollments e join accounts a on a.id = e.trainee_id join profiles p on p.account_id = a.id where e.program_id = $1 and e.status = 'enrolled' order by p.full_name`,
        [req.params.id],
      );
      res.json(rows);
    },
  );

  app.get(
    "/api/programs/:id/participants/export.csv",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `select a.public_id, p.full_name, a.email, p.phone, p.organization, e.accepted_at from enrollments e join accounts a on a.id = e.trainee_id join profiles p on p.account_id = a.id where e.program_id = $1 and e.status = 'enrolled' order by p.full_name`,
        [req.params.id],
      );
      const escape = (value) =>
        `"${String(value ?? "").replaceAll('"', '""')}"`;
      const csv = `\uFEFFparticipant_id,name,email,phone,organization,enrolled_at\n${rows.map((row) => [row.public_id, row.full_name, row.email, row.phone, row.organization, row.accepted_at].map(escape).join(",")).join("\n")}`;
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${req.params.id}-participants.csv"`,
      );
      res.send(csv);
    },
  );

  app.delete(
    "/api/programs/:id/participants/:traineeId",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `with removed as (
          update enrollments set status='cancelled', cancelled_at=now()
          where program_id=$1 and trainee_id=$2 and status='enrolled'
          returning application_id
        ) update applications set status='withdrawn'
          where id in (select application_id from removed) returning id`,
        [req.params.id, req.params.traineeId],
      );
      if (!rows[0])
        return res
          .status(404)
          .json({ error: "Enrolled participant not found" });
      res.json({ ok: true });
    },
  );

  app.get(
    "/api/programs/:id/applications/export.csv",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const data = await loadApplicationExport(req.params.id);
      const csv = buildApplicationsCsv(data);
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${req.params.id}-applications.csv"`,
      );
      res.send(csv);
    },
  );

  app.get(
    "/api/programs/:id/applications/export.xlsx",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const data = await loadApplicationExport(req.params.id);
      const file = buildApplicationsXlsx(data);
      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${req.params.id}-applications.xlsx"`,
      );
      res.send(file);
    },
  );

  app.post("/api/applications", requireUser, async (req, res) => {
    if (req.user.role !== "trainee")
      return res.status(403).json({ error: "Trainee access required" });
    const { programId, reason } = req.body || {};
    if (!programId || !String(reason || "").trim())
      return res.status(400).json({ error: "Reason is required" });
    const client = await pool.connect();
    try {
      await client.query("begin");
      if (
        !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(programId))
      ) {
        await client.query("rollback");
        return res
          .status(400)
          .json({ error: "Refresh programs and select a current program." });
      }
      const { rows: programs } = await client.query(
        "select id, application_opens_at, application_closes_at, status from programs where id = $1 for update",
        [programId],
      );
      const program = programs[0];
      if (!program || program.status !== "published")
        return res.status(404).json({ error: "Program not available" });
      const now = Date.now();
      if (
        program.application_opens_at &&
        now < new Date(program.application_opens_at).getTime()
      )
        return res.status(409).json({ error: "Applications are not open" });
      if (
        program.application_closes_at &&
        now > new Date(program.application_closes_at).getTime()
      )
        return res.status(409).json({ error: "Applications are closed" });
      const { rows: existing } = await client.query(
        `select id, status from applications where program_id = $1 and trainee_id = $2 for update`,
        [programId, req.user.id],
      );
      if (
        existing[0] &&
        !["rejected", "needs_changes", "withdrawn"].includes(existing[0].status)
      )
        return res.status(409).json({ error: "You already applied" });
      let result;
      if (existing[0])
        result = await client.query(
          `update applications set reason_for_joining = $1, status = 'pending', rejection_reason = null, submitted_at = now(), reviewed_by = null, reviewed_at = null where id = $2 returning id, status`,
          [reason.trim(), existing[0].id],
        );
      else
        result = await client.query(
          `insert into applications (program_id, trainee_id, reason_for_joining) values ($1, $2, $3) returning id, status`,
          [programId, req.user.id, reason.trim()],
        );
      await client.query("commit");
      res.status(201).json({ ok: true, application: result.rows[0] });
    } catch (error) {
      await client.query("rollback");
      res.status(500).json({ error: "Could not submit application" });
    } finally {
      await client.query("rollback");
      await client.release();
    }
  });

  app.get("/api/my/applications", requireUser, async (req, res) => {
    try {
      const { rows } = await pool.query(
        `select a.id, a.status, a.reason_for_joining as reason, a.rejection_reason, a.submitted_at as submitted, p.id as program_id, p.title as program from applications a join programs p on p.id = a.program_id where a.trainee_id = $1 and a.status <> 'withdrawn' order by a.submitted_at desc`,
        [req.user.id],
      );
      res.json(rows);
    } catch {
      res.status(500).json({ error: "Could not load applications" });
    }
  });

  app.post(
    "/api/my/applications/:id/withdraw",
    requireUser,
    requireRole("trainee"),
    async (req, res) => {
      try {
        const { rows } = await pool.query(
          `update applications set status = 'withdrawn'
           where id = $1 and trainee_id = $2 and status = 'pending'
           returning id, program_id, status`,
          [req.params.id, req.user.id],
        );
        if (!rows[0])
          return res.status(409).json({
            error: "Only a pending application can be withdrawn.",
          });
        res.json({ ok: true, application: rows[0] });
      } catch {
        res.status(500).json({ error: "Could not withdraw application" });
      }
    },
  );

  app.get("/api/my/sessions", requireUser, async (req, res) => {
    if (req.user.role !== "trainee")
      return res.status(403).json({ error: "Trainee access required" });
    try {
      const { rows } = await pool.query(
        `select s.id, s.program_id, p.title as program, s.title, s.starts_at, s.ends_at, s.location, s.status, case when s.status = 'cancelled' then 'Cancelled' when a.status = 'present' then 'Attended' when a.status = 'excused' then 'Excused' when a.status = 'absent' then 'Absent' when s.starts_at > now() then 'Upcoming' when s.check_in_is_open then 'Unmarked' else 'Absent' end as attendance from sessions s join programs p on p.id = s.program_id join enrollments e on e.program_id = s.program_id and e.trainee_id = $1 and e.status = 'enrolled' left join attendance a on a.session_id = s.id and a.trainee_id = $1 where s.status <> 'cancelled' and ($2::uuid is null or s.program_id = $2::uuid) order by s.starts_at`,
        [req.user.id, req.query.programId || null],
      );
      res.json(rows);
    } catch {
      res.status(500).json({ error: "Could not load schedule" });
    }
  });

  const canReadMaterial = async (material, user) => {
    if (user.role === "admin") return true;
    if (user.role === "trainer") {
      const assignment = await pool.query(
        `select 1 from program_trainers where program_id = $1 and trainer_id = $2`,
        [material.program_id, user.id],
      );
      return Boolean(assignment.rows[0]);
    }
    if (user.role === "trainee") {
      const enrollment = await pool.query(
        `select 1 from enrollments where program_id = $1 and trainee_id = $2 and status = 'enrolled'`,
        [material.program_id, user.id],
      );
      return Boolean(enrollment.rows[0]);
    }
    return false;
  };

  app.get("/api/programs/:id/materials", requireUser, async (req, res) => {
    try {
      if (!(await canReadMaterial({ program_id: req.params.id }, req.user)))
        return res.status(403).json({ error: "Program access required" });
      const { rows } = await pool.query(
        `select m.id, m.session_id, m.original_name, m.display_name, m.author_name, m.license, m.media_type, m.size_bytes, m.uploaded_at, p.full_name as uploaded_by, s.title as session_title from materials m left join profiles p on p.account_id = m.uploaded_by left join sessions s on s.id = m.session_id where m.program_id = $1 order by m.uploaded_at desc`,
        [req.params.id],
      );
      res.json(rows);
    } catch {
      res.status(500).json({ error: "Could not load materials" });
    }
  });

  app.post(
    "/api/programs/:id/materials",
    requireUser,
    express.raw({ type: "*/*", limit: "100mb" }),
    async (req, res) => {
      if (!["admin", "trainer"].includes(req.user.role))
        return res.status(403).json({ error: "Trainer access required" });
      if (req.user.role === "trainer") {
        const assigned = await pool.query(
          `select 1 from program_trainers where program_id = $1 and trainer_id = $2`,
          [req.params.id, req.user.id],
        );
        if (!assigned.rows[0])
          return res
            .status(403)
            .json({ error: "You are not assigned to this program" });
      }
      const fileName = String(req.headers["x-file-name"] || "")
        .trim()
        .replace(/[^a-zA-Z0-9._ -]/g, "");
      if (!fileName || !req.body?.length)
        return res.status(400).json({ error: "File is required" });
      if (req.body.length > 100 * 1024 * 1024)
        return res.status(413).json({ error: "Maximum file size is 100 MB" });
      const allowed =
        /\.(ppt|pptx|pdf|doc|docx|xls|xlsx|csv|txt|png|jpg|jpeg|webp|zip)$/i;
      if (!allowed.test(fileName))
        return res.status(400).json({ error: "Unsupported file type" });
      const sessionId =
        String(req.headers["x-session-id"] || "").trim() || null;
      const displayName =
        String(req.headers["x-display-name"] || "").trim() || null;
      const authorName =
        String(req.headers["x-author-name"] || "").trim() ||
        req.user.full_name ||
        null;
      const license = String(req.headers["x-license"] || "").trim() || null;
      if (sessionId) {
        const { rows: sessions } = await pool.query(
          `select 1 from sessions where id = $1 and program_id = $2`,
          [sessionId, req.params.id],
        );
        if (!sessions[0])
          return res
            .status(400)
            .json({ error: "Session does not belong to this program" });
      }
      const storageKey = `${crypto.randomUUID()}-${fileName}`;
      await fileStore.put(
        storageKey,
        req.body,
        req.headers["content-type"] || "application/octet-stream",
      );
      const { rows } = await pool.query(
        `insert into materials (program_id, session_id, original_name, display_name, author_name, license, storage_key, media_type, size_bytes, uploaded_by) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id, session_id, original_name, display_name, author_name, license, media_type, size_bytes, uploaded_at`,
        [
          req.params.id,
          sessionId,
          fileName,
          displayName,
          authorName,
          license,
          storageKey,
          req.headers["content-type"] || "application/octet-stream",
          req.body.length,
          req.user.id,
        ],
      );
      res.status(201).json(rows[0]);
    },
  );

  app.get("/api/materials/:id/preview", requireUser, async (req, res) => {
    const { rows } = await pool.query(
      `select id, program_id, original_name, storage_key from materials where id = $1`,
      [req.params.id],
    );
    if (!rows[0]) return res.status(404).json({ error: "Material not found" });
    if (!(await canReadMaterial(rows[0], req.user)))
      return res.status(403).json({ error: "Program access required" });
    const ext = rows[0].original_name.split(".").pop().toLowerCase();
    const previewTypes = {
      pdf: "application/pdf",
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      gif: "image/gif",
      webp: "image/webp",
      txt: "text/plain; charset=utf-8",
    };
    const mediaType = previewTypes[ext];
    if (!mediaType)
      return res
        .status(415)
        .json({ error: "This file type cannot be previewed in the browser" });
    res.set("Content-Disposition", "inline");
    res.set("X-Content-Type-Options", "nosniff");
    res.type(mediaType).send(await fileStore.get(rows[0].storage_key));
  });

  app.get("/api/materials/:id/download", requireUser, async (req, res) => {
    const { rows } = await pool.query(
      `select m.*, p.full_name as uploaded_by from materials m join profiles p on p.account_id = m.uploaded_by where m.id = $1`,
      [req.params.id],
    );
    if (!rows[0]) return res.status(404).json({ error: "Material not found" });
    const material = rows[0];
    if (!(await canReadMaterial(material, req.user)))
      return res.status(403).json({ error: "Program access required" });
    res
      .type(material.media_type)
      .attachment(material.original_name)
      .send(await fileStore.get(material.storage_key));
  });

  app.delete(
    "/api/materials/:id",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `delete from materials where id = $1 returning storage_key`,
        [req.params.id],
      );
      if (!rows[0]) return res.status(404).json({ error: "File not found" });
      await fileStore.delete(rows[0].storage_key);
      res.json({ ok: true });
    },
  );

  app.get(
    "/api/applications",
    requireUser,
    requireRole("admin"),
    async (_req, res) => {
      try {
        const { rows } = await pool.query(
          `select a.id, a.program_id, a.trainee_id, ac.public_id, p.full_name as name, p.phone, a.reason_for_joining as reason, case a.status when 'pending' then 'Pending' when 'approved' then 'Approved' when 'needs_changes' then 'Needs changes' when 'rejected' then 'Rejected' when 'withdrawn' then 'Withdrawn' else a.status::text end as status, a.submitted_at as submitted, pr.title as program, (select status from enrollments where application_id=a.id) as enrollment_status, pr.seat_limit, (select count(*) from enrollments e where e.program_id = a.program_id and e.status in ('offered','enrolled')) as seats_reserved, p.organization, ac.email from applications a join profiles p on p.account_id = a.trainee_id join accounts ac on ac.id = a.trainee_id join programs pr on pr.id = a.program_id order by a.submitted_at desc`,
        );
        res.json(rows);
      } catch {
        res.status(500).json({ error: "Could not load applications" });
      }
    },
  );

  app.get(
    "/api/trainer/applications",
    requireUser,
    requireRole("trainer"),
    async (req, res) => {
      try {
        const { rows } = await pool.query(
          `select a.id, p.full_name as name, a.reason_for_joining as reason, case a.status when 'pending' then 'Pending' when 'approved' then 'Approved' when 'needs_changes' then 'Needs changes' when 'rejected' then 'Rejected' when 'withdrawn' then 'Withdrawn' else a.status::text end as status, a.submitted_at as submitted, pr.title as program, p.organization, ac.email from applications a join profiles p on p.account_id = a.trainee_id join accounts ac on ac.id = a.trainee_id join programs pr on pr.id = a.program_id order by a.submitted_at desc`,
        );
        res.json(rows);
      } catch (error) {
        console.error("Could not load trainer requests:", error.message);
        res.status(500).json({ error: "Could not load trainee requests" });
      }
    },
  );

  app.delete(
    "/api/applications/:id",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const enrollment = await client.query(
          `delete from enrollments where application_id = $1`,
          [req.params.id],
        );
        const application = await client.query(
          `delete from applications where id = $1 returning id`,
          [req.params.id],
        );
        if (!application.rowCount) {
          await client.query("rollback");
          return res.status(404).json({ error: "Application not found" });
        }
        await client.query("commit");
        res.json({
          ok: true,
          enrollmentRemoved: enrollment.rowCount > 0,
        });
      } catch (error) {
        await client.query("rollback").catch(() => {});
        console.error("Could not remove application:", error.message);
        res.status(500).json({ error: "Could not remove application" });
      } finally {
        await client.release();
      }
    },
  );

  app.patch(
    "/api/applications/:id/decision",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { status, reason } = req.body || {};
      if (!["approved", "needs_changes", "rejected"].includes(status))
        return res.status(400).json({ error: "Invalid decision" });
      if (
        (status === "rejected" || status === "needs_changes") &&
        !String(reason || "").trim()
      )
        return res.status(400).json({ error: "A reason is required" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const { rows } = await client.query(
          `select a.*, pr.seat_limit, (select count(*) from enrollments e where e.program_id = a.program_id and e.status in ('offered','enrolled')) as seats_used from applications a join programs pr on pr.id = a.program_id where a.id = $1 for update`,
          [req.params.id],
        );
        if (!rows[0]) {
          await client.query("rollback");
          return res.status(404).json({ error: "Application not found" });
        }
        const application = rows[0];
        if (application.status !== "pending") {
          await client.query("rollback");
          return res.status(409).json({
            error:
              "This application has already been reviewed. Refresh to see its status.",
          });
        }
        if (
          status === "approved" &&
          application.seat_limit !== null &&
          Number(application.seats_used) >= application.seat_limit
        ) {
          await client.query("rollback");
          return res.status(409).json({ error: "This program is full" });
        }
        await client.query(
          `update applications set status = $1, rejection_reason = $2, reviewed_by = $4, reviewed_at = now() where id = $3`,
          [status, reason || null, req.params.id, req.user.id],
        );
        if (status === "approved")
          await client.query(
            `insert into enrollments (application_id, program_id, trainee_id, status) values ($1, $2, $3, 'offered') on conflict (application_id) do update set status = 'offered', offered_at=now(), accepted_at=null, cancelled_at=null`,
            [application.id, application.program_id, application.trainee_id],
          );
        await client.query("commit");
        res.json({ ok: true, status });
      } catch (error) {
        await client.query("rollback");
        console.error("Application decision failed:", error.message);
        res
          .status(500)
          .json({ error: error.message || "Could not update application" });
      } finally {
        await client.release();
      }
    },
  );

  app.post(
    "/api/staff/sessions/:id/offline/prepare",
    requireUser,
    requireRole("staff"),
    async (req, res) => {
      if (
        !(await sessionAccess(pool, {
          sessionId: req.params.id,
          user: req.user,
        }))
      )
        return res.status(403).json({ error: "Session assignment required" });
      const deviceId = String(req.body?.deviceId || "").trim();
      if (!deviceId || deviceId.length > 120)
        return res.status(400).json({ error: "Device identity is required" });
      const client = await pool.connect();
      try {
        await client.query("begin");
        const existing = await client.query(
          `select device_id, staff_id from offline_session_devices where session_id = $1 for update`,
          [req.params.id],
        );
        if (
          existing.rows[0] &&
          (existing.rows[0].device_id !== deviceId ||
            existing.rows[0].staff_id !== req.user.id)
        ) {
          await client.query("rollback");
          return res.status(409).json({
            error: "Another offline device is assigned to this session",
          });
        }
        await client.query(
          `insert into offline_session_devices (session_id, device_id, staff_id) values ($1,$2,$3) on conflict (session_id) do update set device_id = excluded.device_id, staff_id = excluded.staff_id`,
          [req.params.id, deviceId, req.user.id],
        );
        const { rows } = await client.query(
          `select s.id, s.program_id, p.title as program, s.title, s.starts_at, s.ends_at, s.location, od.device_id, od.roster_revision, od.last_sync_at, jsonb_agg(jsonb_build_object('trainee_id', a.id, 'public_id', a.public_id, 'name', pr.full_name, 'phone', pr.phone, 'status', coalesce(at.status::text, 'unmarked'), 'checked_in_at', at.checked_in_at, 'revision', coalesce(at.revision, 0))) filter (where a.id is not null) as roster from sessions s join programs p on p.id = s.program_id join offline_session_devices od on od.session_id = s.id left join enrollments e on e.program_id = s.program_id and e.status = 'enrolled' left join accounts a on a.id = e.trainee_id left join profiles pr on pr.account_id = a.id left join attendance at on at.session_id = s.id and at.trainee_id = a.id where s.id = $1 group by s.id, p.title, od.device_id, od.roster_revision, od.last_sync_at`,
          [req.params.id],
        );
        await client.query("commit");
        res.json(rows[0] || { error: "Session not found" });
      } catch (error) {
        await client.query("rollback").catch(() => {});
        res.status(500).json({
          error: error.message || "Could not prepare offline session",
        });
      } finally {
        await client.release();
      }
    },
  );

  app.post(
    "/api/staff/sessions/:id/offline/sync",
    requireUser,
    requireRole("staff"),
    async (req, res) => {
      if (
        !(await sessionAccess(pool, {
          sessionId: req.params.id,
          user: req.user,
        }))
      )
        return res.status(403).json({ error: "Session assignment required" });
      const events = Array.isArray(req.body?.events)
        ? req.body.events.slice(0, 200)
        : [];
      const deviceId = String(req.body?.deviceId || "").trim();
      const assignment = await pool.query(
        `select 1 from offline_session_devices where session_id = $1 and device_id = $2 and staff_id = $3`,
        [req.params.id, deviceId, req.user.id],
      );
      if (!assignment.rows[0])
        return res
          .status(409)
          .json({ error: "Offline device assignment is no longer valid" });
      const client = await pool.connect();
      const acknowledgements = [];
      try {
        await client.query("begin");
        for (const event of events) {
          const eventId = attendanceEventId(event.eventId);
          const duplicate = await client.query(
            `select event_id from attendance_events where event_id = $1`,
            [eventId],
          );
          if (duplicate.rows[0]) {
            acknowledgements.push({ eventId, state: "duplicate" });
            continue;
          }
          if (
            String(event.sessionId) !== String(req.params.id) ||
            String(event.deviceId) !== deviceId ||
            String(event.staffId) !== String(req.user.id)
          ) {
            acknowledgements.push({
              eventId,
              state: "failed",
              error:
                "Event identity does not match this device or staff account",
            });
            continue;
          }
          const current = await client.query(
            `select revision, status from attendance where session_id = $1 and trainee_id = $2 for update`,
            [req.params.id, event.traineeId],
          );
          if (
            event.baseRevision != null &&
            current.rows[0] &&
            Number(event.baseRevision) !== Number(current.rows[0].revision)
          ) {
            acknowledgements.push({
              eventId,
              state: "conflict",
              error: "Attendance changed on the server",
            });
            continue;
          }
          try {
            await client.query("savepoint attendance_event");
            await recordAttendance(client, {
              sessionId: req.params.id,
              traineeId: event.traineeId,
              status: event.status,
              source: [
                "qr",
                "manual",
                "excused",
                "staff_qr",
                "staff_manual",
              ].includes(event.source)
                ? event.source
                : "staff_manual",
              recordedBy: req.user.id,
              eventId,
              deviceId,
              clientRecordedAt: event.clientRecordedAt,
              baseRevision: event.baseRevision,
            });
            await client.query("release savepoint attendance_event");
            acknowledgements.push({ eventId, state: "synced" });
          } catch (error) {
            await client
              .query("rollback to savepoint attendance_event")
              .catch(() => {});
            acknowledgements.push({
              eventId,
              state: "failed",
              error: error.message,
            });
          }
        }
        await client.query(
          `update offline_session_devices set last_sync_at = now() where session_id = $1 and device_id = $2`,
          [req.params.id, deviceId],
        );
        await client.query("commit");
        res.json({
          acknowledgements,
          synchronizedAt: new Date().toISOString(),
        });
      } catch (error) {
        await client.query("rollback").catch(() => {});
        res
          .status(500)
          .json({ error: error.message || "Synchronization failed" });
      } finally {
        await client.release();
      }
    },
  );

  app.post(
    "/api/trainer/programs/:id/assessments",
    requireUser,
    requireRole("trainer"),
    async (req, res) => {
      const assigned = await pool.query(
        `select 1 from program_trainers where program_id = $1 and trainer_id = $2`,
        [req.params.id, req.user.id],
      );
      if (!assigned.rows[0])
        return res.status(403).json({ error: "Program assignment required" });
      const {
        title,
        instructions = "",
        purpose = "legacy",
        kind = purpose === "final_evaluation" ? "evaluation" : "test",
      } = req.body || {};
      if (
        !String(title || "").trim() ||
        !["legacy", "pre_test", "post_test", "final_evaluation"].includes(
          purpose,
        )
      )
        return res
          .status(400)
          .json({ error: "Title and valid assessment purpose are required" });
      const { rows } = await pool.query(
        `insert into assessments (program_id, kind, purpose, title, instructions, created_by) values ($1,$2,$3,$4,$5,$6) returning id, program_id, kind, purpose, title, instructions, is_published, is_open, is_finalized, results_published, created_at`,
        [
          req.params.id,
          kind,
          purpose,
          title.trim(),
          String(instructions),
          req.user.id,
        ],
      );
      res.status(201).json(rows[0]);
    },
  );

  app.post(
    "/api/assessments/:id/publish",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `update assessments set is_published = true, is_open = true, opened_at = coalesce(opened_at, now()) where id = $1 and not is_finalized returning id, is_published, is_open`,
        [req.params.id],
      );
      if (!rows[0])
        return res.status(404).json({ error: "Draft assessment not found" });
      res.json(rows[0]);
    },
  );

  app.post(
    "/api/assessments/:id/close",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `update assessments set is_open = false, is_finalized = true, closed_at = now() where id = $1 and is_published returning id, is_open, is_finalized, closed_at`,
        [req.params.id],
      );
      if (!rows[0])
        return res
          .status(404)
          .json({ error: "Published assessment not found" });
      res.json(rows[0]);
    },
  );

  app.post(
    "/api/assessments/:id/publish-results",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `update assessments set results_published = true where id = $1 and is_published returning id, results_published`,
        [req.params.id],
      );
      if (!rows[0])
        return res.status(404).json({ error: "Assessment not found" });
      res.json(rows[0]);
    },
  );

  app.post(
    "/api/assessments/:id/duplicate-post-test",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const source = await client.query(
          `select * from assessments where id = $1 for share`,
          [req.params.id],
        );
        if (!source.rows[0])
          return res.status(404).json({ error: "Assessment not found" });
        const copy = await client.query(
          `insert into assessments (program_id, session_id, kind, purpose, title, instructions, created_by) values ($1,$2,'test','post_test',$3,$4,$5) returning *`,
          [
            source.rows[0].program_id,
            source.rows[0].session_id,
            `${source.rows[0].title} — Post-test`,
            source.rows[0].instructions,
            req.user.id,
          ],
        );
        await client.query(
          `insert into questions (assessment_id, position, prompt, type, options, correct_answer, points, is_required) select $1, position, prompt, type, options, correct_answer, points, is_required from questions where assessment_id = $2`,
          [copy.rows[0].id, req.params.id],
        );
        await client.query("commit");
        res.status(201).json(copy.rows[0]);
      } catch (error) {
        await client.query("rollback");
        res
          .status(500)
          .json({ error: error.message || "Could not duplicate assessment" });
      } finally {
        await client.release();
      }
    },
  );

  async function completionRows(programId) {
    const criteriaResult = await pool.query(
      `select * from program_completion_criteria where program_id = $1`,
      [programId],
    );
    const criteria = criteriaResult.rows[0] || {
      minimum_attendance_percent: 0,
      require_pre_test: false,
      require_post_test: false,
      minimum_assessment_percent: null,
      require_evaluation: false,
      excused_counts_as_present: true,
    };
    const { rows } = await pool.query(
      `with roster as (select e.trainee_id, p.full_name, a.public_id from enrollments e join accounts a on a.id = e.trainee_id join profiles p on p.account_id = e.trainee_id where e.program_id = $1 and e.status = 'enrolled'), eligible_sessions as (select id from sessions where program_id = $1 and status = 'completed'), attendance_totals as (select r.trainee_id, count(es.id)::int as session_count, count(es.id) filter (where at.status = 'present' or ($3 and at.status = 'excused'))::int as attended_count from roster r cross join eligible_sessions es left join attendance at on at.session_id = es.id and at.trainee_id = r.trainee_id group by r.trainee_id), assessment_totals as (select r.trainee_id, count(*) filter (where a.purpose = 'pre_test' and s.id is not null)::int as pre_submitted, count(*) filter (where a.purpose = 'post_test' and s.id is not null)::int as post_submitted, avg(case when a.id is not null and s.max_score > 0 and s.graded_at is not null then s.score / s.max_score * 100 end) as average_score from roster r left join assessment_submissions s on s.trainee_id = r.trainee_id left join assessments a on a.id = s.assessment_id and a.program_id = $1 and a.results_published group by r.trainee_id), computed as (select r.*, coalesce(at.session_count, 0) as session_count, coalesce(at.attended_count, 0) as attended_count, coalesce(at.attended_count * 100.0 / nullif(at.session_count, 0), 0) as attendance_percent, coalesce(ax.pre_submitted, 0) as pre_submitted, coalesce(ax.post_submitted, 0) as post_submitted, ax.average_score from roster r left join attendance_totals at on at.trainee_id = r.trainee_id left join assessment_totals ax on ax.trainee_id = r.trainee_id) select *, (attendance_percent >= $2 and (not $4 or pre_submitted > 0) and (not $5 or post_submitted > 0) and ($6::numeric is null or coalesce(average_score, 0) >= $6) and (not $7 or exists (select 1 from assessment_submissions s join assessments a on a.id = s.assessment_id where a.program_id = $1 and a.purpose = 'final_evaluation' and a.results_published and s.trainee_id = computed.trainee_id))) as eligible from computed order by full_name`,
      [
        programId,
        Number(criteria.minimum_attendance_percent || 0),
        Boolean(criteria.excused_counts_as_present),
        Boolean(criteria.require_pre_test),
        Boolean(criteria.require_post_test),
        criteria.minimum_assessment_percent == null
          ? null
          : Number(criteria.minimum_assessment_percent),
        Boolean(criteria.require_evaluation),
      ],
    );
    return { criteria, rows };
  }

  app.get(
    "/api/programs/:id/completion-criteria",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `select * from program_completion_criteria where program_id = $1`,
        [req.params.id],
      );
      res.json(
        rows[0] || {
          program_id: req.params.id,
          minimum_attendance_percent: 0,
          require_pre_test: false,
          require_post_test: false,
          minimum_assessment_percent: null,
          require_evaluation: false,
          excused_counts_as_present: true,
        },
      );
    },
  );
  app.put(
    "/api/programs/:id/completion-criteria",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const {
        minimumAttendancePercent = 0,
        requirePreTest = false,
        requirePostTest = false,
        minimumAssessmentPercent = null,
        requireEvaluation = false,
        excusedCountsAsPresent = true,
      } = req.body || {};
      if (
        Number(minimumAttendancePercent) < 0 ||
        Number(minimumAttendancePercent) > 100 ||
        (minimumAssessmentPercent != null &&
          (Number(minimumAssessmentPercent) < 0 ||
            Number(minimumAssessmentPercent) > 100))
      )
        return res
          .status(400)
          .json({ error: "Criteria percentages must be between 0 and 100" });
      const { rows } = await pool.query(
        `insert into program_completion_criteria (program_id, minimum_attendance_percent, require_pre_test, require_post_test, minimum_assessment_percent, require_evaluation, excused_counts_as_present, updated_by, updated_at) values ($1,$2,$3,$4,$5,$6,$7,$8,now()) on conflict (program_id) do update set minimum_attendance_percent = excluded.minimum_attendance_percent, require_pre_test = excluded.require_pre_test, require_post_test = excluded.require_post_test, minimum_assessment_percent = excluded.minimum_assessment_percent, require_evaluation = excluded.require_evaluation, excused_counts_as_present = excluded.excused_counts_as_present, updated_by = excluded.updated_by, updated_at = now() returning *`,
        [
          req.params.id,
          Number(minimumAttendancePercent),
          Boolean(requirePreTest),
          Boolean(requirePostTest),
          minimumAssessmentPercent == null
            ? null
            : Number(minimumAssessmentPercent),
          Boolean(requireEvaluation),
          Boolean(excusedCountsAsPresent),
          req.user.id,
        ],
      );
      res.json(rows[0]);
    },
  );
  app.get("/api/programs/:id/completion", requireUser, async (req, res) => {
    if (req.user.role !== "admin")
      return res.status(403).json({ error: "Coordinator access required" });
    const result = await completionRows(req.params.id);
    for (const row of result.rows)
      await pool.query(
        `insert into participant_completion (program_id, trainee_id, state, criteria_snapshot, updated_at) values ($1,$2,$3,$4,now()) on conflict (program_id, trainee_id) do update set state = case when participant_completion.state in ('completed','incomplete') then participant_completion.state else excluded.state end, criteria_snapshot = excluded.criteria_snapshot, updated_at = now()`,
        [
          req.params.id,
          row.trainee_id,
          row.eligible ? "eligible" : "in_progress",
          JSON.stringify(result.criteria),
        ],
      );
    const { rows } = await pool.query(
      `select c.*, p.full_name, a.public_id from participant_completion c join accounts a on a.id = c.trainee_id join profiles p on p.account_id = c.trainee_id where c.program_id = $1 order by p.full_name`,
      [req.params.id],
    );
    res.json({
      criteria: result.criteria,
      participants: result.rows.map((row) => ({
        ...row,
        ...(rows.find((item) => item.trainee_id === row.trainee_id) || {}),
      })),
    });
  });
  app.patch(
    "/api/programs/:id/completion/:traineeId",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { state, reason = "" } = req.body || {};
      if (
        !["completed", "incomplete"].includes(state) ||
        !String(reason).trim()
      )
        return res
          .status(400)
          .json({ error: "State and recorded reason are required" });
      const { rows } = await pool.query(
        `insert into participant_completion (program_id, trainee_id, state, completed_at, confirmed_by, override_reason, incomplete_reason, published, updated_at) values ($1,$2,$3,case when $3 = 'completed' then now() else null end,$4,case when $3 = 'completed' then $5 else null end,case when $3 = 'incomplete' then $5 else null end,false,now()) on conflict (program_id, trainee_id) do update set published=false, state = excluded.state, completed_at = excluded.completed_at, confirmed_by = excluded.confirmed_by, override_reason = excluded.override_reason, incomplete_reason = excluded.incomplete_reason, updated_at = now() returning *`,
        [
          req.params.id,
          req.params.traineeId,
          state,
          req.user.id,
          String(reason).trim(),
        ],
      );
      res.json(rows[0]);
    },
  );
  app.post(
    "/api/programs/:id/completion/publish",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const result = await pool.query(
        `update participant_completion c set published=true, updated_at=now()
         where c.program_id=$1 and c.state in ('completed','incomplete') and not c.published
         and exists (select 1 from enrollments e where e.program_id=c.program_id and e.trainee_id=c.trainee_id and e.status='enrolled')`,
        [req.params.id],
      );
      res.json({ published: result.rowCount });
    },
  );

  app.get(
    "/api/programs/:id/assessment-comparison",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `with pre as (select s.trainee_id, s.score / nullif(s.max_score,0) * 100 as score from assessment_submissions s join assessments a on a.id = s.assessment_id where a.program_id = $1 and a.purpose = 'pre_test' and a.results_published), post as (select s.trainee_id, s.score / nullif(s.max_score,0) * 100 as score from assessment_submissions s join assessments a on a.id = s.assessment_id where a.program_id = $1 and a.purpose = 'post_test' and a.results_published), roster as (select a.id, a.public_id, p.full_name from enrollments e join accounts a on a.id = e.trainee_id join profiles p on p.account_id = e.trainee_id where e.program_id = $1 and e.status = 'enrolled') select r.full_name, r.public_id, pre.score as pre_score, post.score as post_score, case when pre.score is not null and post.score is not null then post.score - pre.score end as improvement, case when pre.score is not null and post.score is not null then 'Matched' when pre.score is not null or post.score is not null then 'Partial' else 'Missing' end as submission_status from roster r left join pre on pre.trainee_id = r.id left join post on post.trainee_id = r.id order by r.full_name`,
        [req.params.id],
      );
      const matched = rows.filter(
        (row) => row.pre_score != null && row.post_score != null,
      );
      res.json({
        rows,
        summary: {
          averagePre: matched.length
            ? matched.reduce((sum, row) => sum + Number(row.pre_score), 0) /
              matched.length
            : null,
          averagePost: matched.length
            ? matched.reduce((sum, row) => sum + Number(row.post_score), 0) /
              matched.length
            : null,
          averageChange: matched.length
            ? matched.reduce((sum, row) => sum + Number(row.improvement), 0) /
              matched.length
            : null,
          matched: matched.length,
          missing: rows.filter((row) => row.submission_status !== "Matched")
            .length,
        },
      });
    },
  );
  app.get(
    "/api/programs/:id/assessment-comparison.csv",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const response = await fetch(
        `http://127.0.0.1:${port}/api/programs/${req.params.id}/assessment-comparison`,
        { headers: { cookie: req.headers.cookie || "" } },
      );
      const body = await response.json();
      res
        .type("text/csv; charset=utf-8")
        .send(
          csv([
            [
              "Participant",
              "ID",
              "Pre-test %",
              "Post-test %",
              "Improvement",
              "Submission status",
            ],
            ...(body.rows || []).map((row) => [
              row.full_name,
              row.public_id,
              row.pre_score,
              row.post_score,
              row.improvement,
              row.submission_status,
            ]),
          ]),
        );
    },
  );

  app.get(
    "/api/programs/:id/final-report",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `select p.title, p.created_at, p.status, p.application_opens_at, p.application_closes_at, count(distinct ap.id)::int as applications, count(distinct ap.id) filter (where ap.status = 'approved')::int as approved, count(distinct e.id) filter (where e.status = 'enrolled')::int as enrolled, count(distinct pc.trainee_id) filter (where pc.state = 'completed' and pc.published)::int as completed, count(distinct pc.trainee_id) filter (where pc.state = 'incomplete' and pc.published)::int as incomplete from programs p left join applications ap on ap.program_id = p.id left join enrollments e on e.program_id = p.id left join participant_completion pc on pc.program_id = p.id where p.id = $1 group by p.id`,
        [req.params.id],
      );
      if (!rows[0]) return res.status(404).json({ error: "Program not found" });
      const comparison = await pool.query(
        `select avg(s.score / nullif(s.max_score,0) * 100) filter (where a.purpose = 'pre_test') as pre_average, avg(s.score / nullif(s.max_score,0) * 100) filter (where a.purpose = 'post_test') as post_average from assessment_submissions s join assessments a on a.id = s.assessment_id where a.program_id = $1 and a.results_published`,
        [req.params.id],
      );
      res.json({ ...rows[0], assessment: comparison.rows[0] });
    },
  );
  app.get(
    "/api/programs/:id/final-report.csv",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const response = await fetch(
        `http://127.0.0.1:${port}/api/programs/${req.params.id}/final-report`,
        { headers: { cookie: req.headers.cookie || "" } },
      );
      const body = await response.json();
      res
        .type("text/csv; charset=utf-8")
        .send(csv([Object.keys(body), Object.values(body)]));
    },
  );
  app.get(
    "/api/programs/:id/missing-attendance.csv",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `select s.title as session, p.full_name, a.public_id, p.phone, case when at.status is null then 'Not arrived' else at.status::text end as status from sessions s join enrollments e on e.program_id = s.program_id and e.status = 'enrolled' join accounts a on a.id = e.trainee_id join profiles p on p.account_id = e.trainee_id left join attendance at on at.session_id = s.id and at.trainee_id = e.trainee_id where s.program_id = $1 and s.status = 'completed' and (at.status is null or at.status in ('absent','excused')) order by s.starts_at, p.full_name`,
        [req.params.id],
      );
      res
        .type("text/csv; charset=utf-8")
        .send(
          csv([
            ["Session", "Participant", "ID", "Phone", "Status"],
            ...rows.map((row) => [
              row.session,
              row.full_name,
              row.public_id,
              row.phone,
              row.status,
            ]),
          ]),
        );
    },
  );
  app.get(
    "/api/programs/:id/assessment-results.csv",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `select a.title, a.purpose, p.full_name, ac.public_id, s.score, s.max_score, s.graded_at from assessments a join assessment_submissions s on s.assessment_id = a.id join accounts ac on ac.id = s.trainee_id join profiles p on p.account_id = s.trainee_id where a.program_id = $1 and a.results_published order by p.full_name, a.created_at`,
        [req.params.id],
      );
      res
        .type("text/csv; charset=utf-8")
        .send(
          csv([
            [
              "Assessment",
              "Purpose",
              "Participant",
              "ID",
              "Score",
              "Maximum",
              "Graded at",
            ],
            ...rows.map((row) => [
              row.title,
              row.purpose,
              row.full_name,
              row.public_id,
              row.score,
              row.max_score,
              row.graded_at,
            ]),
          ]),
        );
    },
  );
  app.get(
    "/api/programs/:id/evaluation-summary.csv",
    requireUser,
    requireRole("admin"),
    async (req, res) => {
      const { rows } = await pool.query(
        `select a.title, q.prompt, q.type, count(s.id)::int as responses, avg(nullif(s.responses ->> q.id::text, '')::numeric) filter (where q.type = 'rating') as average_rating from assessments a join questions q on q.assessment_id = a.id left join assessment_submissions s on s.assessment_id = a.id where a.program_id = $1 and a.purpose = 'final_evaluation' and a.results_published group by a.title, q.position, q.prompt, q.type order by a.title, q.position`,
        [req.params.id],
      );
      res
        .type("text/csv; charset=utf-8")
        .send(
          csv([
            ["Evaluation", "Question", "Type", "Responses", "Average rating"],
            ...rows.map((row) => [
              row.title,
              row.prompt,
              row.type,
              row.responses,
              row.average_rating,
            ]),
          ]),
        );
    },
  );

  app.get("/api/my/programs/:id/results", requireUser, async (req, res) => {
    if (req.user.role !== "trainee")
      return res.status(403).json({ error: "Trainee access required" });
    const access = await pool.query(
      `select p.title from programs p join enrollments e on e.program_id = p.id and e.trainee_id = $2 and e.status = 'enrolled' where p.id = $1`,
      [req.params.id, req.user.id],
    );
    if (!access.rows[0])
      return res.status(403).json({ error: "Enrollment required" });
    const attendance = await pool.query(
      `select count(*) filter (where s.status = 'completed')::int as sessions, count(*) filter (where s.status = 'completed' and (at.status = 'present' or at.status = 'excused'))::int as attended from sessions s left join attendance at on at.session_id = s.id and at.trainee_id = $2 where s.program_id = $1 and s.status <> 'cancelled'`,
      [req.params.id, req.user.id],
    );
    const assessments = await pool.query(
      `select a.id, a.title, a.purpose, s.score, s.max_score, s.graded_at from assessments a join assessment_submissions s on s.assessment_id = a.id and s.trainee_id = $2 where a.program_id = $1 and a.results_published and s.graded_at is not null order by a.created_at`,
      [req.params.id, req.user.id],
    );
    const completion = await pool.query(
      `select state, completed_at, published from participant_completion where program_id = $1 and trainee_id = $2 and published`,
      [req.params.id, req.user.id],
    );
    res.json({
      program: access.rows[0].title,
      attendance: attendance.rows[0],
      assessments: assessments.rows,
      completion: completion.rows[0] || {
        state: "in_progress",
        published: false,
      },
    });
  });

  const root = path.dirname(fileURLToPath(import.meta.url));
  if (!databaseUrl) {
    app.use(express.static(path.join(root, "dist")));
    app.get(/^\/(?!api(?:\/|$)).*/, (_req, res) =>
      res.sendFile(path.join(root, "dist", "index.html")),
    );
  }
  app.use((error, req, res, _next) => {
    console.error(
      JSON.stringify({
        level: "error",
        message: error.message,
        method: req.method,
        path: req.path,
        stack: isProduction ? undefined : error.stack,
      }),
    );
    if (req.path.startsWith("/api/"))
      return res.status(500).json({ error: "Internal server error" });
    res.status(500).send("Internal server error");
  });

  async function start() {
    await pool.query(
      `do $$ begin alter type account_role add value if not exists 'staff'; exception when duplicate_object then null; end $$`,
    );
    await pool.query(
      `do $$ begin alter type program_status add value if not exists 'ongoing'; exception when duplicate_object then null; end $$`,
    );
    await pool.query(
      `do $$ begin alter type program_status add value if not exists 'completed'; exception when duplicate_object then null; end $$`,
    );
    await pool.query(
      `alter table profiles add column if not exists city text not null default ''`,
    );
    await pool.query(
      `alter table profiles add column if not exists township text not null default ''`,
    );
    await pool.query(loginQrSchema);
    await pool.query(
      `create table if not exists auth_sessions (id uuid primary key default gen_random_uuid(), account_id uuid not null references accounts(id) on delete cascade, token_hash text not null unique, expires_at timestamptz not null, created_at timestamptz not null default now())`,
    );
    await pool.query(
      `alter table accounts add column if not exists public_id text`,
    );
    await pool.query(
      `alter table accounts add column if not exists is_active boolean not null default true`,
    );
    await pool.query(
      `with numbered as (select id, role, row_number() over (partition by role order by created_at, id) n from accounts) update accounts a set public_id = extract(year from a.created_at)::int || '-' || case numbered.role when 'admin' then 'ADM' when 'trainer' then 'TRR' when 'staff' then 'STF' else 'TRN' end || '-' || lpad(numbered.n::text, 4, '0') from numbered where a.id = numbered.id`,
    );
    await pool.query(
      `create unique index if not exists accounts_public_id_key on accounts(public_id)`,
    );
    await pool.query(
      `create table if not exists password_reset_requests (id uuid primary key default gen_random_uuid(), account_id uuid not null references accounts(id) on delete cascade, requested_at timestamptz not null default now(), resolved_at timestamptz)`,
    );
    await pool.query(
      `create table if not exists program_staff (program_id uuid references programs(id) on delete cascade, staff_id uuid references accounts(id) on delete cascade, assigned_by uuid references accounts(id), assigned_at timestamptz not null default now(), primary key (program_id, staff_id))`,
    );
    await pool.query(
      `create table if not exists session_staff (session_id uuid references sessions(id) on delete cascade, staff_id uuid references accounts(id), assigned_by uuid references accounts(id), assigned_at timestamptz not null default now(), primary key (session_id, staff_id))`,
    );
    await pool.query(
      `alter table materials add column if not exists session_id uuid references sessions(id) on delete set null`,
    );
    await pool.query(
      `alter table sessions add column if not exists sort_order integer not null default 0`,
    );
    await pool.query(
      `alter table materials drop constraint if exists materials_size_bytes_check`,
    );
    await pool.query(
      `alter table materials add constraint materials_size_bytes_check check (size_bytes > 0 and size_bytes <= 104857600)`,
    );
    await pool.query(
      `alter table materials add column if not exists display_name text`,
    );
    await pool.query(
      `alter table materials add column if not exists author_name text`,
    );
    await pool.query(
      `alter table materials add column if not exists license text`,
    );
    await pool.query(
      `alter table assessments drop constraint if exists assessments_kind_check`,
    );
    await pool.query(
      `alter table assessments add constraint assessments_kind_check check (kind in ('test','evaluation','feedback','exercise'))`,
    );
    await pool.query(
      `alter table assessments add column if not exists created_at timestamptz not null default now()`,
    );
    await pool.query(
      `alter table questions add column if not exists correct_answer text`,
    );
    await pool.query(
      `alter table questions add column if not exists points numeric not null default 1`,
    );
    await pool.query(
      `alter table assessment_submissions add column if not exists grades jsonb not null default '{}'::jsonb`,
    );
    await pool.query(
      `alter table assessment_submissions add column if not exists score numeric`,
    );
    await pool.query(
      `alter table assessment_submissions add column if not exists max_score numeric`,
    );
    await pool.query(
      `alter table assessment_submissions add column if not exists graded_at timestamptz`,
    );
    await pool.query(registrationSchema);
    await pool.query(signatureSheetSchema);
    await pool.query(attendanceSchema);
    await pool.query(learningSchema);
    const server = app.listen(port, "0.0.0.0", () =>
      console.log(`myanSEED server listening on http://0.0.0.0:${port}`),
    );
    let shuttingDown = false;
    const shutdown = async (signal) => {
      if (shuttingDown) return;
      shuttingDown = true;
      console.log(
        JSON.stringify({ level: "info", message: "Shutting down", signal }),
      );
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };
    process.once("SIGTERM", () => shutdown("SIGTERM"));
    process.once("SIGINT", () => shutdown("SIGINT"));
  }
  if (!databaseUrl)
    start().catch((error) => {
      console.error("Could not start myanSEED server:", error.message);
      process.exitCode = 1;
    });
  return app;
}
