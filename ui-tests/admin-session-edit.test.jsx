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

test("admin edits session details and assigns a program trainer", async () => {
  history.replaceState({}, "", "/admin/programs/program-1/sessions");
  const session = {
    id: "session-1",
    program_id: "program-1",
    title: "Field planning",
    starts_at: "2026-12-22T03:00:00.000Z",
    ends_at: "2026-12-22T05:00:00.000Z",
    location: "Training room",
    description: "Initial plan",
    status: "scheduled",
    trainer_ids: [],
    trainer_names: [],
  };
  const request = vi.fn(async (url, options) => {
    if (url === "/api/auth/me")
      return Response.json({ account: { id: "admin", role: "admin" } });
    if (url === "/api/programs")
      return Response.json([{ id: "program-1", title: "Seed Training" }]);
    if (url === "/api/applications") return Response.json([]);
    if (url === "/api/programs/program-1/sessions")
      return Response.json([session]);
    if (url === "/api/programs/program-1/trainers")
      return Response.json([
        { id: "trainer-1", name: "Trainer One", is_active: true },
      ]);
    if (url === "/api/sessions/session-1" && options?.method === "PATCH")
      return Response.json({ ...session, ...JSON.parse(options.body) });
    return Response.json({ count: 0 });
  });
  vi.stubGlobal("fetch", request);
  render(<App />);
  await screen.findByText("Field planning");
  fireEvent.click(screen.getByRole("button", { name: "Edit session" }));
  fireEvent.change(screen.getByLabelText("Session title"), {
    target: { value: "Updated field planning" },
  });
  fireEvent.click(screen.getByLabelText("Trainer One"));
  fireEvent.click(screen.getByRole("button", { name: "Save session" }));
  await screen.findByText("Session updated");
  const [, options] = request.mock.calls.find(
    ([url, init]) =>
      url === "/api/sessions/session-1" && init?.method === "PATCH",
  );
  expect(JSON.parse(options.body)).toMatchObject({
    title: "Updated field planning",
    trainerIds: ["trainer-1"],
    location: "Training room",
    description: "Initial plan",
  });
});
