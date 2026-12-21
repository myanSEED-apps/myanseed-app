// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import ReportDashboard from "../src/ReportDashboard.jsx";
import { App } from "../src/main.jsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("report dashboard charts registration demographics and application totals", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json([
        {
          question_id: "gender",
          prompt_snapshot: "Gender",
          value: "Female",
          responses: 2,
        },
        {
          question_id: "gender",
          prompt_snapshot: "Gender",
          value: "Male",
          responses: 1,
        },
        {
          question_id: "org",
          prompt_snapshot: "Organization",
          value: "Seed Co-op",
          responses: 2,
        },
        {
          question_id: "position",
          prompt_snapshot: "Position",
          value: "Manager",
          responses: 1,
        },
        {
          question_id: "expertise",
          prompt_snapshot: "Expertise",
          value: "Marketing",
          responses: 2,
        },
      ]),
    ),
  );
  render(
    <ReportDashboard
      program={{ id: "program-1" }}
      applications={[
        { status: "Pending" },
        { status: "Approved" },
        { status: "Withdrawn" },
      ]}
    />,
  );
  expect(await screen.findByText("Gender distribution")).toBeTruthy();
  expect(screen.getByText("Applicants by organization")).toBeTruthy();
  expect(screen.getByText("Applicants by position")).toBeTruthy();
  expect(screen.getByText("Applicants by expertise")).toBeTruthy();
  expect(screen.getByText("Seed Co-op")).toBeTruthy();
  expect(screen.getByText("Marketing")).toBeTruthy();
  expect(screen.getByText("Pending review")).toBeTruthy();
  expect(
    screen.getByRole("img", { name: "Gender responses, 3 total" }),
  ).toBeTruthy();
});

test("Reports offers selected-program CSV and Excel downloads", async () => {
  history.replaceState({}, "", "/admin/reports");
  const responses = {
    "/api/auth/me": { account: { id: "admin", role: "admin" } },
    "/api/programs": [
      { id: "program-1", title: "Seed Skills", status: "published" },
    ],
    "/api/applications": [
      {
        id: "application-1",
        program_id: "program-1",
        program: "Seed Skills",
        status: "pending",
      },
    ],
    "/api/programs/program-1/registration-insights": [],
    "/api/admin/programs/program-1/assessment-results": {
      submissions: [],
      trainees: [],
      assessments: [],
    },
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url) => Response.json(responses[url] || {})),
  );
  render(<App />);
  const csv = await screen.findByRole("link", { name: "Download CSV" });
  const excel = screen.getByRole("link", { name: "Download Excel" });
  expect(csv.getAttribute("href")).toBe(
    "/api/programs/program-1/applications/export.csv",
  );
  expect(excel.getAttribute("href")).toBe(
    "/api/programs/program-1/applications/export.xlsx",
  );
});
