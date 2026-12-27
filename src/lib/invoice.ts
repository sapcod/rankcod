import type { DemoTransaction } from "@/data/demo-data";
import { formatCurrencyMinor, formatUsdCents } from "@/lib/utils";

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Generates a self-contained, print-ready HTML invoice file that creators can
 * download directly or print/save as PDF with zero external dependencies.
 */
export function buildInvoiceHtml(tx: DemoTransaction, customerEmail?: string): string {
  const email = customerEmail || tx.userEmail || "creator@degepe.com";
  const createdDate = new Date(tx.createdAt).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  const totalUsdCents = tx.amountUsdCents + tx.feeUsdCents + tx.taxUsdCents;
  const statusColor =
    tx.status === "SUCCEEDED"
      ? "#059669"
      : tx.status === "REFUNDED"
        ? "#d97706"
        : tx.status === "PENDING"
          ? "#2563eb"
          : "#e11d48";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(tx.invoiceNumber)} — Degepe</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 32px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; background: #f8fafc; }
    .card { max-width: 720px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 36px; box-shadow: 0 8px 30px rgba(15,23,42,.05); }
    .row { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
    .brand { font-size: 24px; font-weight: 900; letter-spacing: -0.02em; color: #ea580c; }
    .muted { color: #64748b; font-size: 12px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 800; color: #fff; background: ${statusColor}; }
    hr { border: none; border-top: 1px solid #e2e8f0; margin: 24px 0; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: #64748b; padding: 10px 8px; border-bottom: 1px solid #e2e8f0; }
    td { padding: 12px 8px; border-bottom: 1px solid #f1f5f9; }
    .right { text-align: right; font-variant-numeric: tabular-nums; }
    .totals { margin-top: 16px; margin-left: auto; max-width: 280px; font-size: 13px; }
    .totals div { display: flex; justify-content: space-between; padding: 5px 0; }
    .totals .grand { border-top: 2px solid #0f172a; margin-top: 6px; padding-top: 10px; font-size: 16px; font-weight: 900; }
    .footer { margin-top: 28px; font-size: 11px; color: #64748b; text-align: center; }
    @media print { body { background: #fff; padding: 0; } .card { border: none; box-shadow: none; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="row">
      <div>
        <div class="brand">DEGEPE</div>
        <div class="muted">Global Creator Discovery &amp; Paid Promotion Platform</div>
        <div class="muted">support@degepe.com · https://www.degepe.com</div>
      </div>
      <div style="text-align:right">
        <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;">Payment Invoice</div>
        <div style="font-size:20px;font-weight:900;font-family:monospace;">${escapeHtml(tx.invoiceNumber)}</div>
        <div style="margin-top:6px;"><span class="badge">${escapeHtml(tx.status)}</span></div>
      </div>
    </div>

    <hr />

    <div class="row" style="font-size:13px;">
      <div>
        <div class="muted" style="font-weight:700;text-transform:uppercase;">Billed To</div>
        <div style="font-weight:700;margin-top:4px;">${escapeHtml(email)}</div>
        <div class="muted">${escapeHtml(tx.listingName)} (${escapeHtml(tx.platform)})</div>
      </div>
      <div style="text-align:right">
        <div class="muted" style="font-weight:700;text-transform:uppercase;">Invoice Details</div>
        <div style="margin-top:4px;"><strong>Date:</strong> ${escapeHtml(createdDate)}</div>
        <div><strong>Gateway:</strong> ${escapeHtml(tx.gateway)}</div>
        <div><strong>Currency:</strong> ${escapeHtml(tx.checkoutCurrency)} (FX ${escapeHtml(tx.exchangeRate)})</div>
      </div>
    </div>

    <hr />

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th>Type</th>
          <th class="right">Amount (USD)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <strong>${escapeHtml(tx.listingName)}</strong>
            ${tx.note ? `<div class="muted">${escapeHtml(tx.note)}</div>` : ""}
          </td>
          <td>${escapeHtml(tx.arena.replace(/_/g, " "))}</td>
          <td class="right">${escapeHtml(formatUsdCents(tx.amountUsdCents))}</td>
        </tr>
      </tbody>
    </table>

    <div class="totals">
      <div><span class="muted">Subtotal</span><span>${escapeHtml(formatUsdCents(tx.amountUsdCents))}</span></div>
      <div><span class="muted">Gateway Processing Fee</span><span>${escapeHtml(formatUsdCents(tx.feeUsdCents))}</span></div>
      <div><span class="muted">Tax</span><span>${escapeHtml(formatUsdCents(tx.taxUsdCents))}</span></div>
      <div class="grand"><span>Total Paid (USD)</span><span>${escapeHtml(formatUsdCents(totalUsdCents))}</span></div>
      ${
        tx.checkoutCurrency !== "USD"
          ? `<div><span class="muted">Charged (${escapeHtml(tx.checkoutCurrency)})</span><strong>${escapeHtml(formatCurrencyMinor(tx.checkoutAmountMinor, tx.checkoutCurrency))}</strong></div>`
          : ""
      }
    </div>

    <div class="footer">
      Thank you for promoting with Degepe. This is an electronically generated invoice and requires no signature.<br/>
      Reference ID: ${escapeHtml(tx.id)}
    </div>
  </div>
</body>
</html>`;
}

export function downloadInvoiceFile(tx: DemoTransaction, customerEmail?: string): void {
  if (typeof window === "undefined") return;
  const html = buildInvoiceHtml(tx, customerEmail);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Invoice-${tx.invoiceNumber}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function printInvoiceDocument(tx: DemoTransaction, customerEmail?: string): void {
  if (typeof window === "undefined") return;
  const html = buildInvoiceHtml(tx, customerEmail);
  const win = window.open("", "_blank", "width=820,height=900");
  if (!win) {
    window.print();
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 250);
}
