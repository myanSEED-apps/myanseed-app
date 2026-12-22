import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import "./signature-sheets.css";

async function read(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => null);
  if (!response.ok && options?.method === "DELETE" && response.status === 404)
    throw new Error(
      "The API server is running an older version. Restart the backend, then try deleting this sheet again.",
    );
  if (!response.ok)
    throw new Error(
      data?.error || `Request failed (HTTP ${response.status}). Try again.`,
    );
  if (data == null) throw new Error("The server returned an unreadable reply.");
  return data;
}

export default function SignatureSheets({ session, onClose }) {
  const [sheets, setSheets] = useState([]);
  const [appUrl, setAppUrl] = useState(() => {
    const url = new URL(window.location.origin);
    return ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
      ? ""
      : url.origin;
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState("");
  useEffect(() => {
    let active = true;
    read(`/api/sessions/${session.id}/signature-sheets`)
      .then((data) => {
        if (active) setSheets(data);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [session.id]);
  async function generate(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const sheet = await read(`/api/sessions/${session.id}/signature-sheets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appUrl }),
      });
      window.location.assign(`/admin/signature-sheets/${sheet.id}`);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  async function removeSheet(sheet) {
    setDeletingId(sheet.id);
    setError("");
    try {
      await read(`/api/signature-sheets/${sheet.id}`, { method: "DELETE" });
      setSheets((current) => current.filter((item) => item.id !== sheet.id));
      setConfirmDeleteId("");
    } catch (e) {
      setError(e.message);
    } finally {
      setDeletingId("");
    }
  }
  return (
    <div className="modal-backdrop">
      <section
        className="modal-card signature-manager"
        role="dialog"
        aria-modal="true"
        aria-label="Signature sheets"
      >
        <header className="signature-manager-header">
          <div>
            <span className="signature-manager-eyebrow">
              Session attendance
            </span>
            <h3>Manual attendance sheet</h3>
            <p>{session.title}</p>
          </div>
          <button
            className="modal-close"
            onClick={onClose}
            aria-label="Close signature sheets"
          >
            ×
          </button>
        </header>
        <div className="signature-manager-layout">
          <form className="signature-generator-card" onSubmit={generate}>
            <div>
              <h4>Create a sheet</h4>
              <p>
                Session date and enrolled trainees are filled in automatically.
              </p>
            </div>
            <label>
              App address for the phone QR
              <input
                type="url"
                required
                placeholder="https://your-training-app.example"
                value={appUrl}
                onChange={(e) => setAppUrl(e.target.value)}
              />
            </label>
            <p className="signature-manager-help">
              Enter an address your phone can open. On a local network, use this
              computer’s network address, not localhost.
            </p>
            <button className="button primary" disabled={busy}>
              {busy ? "Generating…" : "Generate attendance sheet"}
            </button>
          </form>
          <section
            className="signature-sheet-history"
            aria-label="Generated sheets"
          >
            <div className="signature-history-heading">
              <div>
                <h4>Generated sheets</h4>
                <p>Open a sheet to print or manage check-in.</p>
              </div>
              <span className="signature-sheet-count">{sheets.length}</span>
            </div>
            {!sheets.length && (
              <div className="signature-sheet-empty">
                <strong>No sheets yet</strong>
                <span>Your generated attendance sheets will appear here.</span>
              </div>
            )}
            <div className="signature-sheet-list">
              {sheets.map((sheet) => (
                <article className="signature-sheet-item" key={sheet.id}>
                  <a href={`/admin/signature-sheets/${sheet.id}`}>
                    <strong>{sheet.title}</strong>
                    <span>{new Date(sheet.created_at).toLocaleString()}</span>
                  </a>
                  <button
                    className="button danger-quiet"
                    type="button"
                    disabled={Boolean(deletingId)}
                    onClick={() =>
                      setConfirmDeleteId((current) =>
                        current === sheet.id ? "" : sheet.id,
                      )
                    }
                  >
                    {deletingId === sheet.id
                      ? "Deleting…"
                      : confirmDeleteId === sheet.id
                        ? "Cancel delete"
                        : "Delete"}
                  </button>
                  {confirmDeleteId === sheet.id && (
                    <div className="signature-delete-confirm">
                      <span>Delete this sheet permanently?</span>
                      <button
                        className="button danger-confirm"
                        type="button"
                        disabled={Boolean(deletingId)}
                        onClick={() => removeSheet(sheet)}
                      >
                        Confirm delete
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
        {error && (
          <p className="signature-manager-error" role="alert">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}

export function SignatureSheetPage({ sheetId, allowed }) {
  const [sheet, setSheet] = useState(null);
  const [qr, setQr] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [confirmed, setConfirmed] = useState(() => new Set());
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!allowed) return;
    let active = true;
    read(`/api/signature-sheets/${sheetId}`)
      .then(async (data) => {
        const image = await QRCode.toDataURL(
          `${data.app_url}/admin/signature-sheets/${data.id}#checkin`,
          { width: 240, margin: 4, errorCorrectionLevel: "M" },
        );
        if (active) {
          setSheet(data);
          setQr(image);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [sheetId, allowed]);
  useEffect(() => {
    if (sheet && window.location.hash === "#checkin")
      document.getElementById("checkin")?.scrollIntoView?.();
  }, [sheet]);
  async function markPresent(row) {
    setBusyId(row.traineeId);
    setError("");
    setMessage("");
    try {
      const result = await read(`/api/signature-sheets/${sheetId}/check-in`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          traineeId: row.traineeId,
          signaturePresent: true,
        }),
      });
      setSheet((current) => ({
        ...current,
        rows: current.rows.map((item) =>
          item.traineeId === row.traineeId
            ? {
                ...item,
                status: "present",
                checked_in_at: result.attendance.checked_in_at,
              }
            : item,
        ),
      }));
      setConfirmed((current) => {
        const next = new Set(current);
        next.delete(row.traineeId);
        return next;
      });
      setMessage(`${row.name} marked present from the signed sheet.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId("");
    }
  }
  if (!allowed)
    return (
      <div className="signature-page">
        <p>Coordinator access is required.</p>
        <a href="/">Back</a>
      </div>
    );
  if (!sheet)
    return (
      <div className="signature-page">
        <p role={error ? "alert" : "status"}>
          {error || "Loading signature sheet…"}
        </p>
        <a href="/admin/programs">Back to programs</a>
      </div>
    );
  const pages = Array.from(
    { length: Math.ceil(sheet.rows.length / 14) },
    (_, index) => sheet.rows.slice(index * 14, index * 14 + 14),
  );
  return (
    <main className="signature-page">
      <div className="signature-controls">
        <a
          className="button"
          href={`/admin/programs/${sheet.program_id}/attendance`}
        >
          Back to Attendance
        </a>
        <button
          className="button primary"
          disabled={!qr}
          onClick={() => window.print()}
        >
          Print / Save PDF
        </button>
        <a className="button" href="#checkin">
          Check signatures
        </a>
      </div>
      <div className="signature-preview">
        {pages.map((rows, page) => (
          <article className="signature-paper" key={page}>
            <header className="signature-paper-heading">
              <img
                className="signature-logo"
                src="/myanseed-logo.png"
                alt="myanSEED"
              />
              <div>
                <h1>{sheet.title}</h1>
                <p>
                  Attendance sheet
                  {sheet.event_date ? ` · ${sheet.event_date}` : ""}
                </p>
              </div>
              <div className="signature-qr">
                {qr && <img src={qr} alt="Scan to check session signatures" />}
                <small>Coordinator: scan to check signatures</small>
              </div>
            </header>
            <table className="signature-table">
              <colgroup>
                {[4, 17, 12, 19, 5, 15, 17, 11].map((width, index) => (
                  <col key={index} style={{ width: `${width}%` }} />
                ))}
              </colgroup>
              <thead>
                <tr>
                  {[
                    "No",
                    "Name",
                    "Phone Number",
                    "Email Address",
                    "Age",
                    "Educational Background",
                    "Position / Organization",
                    "Sign",
                  ].map((label) => (
                    <th key={label}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={index}>
                    <td>{page * 14 + index + 1}</td>
                    <td>{row.name}</td>
                    <td>{row.phone}</td>
                    <td>{row.email}</td>
                    <td>{row.age}</td>
                    <td>{row.education}</td>
                    <td>{row.position}</td>
                    <td aria-label={`Signature for ${row.name}`}></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <footer>
              Page {page + 1} of {pages.length} · {sheet.rows.length} enrolled
              trainees
            </footer>
          </article>
        ))}
      </div>
      <section id="checkin" className="signature-checkin">
        <h2>Manual check-in · {sheet.title}</h2>
        <p>
          Compare the paper sheet with this session roster. Confirm a written
          signature before marking a trainee present. Use session QR check-in
          for the other check-in method.
        </p>
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        <div className="signature-checkin-list">
          {sheet.rows.map((row) => {
            const present = row.status === "present";
            const checked = confirmed.has(row.traineeId);
            return (
              <article className="signature-checkin-row" key={row.traineeId}>
                <div>
                  <strong>{row.name}</strong>
                  <small>
                    {row.position} · {row.phone}
                  </small>
                  <span className={present ? "present" : "unmarked"}>
                    {present ? "Present" : "Not marked present"}
                  </span>
                </div>
                {!present && (
                  <form
                    className="signature-checkin-actions"
                    onSubmit={(event) => {
                      event.preventDefault();
                      markPresent(row);
                    }}
                  >
                    <label>
                      <input
                        type="checkbox"
                        aria-label={`Signature present for ${row.name}`}
                        checked={checked}
                        onChange={(event) =>
                          setConfirmed((current) => {
                            const next = new Set(current);
                            if (event.target.checked) next.add(row.traineeId);
                            else next.delete(row.traineeId);
                            return next;
                          })
                        }
                      />
                      Signature is present
                    </label>
                    <button
                      className="button primary"
                      type="submit"
                      disabled={!checked || busyId === row.traineeId}
                    >
                      {busyId === row.traineeId ? "Saving…" : "Mark present"}
                    </button>
                  </form>
                )}
              </article>
            );
          })}
        </div>
        <a
          className="button"
          href={`/admin/programs/${sheet.program_id}/attendance`}
        >
          Open session QR check-in
        </a>
      </section>
    </main>
  );
}
