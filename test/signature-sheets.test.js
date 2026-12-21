import test from "node:test";
import assert from "node:assert/strict";
import {
  registerSignatureSheetRoutes,
  signatureRow,
} from "../server/signature-sheets.js";
function fixture(
  applicants = [
    {
      name: "Accepted Person",
      organization: "Seed Co-op",
      answers: [{ prompt: "Age", answer: 28 }],
    },
  ],
) {
  const routes = new Map(),
    saved = [],
    files = [];
  const pool = {
    async query(sql, args) {
      if (sql.startsWith("select s.id"))
        return {
          rows: [
            { id: "session", program_id: "program", title: "Actual session" },
          ],
        };
      if (sql.includes("from sessions s join enrollments")) {
        assert.match(sql, /e.status='enrolled'/);
        assert.match(sql, /a.status='approved'/);
        return { rows: applicants };
      }
      if (sql.startsWith("insert into signature_sheets")) {
        saved.push(args);
        return { rows: [{ id: "sheet" }] };
      }
      if (sql.startsWith("select id from signature_sheets"))
        return { rows: [{ id: "sheet" }] };
      if (sql.startsWith("insert into signature_sheet_uploads"))
        return { rows: [{ id: "scan", original_name: args[1] }] };
      return { rows: [] };
    },
  };
  registerSignatureSheetRoutes(
    {
      get: (path, ...h) => routes.set("GET " + path, h),
      post: (path, ...h) => routes.set("POST " + path, h),
    },
    {
      pool,
      requireUser: (req, res, next) =>
        req.user ? next() : res.status(401).json({}),
      requireRole: (role) => (req, res, next) =>
        req.user.role === role ? next() : res.status(403).json({}),
      fileStore: {
        put: async (...args) => files.push(args),
        delete: async () => {},
      },
    },
  );
  async function request(
    path,
    body,
    user = { id: "coordinator", role: "admin" },
    upload = false,
  ) {
    const req = {
      body,
      user,
      params: { id: "program" },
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
  return { request, saved, files };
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
    eventDate: "2026-12-22",
  });
  assert.equal(response.statusCode, 201);
  assert.equal(f.saved[0][2], "Actual session");
  const rows = JSON.parse(f.saved[0][4]);
  assert.equal(rows[0].name, "Accepted Person");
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
