import test from "node:test";
import assert from "node:assert/strict";
import {
  registerLoginQrRoutes,
  parseLoginQr,
  hashQrToken,
} from "../server/qr-login.js";

function fixture() {
  const routes = new Map(),
    credentials = new Map(),
    sessions = [];
  const trainee = {
    id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    role: "trainee",
    is_active: true,
  };
  const accounts = new Map([[trainee.id, trainee]]);
  const pool = {
    async query(sql, args) {
      if (sql.startsWith("insert into login_qr_credentials"))
        credentials.set(args[0], args[1]);
      else if (sql.includes("from login_qr_credentials")) {
        const id = [...credentials].find(([, hash]) => hash === args[0])?.[0];
        const account = accounts.get(id);
        return {
          rows:
            account?.is_active && account.role === "trainee" ? [account] : [],
        };
      } else if (sql.startsWith("insert into auth_sessions"))
        sessions.push(args);
      else throw new Error("Unexpected query");
      return { rows: [] };
    },
  };
  registerLoginQrRoutes(
    {
      post(path, ...handlers) {
        routes.set(path, handlers);
      },
    },
    {
      pool,
      requireUser(req, res, next) {
        return req.user ? next() : res.status(401).json({});
      },
      requireRole: (role) => (req, res, next) =>
        req.user.role === role ? next() : res.status(403).json({}),
      setSession(res, token) {
        res.cookie = token;
      },
    },
  );
  async function request(path, user, body = {}) {
    const res = {
      statusCode: 200,
      headers: {},
      set(k, v) {
        this.headers[k] = v;
        return this;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };
    const handlers = routes.get(path);
    let index = 0;
    const next = () => handlers[index++]?.({ user, body }, res, next);
    await next();
    return res;
  }
  return { request, trainee, accounts, credentials, sessions };
}

test("attendance IDs and malformed values cannot authenticate or create a session", async () => {
  const f = fixture();
  for (const code of [
    `myanseed:trainee:${f.trainee.id}`,
    f.trainee.id,
    `myanseed:login:${f.trainee.id}`,
    {},
    null,
  ]) {
    assert.equal(parseLoginQr(code), null);
    assert.equal(
      (await f.request("/api/auth/qr-login", null, { code })).statusCode,
      400,
    );
  }
  assert.equal(f.sessions.length, 0);
});

test("private QR issuance is trainee-only, owner-scoped, hashed and not cached", async () => {
  const f = fixture();
  assert.equal((await f.request("/api/profile/login-qr")).statusCode, 401);
  for (const role of ["admin", "trainer"])
    assert.equal(
      (await f.request("/api/profile/login-qr", { role })).statusCode,
      403,
    );
  const res = await f.request("/api/profile/login-qr", f.trainee, {
    accountId: "someone-else",
  });
  const token = parseLoginQr(res.body.code);
  assert.ok(token);
  assert.equal(res.headers["Cache-Control"], "no-store");
  assert.equal(f.credentials.get(f.trainee.id), hashQrToken(token));
  assert.notEqual(f.credentials.get(f.trainee.id), token);
  assert.equal(f.credentials.size, 1);
});

test("valid private QR logs in; replacement and inactive accounts reject login", async () => {
  const f = fixture();
  const first = (await f.request("/api/profile/login-qr", f.trainee)).body.code;
  const signedIn = await f.request("/api/auth/qr-login", null, { code: first });
  assert.equal(signedIn.statusCode, 200);
  assert.equal(signedIn.body.account.id, f.trainee.id);
  assert.equal(f.sessions[0][1], hashQrToken(signedIn.cookie));
  const second = (await f.request("/api/profile/login-qr", f.trainee)).body
    .code;
  assert.notEqual(first, second);
  assert.equal(
    (await f.request("/api/auth/qr-login", null, { code: first })).statusCode,
    401,
  );
  assert.equal(
    (await f.request("/api/auth/qr-login", null, { code: second })).statusCode,
    200,
  );
  f.trainee.is_active = false;
  assert.equal(
    (await f.request("/api/auth/qr-login", null, { code: second })).statusCode,
    401,
  );
  assert.equal(f.sessions.length, 2);
});
