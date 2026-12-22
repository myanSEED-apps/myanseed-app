import test from "node:test";
import assert from "node:assert/strict";
import {
  registerSignatureSheetRoutes,
  signatureRow,
} from "../server/signature-sheets.js";
function fixture(
  applicants = [
    {
      trainee_id: "trainee-1",
      name: "Accepted Person",
      email: "person@example.com",
      organization: "Seed Co-op",
      answers: [{ prompt: "Age", answer: 28 }],
    },
  ],
  snapshotRows = applicants.map(signatureRow),
) {
  const routes = new Map(),
    saved = [],
    files = [],
    deletedFiles = [],
    writes = [];
  const pool = {
    async query(sql, args) {
      if (sql.startsWith("select s.id"))
        return {
          rows: [
            {
              id: "session",
              program_id: "program",
              title: "Actual session",
              session_date: "2026-12-22",
            },
          ],
        };
      if (sql.startsWith("select e.trainee_id, lower(a.email)"))
        return {
          rows: applicants.map((item) => ({
            trainee_id: item.trainee_id,
            email: item.email.toLowerCase(),
            status: null,
            checked_in_at: null,
          })),
        };
      if (sql.includes("from sessions s join enrollments")) {
        assert.match(sql, /e.status='enrolled'/);
        assert.match(sql, /a.status='approved'/);
        return { rows: applicants };
      }
      if (sql.startsWith("select session_id,rows from signature_sheets"))
        return {
          rows: [{ session_id: "session", rows: snapshotRows }],
        };
      if (sql.startsWith("insert into signature_sheets")) {
        saved.push(args);
        return { rows: [{ id: "sheet" }] };
      }
      if (sql.startsWith("select id from signature_sheets"))
        return { rows: [{ id: "sheet" }] };
      if (sql.startsWith("select storage_key from signature_sheet_uploads"))
        return { rows: [{ storage_key: "signed.pdf" }] };
      if (sql.startsWith("insert into signature_sheet_uploads"))
        return { rows: [{ id: "scan", original_name: args[1] }] };
      return { rows: [] };
    },
    async connect() {
      return {
        async query(sql) {
          writes.push(sql);
          if (
            sql.startsWith(
              "select id from signature_sheets where id=$1 for update",
            )
          )
            return { rows: [{ id: "sheet" }] };
          if (sql.startsWith("select storage_key from signature_sheet_uploads"))
            return { rows: [{ storage_key: "signed.pdf" }] };
          if (sql.startsWith("select status,attendance_submitted_at"))
            return {
              rows: [{ status: "scheduled", attendance_submitted_at: null }],
            };
          if (sql.startsWith("select id, program_id, status"))
            return {
              rows: [
                { id: "session", program_id: "program", status: "scheduled" },
              ],
            };
          if (sql.startsWith("select 1 from enrollments"))
            return { rows: [{ ok: 1 }] };
          if (sql.startsWith("insert into attendance ("))
            return {
              rows: [
                { status: "present", checked_in_at: "2026-12-21T10:00:00Z" },
              ],
            };
          return { rows: [] };
        },
        async release() {},
      };
    },
  };
  registerSignatureSheetRoutes(
    {
      get: (path, ...h) => routes.set("GET " + path, h),
      post: (path, ...h) => routes.set("POST " + path, h),
      delete: (path, ...h) => routes.set("DELETE " + path, h),
    },
    {
      pool,
      requireUser: (req, res, next) =>
        req.user ? next() : res.status(401).json({}),
      requireRole: (role) => (req, res, next) =>
        req.user.role === role ? next() : res.status(403).json({}),
      fileStore: {
        put: async (...args) => files.push(args),
        delete: async (key) => deletedFiles.push(key),
      },
    },
  );
  async function request(
    path,
    body,
    user = { id: "coordinator", role: "admin" },
    upload = false,
    paramsId = "program",
  ) {
    const req = {
      body,
      user,
      params: { id: paramsId },
      headers: { "x-file-name": "signed.pdf" },
    };
    const res = {
      statusCode: 200,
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
    const next = () => {
      const handler = handlers[index++];
      if (upload && index === 3) return next();
      return handler?.(req, res, next);
    };
    await next();
    return res;
  }
  return { request, saved, files, deletedFiles, writes };
}
test("signature sheet creation requires coordinator authentication", async () => {
  const f = fixture();
  const path = "POST /api/sessions/:id/signature-sheets";
  assert.equal((await f.request(path, {}, null)).statusCode, 401);
  assert.equal(
    (await f.request(path, {}, { role: "trainee" })).statusCode,
    403,
  );
  assert.equal(f.saved.length, 0);
});
test("sheet snapshots enrolled participants under the selected session title", async () => {
  const f = fixture();
  const response = await f.request("POST /api/sessions/:id/signature-sheets", {
    appUrl: "https://training.example",
  });
  assert.equal(response.statusCode, 201);
  assert.equal(f.saved[0][2], "Actual session");
  assert.equal(f.saved[0][3], "2026-12-22");
  const rows = JSON.parse(f.saved[0][4]);
  assert.equal(rows[0].name, "Accepted Person");
  assert.equal(rows[0].traineeId, "trainee-1");
  assert.equal(rows[0].age, "28");
  assert.equal(
    (
      await fixture([]).request("POST /api/sessions/:id/signature-sheets", {
        appUrl: "https://training.example",
      })
    ).statusCode,
    409,
  );
  assert.equal(
    (
      await f.request("POST /api/sessions/:id/signature-sheets", {
        appUrl: "http://localhost:5173",
      })
    ).statusCode,
    400,
  );
});
test("attendance sheet QR check-in requires signature confirmation and an enrolled snapshot", async () => {
  const f = fixture();
  const path = "POST /api/signature-sheets/:id/check-in";
  assert.equal(
    (
      await f.request(
        path,
        { traineeId: "trainee-1", signaturePresent: false },
        undefined,
        false,
        "sheet",
      )
    ).statusCode,
    400,
  );
  assert.equal(
    (
      await f.request(
        path,
        { traineeId: "other-trainee", signaturePresent: true },
        undefined,
        false,
        "sheet",
      )
    ).statusCode,
    400,
  );
  const result = await f.request(
    path,
    { traineeId: "trainee-1", signaturePresent: true },
    undefined,
    false,
    "sheet",
  );
  assert.equal(result.statusCode, 200);
  assert.equal(result.body.attendance.status, "present");
  assert.ok(
    f.writes.some(
      (sql) =>
        sql.includes("$4::attendance_status") &&
        sql.includes("$4::attendance_status = 'present'"),
    ),
  );
});
test("manual check-in can match an older sheet snapshot by its email", async () => {
  const person = {
    trainee_id: "trainee-1",
    name: "Accepted Person",
    email: "person@example.com",
    organization: "Seed Co-op",
    answers: [],
  };
  const f = fixture(
    [person],
    [signatureRow({ ...person, trainee_id: undefined })],
  );
  const result = await f.request(
    "POST /api/signature-sheets/:id/check-in",
    { traineeId: "trainee-1", signaturePresent: true },
    undefined,
    false,
    "sheet",
  );
  assert.equal(result.statusCode, 200);
  assert.equal(result.body.attendance.status, "present");
});
test("coordinator can delete a generated sheet and its uploaded file", async () => {
  const f = fixture();
  const result = await f.request("DELETE /api/signature-sheets/:id", {});
  assert.equal(result.statusCode, 200);
  assert.deepEqual(result.body, { ok: true });
  assert.ok(
    f.writes.some((sql) => sql.startsWith("delete from signature_sheets")),
  );
  assert.deepEqual(f.deletedFiles, ["signed.pdf"]);
});
test("signed scan upload rejects unsupported bytes and persists a PDF", async () => {
  const f = fixture();
  const path = "POST /api/signature-sheets/:id/uploads";
  assert.equal(
    (await f.request(path, Buffer.from("not a pdf"), undefined, true))
      .statusCode,
    400,
  );
  assert.equal(f.files.length, 0);
  assert.equal(
    (await f.request(path, Buffer.from("%PDF-1.4 scan"), undefined, true))
      .statusCode,
    201,
  );
  assert.equal(f.files.length, 1);
});
test("sheet fields use registration answers with profile fallback, without inventing education", () => {
  const row = signatureRow({
    name: "Profile name",
    phone: "09",
    email: "a@example.com",
    organization: "Co-op",
    answers: [
      { prompt: "Full name", answer: "Submitted name" },
      { prompt: "Position (optional)", answer: "Grower" },
    ],
  });
  assert.equal(row.name, "Submitted name");
  assert.equal(row.phone, "09");
  assert.equal(row.education, "—");
  assert.equal(row.position, "Grower / Co-op");
});
