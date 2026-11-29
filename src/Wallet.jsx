import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Copy,
  RefreshCw,
  Send,
  Download,
  History,
  Landmark,
} from "lucide-react";

function Wallet({ account, notice }) {
  const [currentPoints, setCurrentPoints] = useState(0);
  const [earned, setEarned] = useState(0);
  const [spent, setSpent] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [transferAmount, setTransferAmount] = useState("");
  const [recipientIdentifier, setRecipientIdentifier] = useState("");
  const [recipientQr, setRecipientQr] = useState("");
  const [attendanceImage, setAttendanceImage] = useState("");
  const [showSection, setShowSection] = useState("overview"); // 'overview', 'transfer', 'receive', 'history'
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchWalletData();
    generateAttendanceQr();
  }, [account.id]);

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

  const handleTransfer = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const trimmed = String(recipientIdentifier || "").trim();
      const body = {
        amount: Number(transferAmount),
      };
      if (isAttendanceQr(trimmed)) {
        body.recipientQr = trimmed;
      } else if (trimmed) {
        body.recipient = trimmed;
      } else if (recipientQr.trim()) {
        body.recipientQr = recipientQr.trim();
      } else {
        return notice("Choose a recipient");
      }
      const response = await fetch("/api/wallet/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (response.ok) {
        notice("Points transferred successfully!");
        setCurrentPoints(Number(data.balance) || 0);
        setTransferAmount("");
        setRecipientIdentifier("");
        fetchWalletData(); // Refresh history
        setShowSection("overview");
      } else {
        notice(data.error || "Failed to transfer points.");
      }
    } catch (error) {
      console.error("Error during transfer:", error);
      notice("Could not process transfer.");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    notice("Copied to clipboard!");
  };

  return (
    <div className="wallet-container">
      <div className="wallet-header">
        <h2>MyanSEED Wallet</h2>
        <div className="current-points">
          <Landmark size={24} />
          <span>{currentPoints} Points</span>
          <button
            className="icon-button"
            onClick={fetchWalletData}
            disabled={loading}
            aria-label="Refresh points"
          >
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      <nav className="wallet-nav">
        <button
          className={showSection === "overview" ? "active" : ""}
          onClick={() => setShowSection("overview")}
        >
          Overview
        </button>
        <button
          className={showSection === "transfer" ? "active" : ""}
          onClick={() => setShowSection("transfer")}
        >
          <Send size={16} /> Transfer
        </button>
        <button
          className={showSection === "receive" ? "active" : ""}
          onClick={() => setShowSection("receive")}
        >
          <Download size={16} /> Receive
        </button>
        <button
          className={showSection === "history" ? "active" : ""}
          onClick={() => setShowSection("history")}
        >
          <History size={16} /> History
        </button>
      </nav>

      {loading && <p>Loading wallet data...</p>}

      {showSection === "overview" && (
        <section className="wallet-section">
          <h3>Summary</h3>
          <p>
            Your current MyanSEED points balance is: <b>{currentPoints}</b>
          </p>
          <p>
            Earned: <b>{earned}</b> · Spent: <b>{spent}</b>
          </p>
          <p>Use your points to pay for paid training programs.</p>
          <p>Admins can mint and transfer points to your account.</p>
        </section>
      )}

      {showSection === "transfer" && (
        <section className="wallet-section">
          <h3>Transfer Points</h3>
          <form onSubmit={handleTransfer} className="transfer-form">
            <label>
              Recipient (Email, Public ID, or attendance QR)
              <input
                type="text"
                value={recipientIdentifier}
                onChange={(e) => setRecipientIdentifier(e.target.value)}
                required
                placeholder="e.g., example@email.com, 2026-TRN-0001, or paste an attendance QR"
              />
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
              {loading ? "Transferring..." : "Transfer Points"}
            </button>
          </form>
        </section>
      )}

      {showSection === "receive" && (
        <section className="wallet-section receive-section">
          <h3>Receive Points</h3>
          <p>
            Share your Public ID or attendance QR so others can send you points.
          </p>
          <p className="qr-guidance">
            This attendance QR is public. Your private login QR (in Profile)
            must not be shared.
          </p>
          <div className="public-id-display">
            <b>Your Public ID:</b> {account.public_id || "ID pending"}
            <button
              className="icon-button"
              onClick={() => copyToClipboard(account.public_id)}
              aria-label="Copy Public ID"
            >
              <Copy size={16} />
            </button>
          </div>
          {attendanceImage && (
            <div className="qr-code-display">
              <img src={attendanceImage} alt="Public Attendance QR Code" />
              <p>Public attendance QR — scannable to send you points</p>
            </div>
          )}
          {!attendanceImage && <p>Generating QR code...</p>}
        </section>
      )}

      {showSection === "history" && (
        <section className="wallet-section">
          <h3>Transaction History</h3>
          {transactions.length === 0 && !loading ? (
            <p>No transactions found.</p>
          ) : (
            <div className="transaction-history-table">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Description</th>
                    <th>Date</th>
                    <th>From/To</th>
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default Wallet;
