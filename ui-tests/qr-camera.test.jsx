// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import QRCode from "qrcode";
import QrLogin from "../src/QrLogin.jsx";
import AttendanceScanner from "../src/AttendanceScanner.jsx";
import { readQrImage } from "../src/qr-image.js";

const loginCode = `myanseed:login:${"a".repeat(64)}`;
const attendanceCode = "myanseed:trainee:aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
let pixels, track, stream, getUserMedia;

function qrPixels(value) {
  const { modules } = QRCode.create(value);
  const scale = 5,
    margin = 4,
    size = (modules.size + margin * 2) * scale;
  const data = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const row = Math.floor(y / scale) - margin,
        col = Math.floor(x / scale) - margin;
      if (
        row >= 0 &&
        col >= 0 &&
        row < modules.size &&
        col < modules.size &&
        modules.get(row, col)
      ) {
        const offset = (y * size + x) * 4;
        data[offset] = data[offset + 1] = data[offset + 2] = 0;
      }
    }
  return { data, width: size, height: size };
}

function renderCameraLogin(props = {}) {
  const view = render(<QrLogin {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Use camera" }));
  return view;
}

async function advance(ms = 200) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("isSecureContext", true);
  // The browser may have camera support without BarcodeDetector.
  vi.stubGlobal("BarcodeDetector", undefined);
  track = { stop: vi.fn(), addEventListener: vi.fn() };
  stream = { getTracks: () => [track], getVideoTracks: () => [track] };
  getUserMedia = vi.fn().mockResolvedValue(stream);
  vi.stubGlobal("navigator", {
    mediaDevices: { getUserMedia },
    userAgent: "test",
  });
  vi.stubGlobal("fetch", vi.fn());
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL = vi.fn(() => "blob:test-qr");
      static revokeObjectURL = vi.fn();
    },
  );
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = 400;
      naturalHeight = 400;
      set src(value) {
        queueMicrotask(() => this.onload());
      }
    },
  );
  pixels = qrPixels(loginCode);
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "readyState", "get").mockReturnValue(4);
  vi.spyOn(HTMLVideoElement.prototype, "videoWidth", "get").mockReturnValue(
    640,
  );
  vi.spyOn(HTMLVideoElement.prototype, "videoHeight", "get").mockReturnValue(
    480,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage: vi.fn(),
    fillRect: vi.fn(),
    getImageData: () => pixels,
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test("decodes a real login QR without BarcodeDetector, signs in and releases the camera", async () => {
  const account = { role: "trainee" },
    onLogin = vi.fn();
  fetch.mockResolvedValue({ ok: true, json: async () => ({ account }) });
  renderCameraLogin({ onLogin });
  await advance();
  expect(getUserMedia).toHaveBeenCalledWith({
    audio: false,
    video: { facingMode: { ideal: "environment" } },
  });
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ code: loginCode });
  expect(onLogin).toHaveBeenCalledWith(account);
  expect(track.stop).toHaveBeenCalled();
});

