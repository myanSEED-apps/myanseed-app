// @vitest-environment jsdom
import React from "react";
import { test, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { SignatureSheetPage } from "../src/SignatureSheets.jsx";
vi.mock("qrcode", () => ({
  default: { toDataURL: vi.fn(async () => "data:image/png;base64,qr") },
}));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
test("coordinator sees snapshot details, blank signature space and can save a scan", async () => {
  const sheet = {
    id: "s",
    program_id: "p",
    title: "Seed Training",
    app_url: "https://training.example",
    rows: [
      {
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
            id: "upload",
            original_name: "signed.pdf",
            uploaded_at: "2026-12-21T12:00:00Z",
          }
        : sheet,
    ),
  );
  vi.stubGlobal("fetch", fetcher);
  render(<SignatureSheetPage sheetId="s" allowed />);
  await screen.findByText("Accepted Person");
  expect(
    screen.getByLabelText("Signature for Accepted Person").textContent,
  ).toBe("");
  expect(screen.getByRole("heading", { name: "Seed Training" })).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Signed sheet"), {
    target: {
      files: [
        new File(["%PDF-1.4"], "signed.pdf", { type: "application/pdf" }),
      ],
    },
  });
  fireEvent.submit(screen.getByLabelText("Signed sheet").closest("form"));
  await screen.findByText("Signed sheet uploaded.");
  expect(
    screen.getByRole("link", { name: /signed.pdf/ }).getAttribute("href"),
  ).toBe("/api/signature-sheets/s/uploads/upload");
});
test("non-coordinators do not fetch signature sheet data", () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  render(<SignatureSheetPage sheetId="s" allowed={false} />);
  expect(screen.getByText("Coordinator access is required.")).toBeTruthy();
  expect(fetcher).not.toHaveBeenCalled();
});
