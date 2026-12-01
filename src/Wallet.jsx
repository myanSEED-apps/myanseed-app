import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Copy, RefreshCw, Scan, X } from "lucide-react";
import QrCamera from "./QrCamera.jsx";

const NOTE_PRESETS = ["Training", "Payment", "Friends"];

function invoiceFileName(invoice) {
  const transaction = String(invoice.transactionId || invoice.id || "invoice");
  const last4 = transaction.slice(-4).toUpperCase();
  const date = new Date(invoice.createdAt || Date.now())
    .toISOString()
    .slice(0, 10);
  const recipient =
    String(invoice.receiverName || invoice.receiver || "recipient")
      .trim()
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "recipient";
  return `invoice-${last4}-${date}-${recipient}.jpg`;
}

function downloadWalletInvoice(invoice) {
  const canvas = document.createElement("canvas");
  canvas.width = 1400;
  canvas.height = 900;
  const context = canvas.getContext("2d");
  context.fillStyle = "#f5f5f7";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#ffffff";
  context.roundRect(80, 70, 1240, 760, 32);
  context.fill();
  context.fillStyle = "#111111";
  context.font = "bold 48px Arial";
  context.fillText("myanSEED wallet invoice", 140, 155);
  context.font = "28px Arial";
  context.fillStyle = "#666666";
  context.fillText("Transfer complete", 140, 205);
  const date = invoice.createdAt ? new Date(invoice.createdAt) : new Date();
  const rows = [
    ["Transaction ID", invoice.transactionId || "-"],
    ["Date", date.toLocaleDateString()],
    ["Time", date.toLocaleTimeString()],
    ["Receiver", invoice.receiverName || invoice.receiver || "-"],
    ["Receiver ID", invoice.receiverPublicId || "-"],
    ["Amount", `${invoice.amount} points`],
    ["Note", invoice.note || "Payment"],
  ];
  let y = 285;
  rows.forEach(([label, value]) => {
    context.fillStyle = "#777777";
    context.font = "24px Arial";
    context.fillText(label, 140, y);
    context.fillStyle = "#111111";
    context.font = "bold 26px Arial";
    context.fillText(String(value), 470, y);
    y += 68;
  });
  const link = document.createElement("a");
  link.download = invoiceFileName(invoice);
  link.href = canvas.toDataURL("image/jpeg", 0.94);
  link.click();
}