test("HTTP sign-in shows image upload without a camera panel, text field or HTTPS error", () => {
  vi.stubGlobal("isSecureContext", false);
  render(<QrLogin />);
  expect(screen.getByRole("button", { name: "Upload QR image" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Use camera" })).toBeTruthy();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(document.querySelector("video")).toBeNull();
  expect(getUserMedia).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Use camera" }));
  expect(screen.getByRole("alert").textContent).toContain("HTTPS or localhost");
  expect(document.querySelector("video")).toBeNull();
});

test("permission denial can be retried on the same screen", async () => {
  getUserMedia.mockRejectedValueOnce({ name: "NotAllowedError" });
  fetch.mockResolvedValue({ ok: true, json: async () => ({ account: {} }) });
  const onLogin = vi.fn();
  renderCameraLogin({ onLogin });
  await advance();
  expect(screen.getByRole("alert").textContent).toContain(
    "Allow camera access",
  );
  fireEvent.click(screen.getByRole("button", { name: "Retry camera" }));
  await advance();
  expect(getUserMedia).toHaveBeenCalledTimes(2);
  expect(onLogin).toHaveBeenCalledOnce();
});

test.each([
  ["NotFoundError", "No camera was found"],
  ["NotReadableError", "Close other apps"],
])("shows actionable %s errors", async (name, message) => {
  getUserMedia.mockRejectedValue({ name });
  renderCameraLogin();
  await advance();
  expect(screen.getByRole("alert").textContent).toContain(message);
});

test("stops permission-delayed streams after leaving the screen", async () => {
  let grant;
  getUserMedia.mockReturnValue(
    new Promise((resolve) => {
      grant = resolve;
    }),
  );
  const view = renderCameraLogin();
  view.unmount();
  await act(async () => {
    grant(stream);
  });
  expect(track.stop).toHaveBeenCalledOnce();
  expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  await advance(2000);
  expect(fetch).not.toHaveBeenCalled();
});

test("failed image login during scanning does not permanently stop camera login", async () => {
  let rejectRequest;
  fetch.mockReturnValueOnce(
    new Promise((resolve) => {
      rejectRequest = resolve;
    }),
  );
  fetch.mockResolvedValue({
    ok: true,
    json: async () => ({ account: { role: "trainee" } }),
  });
  const onLogin = vi.fn();
  renderCameraLogin({ onLogin });
  fireEvent.change(screen.getByLabelText("Login QR image"), {
    target: { files: [new File(["image"], "qr.png", { type: "image/png" })] },
  });
  await advance();
  expect(fetch).toHaveBeenCalledTimes(1);
  await act(async () => {
    rejectRequest({
      ok: false,
      json: async () => ({ error: "Invalid login QR" }),
    });
  });
  await advance(1600);
  expect(onLogin).toHaveBeenCalledOnce();
});

test("non-JSON login failure is readable and camera scanning retries", async () => {
  fetch.mockResolvedValueOnce({
    ok: false,
    json: async () => {
      throw new SyntaxError();
    },
  });
  fetch.mockResolvedValue({ ok: true, json: async () => ({ account: {} }) });
  const onLogin = vi.fn();
  renderCameraLogin({ onLogin });
  await advance();
  expect(screen.getByRole("alert").textContent).toContain(
    "Sign-in service is unavailable",
  );
  await advance(1600);
  expect(onLogin).toHaveBeenCalledOnce();
});

test("attendance keeps scanning after recording, with no concurrent duplicate submission", async () => {
  pixels = qrPixels(attendanceCode);
  fetch.mockResolvedValue({ ok: true, json: async () => ({}) });
  const close = vi.fn();
  render(<AttendanceScanner sessionId="session-one" close={close} />);
  await advance();
  expect(screen.getByRole("status").textContent).toBe("Recorded");
  expect(fetch).toHaveBeenCalledTimes(1);
  await advance(2000);
  expect(fetch).toHaveBeenCalledTimes(1);
  pixels = qrPixels("myanseed:trainee:bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb");
  await advance(1500);
  expect(close).toHaveBeenCalledOnce();
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(JSON.parse(fetch.mock.calls[1][1].body).traineeId).toBe(
    "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
  );
});

test("switching attendance sessions stops the old stream and aborts its pending request", async () => {
  pixels = qrPixels(attendanceCode);
  fetch.mockReturnValue(new Promise(() => {}));
  const view = render(<AttendanceScanner sessionId="first" />);
  await advance();
  const signal = fetch.mock.calls[0][1].signal;
  view.rerender(<AttendanceScanner sessionId="second" />);
  expect(signal.aborted).toBe(true);
  expect(track.stop).toHaveBeenCalled();
  await advance();
  expect(fetch.mock.calls[1][0]).toContain("/second/");
});

test("image upload signs in on HTTP, sends only the decoded code and releases the image URL", async () => {
  vi.stubGlobal("isSecureContext", false);
  const onLogin = vi.fn(),
    account = { role: "trainee" };
  fetch.mockResolvedValue({ ok: true, json: async () => ({ account }) });
  render(<QrLogin onLogin={onLogin} />);
  const input = screen.getByLabelText("Login QR image");
  fireEvent.change(input, {
    target: { files: [new File(["image"], "qr.png", { type: "image/png" })] },
  });
  await advance();
  expect(onLogin).toHaveBeenCalledWith(account);
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ code: loginCode });
  expect(getUserMedia).not.toHaveBeenCalled();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:test-qr");
  expect(input.value).toBe("");
});

test("attendance images cannot authenticate and a replacement login image succeeds", async () => {
  pixels = qrPixels(attendanceCode);
  const onLogin = vi.fn();
  fetch.mockResolvedValue({ ok: true, json: async () => ({ account: {} }) });
  render(<QrLogin onLogin={onLogin} />);
  const upload = () =>
    fireEvent.change(screen.getByLabelText("Login QR image"), {
      target: { files: [new File(["image"], "qr.png", { type: "image/png" })] },
    });
  upload();
  await advance();
  expect(screen.getByRole("alert").textContent).toContain(
    "Attendance QRs cannot sign you in",
  );
  expect(fetch).not.toHaveBeenCalled();
  pixels = qrPixels(loginCode);
  upload();
  await advance();
  expect(onLogin).toHaveBeenCalledOnce();
});

test("images without QR codes show a readable error and release the image URL", async () => {
  pixels = {
    data: new Uint8ClampedArray(100 * 100 * 4).fill(255),
    width: 100,
    height: 100,
  };
  render(<QrLogin />);
  fireEvent.change(screen.getByLabelText("Login QR image"), {
    target: {
      files: [new File(["image"], "photo.jpg", { type: "image/jpeg" })],
    },
  });
  await advance();
  expect(screen.getByRole("alert").textContent).toContain("No QR found");
  expect(fetch).not.toHaveBeenCalled();
  expect(URL.revokeObjectURL).toHaveBeenCalledOnce();
});

test("invalid types, oversized files and corrupt images fail without signing in", async () => {
  await expect(
    readQrImage(new File(["x"], "qr.txt", { type: "text/plain" })),
  ).rejects.toThrow("PNG, JPG, or WebP");
  await expect(
    readQrImage({ type: "image/png", size: 11 * 1024 * 1024 }),
  ).rejects.toThrow("10 MB");
  expect(URL.createObjectURL).not.toHaveBeenCalled();
  vi.stubGlobal(
    "Image",
    class {
      set src(value) {
        queueMicrotask(() => this.onerror());
      }
    },
  );
  await expect(
    readQrImage(new File(["broken"], "qr.png", { type: "image/png" })),
  ).rejects.toThrow("Could not open this image");
  expect(URL.revokeObjectURL).toHaveBeenCalledOnce();
  expect(fetch).not.toHaveBeenCalled();
});

test("leaving during image decoding prevents later authentication", async () => {
  let picture;
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = 400;
      naturalHeight = 400;
      set src(value) {
        picture = this;
      }
    },
  );
  const onLogin = vi.fn();
  const view = render(<QrLogin onLogin={onLogin} />);
  fireEvent.change(screen.getByLabelText("Login QR image"), {
    target: { files: [new File(["image"], "qr.png", { type: "image/png" })] },
  });
  view.unmount();
  await act(async () => picture.onload());
  expect(fetch).not.toHaveBeenCalled();
  expect(onLogin).not.toHaveBeenCalled();
  expect(URL.revokeObjectURL).toHaveBeenCalledOnce();
});
