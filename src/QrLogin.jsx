import React, { useEffect, useRef, useState } from "react";
import QrCamera from "./QrCamera.jsx";
import { readQrImage } from "./qr-image.js";

export default function QrLogin({ onLogin, onBack }) {
  const busy = useRef(false);
  const request = useRef(null);
  const fileInput = useRef(null);
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);
  const [status, setStatus] = useState("");
  const cameraAvailable =
    window.isSecureContext && Boolean(navigator.mediaDevices?.getUserMedia);

  useEffect(() => () => request.current?.abort(), []);

  async function signIn(value) {
    if (busy.current) return;
    busy.current = true;
    setStatus(typeof value === "string" ? "Signing in…" : "Reading QR…");
    setError("");
    const controller = new AbortController();
    request.current = controller;
    try {
      const code =
        typeof value === "string" ? value.trim() : await readQrImage(value);
      if (controller.signal.aborted) return;
      if (!/^myanseed:login:[a-f0-9]{64}$/.test(code))
        throw new Error(
          "Choose your personal login QR. Attendance QRs cannot sign you in.",
        );
      setStatus("Signing in…");
      const response = await fetch("/api/auth/qr-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
        signal: controller.signal,
      });
      const result = await response.json().catch(() => {
        throw new Error("Sign-in service is unavailable. Please try again.");
      });
      if (controller.signal.aborted) return;
      if (!response.ok) throw new Error(result.error || "Could not sign in");
      setScanning(false);
      onLogin(result.account);
    } catch (cause) {
      if (controller.signal.aborted) return;
      setError(cause.message || "Could not sign in");
      busy.current = false;
      setStatus("");
    }
  }

  return (
    <div className="login-page">
      <div className="login-card qr-login-card qr-upload-card">
        <h1>Sign in with QR</h1>
        <p>Choose your private login QR image.</p>
        {scanning && (
          <QrCamera
            className="qr-login-camera"
            onCode={signIn}
            inputFallback="upload a QR image"
          />
        )}
        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          aria-label="Login QR image"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) signIn(file);
          }}
        />
        <button
          type="button"
          className="button primary"
          disabled={Boolean(status)}
          onClick={() => fileInput.current.click()}
        >
          Upload QR image
        </button>
        {status && <p role="status">{status}</p>}
        <button
          type="button"
          className="button"
          disabled={Boolean(status)}
          onClick={() => {
            setError("");
            if (cameraAvailable) setScanning((value) => !value);
            else
              setError(
                window.isSecureContext
                  ? "Camera unavailable in this browser. Upload your QR image."
                  : "Camera scanning needs HTTPS or localhost. You can upload your QR image here.",
              );
          }}
        >
          {scanning ? "Close camera" : "Use camera"}
        </button>
        <button
          type="button"
          className="link qr-login-back"
          onClick={() => {
            request.current?.abort();
            setScanning(false);
            onBack();
          }}
        >
          Back to sign in
        </button>
      </div>
    </div>
  );
}