function Wallet({ account, notice }) {
  const [currentPoints, setCurrentPoints] = useState(0);
  const [earned, setEarned] = useState(0);
  const [spent, setSpent] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [transferAmount, setTransferAmount] = useState("");
  const [recipientIdentifier, setRecipientIdentifier] = useState("");
  const [recipientLookup, setRecipientLookup] = useState(null);
  const [transferNote, setTransferNote] = useState("Payment");
  const [attendanceImage, setAttendanceImage] = useState("");
  const [showSection, setShowSection] = useState("transfer"); // 'transfer', 'receive', 'history'
  const [loading, setLoading] = useState(false);

  // QR scanning
  const [scanning, setScanning] = useState(false);
  // confirm-payment step
  const [confirm, setConfirm] = useState(null); // { recipient, amount, datetime }
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [receipt, setReceipt] = useState(null); // { transactionId }

  useEffect(() => {
    fetchWalletData();
    generateAttendanceQr();
  }, [account.id]);

  useEffect(() => {
    const value = recipientIdentifier.trim();
    if (!value || isAttendanceQr(value)) {
      setRecipientLookup(null);
      return undefined;
    }
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/wallet/resolve-recipient", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(recipientBody(value)),
        });
        const data = await response.json();
        setRecipientLookup(
          response.ok
            ? { state: "found", recipient: data }
            : { state: "error", message: data.error || "Recipient not found" },
        );
      } catch {
        setRecipientLookup({
          state: "error",
          message: "Could not search recipient",
        });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [recipientIdentifier]);

  const fetchWalletData = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/wallet");
      const data = await response.json();
      if (response.ok) {
        setCurrentPoints(Number(data.balance) || 0);
        setEarned(Number(data.earned) || 0);
        setSpent(Number(data.spent) || 0);
        setTransactions(
          Array.isArray(data.transactions) ? data.transactions : [],
        );
      } else {
        notice(data.error || "Could not load wallet.");
      }
    } catch (error) {
      console.error("Error fetching wallet data:", error);
      notice("Could not load wallet.");
    } finally {
      setLoading(false);
    }
  };

  const generateAttendanceQr = () => {
    QRCode.toDataURL(`myanseed:trainee:${account.id}`, {
      width: 300,
      margin: 2,
    })
      .then(setAttendanceImage)
      .catch(() => notice("Could not display attendance QR."));
  };

  const attendanceQrPattern =
    /^myanseed:trainee:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

  const isAttendanceQr = (value) =>
    typeof value === "string" && attendanceQrPattern.test(value.trim());

  const recipientBody = (identifier) => {
    const trimmed = String(identifier || "").trim();
    return isAttendanceQr(trimmed)
      ? { recipientQr: trimmed }
      : { recipient: trimmed };
  };

  const onScan = (value) => {
    const code = String(value || "").trim();
    if (code) setRecipientIdentifier(code);
    setScanning(false);
  };

  const startTransfer = async (e) => {
    e.preventDefault();
    if (!recipientIdentifier.trim()) return notice("Choose a recipient");
    const amount = Number(transferAmount);
    if (!amount || amount <= 0)
      return notice("Enter a whole number of points greater than zero");
    setLoading(true);
    try {
      const response = await fetch("/api/wallet/resolve-recipient", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(recipientBody(recipientIdentifier)),
      });
      const data = await response.json();
      if (!response.ok) {
        notice(data.error || "Recipient not found");
        return;
      }
      setConfirm({
        recipient: data,
        amount,
        datetime: new Date().toISOString(),
      });
      setConfirmPassword("");
      setReceipt(null);
    } catch (error) {
      console.error("Error resolving recipient:", error);
      notice("Could not find recipient.");
    } finally {
      setLoading(false);
    }
  };

  const confirmTransfer = async (e) => {
    e.preventDefault();
    if (!confirm) return;
    if (!confirmPassword)
      return notice("Enter your account password to confirm");
    setConfirming(true);
    try {
      const response = await fetch("/api/wallet/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...recipientBody(recipientIdentifier),
          amount: confirm.amount,
          password: confirmPassword,
          note: transferNote,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        notice(data.error || "Failed to transfer points.");
        return;
      }
      notice("Points transferred successfully!");
      setCurrentPoints(Number(data.balance) || 0);
      setReceipt({
        transactionId: data.transactionId,
        createdAt: data.createdAt || new Date().toISOString(),
        receiverName: confirm.recipient.name,
        receiverPublicId: confirm.recipient.public_id,
        amount: confirm.amount,
        note: transferNote,
      });
      setTransferAmount("");
      setRecipientIdentifier("");
      setConfirmPassword("");
      setTransferNote("Payment");
      fetchWalletData();
    } catch (error) {
      console.error("Error during transfer:", error);
      notice("Could not process transfer.");
    } finally {
      setConfirming(false);
    }
  };

  const cancelConfirm = () => {
    setConfirm(null);
    setReceipt(null);
    setConfirmPassword("");
  };

  const copyToClipboard = async (text) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const el = document.createElement("textarea");
        el.value = String(text ?? "");
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      notice("Copied to clipboard!");
    } catch {
      notice("Could not copy. Copy it manually.");
    }
  };

  return (
    <div className="wallet">
      <div className="wallet-banner">
        <div className="wallet-banner-main">
          <h2>Wallet</h2>
          <span className="wallet-balance">
            <b>{currentPoints}</b> points
          </span>
        </div>
        <div className="wallet-banner-meta">
          <span>
            Earned <b>{earned}</b>
          </span>
          <span>
            Spent <b>{spent}</b>
          </span>
        </div>
        <button
          className="button small"
          onClick={fetchWalletData}
          disabled={loading}
          aria-label="Refresh points"
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <nav className="tabs" aria-label="Wallet sections">
        <button
          className={showSection === "transfer" ? "active" : ""}
          onClick={() => {
            setShowSection("transfer");
            cancelConfirm();
          }}
        >
          Transfer
        </button>
        <button
          className={showSection === "receive" ? "active" : ""}
          onClick={() => setShowSection("receive")}
        >
          Receive
        </button>
        <button
          className={showSection === "history" ? "active" : ""}
          onClick={() => setShowSection("history")}
        >
          History
        </button>
      </nav>

      {loading && <p className="empty">Loading</p>}

      {showSection === "transfer" && !confirm && (
        <section className="detail-card">
          <h3>Transfer Points</h3>
          <form onSubmit={startTransfer} className="profile-form">
            <label>
              Recipient (Email, Public ID, or attendance QR)
              <div className="between">
                <input
                  type="text"
                  value={recipientIdentifier}
                  onChange={(e) => setRecipientIdentifier(e.target.value)}
                  required
                  placeholder="e.g., example@email.com, 2026-TRN-0001, or paste an attendance QR"
                />
                <button
                  type="button"
                  className={`button small wallet-scan-button${recipientIdentifier.trim() ? " has-text" : ""}`}
                  onClick={() => setScanning(true)}
                  aria-label="Scan QR"
                >
                  <Scan size={15} /> Scan QR
                </button>
              </div>
              {recipientLookup?.state === "found" && (
                <span className="wallet-recipient-result">
                  Recipient found: <b>{recipientLookup.recipient.name}</b> ·{" "}
                  {recipientLookup.recipient.public_id}
                </span>
              )}
              {recipientLookup?.state === "error" && (
                <span className="wallet-recipient-error">
                  {recipientLookup.message}
                </span>
              )}
              {transactions.some(
                (t) =>
                  t.direction === "out" &&
                  t.kind === "transfer" &&
                  t.party_public_id,
              ) && (
                <div className="wallet-recent">
                  <span>Recent</span>
                  <div
                    className="wallet-recent-grid"
                    role="list"
                    aria-label="Recent recipients"
                  >
                    {transactions
                      .filter(
                        (t) =>
                          t.direction === "out" &&
                          t.kind === "transfer" &&
                          t.party_public_id,
                      )
                      .slice(0, 3)
                      .map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          className="wallet-recent-card"
                          onClick={() =>
                            setRecipientIdentifier(t.party_public_id)
                          }
                        >
                          <b>{t.party}</b>
                          <small>{t.party_public_id}</small>
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </label>
            <label>
              Amount
              <input
                type="number"
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                min="1"
                required
              />
            </label>
            <button type="submit" className="button primary" disabled={loading}>
              {loading ? "Checking..." : "Continue"}
            </button>
          </form>
        </section>
      )}

      {showSection === "transfer" && confirm && !receipt && (
        <section className="detail-card wallet-receipt-card">
          <h3>Confirm payment</h3>
          <form
            onSubmit={confirmTransfer}
            className="profile-form wallet-confirmation-card"
          >
            <div className="material-list">
              <div className="material-row">
                <span>Recipient</span>
                <b>{confirm.recipient.name || "-"}</b>
              </div>
              <div className="material-row">
                <span>ID</span>
                <b>{confirm.recipient.public_id || "-"}</b>
              </div>
              <div className="material-row">
                <span>Date & time</span>
                <b>{new Date(confirm.datetime).toLocaleString()}</b>
              </div>
              <div className="material-row">
                <span>Amount</span>
                <b>{confirm.amount} points</b>
              </div>
              <div className="material-row">
                <span>Note</span>
                <b>{transferNote}</b>
              </div>
            </div>
            <div className="wallet-note-options">
              <span>Note</span>
              <div className="wallet-note-grid">
                {NOTE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`wallet-note-card ${transferNote === preset ? "active" : ""}`}
                    onClick={() => setTransferNote(preset)}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
            <label>
              Account password
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="current-password"
              />
            </label>
            <button
              type="submit"
              className="button primary"
              disabled={confirming}
            >
              {confirming ? "Confirming..." : "Confirm payment"}
            </button>
            <button type="button" className="button" onClick={cancelConfirm}>
              Back
            </button>
          </form>
        </section>
      )}

      {showSection === "transfer" && receipt && (
        <section className="detail-card">
          <h3>Transfer complete</h3>
          <div className="material-list">
            <div className="material-row">
              <span>Transaction ID</span>
              <b>{receipt.transactionId || "-"}</b>
            </div>
            <div className="material-row">
              <span>Date & time</span>
              <b>{new Date(receipt.createdAt).toLocaleString()}</b>
            </div>
            <div className="material-row">
              <span>Receiver</span>
              <b>{receipt.receiverName || "-"}</b>
            </div>
            <div className="material-row">
              <span>Amount</span>
              <b>{receipt.amount} points</b>
            </div>
            <div className="material-row">
              <span>Note</span>
              <b>{receipt.note}</b>
            </div>
          </div>
          <div className="wallet-receipt-actions">
            <button
              type="button"
              className="button"
              onClick={() => downloadWalletInvoice(receipt)}
            >
              Download invoice
            </button>
            <button
              type="button"
              className="button primary"
              onClick={cancelConfirm}
            >
              Done
            </button>
          </div>
        </section>
      )}

      {showSection === "receive" && (
        <section className="detail-card profile-qr">
          <h3>Receive points</h3>
          <p className="wallet-muted">Share your public ID or attendance QR.</p>
          <div className="wallet-public-id">
            <div>
              <small>Your public ID</small>
              <b>{account.public_id || "ID pending"}</b>
            </div>
            <button
              className="button small"
              onClick={() => copyToClipboard(account.public_id)}
              aria-label="Copy Public ID"
            >
              <Copy size={15} /> Copy
            </button>
          </div>
          {attendanceImage ? (
            <div>
              <img src={attendanceImage} alt="Public Attendance QR Code" />
              <p>
                <small>Public attendance QR · scannable to send points</small>
              </p>
            </div>
          ) : (
            <p className="empty">Generating QR code...</p>
          )}
        </section>
      )}

      {showSection === "history" && (
        <section className="detail-card">
          <h3>Transaction History</h3>
          {transactions.length === 0 && !loading ? (
            <p className="empty">No transactions found.</p>
          ) : (
            <div className="table">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Description</th>
                    <th>Date</th>
                    <th>Party</th>
                    <th>Invoice</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => (
                    <tr key={t.id}>
                      <td>{t.kind}</td>
                      <td>
                        {t.direction === "in" ? "+" : "-"}
                        {t.amount}
                      </td>
                      <td>{t.description || "-"}</td>
                      <td>{new Date(t.created_at).toLocaleString()}</td>
                      <td>{t.party || "-"}</td>
                      <td>
                        <button
                          type="button"
                          className="button small"
                          onClick={() =>
                            downloadWalletInvoice({
                              transactionId: t.id,
                              createdAt: t.created_at,
                              receiver: t.party,
                              receiverPublicId: t.party_public_id,
                              amount: t.amount,
                              note: t.description,
                            })
                          }
                        >
                          Download
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {scanning && (
        <div className="qr-overlay" onClick={() => setScanning(false)}>
          <div className="qr-overlay-card" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close"
              onClick={() => setScanning(false)}
              aria-label="Close"
            >
              <X size={16} />
            </button>
            <h3>Scan QR</h3>
            <QrCamera
              onCode={onScan}
              className="scanner-card"
              inputFallback="enter the QR code below"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default Wallet;
