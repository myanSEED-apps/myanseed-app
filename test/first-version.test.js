import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("first-version artifacts exist", () => {
  assert.ok(fs.existsSync("src/main.jsx"));
  assert.ok(fs.existsSync("src/styles.css"));
  assert.ok(fs.existsSync("db/schema.sql"));
});

test("schema covers the core training workflow", () => {
  const schema = fs.readFileSync("db/schema.sql", "utf8");
  for (const table of [
    "accounts",
    "profiles",
    "programs",
    "applications",
    "enrollments",
    "sessions",
    "attendance",
    "materials",
    "assessments",
    "questions",
    "feedback",
  ]) {
    assert.match(schema, new RegExp(`create table ${table}`));
  }
  assert.match(schema, /size_bytes bigint[^\n]*104857600/);
});

test("prototype exposes all three role modes", () => {
  const app = fs.readFileSync("src/main.jsx", "utf8");
  for (const role of ["admin", "trainer", "staff", "trainee"])
    assert.match(app, new RegExp(role));
});

test("cycle 01 foundation artifacts declare staff and disabled financial flags", () => {
  const schema = fs.readFileSync("db/schema.sql", "utf8");
  const server = fs.readFileSync("server/features.js", "utf8");
  assert.match(
    schema,
    /account_role as enum \('admin','trainer','staff','trainee'\)/,
  );
  assert.match(schema, /create table program_staff/);
  assert.match(server, /FEATURE_WALLET: false/);
  assert.match(server, /FEATURE_PAYMENTS: false/);
  assert.match(server, /FEATURE_POINTS: false/);
});

test("part 02 registration schema and route artifacts exist", () => {
  const schema = fs.readFileSync("db/schema.sql", "utf8");
  const server = fs.readFileSync("server.js", "utf8");
  assert.match(schema, /create table registration_forms/);
  assert.match(schema, /create table registration_form_versions/);
  assert.match(schema, /create table registration_questions/);
  assert.match(schema, /application_registration_answers/);
  assert.match(server, /\/api\/programs\/:id\/register/);
  assert.match(server, /registration-versions\/:id\/publish/);
  assert.match(server, /applications\/:id\/registration-answers/);
});

test("part 03 attendance delivery artifacts exist", () => {
  const schema = fs.readFileSync("db/schema.sql", "utf8");
  const server = fs.readFileSync("server.js", "utf8");
  assert.ok(fs.existsSync("server/attendance.js"));
  assert.match(schema, /create table attendance_events/);
  assert.match(
    schema,
    /attendance_status as enum \('present','excused','absent'\)/,
  );
  assert.match(
    schema,
    /session_status as enum \('scheduled','confirmed','cancelled','completed'\)/,
  );
  assert.match(server, /\/api\/staff\/sessions\/:id\/attendance\/scan/);
  assert.match(server, /\/api\/sessions\/:id\/attendance\/verify/);
  assert.match(server, /status = 'enrolled'/);
});

test("part 04 learning and completion artifacts exist", () => {
  const schema = fs.readFileSync("db/schema.sql", "utf8");
  const server = fs.readFileSync("server.js", "utf8");
  assert.ok(fs.existsSync("server/learning.js"));
  assert.match(schema, /purpose text not null default 'legacy'/);
  assert.match(schema, /create table program_completion_criteria/);
  assert.match(schema, /create table participant_completion/);
  assert.match(server, /\/api\/assessments\/:id\/publish-results/);
  assert.match(server, /\/api\/programs\/:id\/assessment-comparison/);
  assert.match(server, /\/api\/programs\/:id\/completion-criteria/);
  assert.match(server, /\/api\/my\/programs\/:id\/results/);
});

test("part 05 offline and deployment artifacts exist", () => {
  const server = fs.readFileSync("server.js", "utf8");
  assert.ok(fs.existsSync("public/sw.js"));
  assert.ok(fs.existsSync("public/manifest.webmanifest"));
  assert.ok(fs.existsSync("src/offline-attendance.js"));
  assert.ok(fs.existsSync("render.yaml"));
  assert.match(server, /offline\/prepare/);
  assert.match(server, /offline\/sync/);
  assert.match(server, /graceful|Shutting down/);
  assert.match(server, /UPLOADS_DIR/);
});
