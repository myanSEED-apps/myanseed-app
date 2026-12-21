import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import "./signature-sheets.css";

async function read(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(data.error || "Could not complete this request.");
  return data;
}

export default function SignatureSheets({ session, onClose }) {
  const [sheets, setSheets] = useState([]);
  const [date, setDate] = useState("");
  const [appUrl, setAppUrl] = useState(window.location.origin);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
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
        body: JSON.stringify({ eventDate: date, appUrl }),
      });
      window.location.assign(`/admin/signature-sheets/${sheet.id}`);
    } catch (e) {
      setError(e.message);
      setBusy(false);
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
        <button
          className="modal-close"
          onClick={onClose}
          aria-label="Close signature sheets"
        >
          ×
        </button>
        <h3>Signature sheets</h3>
        <p>{session.title}</p>
        <form onSubmit={generate}>
          <label>
            Event date (optional)
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label>
            App address for the phone QR
            <input
              type="url"
              required
              value={appUrl}
              onChange={(e) => setAppUrl(e.target.value)}
            />
          </label>
          <p className="muted">
            Use your shared network or published app address. The coordinator’s
            phone must be able to open it.
          </p>
          <p>
            Enrolled participants will be filled in. Signatures are collected on
            paper.
          </p>
          <button className="button primary" disabled={busy}>
            {busy ? "Generating…" : "Generate signature sheet"}
          </button>
        </form>
        {error && <p role="alert">{error}</p>}
        <h4>Generated sheets</h4>
        {!sheets.length && <p>No sheets generated yet.</p>}
        {sheets.map((sheet) => (
          <a
            className="signature-sheet-link"
            key={sheet.id}
            href={`/admin/signature-sheets/${sheet.id}`}
          >
            {sheet.title} · {new Date(sheet.created_at).toLocaleString()}
          </a>
        ))}
      </section>
    </div>
  );
}

export function SignatureSheetPage({ sheetId, allowed }) {
  const [sheet, setSheet] = useState(null);
  const [qr, setQr] = useState("");
  const [error, setError] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!allowed) return;
    let active = true;
    read(`/api/signature-sheets/${sheetId}`)
      .then(async (data) => {
        const image = await QRCode.toDataURL(
          `${data.app_url}/admin/signature-sheets/${data.id}#upload`,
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
    if (sheet && window.location.hash === "#upload")
      document.getElementById("upload")?.scrollIntoView?.();
  }, [sheet]);
  async function upload(event) {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (file.size > 20 * 1024 * 1024)
        throw new Error("Maximum file size is 20 MB.");
      const saved = await read(`/api/signature-sheets/${sheetId}/uploads`, {
        method: "POST",
        headers: {
          "Content-Type": "application/octet-stream",
          "X-File-Name": file.name.replace(/[^a-zA-Z0-9._ -]/g, "_"),
        },
        body: file,
      });
      setSheet((current) => ({
        ...current,
        uploads: [saved, ...current.uploads],
      }));
      setFile(null);
      event.target.reset();
      setMessage("Signed sheet uploaded.");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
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
        <a className="button" href="#upload">
          Upload signed sheet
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
                  Signature sheet
                  {sheet.event_date ? ` · ${sheet.event_date}` : ""}
                </p>
              </div>
              <div className="signature-qr">
                {qr && <img src={qr} alt="Scan to upload the signed sheet" />}
                <small>Coordinator: scan to upload</small>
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
              Page {page + 1} of {pages.length} · {sheet.rows.length} accepted
              applicants
            </footer>
          </article>
        ))}
      </div>
      <section id="upload" className="signature-upload">
        <h2>Upload signed sheet</h2>
        <p>
          Photograph or scan the signed pages. Upload each page or a combined
          PDF. PDF, JPEG or PNG; maximum 20 MB per file.
        </p>
        <form onSubmit={upload}>
          <label>
            Signed sheet
            <input
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              required
              onChange={(e) => setFile(e.target.files[0] || null)}
            />
          </label>
          <button className="button primary" disabled={!file || busy}>
            {busy ? "Uploading…" : "Upload signed sheet"}
          </button>
        </form>
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        <h3>Uploaded scans</h3>
        {!sheet.uploads.length && <p>No signed scans uploaded yet.</p>}
        {sheet.uploads.map((item) => (
          <a
            className="signature-sheet-link"
            key={item.id}
            href={`/api/signature-sheets/${sheetId}/uploads/${item.id}`}
            target="_blank"
            rel="noreferrer"
          >
            {item.original_name} · {new Date(item.uploaded_at).toLocaleString()}
          </a>
        ))}
      </section>
    </main>
  );
}
