import crypto from "node:crypto";

export const loginQrSchema = `create table if not exists login_qr_credentials (
  account_id uuid primary key references accounts(id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now()
)`;

export const hashQrToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");
export function parseLoginQr(code) {
  return typeof code === "string"
    ? /^myanseed:login:([a-f0-9]{64})$/.exec(code.trim())?.[1] || null
    : null;
}

export function registerLoginQrRoutes(
  app,
  { pool, requireUser, requireRole, setSession },
) {
  app.post(
    "/api/profile/login-qr",
    requireUser,
    requireRole("trainee"),
    async (req, res) => {
      res.set("Cache-Control", "no-store");
      const token = crypto.randomBytes(32).toString("hex");
      await pool.query(
        `insert into login_qr_credentials (account_id, token_hash) values ($1, $2)
      on conflict (account_id) do update set token_hash = excluded.token_hash, created_at = now()`,
        [req.user.id, hashQrToken(token)],
      );
      res.json({ code: `myanseed:login:${token}` });
    },
  );

  app.post("/api/auth/qr-login", async (req, res) => {
    res.set("Cache-Control", "no-store");
    const token = parseLoginQr(req.body?.code);
    if (!token)
      return res.status(400).json({
        error: "Use your private login QR. Attendance QR cannot sign you in.",
      });
    const { rows } = await pool.query(
      `select a.id, a.email, a.public_id, a.role from login_qr_credentials q
      join accounts a on a.id = q.account_id where q.token_hash = $1 and a.role = 'trainee' and a.is_active`,
      [hashQrToken(token)],
    );
    if (!rows[0])
      return res
        .status(401)
        .json({ error: "Login QR is invalid or has been replaced." });
    const session = crypto.randomBytes(32).toString("hex");
    await pool.query(
      `insert into auth_sessions (account_id, token_hash, expires_at) values ($1, $2, now() + interval '1 day')`,
      [rows[0].id, hashQrToken(session)],
    );
    setSession(res, session);
    res.json({ ok: true, account: rows[0] });
  });
}
