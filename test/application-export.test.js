import test from "node:test";
import assert from "node:assert/strict";
import {
  buildApplicationsCsv,
  buildApplicationsXlsx,
} from "../server/application-export.js";

test("application export includes core fields and every registration answer", () => {
  const csv = buildApplicationsCsv({
    applications: [
      {
        id: "application-1",
        full_name: "Hein Hein",
        email: "hein@example.com",
        public_id: "2026-TRN-0005",
        phone: "09 234 234 234",
        organization: "HKK",
        status: "pending",
        reason_for_joining: "Grow local food",
        submitted_at: "2026-12-21T08:35:11.000Z",
      },
    ],
    questions: [
      { id: "gender", prompt: "Gender", position: 1 },
      { id: "interest", prompt: "Interested in ...", position: 2 },
      { id: "organization", prompt: "Organization", position: 3 },
    ],
    answers: [
      {
        application_id: "application-1",
        question_id: "gender",
        prompt_snapshot: "Gender",
        answer: "Female",
      },
      {
        application_id: "application-1",
        question_id: "interest",
        prompt_snapshot: "Interested in ...",
        answer: ["Market access", "Finance"],
      },
      {
        application_id: "application-1",
        question_id: "organization",
        prompt_snapshot: "Organization",
        answer: "HKK, Seed Co-op",
      },
    ],
  });

  assert.match(
    csv,
    /^\uFEFF"id","name","email","participant_id","phone","organization","status","reason","submitted_at","registration: Gender","registration: Interested in \.\.\.","registration: Organization"/,
  );
  assert.match(
    csv,
    /"Hein Hein","hein@example\.com","2026-TRN-0005","09 234 234 234","HKK","pending","Grow local food","2026-12-21T08:35:11\.000Z","Female","Market access; Finance","HKK, Seed Co-op"/,
  );
});

test("application export preserves empty answer columns and escapes CSV formulas", () => {
  const csv = buildApplicationsCsv({
    applications: [{ id: "a", full_name: "=IMPORTDATA(url)" }],
    questions: [{ id: "age", prompt: "Age", position: 1 }],
    answers: [],
  });
  assert.match(csv, /"'=?IMPORTDATA\(url\)"/);
  assert.match(csv, /"registration: Age"/);
  assert.match(csv, /,""$/);
});

test("Excel export is a valid workbook ZIP containing all registration data", () => {
  const file = buildApplicationsXlsx({
    applications: [{ id: "a", full_name: "Hein Hein" }],
    questions: [{ id: "gender", prompt: "Gender", position: 1 }],
    answers: [
      {
        application_id: "a",
        question_id: "gender",
        prompt_snapshot: "Gender",
        answer: "Female",
      },
    ],
  });
  assert.equal(file.readUInt32LE(0), 0x04034b50);
  const entries = new Map();
  let offset = 0;
  while (file.readUInt32LE(offset) === 0x04034b50) {
    const size = file.readUInt32LE(offset + 18);
    const nameLength = file.readUInt16LE(offset + 26);
    const extraLength = file.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const name = file.toString("utf8", nameStart, nameStart + nameLength);
    const dataStart = nameStart + nameLength + extraLength;
    entries.set(name, file.toString("utf8", dataStart, dataStart + size));
    offset = dataStart + size;
  }
  assert.equal(
    entries.get("xl/workbook.xml").includes('name="Applications"'),
    true,
  );
  assert.match(
    entries.get("xl/worksheets/sheet1.xml"),
    /registration: Gender.*Female/,
  );
  assert.equal(file.readUInt32LE(offset), 0x02014b50);
});
