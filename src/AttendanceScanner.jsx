import React, { useEffect, useRef, useState } from "react";
import QrCamera from "./QrCamera.jsx";

export default function AttendanceScanner(props) {
  return <SessionScanner key={props.sessionId} {...props} />;
}

function SessionScanner({
  sessionId,
  close,
  endpoint = "/api/sessions",
  offlineSubmit,
}) {
  const [manual, setManual] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);
  const request = useRef(null);
  const timer = useRef(null);
  const done = useRef(close);
  done.current = close;

  useEffect(
    () => () => {
      request.current?.abort();
      clearTimeout(timer.current);
    },
    [],
  );

  async function submit(value, fromCamera = false) {
    if (busy.current) return;
    if (!sessionId) {
      setMessage("Select a session");
      return;
    }
    const code = value.trim();
    if (
      code.startsWith("myanseed:login:") ||
      (fromCamera && !code.startsWith("myanseed:trainee:"))
    ) {
      setMessage("Scan an attendance QR, not a personal login QR.");
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setMessage("Recording…");
    if (!navigator.onLine && offlineSubmit) {
      try {
        await offlineSubmit(code.replace(/^myanseed:trainee:/, ""));
        setMessage("Saved on this device");
        busy.current = false;
        setSubmitting(false);
      } catch (error) {
        setMessage(error.message || "Could not save attendance locally");
        busy.current = false;
        setSubmitting(false);
      }
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    try {
      const response = await fetch(`${endpoint}/${sessionId}/attendance/scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          traineeId: code.replace(/^myanseed:trainee:/, ""),
        }),
        signal: controller.signal,
      });
      const body = await response.json().catch(() => {
        throw new Error("Attendance service is unavailable. Please try again.");
      });
      if (controller.signal.aborted) return;
      if (!response.ok)
        throw new Error(body.error || "Could not record attendance");
      setMessage("Recorded");
      timer.current = setTimeout(async () => {
        setMessage("");
        busy.current = false;
        setSubmitting(false);
        try {
          await done.current?.();
        } catch {
          if (!controller.signal.aborted)
            setMessage("Attendance recorded. Could not refresh records.");
        }
      }, 3000);
    } catch (error) {
      if (controller.signal.aborted) return;
      setMessage(error.message || "Could not record attendance");
      busy.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="attendance-scan-layout">
      <QrCamera
        className="attendance-camera"
        onCode={(value) => submit(value, true)}
        enabled={Boolean(sessionId)}
      />
      <div className="attendance-output">
        <h3 role="status">
          {message || (sessionId ? "Scan" : "Select a session")}
        </h3>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit(manual);
          }}
        >
          <label>
            Attendance QR code
            <input
              value={manual}
              onChange={(event) => setManual(event.target.value)}
              placeholder="QR code"
            />
          </label>
          <button
            className="button primary"
            disabled={!manual.trim() || !sessionId || submitting}
          >
            Record
          </button>
        </form>
      </div>
    </div>
  );
}
