"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Printer, ShieldCheck, AlertCircle, CheckCircle2 } from "lucide-react";

interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  issuedAt: string;
  sellerName: string;
  sellerEmail: string;
  sellerGstin: string | null;
  sellerAddress: string | null;
  buyerName: string;
  buyerEmail: string;
  lineItemTitle: string;
  lineItemCategory: string;
  currency: string;
  subtotalMinor: number;
  taxPercent: number;
  taxMinor: number;
  feeMinor: number;
  totalMinor: number;
  paymentRef: string | null;
  orderRef: string;
  status: string;
  mode?: string;
}

function formatMoney(minor: number, currency: string) {
  const sym = currency === "INR" ? "₹" : currency === "EUR" ? "€" : currency === "GBP" ? "£" : "$";
  return `${sym}${(minor / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ invoiceNumber: string }>;
}) {
  const { invoiceNumber } = use(params);
  const [invoice, setInvoice] = useState<InvoiceRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/razorpay/invoice/${encodeURIComponent(invoiceNumber)}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (data?.ok && data.invoice) {
          setInvoice(data.invoice);
        } else {
          setError(data?.error || "Invoice not found.");
        }
      })
      .catch(() => {
        if (active) setError("Could not load invoice.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [invoiceNumber]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center text-sm text-[var(--fg-muted)]">
        Loading invoice {invoiceNumber}…
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <AlertCircle className="mx-auto h-10 w-10 text-amber-500" />
        <h1 className="text-xl font-bold text-[var(--fg)]">Invoice Unavailable</h1>
        <p className="text-xs text-[var(--fg-muted)]">{error || "Invoice record not found."}</p>
        <Link
          href="/dashboard"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#EB5000] px-4 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#EB5000] px-4 text-xs font-bold text-white cursor-pointer hover:opacity-95"
        >
          <Printer className="h-4 w-4" /> Print / Download PDF
        </button>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10 space-y-8 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-6">
          <div className="space-y-1">
            <p className="text-2xl font-extrabold tracking-tight text-[#EB5000]">
              {invoice.sellerName || "Degepe"}
            </p>
            <p className="text-xs text-[var(--fg-muted)]">{invoice.sellerEmail}</p>
            {invoice.sellerGstin && (
              <p className="text-xs font-mono text-[var(--fg-muted)]">GSTIN: {invoice.sellerGstin}</p>
            )}
            {invoice.sellerAddress && (
              <p className="text-xs text-[var(--fg-muted)] max-w-xs">{invoice.sellerAddress}</p>
            )}
          </div>

          <div className="text-left sm:text-right space-y-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> {invoice.status}
            </span>
            {invoice.mode === "TEST" && (
              <span className="ml-1.5 inline-flex rounded-full bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold text-amber-700">
                TEST MODE
              </span>
            )}
            <p className="text-lg font-extrabold text-[var(--fg)]">TAX INVOICE</p>
            <p className="font-mono text-xs font-bold text-[var(--fg)]">{invoice.invoiceNumber}</p>
            <p className="text-xs text-[var(--fg-muted)]">
              Issued: {new Date(invoice.issuedAt).toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 text-xs">
          <div className="space-y-1">
            <p className="font-bold uppercase tracking-wider text-[var(--fg-muted)]">Billed To</p>
            <p className="text-sm font-bold text-[var(--fg)]">{invoice.buyerName}</p>
            <p className="text-[var(--fg-muted)]">{invoice.buyerEmail}</p>
          </div>
          <div className="space-y-1 sm:text-right">
            <p className="font-bold uppercase tracking-wider text-[var(--fg-muted)]">Razorpay References</p>
            <p className="font-mono text-[var(--fg)]">Order: {invoice.orderRef}</p>
            {invoice.paymentRef && (
              <p className="font-mono text-[var(--fg)]">Payment: {invoice.paymentRef}</p>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[var(--border)]">
          <table className="w-full text-xs">
            <thead className="bg-[var(--surface-muted)] text-left uppercase tracking-wider text-[var(--fg-muted)]">
              <tr>
                <th className="px-4 py-3 font-semibold">Description</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              <tr>
                <td className="px-4 py-4 font-bold text-[var(--fg)]">{invoice.lineItemTitle}</td>
                <td className="px-4 py-4 text-[var(--fg-muted)]">{invoice.lineItemCategory.replace(/_/g, " ")}</td>
                <td className="px-4 py-4 text-right font-bold tabular-nums">
                  {formatMoney(invoice.subtotalMinor, invoice.currency)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="ml-auto max-w-xs space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-[var(--fg-muted)]">Subtotal</span>
            <span className="tabular-nums font-medium">{formatMoney(invoice.subtotalMinor, invoice.currency)}</span>
          </div>
          {invoice.feeMinor > 0 && (
            <div className="flex justify-between">
              <span className="text-[var(--fg-muted)]">Gateway Fee</span>
              <span className="tabular-nums font-medium">{formatMoney(invoice.feeMinor, invoice.currency)}</span>
            </div>
          )}
          {invoice.taxMinor > 0 && (
            <div className="flex justify-between">
              <span className="text-[var(--fg-muted)]">Tax / GST ({invoice.taxPercent}%)</span>
              <span className="tabular-nums font-medium">{formatMoney(invoice.taxMinor, invoice.currency)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-[var(--border)] pt-2.5 text-sm font-extrabold">
            <span>Total Paid ({invoice.currency})</span>
            <span className="tabular-nums text-[#EB5000]">{formatMoney(invoice.totalMinor, invoice.currency)}</span>
          </div>
        </div>

        <p className="flex items-center gap-2 rounded-xl bg-[var(--surface-muted)]/60 p-3.5 text-[11px] text-[var(--fg-muted)]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
          Electronically generated invoice verified via Razorpay HMAC-SHA256 signature. Questions? Contact{" "}
          <a href={`mailto:${invoice.sellerEmail}`} className="font-semibold text-[var(--fg)] underline">
            {invoice.sellerEmail}
          </a>
        </p>
      </div>
    </div>
  );
}
