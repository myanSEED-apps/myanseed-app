import React, { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { X } from "lucide-react";
import "./profile-qrs.css";

export default function ProfileQrs({ account }) {
  const [loginImage, setLoginImage] = useState("");
  const [attendanceImage, setAttendanceImage] = useState("");
  const [show, setShow] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const closeButton = useRef(null);
  useEffect(() => {
    QRCode.toDataURL(`myanseed:trainee:${account.id}`, {
      width: 300,
      margin: 2,
    })
      .then(setAttendanceImage)
      .catch(() => setError("Could not display attendance QR."));
  }, [account.id]);
  useEffect(() => {
    if (!show) return;
    const trigger = document.activeElement;
    closeButton.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") setShow(null);
      if (event.key === "Tab") {
        const controls = closeButton.current
          .closest('[role="dialog"]')
          .querySelectorAll("button, a");
        const first = controls[0],
          last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      trigger?.focus();
    };
  }, [show]);
  async function createLoginQr() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/profile/login-qr", {
        method: "POST",
        cache: "no-store",
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.error || "Could not create login QR.");
      setLoginImage(
        await QRCode.toDataURL(body.code, { width: 300, margin: 2 }),
      );
      setShow("login");
    } catch {
      setError("Could not create login QR. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const privateQr = show === "login";
  return (
    <>
      <div className="profile-qr-stack">
        <section className="profile-qr-choice">
          <h3>Personal login QR</h3>
          <p>
            Keep private. Do not show or send this QR to anyone. It gives access
            to your account.
          </p>
          <button
            className="button"
            disabled={busy}
            onClick={() => (loginImage ? setShow("login") : createLoginQr())}
          >
            {busy
              ? "Creating…"
              : loginImage
                ? "Show login QR"
                : "Create login QR"}
          </button>
          <small>
            Creating a new login QR replaces your previous one. Save it before
            signing out.
          </small>
        </section>
        <section className="profile-qr-choice">
          <h3>Attendance QR</h3>
          <p>Show this QR to the admin to record your session attendance.</p>
          <button
            className="button"
            disabled={!attendanceImage}
            onClick={() => setShow("attendance")}
          >
            Show attendance QR
          </button>
        </section>
      </div>
      {error && <p role="alert">{error}</p>}
      {show && (
        <div className="qr-overlay" onClick={() => setShow(null)}>
          <div
            className="qr-overlay-card profile-qr-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-qr-title"
            aria-describedby="profile-qr-guidance"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              ref={closeButton}
              className="modal-close"
              aria-label="Close QR"
              onClick={() => setShow(null)}
            >
              <X size={20} />
            </button>
            <h3 id="profile-qr-title">
              {privateQr ? "Personal login QR" : "Attendance QR"}
            </h3>
            <p id="profile-qr-guidance">
              {privateQr
                ? "Keep private. Do not share. This QR gives access to your account."
                : "Show this QR to the admin for attendance."}
            </p>
            <img
              src={privateQr ? loginImage : attendanceImage}
              alt={privateQr ? "Private login QR" : "Attendance QR"}
            />
            <p>{account.public_id || "ID pending"}</p>
            <a
              className="button primary"
              href={privateQr ? loginImage : attendanceImage}
              download={`${account.public_id || "trainee"}-${privateQr ? "PRIVATE-login" : "attendance"}-QR.png`}
            >
              Download QR
            </a>
            <button className="button" onClick={() => setShow(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
