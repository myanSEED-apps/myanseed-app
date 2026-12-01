import React, { useEffect, useState } from "react";
import { getPaidProgramAmount, payForProgram } from "./payment.js";

export default function PaidProgramPayment({
  program,
  application,
  notice,
  back,
  onReapply,
}) {
  const amount = getPaidProgramAmount(program);
  const [step, setStep] = useState("transfer");
  const [password, setPassword] = useState("");
  const [invoice, setInvoice] = useState(null);
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [resolvedApplication, setResolvedApplication] = useState(application);

  const invoiceFileName = () => {
    const transaction = String(invoice?.transactionId || "invoice");
    const last4 = transaction.slice(-4).toUpperCase();
    const date = new Date(invoice?.issuedAt || Date.now())
      .toISOString()
      .slice(0, 10);
    const recipient = "training-management-system";
    return `invoice-${last4}-${date}-${recipient}.jpg`;
  };

  useEffect(() => {
    if (application?.id) {
      setResolvedApplication(application);
      return;
    }
    fetch("/api/my/applications")
      .then((response) => (response.ok ? response.json() : []))
      .then((applications) => {
        const match = applications.find(
          (item) => String(item.program_id) === String(program.id),
        );
        if (match) setResolvedApplication(match);
      })
      .catch(() => {});
  }, [application, program.id]);

  const downloadInvoice = () => {
    const date = new Date(invoice.issuedAt);
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 820;
    const context = canvas.getContext("2d");
    context.fillStyle = "#f5f5f7";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#ffffff";
    context.roundRect(70, 70, 1060, 680, 32);
    context.fill();
    context.fillStyle = "#111111";
    context.font = "700 42px Arial";
    context.fillText("TRAINING MANAGEMENT SYSTEM", 125, 155);
    context.font = "400 26px Arial";
    context.fillStyle = "#6e6e73";
    context.fillText("PAYMENT INVOICE", 125, 205);
    context.fillStyle = "#111111";
    context.font = "700 32px Arial";
    context.fillText(invoice.number || "INV-PENDING", 125, 290);
    context.font = "400 26px Arial";
    const rows = [
      ["Program", program.title],
      ["Transaction ID", invoice.transactionId || "Unavailable"],
      ["Transfer date", date.toLocaleDateString()],
      ["Transfer time", date.toLocaleTimeString()],
      ["Amount", `${invoice.amount} points`],
    ];
    rows.forEach(([label, value], index) => {
      const y = 360 + index * 58;
      context.fillStyle = "#6e6e73";
      context.fillText(label, 125, y);
      context.fillStyle = "#111111";
      context.fillText(String(value), 430, y);
    });
    const url = canvas.toDataURL("image/jpeg", 0.94);
    const link = document.createElement("a");
    link.href = url;
    link.download = invoiceFileName();
    link.click();
    URL.revokeObjectURL(url);
  };

  const confirm = async () => {
    let currentApplication = resolvedApplication;
    if (!currentApplication?.id) {
      const response = await fetch("/api/my/applications");
      const applications = response.ok ? await response.json() : [];
      currentApplication = applications.find(
        (item) => String(item.program_id) === String(program.id),
      );
      if (currentApplication) setResolvedApplication(currentApplication);
    }
    setPaying(true);
    setPaymentError("");
    try {
      const body = await payForProgram(
        currentApplication?.id,
        amount,
        password,
        program.id,
      );
      setInvoice(body.invoice || { number: "INV-PENDING", amount });
      setStep("invoice");
      notice("Payment transferred.");
    } catch (error) {
      setPaymentError(error.message);
      notice(error.message);
    } finally {
      setPaying(false);
    }
  };

  return (
    <section className="paid-program-payment">
      <div className="payment-step-indicator">
        <span className={step === "transfer" ? "active" : ""}>1 Transfer</span>
        <span className={step === "confirm" ? "active" : ""}>2 Confirm</span>
        <span className={step === "invoice" ? "active" : ""}>3 Invoice</span>
      </div>
      <div className="payment-panel">
        <p className="payment-eyebrow">Paid training</p>
        <h3>
          {step === "transfer"
            ? "Transfer"
            : step === "confirm"
              ? "Confirm transfer"
              : "Invoice"}
        </h3>
        <p className="payment-program">{program.title}</p>
        <div className="payment-amount">
          <strong>{amount}</strong>
          <span>points</span>
        </div>
        {step === "transfer" && (
          <>
            <p>
              <small>Transfer the exact amount, then continue.</small>
            </p>
            <button
              className="button primary payment-primary"
              onClick={() => setStep("confirm")}
            >
              Continue to confirmation
            </button>
          </>
        )}
        {step === "confirm" && (
          <div className="profile-form">
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                autoFocus
              />
            </label>
            <button
              className="button primary payment-primary"
              type="button"
              onClick={confirm}
              disabled={paying}
            >
              {paying ? "Transferring..." : "Confirm transfer"}
            </button>
            {paymentError && (
              <>
                <p className="payment-error" role="alert">
                  {paymentError}
                </p>
                {paymentError.includes("removed") && (
                  <button
                    className="button"
                    type="button"
                    onClick={onReapply || (() => window.location.reload())}
                  >
                    Reapply to this program
                  </button>
                )}
              </>
            )}
          </div>
        )}
        {step === "invoice" && invoice && (
          <div className="invoice-card">
            <p className="payment-eyebrow">Payment complete</p>
            <h4>{invoice.number}</h4>
            <dl>
              <dt>Program</dt>
              <dd>{program.title}</dd>
              <dt>Transaction ID</dt>
              <dd>{invoice.transactionId || "Unavailable"}</dd>
              <dt>Transfer date</dt>
              <dd>{new Date(invoice.issuedAt).toLocaleDateString()}</dd>
              <dt>Transfer time</dt>
              <dd>{new Date(invoice.issuedAt).toLocaleTimeString()}</dd>
              <dt>Amount</dt>
              <dd>{invoice.amount} points</dd>
            </dl>
            <button
              className="button payment-primary"
              type="button"
              onClick={downloadInvoice}
            >
              Download invoice
            </button>
            <button
              className="button primary"
              type="button"
              onClick={() => window.location.reload()}
            >
              Open training
            </button>
          </div>
        )}
        {step !== "invoice" && (
          <button className="button" type="button" onClick={back}>
            Back
          </button>
        )}
      </div>
    </section>
  );
}
