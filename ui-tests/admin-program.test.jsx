// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/main.jsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

test("grouped admissions stay scoped to the program across review, registration and Back", async () => {
  history.replaceState({}, "", "/admin/programs/b");
  const programs = ["a", "b"].map((id) => ({
    id,
    title: "Training",
    status: "published",
  }));
  const responses = {
    "/api/auth/me": { account: { id: "admin", role: "admin" } },
    "/api/programs": programs,
    "/api/applications": programs.map(({ id }) => ({
      id,
      program_id: id,
      program: "Training",
      name: "Person " + id,
      status: "pending",
      submitted: new Date().toISOString(),
    })),
    "/api/applications/b/registration-answers": [
      {
        question_id: "q",
        revision_number: 1,
        prompt_snapshot: "Location",
        answer: "Yangon",
      },
    ],
    "/api/programs/b/registration": {
      form: { id: "f", title: "Enroll" },
      version: { id: "v", status: "published", questions: [] },
    },
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url) => Response.json(responses[url] || {})),
  );
  render(<App />);
  const button = (name) => screen.getByRole("button", { name });
  await screen.findByText("1 pending");
  expect(screen.queryByText("Back")).toBeNull();
  fireEvent.click(button(/Applications/));
  expect(location.pathname).toBe("/admin/programs/b/applications");
  expect(screen.queryByText("Person a")).toBeNull();
  expect(screen.queryByText(/Application status ·/)).toBeNull();
  expect(screen.queryByText(/Applications by day ·/)).toBeNull();
  expect(screen.queryByText("Registration responses by question")).toBeNull();
  expect(screen.queryByText("Accept")).toBeNull();
  fireEvent.click(button("Review"));
  await screen.findByText("Submission 1");
  expect(screen.getAllByText("Yangon")).toHaveLength(1);
  expect(button("Reject")).toBeTruthy();
  fireEvent.click(button("Accept"));
  await screen.findByText("Enroll");
  fireEvent.click(button("Registration form"));
  await screen.findByText("Published");
  expect(screen.queryByText("New version")).toBeNull();
  responses["/api/programs/b/registration"].version.status = "draft";
  fireEvent.click(button("Edit form"));
  await screen.findByText("Add question");
  expect(location.pathname).toBe("/admin/programs/b/registration");
  fireEvent.click(button("Back"));
  expect(location.pathname).toBe("/admin/programs/b");
  expect(screen.getByText("0 pending")).toBeTruthy();
  expect(screen.queryByText("Payment")).toBeNull();
});

test("roster filters participants and requires confirmation to unenroll", async () => {
  history.replaceState({}, "", "/admin/programs/b/participants");
  const responses = {
    "/api/auth/me": { account: { id: "admin", role: "admin" } },
    "/api/programs": [{ id: "b", title: "Training", status: "published" }],
    "/api/applications": [],
    "/api/programs/b/participants": [
      {
        id: "t",
        name: "Participant One",
        organization: "Workshop",
        application_id: "a",
      },
    ],
    "/api/programs/b/completion": { participants: [] },
    "/api/programs/b/completion-criteria": {},
  };
  const request = vi.fn(async (url) => Response.json(responses[url] || {}));
  vi.stubGlobal("fetch", request);
  vi.stubGlobal(
    "confirm",
    vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true),
  );
  render(<App />);
  await screen.findByText("1 enrolled");
  const search = screen.getByRole("searchbox");
  fireEvent.change(search, { target: { value: "missing" } });
  expect(screen.getByText("No matching participants")).toBeTruthy();
  fireEvent.change(search, { target: { value: "workshop" } });
  fireEvent.click(screen.getByText("Unenroll"));
  expect(request).not.toHaveBeenCalledWith("/api/programs/b/participants/t", {
    method: "DELETE",
  });
  fireEvent.click(screen.getByText("Unenroll"));
  await screen.findByText("0 enrolled");
  expect(request).toHaveBeenCalledWith("/api/programs/b/participants/t", {
    method: "DELETE",
  });
  fireEvent.click(screen.getByText("Completion"));
  expect((await screen.findByText("Publish results")).disabled).toBe(true);
});
