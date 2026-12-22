// @vitest-environment jsdom
import React from "react";
import { test, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import SignatureSheets, {
  SignatureSheetPage,
} from "../src/SignatureSheets.jsx";
import QRCode from "qrcode";
vi.mock("qrcode", () => ({
  default: { toDataURL: vi.fn(async () => "data:image/png;base64,qr") },
}));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
test("coordinator confirms a paper signature to mark its session trainee present", async () => {
  const sheet = {
    id: "s",
    program_id: "p",
    title: "Seed Training",
    app_url: "https://training.example",
    rows: [
      {
        traineeId: "trainee-1",
        name: "Accepted Person",
        phone: "09",
        email: "a@example.com",
        age: "28",
        education: "Diploma",
        position: "Grower",
      },
    ],
    uploads: [],
  };
  const fetcher = vi.fn(async (url, options) =>
    Response.json(
      options?.method === "POST"
        ? {
            attendance: {
              status: "present",
              checked_in_at: "2026-12-21T12:00:00Z",
            },
          }
        : sheet,
    ),
  );
  vi.stubGlobal("fetch", fetcher);
  render(<SignatureSheetPage sheetId="s" allowed />);
  await screen.findAllByText("Accepted Person");
  expect(QRCode.toDataURL).toHaveBeenCalledWith(
    "https://training.example/admin/signature-sheets/s#checkin",
    expect.any(Object),
  );
  expect(
    screen.getByLabelText("Signature for Accepted Person").textContent,
  ).toBe("");
  expect(screen.getByRole("heading", { name: "Seed Training" })).toBeTruthy();
  expect(screen.getByText("Manual check-in · Seed Training")).toBeTruthy();
  const markButton = screen.getByRole("button", { name: "Mark present" });
  expect(markButton.disabled).toBe(true);
  fireEvent.click(
    screen.getByLabelText("Signature present for Accepted Person"),
  );
  expect(markButton.disabled).toBe(false);
  fireEvent.click(markButton);
  await screen.findByText(
    "Accepted Person marked present from the signed sheet.",
  );
  expect(screen.getByText("Present")).toBeTruthy();
  expect(fetcher).toHaveBeenLastCalledWith(
    "/api/signature-sheets/s/check-in",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ traineeId: "trainee-1", signaturePresent: true }),
    }),
  );
});
test("non-coordinators do not fetch signature sheet data", () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  render(<SignatureSheetPage sheetId="s" allowed={false} />);
  expect(screen.getByText("Coordinator access is required.")).toBeTruthy();
  expect(fetcher).not.toHaveBeenCalled();
});
test("generated attendance sheets can be deleted from the session list", async () => {
  const fetcher = vi.fn(async (url, options) =>
    options?.method === "DELETE"
      ? Response.json({ ok: true })
      : Response.json([
          {
            id: "sheet-1",
            title: "Seed Training",
            created_at: "2026-12-21T10:00:00Z",
          },
        ]),
  );
  vi.stubGlobal("fetch", fetcher);
  render(
    <SignatureSheets
      session={{ id: "session-1", title: "Seed Training" }}
      onClose={() => {}}
    />,
  );
  expect(screen.queryByLabelText("Event date (optional)")).toBeNull();
  expect(
    screen.getByText(
      /Session date and enrolled trainees are filled in automatically/,
    ),
  ).toBeTruthy();
  expect(screen.getByLabelText("App address for the phone QR").value).toBe("");
  await screen.findByRole("link", { name: /Seed Training/ });
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
  await screen.findByText("No sheets yet");
  expect(fetcher).toHaveBeenLastCalledWith("/api/signature-sheets/sheet-1", {
    method: "DELETE",
  });
});
test("sheet deletion explains when the API server needs restarting", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url, options) =>
      options?.method === "DELETE"
        ? Response.json({ error: "Not found" }, { status: 404 })
        : Response.json([
            {
              id: "sheet-1",
              title: "Seed Training",
              created_at: "2026-12-21T10:00:00Z",
            },
          ]),
    ),
  );
  render(
    <SignatureSheets
      session={{ id: "session-1", title: "Seed Training" }}
      onClose={() => {}}
    />,
  );
  await screen.findByRole("link", { name: /Seed Training/ });
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
  await screen.findByText(
    "The API server is running an older version. Restart the backend, then try deleting this sheet again.",
  );
  expect(screen.getByRole("link", { name: /Seed Training/ })).toBeTruthy();
});
