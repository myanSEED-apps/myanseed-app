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

test("trainee can withdraw a pending application from Explore", async () => {
  history.replaceState({}, "", "/trainee/explore");
  const request = vi.fn(async (url) => {
    if (url === "/api/auth/me")
      return Response.json({ account: { id: "trainee-1", role: "trainee" } });
    if (url === "/api/programs")
      return Response.json([
        { id: "program-1", title: "Seed Skills", status: "published" },
      ]);
    if (url === "/api/my/applications")
      return Response.json([
        { id: "application-1", program_id: "program-1", status: "pending" },
      ]);
    if (url === "/api/my/applications/application-1/withdraw")
      return Response.json({ ok: true });
    return Response.json({});
  });
  vi.stubGlobal("fetch", request);
  vi.stubGlobal(
    "confirm",
    vi.fn(() => true),
  );
  render(<App />);
  await screen.findByText("Pending review");
  fireEvent.click(screen.getByRole("button", { name: "Withdraw" }));
  expect(await screen.findByText("Application withdrawn.")).toBeTruthy();
  expect(request).toHaveBeenCalledWith(
    "/api/my/applications/application-1/withdraw",
    { method: "POST" },
  );
  expect(screen.getByRole("button", { name: "Apply" })).toBeTruthy();
});
