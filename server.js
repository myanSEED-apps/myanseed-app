import express from "express";
import pg from "pg";
import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { loginQrSchema, registerLoginQrRoutes } from "./server/qr-login.js";
import {
  registerWalletRoutes,
  walletSchema,
  wholePoints,
} from "./server/wallet.js";

const { Pool } = pg;
const app = express();
const port = Number(process.env.PORT || 3001);
const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL || "postgresql://localhost/myanseed",
});
app.use(express.json());
const uploadsDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "uploads",
);

const hashToken = (value) =>
  crypto.createHash("sha256").update(value).digest("hex");
const setSession = (res, token) =>
  res.setHeader(
    "Set-Cookie",
    `myanseed_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=86400`,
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
const publicPrefix = (role) =>
  role === "admin" ? "ADM" : role === "trainer" ? "TRR" : "TRN";
async function createPublicId(client, role) {
  const { rows } = await client.query(
    `select count(*)::int + 1 as next from accounts where role = $1`,
    [role],
  );
  return `${new Date().getFullYear()}-${publicPrefix(role)}-${String(rows[0].next).padStart(4, "0")}`;
}
function readProgramPricing(body) {
  const programType = body?.programType === "paid" ? "paid" : "free";
  const pricePoints = Math.max(0, Math.floor(Number(body?.pricePoints) || 0));
  if (programType === "paid" && pricePoints <= 0)
    return { error: "Paid programs need a points price greater than zero" };
  return {
    programType,
    pricePoints: programType === "paid" ? pricePoints : 0,
  };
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
    client.release();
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

registerWalletRoutes(app, { pool, requireUser, requireRole });

app.post("/api/applications/:id/pay", requireUser, async (req, res) => {
  if (req.user.role !== "trainee")
    return res.status(403).json({ error: "Trainee access required" });
  const amount = wholePoints(req.body?.points);
  const password = req.body?.password;
  if (!amount)
    return res
      .status(400)
      .json({ error: "Enter a whole number of points greater than zero" });
  if (!password || typeof password !== "string")
    return res
      .status(400)
      .json({ error: "Enter your account password to confirm" });
  const client = await pool.connect();
  try {
    await client.query("begin");
    const application =
      req.params.id === "current"
        ? await client.query(
            `select a.id, a.program_id, a.paid_at, a.paid_points, p.program_type, p.price_points, p.title
              from applications a join programs p on p.id = a.program_id
              where a.program_id = $1 and a.trainee_id = $2 for update`,
            [req.body?.programId, req.user.id],
          )
        : await client.query(
            `select a.id, a.program_id, a.paid_at, a.paid_points, p.program_type, p.price_points, p.title
              from applications a join programs p on p.id = a.program_id
              where a.id = $1 and a.trainee_id = $2 for update`,
            [req.params.id, req.user.id],
          );
    const row = application.rows[0];
    if (!row) {
      await client.query("rollback");
      return res.status(404).json({ error: "Application not found" });
    }
    if (
      row.program_type !== "paid" ||
      !row.price_points ||
      row.price_points <= 0
    ) {
      await client.query("rollback");
      return res.status(400).json({
        error: "This program is not a paid program",
      });
    }
    if (row.paid_at) {
      await client.query("rollback");
      return res.status(400).json({
        error: `Already paid ${row.paid_points} points for this program`,
      });
    }
    const required = Number(row.price_points);
    const trainee = await client.query(
      `select id, points, password_hash from accounts where id = $1 for update`,
      [req.user.id],
    );
    if (!trainee.rows[0]) {
      await client.query("rollback");
      return res.status(404).json({ error: "Account not found" });
    }
    if (!(await bcrypt.compare(password, trainee.rows[0].password_hash))) {
      await client.query("rollback");
      return res.status(401).json({ error: "Incorrect password" });
    }
    if (Number(trainee.rows[0].points) < required) {
      await client.query("rollback");
      return res.status(400).json({
        error: `Not enough points. Your balance is ${trainee.rows[0].points}, program costs ${required}.`,
      });
    }
    const admin = await client.query(
      `select id from accounts where role = 'admin' and is_active for update limit 1`,
    );
    if (!admin.rows[0]) {
      await client.query("rollback");
      return res
        .status(503)
        .json({ error: "Admin payment account is unavailable" });
    }
    await client.query(
      `update accounts set points = points - $1 where id = $2`,
      [required, req.user.id],
    );
    await client.query(
      `update accounts set points = points + $1 where id = $2`,
      [required, admin.rows[0].id],
    );
    await client.query(
      `update applications set paid_at = now(), paid_points = $1, status = 'approved' where id = $2`,
      [required, row.id],
    );
    await client.query(
      `insert into enrollments (application_id, program_id, trainee_id, status)
       values ($1, $2, $3, 'offered')
       on conflict (application_id) do update set status = 'offered'`,
      [row.id, row.program_id, req.user.id],
    );
    const payment = await client.query(
      `insert into wallet_transactions
          (sender_account_id, receiver_account_id, amount, kind, description, program_id)
          values ($1, $2, $3, 'program_payment', $4, $5) returning id, created_at`,
      [
        req.user.id,
        admin.rows[0].id,
        required,
        `Paid for ${row.title}`,
        row.program_id,
      ],
    );
    await client.query("commit");
    res.json({
      ok: true,
      balance: Number(trainee.rows[0].points) - required,
      program: row.title,
      paidPoints: required,
      invoice: {
        number: `INV-${String(req.params.id).slice(0, 8).toUpperCase()}`,
        amount: required,
        issuedAt: payment.rows[0].created_at,
        transactionId: payment.rows[0].id,
      },
    });
  } catch (error) {
    await client.query("rollback").catch(() => {});
    console.error("Could not pay for program:", error.message);
    res.status(500).json({ error: "Could not pay for program" });
  } finally {
    client.release();
  }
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
app.get("/api/password-reset-requests/mine", requireUser, async (req, res) => {
  const { rows } = await pool.query(
    `select id, requested_at from password_reset_requests where account_id = $1 and resolved_at is null order by requested_at desc limit 1`,
    [req.user.id],
  );
  res.json({ pending: Boolean(rows[0]), request: rows[0] || null });
});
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
  res.setHeader("Set-Cookie", "myanseed_session=; HttpOnly; Path=/; Max-Age=0");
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
      client.release();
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
      if (!rows[0]) return res.status(404).json({ error: "Trainer not found" });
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
app.get(
  "/api/admin/trainees",
  requireUser,
  requireRole("admin"),
  async (_req, res) => {
    const { rows } = await pool.query(
      `select a.id, a.public_id, a.email, a.points, p.full_name as name, p.phone, p.organization from accounts a join profiles p on p.account_id = a.id where a.role = 'trainee' and a.is_active order by p.full_name`,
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
    `select a.id, p.full_name as name, a.email from program_trainers pt join accounts a on a.id = pt.trainer_id join profiles p on p.account_id = a.id where pt.program_id = $1 order by p.full_name`,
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

app.get("/api/programs", async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `select id, title, description, eligibility, learning_objectives, status, application_opens_at, application_closes_at, seat_limit, cover_file_key, program_type, price_points from programs order by created_at desc`,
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
    const pricing = readProgramPricing(req.body);
    if (pricing.error) return res.status(400).json({ error: pricing.error });
    try {
      const { rows } = await pool.query(
        `insert into programs (title, description, eligibility, learning_objectives, status, application_closes_at, seat_limit, program_type, price_points) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *`,
        [
          title.trim(),
          description,
          eligibility,
          learningObjectives,
          status,
          applicationClosesAt || null,
          seatLimit || null,
          pricing.programType,
          pricing.pricePoints,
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
    const pricing = readProgramPricing(req.body);
    if (pricing.error) return res.status(400).json({ error: pricing.error });
    try {
      const { rows } = await pool.query(
        `update programs set title=$1, description=$2, eligibility=$3, learning_objectives=$4, status=$5, application_closes_at=$6, seat_limit=$7, program_type=$8, price_points=$9, updated_at=now() where id=$10 returning *`,
        [
          title.trim(),
          description,
          eligibility,
          learningObjectives,
          status,
          applicationClosesAt || null,
          seatLimit || null,
          pricing.programType,
          pricing.pricePoints,
          req.params.id,
        ],
      );
      if (!rows[0]) return res.status(404).json({ error: "Program not found" });
      res.json(rows[0]);
    } catch {
      res.status(500).json({ error: "Could not update program" });
    }
  },
);
app.patch(
  "/api/programs/:id/pricing",
  requireUser,
  requireRole("admin"),
  async (req, res) => {
    const pricing = readProgramPricing(req.body || {});
    if (pricing.error) return res.status(400).json({ error: pricing.error });
    try {
      const { rows } = await pool.query(
        `update programs set program_type=$1, price_points=$2, updated_at=now() where id=$3 returning *`,
        [pricing.programType, pricing.pricePoints, req.params.id],
      );
      if (!rows[0]) return res.status(404).json({ error: "Program not found" });
      res.json(rows[0]);
    } catch {
      res.status(500).json({ error: "Could not update program pricing" });
    }
  },
);
app.delete(
  "/api/programs/:id",
  requireUser,
  requireRole("admin"),
  async (req, res) => {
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
    await fs.mkdir(uploadsDir, { recursive: true });
    await fs.writeFile(path.join(uploadsDir, key), req.body);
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
  res.sendFile(path.join(uploadsDir, rows[0].cover_file_key));
});

app.get("/api/programs/:id/assessments", requireUser, async (req, res) => {
  if (req.user.role === "trainee") {
    const access = await pool.query(
      `select 1 from enrollments where program_id = $1 and trainee_id = $2 and status in ('offered','enrolled')`,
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
      ? `select a.id, a.kind, a.title, a.instructions, a.is_published, a.is_open, a.is_finalized, a.created_at, s.id is not null as submitted, s.graded_at is not null as graded, s.score, s.max_score from assessments a left join assessment_submissions s on s.assessment_id = a.id and s.trainee_id = $2 where a.program_id = $1 order by a.created_at desc`
      : `select id, kind, title, instructions, is_published, is_open, is_finalized, created_at from assessments where program_id = $1${req.user.role === "trainer" ? " and is_published = true and kind in ('test', 'exercise')" : ""} order by created_at desc`,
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
    const { title, kind = "test", instructions = "" } = req.body || {};
    if (
      !String(title || "").trim() ||
      !["test", "evaluation", "feedback", "exercise"].includes(kind)
    )
      return res.status(400).json({ error: "Title and type are required" });
    try {
      const { rows } = await pool.query(
        `insert into assessments (program_id, kind, title, instructions, is_published, is_open, created_by) values ($1,$2,$3,$4,true,true,$5) returning id, kind, title, instructions, is_published, is_open, is_finalized, created_at`,
        [req.params.id, kind, title.trim(), instructions, req.user.id],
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
        `select s.id, s.program_id, p.title as program, s.title, s.starts_at, s.ends_at, s.location from sessions s join programs p on p.id = s.program_id join session_trainers st on st.session_id = s.id and st.trainer_id = $1 order by s.starts_at`,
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
      client.release();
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
      return res.status(400).json({ error: "Use a valid start and end time" });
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
    await fs.mkdir(uploadsDir, { recursive: true });
    await fs.writeFile(path.join(uploadsDir, storageKey), req.body);
    const inserted = await pool.query(
      `insert into assessment_submissions (assessment_id, trainee_id, responses) values ($1,$2,$3) on conflict (assessment_id, trainee_id) do nothing returning id`,
      [req.params.id, req.user.id, JSON.stringify({ fileName, storageKey })],
    );
    if (!inserted.rows[0]) {
      await fs.unlink(path.join(uploadsDir, storageKey)).catch(() => {});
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
    res.download(
      path.join(uploadsDir, submission.storage_key),
      submission.file_name,
    );
  },
);

app.post("/api/assessments/:id/submissions", requireUser, async (req, res) => {
  if (req.user.role !== "trainee")
    return res.status(403).json({ error: "Trainee access required" });
  const { responses = {} } = req.body || {};
  const { rows } = await pool.query(
    `select a.id, a.program_id from assessments a join enrollments e on e.program_id = a.program_id and e.trainee_id = $2 and e.status in ('offered','enrolled') where a.id = $1 and a.is_published and a.is_open and not a.is_finalized`,
    [req.params.id, req.user.id],
  );
  if (!rows[0]) return res.status(400).json({ error: "Form is not available" });
  const inserted = await pool.query(
    `insert into assessment_submissions (assessment_id, trainee_id, responses) values ($1,$2,$3) on conflict (assessment_id, trainee_id) do nothing returning id`,
    [req.params.id, req.user.id, responses],
  );
  if (!inserted.rows[0])
    return res.status(409).json({ error: "Assessment was already submitted" });
  res.status(201).json({ ok: true });
});

app.get("/api/assessments/:id/questions", requireUser, async (req, res) => {
  if (req.user.role === "trainer") {
    const access = await pool.query(
      `select 1 from assessments a join program_trainers pt on pt.program_id = a.program_id where a.id = $1 and pt.trainer_id = $2 and a.is_published = true`,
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
    `select id, position, prompt, type, options, ${req.user.role === "admin" ? "correct_answer, points," : ""} is_required from questions where assessment_id = $1 order by position`,
    [req.params.id],
  );
  res.json(rows);
});

app.post(
  "/api/assessments/:id/questions",
  requireUser,
  requireRole("admin"),
  async (req, res) => {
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
      client.release();
    }
  },
);

app.patch(
  "/api/assessments/:assessmentId/questions/:id",
  requireUser,
  requireRole("admin"),
  async (req, res) => {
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
    if (!rows[0]) return res.status(404).json({ error: "Question not found" });
    res.json(rows[0]);
  },
);

app.get("/api/assessments/:id/submissions", requireUser, async (req, res) => {
  if (req.user.role === "trainer") {
    const access = await pool.query(
      `select 1 from assessments a join program_trainers pt on pt.program_id = a.program_id where a.id = $1 and pt.trainer_id = $2 and a.is_published = true and a.kind in ('test', 'exercise')`,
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
  requireRole("admin"),
  async (req, res) => {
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
        if (!["single_choice", "short_text"].includes(question.type)) continue;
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
      client.release();
    }
  },
);

app.get("/api/assessments/:id/results", requireUser, async (req, res) => {
  if (req.user.role !== "trainee")
    return res.status(403).json({ error: "Trainee access required" });
  const { rows } = await pool.query(
    `select s.score, s.max_score, s.graded_at, q.id as question_id, q.prompt, q.type, q.correct_answer, case when q.type = 'rating' then 0 else q.points end as points, s.responses ->> q.id::text as answer, coalesce((s.grades ->> q.id::text)::numeric, 0) as awarded from assessment_submissions s join assessments a on a.id = s.assessment_id join enrollments e on e.program_id = a.program_id and e.trainee_id = s.trainee_id and e.status in ('offered','enrolled') join questions q on q.assessment_id = a.id where s.assessment_id = $1 and s.trainee_id = $2 and s.graded_at is not null order by q.position`,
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
      `select s.id, s.program_id, p.title as program, s.title, s.starts_at, s.ends_at, s.location, s.status, s.sort_order, s.check_in_is_open from sessions s join programs p on p.id = s.program_id where s.program_id = $1 order by s.sort_order, s.starts_at`,
      [req.params.id],
    );
    res.json(rows);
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
      client.release();
    }
  },
);

app.post(
  "/api/sessions/:id/check-in/open",
  requireUser,
  requireRole("admin"),
  async (req, res) => {
    const token = crypto.randomBytes(24).toString("hex");
    const expires = new Date(Date.now() + 5 * 60 * 1000);
    const client = await pool.connect();
    try {
      await client.query("begin");
      await client.query(
        `update sessions set check_in_is_open = true, check_in_opened_at = now() where id = $1`,
        [req.params.id],
      );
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
      client.release();
    }
  },
);

app.post("/api/check-in", requireUser, async (req, res) => {
  if (req.user.role !== "trainee")
    return res.status(403).json({ error: "Trainee access required" });
  const { token } = req.body || {};
  const { rows } = await pool.query(
    `select t.session_id, s.program_id from check_in_tokens t join sessions s on s.id = t.session_id join enrollments e on e.program_id = s.program_id and e.trainee_id = $2 and e.status in ('offered','enrolled') where t.token_hash = $1 and t.expires_at > now() and t.revoked_at is null and s.check_in_is_open`,
    [hashToken(String(token || "")), req.user.id],
  );
  if (!rows[0])
    return res.status(400).json({ error: "QR is invalid or expired" });
  await pool.query(
    `insert into attendance (session_id, trainee_id, status, checked_in_at, recorded_by, source) values ($1,$2,'present',now(),$2,'qr') on conflict (session_id, trainee_id) do update set status='present', checked_in_at=now(), source='qr'`,
    [rows[0].session_id, req.user.id],
  );
  res.json({ ok: true });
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
      `select s.id from sessions s join enrollments e on e.program_id = s.program_id and e.trainee_id = $2 and e.status in ('offered','enrolled') where s.id = $1`,
      [req.params.id, traineeId],
    );
    if (!rows[0])
      return res
        .status(400)
        .json({ error: "Trainee is not enrolled in this program" });
    await pool.query(
      `insert into attendance (session_id, trainee_id, status, checked_in_at, recorded_by, source) values ($1,$2,'present',now(),$3,'qr') on conflict (session_id, trainee_id) do update set status='present', checked_in_at=now(), recorded_by=$3, source='qr'`,
      [req.params.id, traineeId, req.user.id],
    );
    res.json({ ok: true });
  },
);

app.get(
  "/api/programs/:id/attendance",
  requireUser,
  requireRole("admin"),
  async (req, res) => {
    const { rows } = await pool.query(
      `select s.id as session_id, s.title as session, p.full_name as trainee, a.email, at.status, at.checked_in_at from sessions s join enrollments e on e.program_id = s.program_id and e.trainee_id = e.trainee_id and e.status in ('offered','enrolled') join accounts a on a.id = e.trainee_id join profiles p on p.account_id = e.trainee_id left join attendance at on at.session_id = s.id and at.trainee_id = e.trainee_id where s.program_id = $1 order by s.starts_at, p.full_name`,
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
      `select s.title as session, p.full_name as trainee, a.email, coalesce(at.status::text, 'absent') as status, at.checked_in_at from sessions s join enrollments e on e.program_id = s.program_id and e.status in ('offered','enrolled') join accounts a on a.id = e.trainee_id join profiles p on p.account_id = e.trainee_id left join attendance at on at.session_id = s.id and at.trainee_id = e.trainee_id where s.program_id = $1 order by s.starts_at, p.full_name`,
      [req.params.id],
    );
    const escape = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const csv = [
      "Session,Trainee,Email,Status,Check-in time",
      ...rows.map((row) =>
        [
          row.session,
          row.trainee,
          row.email,
          row.status,
          row.checked_in_at ? new Date(row.checked_in_at).toISOString() : "",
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
    client.release();
  }
});

app.get("/api/my/applications", requireUser, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `select a.id, a.status, a.reason_for_joining as reason, a.rejection_reason, a.submitted_at as submitted, a.paid_at, a.paid_points, p.id as program_id, p.title as program, p.program_type, p.price_points from applications a join programs p on p.id = a.program_id where a.trainee_id = $1 order by a.submitted_at desc`,
      [req.user.id],
    );
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Could not load applications" });
  }
});

app.get("/api/my/sessions", requireUser, async (req, res) => {
  if (req.user.role !== "trainee")
    return res.status(403).json({ error: "Trainee access required" });
  try {
    const { rows } = await pool.query(
      `select s.id, s.program_id, p.title as program, s.title, s.starts_at, s.ends_at, s.location, s.status, case when a.status = 'present' then 'Attended' when s.ends_at < now() then 'Absent' else 'Upcoming' end as attendance from sessions s join programs p on p.id = s.program_id join enrollments e on e.program_id = s.program_id and e.trainee_id = $1 and e.status in ('offered','enrolled') left join attendance a on a.session_id = s.id and a.trainee_id = $1 where ($2::uuid is null or s.program_id = $2::uuid) order by s.starts_at`,
      [req.user.id, req.query.programId || null],
    );
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Could not load schedule" });
  }
});

app.get("/api/programs/:id/materials", requireUser, async (req, res) => {
  try {
    if (req.user.role === "trainee") {
      const access = await pool.query(
        `select 1 from enrollments where program_id = $1 and trainee_id = $2 and status in ('offered','enrolled')`,
        [req.params.id, req.user.id],
      );
      if (!access.rows[0])
        return res.status(403).json({ error: "Enrollment required" });
    }
    const { rows } = await pool.query(
      `select m.id, m.session_id, m.original_name, m.display_name, m.author_name, m.license, m.media_type, m.size_bytes, m.uploaded_at, p.full_name as uploaded_by, s.title as session_title from materials m join profiles p on p.account_id = m.uploaded_by left join sessions s on s.id = m.session_id where m.program_id = $1 order by m.uploaded_at desc`,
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
    const sessionId = String(req.headers["x-session-id"] || "").trim() || null;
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
    await fs.mkdir(uploadsDir, { recursive: true });
    await fs.writeFile(path.join(uploadsDir, storageKey), req.body);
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

app.get("/api/materials/:id/download", requireUser, async (req, res) => {
  const { rows } = await pool.query(
    `select m.*, p.full_name as uploaded_by from materials m join profiles p on p.account_id = m.uploaded_by where m.id = $1`,
    [req.params.id],
  );
  if (!rows[0]) return res.status(404).json({ error: "Material not found" });
  const material = rows[0];
  if (req.user.role === "trainee") {
    const access = await pool.query(
      `select 1 from enrollments where program_id = $1 and trainee_id = $2 and status in ('offered','enrolled')`,
      [material.program_id, req.user.id],
    );
    if (!access.rows[0])
      return res.status(403).json({ error: "Enrollment required" });
  }
  res.download(
    path.join(uploadsDir, material.storage_key),
    material.original_name,
  );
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
    await fs.unlink(path.join(uploadsDir, rows[0].storage_key)).catch(() => {});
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
        `select a.id, a.trainee_id, ac.public_id, p.full_name as name, a.reason_for_joining as reason, case a.status when 'pending' then 'Pending' when 'approved' then 'Approved' when 'needs_changes' then 'Needs changes' when 'rejected' then 'Rejected' when 'withdrawn' then 'Withdrawn' else a.status::text end as status, a.submitted_at as submitted, pr.title as program, pr.program_type, p.organization, ac.email from applications a join profiles p on p.account_id = a.trainee_id join accounts ac on ac.id = a.trainee_id join programs pr on pr.id = a.program_id order by a.submitted_at desc`,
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
        `select a.id, p.full_name as name, a.reason_for_joining as reason, case a.status when 'pending' then 'Pending' when 'approved' then 'Approved' when 'needs_changes' then 'Needs changes' when 'rejected' then 'Rejected' when 'withdrawn' then 'Withdrawn' else a.status::text end as status, a.submitted_at as submitted, pr.title as program, pr.program_type, p.organization, ac.email from applications a join profiles p on p.account_id = a.trainee_id join accounts ac on ac.id = a.trainee_id join programs pr on pr.id = a.program_id order by a.submitted_at desc`,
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
        paymentRetained: true,
        enrollmentRemoved: enrollment.rowCount > 0,
      });
    } catch (error) {
      await client.query("rollback").catch(() => {});
      console.error("Could not remove application:", error.message);
      res.status(500).json({ error: "Could not remove application" });
    } finally {
      client.release();
    }
  },
);

app.patch(
  "/api/applications/:id/decision",
  requireUser,
  requireRole("admin", "trainer"),
  async (req, res) => {
    const { status, reason } = req.body || {};
    if (!["approved", "needs_changes", "rejected"].includes(status))
      return res.status(400).json({ error: "Invalid decision" });
    if (req.user.role === "trainer" && status !== "rejected")
      return res
        .status(403)
        .json({ error: "Trainers can only reject requests" });
    if (
      (status === "rejected" || status === "needs_changes") &&
      !String(reason || "").trim()
    )
      return res.status(400).json({ error: "A reason is required" });
    const client = await pool.connect();
    try {
      await client.query("begin");
      const { rows } = await client.query(
        `select a.*, pr.seat_limit, pr.program_type, (select count(*) from enrollments e where e.program_id = a.program_id and e.status in ('offered','enrolled')) as seats_used from applications a join programs pr on pr.id = a.program_id where a.id = $1 for update`,
        [req.params.id],
      );
      if (!rows[0]) {
        await client.query("rollback");
        return res.status(404).json({ error: "Application not found" });
      }
      const application = rows[0];
      if (status === "rejected" && application.program_type === "paid") {
        await client.query("rollback");
        return res
          .status(400)
          .json({ error: "Paid program applications cannot be rejected" });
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
        `update applications set status = $1, rejection_reason = $2, reviewed_at = now() where id = $3`,
        [status, reason || null, req.params.id],
      );
      if (status === "approved")
        await client.query(
          `insert into enrollments (application_id, program_id, trainee_id, status) values ($1, $2, $3, 'offered') on conflict (application_id) do update set status = 'offered'`,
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
      client.release();
    }
  },
);

const root = path.dirname(fileURLToPath(import.meta.url));
app.use(express.static(path.join(root, "dist")));
app.get(/.*/, (_req, res) =>
  res.sendFile(path.join(root, "dist", "index.html")),
);

async function start() {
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
    `with numbered as (select id, role, row_number() over (partition by role order by created_at, id) n from accounts) update accounts a set public_id = extract(year from a.created_at)::int || '-' || case numbered.role when 'admin' then 'ADM' when 'trainer' then 'TRR' else 'TRN' end || '-' || lpad(numbered.n::text, 4, '0') from numbered where a.id = numbered.id`,
  );
  await pool.query(
    `create unique index if not exists accounts_public_id_key on accounts(public_id)`,
  );
  await pool.query(
    `create table if not exists password_reset_requests (id uuid primary key default gen_random_uuid(), account_id uuid not null references accounts(id) on delete cascade, requested_at timestamptz not null default now(), resolved_at timestamptz)`,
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
    `alter table assessments add constraint assessments_kind_check check (kind in ('test','evaluation','feedback'))`,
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
  await pool.query(walletSchema);
  app.listen(port, "0.0.0.0", () =>
    console.log(`myanSEED server listening on http://0.0.0.0:${port}`),
  );
}
start().catch((error) => {
  console.error("Could not start myanSEED server:", error.message);
  process.exitCode = 1;
});
