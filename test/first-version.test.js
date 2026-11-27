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
  for (const role of ["admin", "trainer", "trainee"])
    assert.match(app, new RegExp(role));
});
