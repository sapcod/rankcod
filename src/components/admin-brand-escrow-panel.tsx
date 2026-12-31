"use client";

import { useState, useMemo } from "react";
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  AlertTriangle,
  Percent,
  Wallet,
  Banknote,
  RotateCcw,
  ShoppingBag,
  Trash2,
  Building2,
  Megaphone,
  Download,
  Pause,
  Play,
  FileSpreadsheet,
} from "lucide-react";
import {
  useEcosystemStore,
  formatCampaignMoney,
  type BrandDeal,
  type BrandDealStatus,
  type MarketplaceOrder,
} from "@/lib/ecosystem-store";

const STATUS_META: Record<
  BrandDealStatus,
  { label: string; badgeClass: string }
> = {
  PENDING_FUNDING: {
    label: "Awaiting Brand Deposit",
    badgeClass: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
  },
  FUNDED_IN_ESCROW: {
    label: "Held in Escrow",
    badgeClass: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  },
  WORK_SUBMITTED: {
    label: "Proof Submitted",
    badgeClass: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  },
  APPROVED_PAYOUT_PENDING: {
    label: "Ready for Payout",
    badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  RELEASED_TO_CREATOR: {
    label: "Paid to Creator",
    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  DISPUTED: {
    label: "Disputed",
    badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  },
  REFUNDED: {
    label: "Refunded to Brand",
    badgeClass: "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300",
  },
};

export function AdminBrandEscrowPanel() {
  const {
    ecosystem,
    fundBrandDeal,
    adminSettleBrandDeal,
    updateBrandPlatformFeePct,
    updateOrderStatus,
    deleteService,
    toggleAgencyConsent,
    updateAgencyDeal,
    updateAgencyDealStatus,
    updateAgencyPlatformFeePct,
    toggleAdCampaignStatus,
    deleteAdCampaign,
  } = useEcosystemStore();

  const [viewMode, setViewMode] = useState<
    "ESCROW" | "ORDERS" | "SERVICES" | "AGENCIES" | "ADVERTISERS" | "LEDGER"
  >("ESCROW");
  const [filter, setFilter] = useState<"ALL" | BrandDealStatus>("ALL");
  const [feeInput, setFeeInput] = useState(String(ecosystem.brandPlatformFeePct ?? 10));
  const [agencyFeeInput, setAgencyFeeInput] = useState(String(ecosystem.agencyPlatformFeePct ?? 3));
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);

  const deals = ecosystem.brandDeals ?? [];

  const filtered = useMemo(() => {
    if (filter === "ALL") return deals;
    return deals.filter((d) => d.status === filter);
  }, [deals, filter]);

  const activeEscrowCount = deals.filter((d) =>
    ["FUNDED_IN_ESCROW", "WORK_SUBMITTED", "APPROVED_PAYOUT_PENDING"].includes(d.status)
  ).length;
  const readyForPayoutCount = deals.filter(
    (d) => d.status === "APPROVED_PAYOUT_PENDING"
  ).length;
  const disputedCount = deals.filter((d) => d.status === "DISPUTED").length;
  const releasedCount = deals.filter((d) => d.status === "RELEASED_TO_CREATOR").length;

  const feeUsd = deals
    .filter((d) => d.currency === "USD" && d.status === "RELEASED_TO_CREATOR")
    .reduce((s, d) => s + d.platformFeeCents, 0);
  const feeInr = deals
    .filter((d) => d.currency === "INR" && d.status === "RELEASED_TO_CREATOR")
    .reduce((s, d) => s + d.platformFeeCents, 0);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  function handleSaveFee(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(feeInput);
    if (!Number.isFinite(num)) return;
    updateBrandPlatformFeePct(num);
    showToast(`Platform commission updated to ${Math.max(0, Math.min(40, num))}%.`);
  }

  function handleAction(deal: BrandDeal, action: "RELEASE" | "REFUND" | "VERIFY_DEPOSIT") {
    const note = adminNotes[deal.id];
    if (action === "VERIFY_DEPOSIT") {
      fundBrandDeal(deal.id, deal.paymentMethod ?? "BANK_ESCROW", note || "ADMIN-VERIFIED");
      showToast(`Marked ${deal.id} as Funded in Escrow.`);
      return;
    }
    adminSettleBrandDeal(deal.id, action, note);
    showToast(
      action === "RELEASE"
        ? `Released ${formatCampaignMoney(deal.creatorNetCents, deal.currency)} to ${deal.creatorName}.`
        : `Refunded ${formatCampaignMoney(deal.amountCents, deal.currency)} back to ${deal.brandName}.`
    );
  }

  return (
    <div className="space-y-5">
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      {/* Header & Commission Control */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" style={{ color: "var(--accent)" }} />
            <h2 className="text-base font-extrabold text-[var(--fg)]">
              Brand ↔ Creator Escrow &amp; Payout Control
            </h2>
          </div>
          <p className="text-xs text-[var(--fg-muted)] max-w-2xl">
            Every brand promotion payment is held safely in platform escrow until the creator submits proof and the brand approves. Release net payouts (minus commission) or resolve disputes with full audit notes.
          </p>
        </div>

        <form onSubmit={handleSaveFee} className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2">
          <Percent className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
          <label htmlFor="admin-fee-pct" className="text-xs font-bold text-[var(--fg)] whitespace-nowrap">
            Platform Fee %
          </label>
          <input
            id="admin-fee-pct"
            type="number"
            min={0}
            max={40}
            step={0.5}
            value={feeInput}
            onChange={(e) => setFeeInput(e.target.value)}
            className="w-16 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-extrabold text-[var(--fg)] text-center"
          />
          <button
            type="submit"
            className="rounded-lg px-3 py-1 text-xs font-bold text-white cursor-pointer hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Save
          </button>
        </form>
      </div>

      {/* View Switcher */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "ESCROW", label: `Brand Escrow (${deals.length})` },
            { id: "AGENCIES", label: `Agencies (${(ecosystem.agencyDeals ?? []).length})` },
            { id: "ADVERTISERS", label: `Paid Ads (${(ecosystem.adCampaigns ?? []).length})` },
            { id: "ORDERS", label: `Orders (${ecosystem.orders.length})` },
            { id: "SERVICES", label: `Services (${ecosystem.services.length})` },
            { id: "LEDGER", label: "All Transactions" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setViewMode(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer transition-colors ${
              viewMode === t.id
                ? "bg-[var(--accent)] text-white"
                : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            {(t.id === "ORDERS" || t.id === "SERVICES") && <ShoppingBag className="h-3.5 w-3.5" />}
            {t.id === "AGENCIES" && <Building2 className="h-3.5 w-3.5" />}
            {t.id === "ADVERTISERS" && <Megaphone className="h-3.5 w-3.5" />}
            {t.id === "LEDGER" && <FileSpreadsheet className="h-3.5 w-3.5" />}
            {t.label}
          </button>
        ))}
      </div>

      {viewMode === "AGENCIES" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-[var(--fg)]">Agency Escrow Settlement Revenue</h3>
              <p className="text-[11px] text-[var(--fg-muted)]">
                Platform fee collected on every agency-managed deal settled through Degepe Escrow.
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const num = Number(agencyFeeInput);
                if (!Number.isFinite(num)) return;
                updateAgencyPlatformFeePct(num);
                showToast(`Agency settlement fee updated to ${Math.max(0, Math.min(20, num))}%.`);
              }}
              className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            >
              <Percent className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
              <label htmlFor="admin-agency-fee-pct" className="text-xs font-bold text-[var(--fg)] whitespace-nowrap">
                Agency Fee %
              </label>
              <input
                id="admin-agency-fee-pct"
                type="number"
                min={0}
                max={20}
                step={0.5}
                value={agencyFeeInput}
                onChange={(e) => setAgencyFeeInput(e.target.value)}
                className="w-16 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-extrabold text-[var(--fg)] text-center"
              />
              <button
                type="submit"
                className="rounded-lg px-3 py-1 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Save
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs">
            <h3 className="text-sm font-extrabold text-[var(--fg)]">Agency Client Deals ({(ecosystem.agencyDeals ?? []).length})</h3>
            {(ecosystem.agencyDeals ?? []).length === 0 ? (
              <p className="text-[var(--fg-muted)]">No agency deals created yet.</p>
            ) : (
              (ecosystem.agencyDeals ?? []).map((d) => (
                <div key={d.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-extrabold text-[var(--fg)]">{d.campaignTitle}</p>
                    <p className="text-[11px] text-[var(--fg-muted)]">
                      {d.brandName} · {d.platform} · Creators: {d.rosterMemberNames.join(", ")} · Gross {formatCampaignMoney(d.grossBudgetCents, d.currency)} ·{" "}
                      <span className="font-bold text-[var(--fg)]">
                        Degepe Fee {formatCampaignMoney(d.platformFeeCents ?? 0, d.currency)} ({d.platformFeePct ?? ecosystem.agencyPlatformFeePct ?? 3}%)
                      </span>{" "}
                      · Agency Cut {formatCampaignMoney(d.agencyShareCents, d.currency)} ({d.agencyCommissionPct}%)
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
                      {d.escrowStatus || "UNFUNDED"} · {d.status}
                    </span>
                    {d.escrowStatus !== "FUNDED_IN_ESCROW" && d.escrowStatus !== "RELEASED" && (
                      <button
                        type="button"
                        onClick={() => {
                          updateAgencyDeal(d.id, { escrowStatus: "FUNDED_IN_ESCROW" });
                          showToast(`Verified escrow deposit for "${d.campaignTitle}".`);
                        }}
                        className="rounded-lg bg-blue-600 px-3 py-1 font-bold text-white cursor-pointer"
                      >
                        Verify Escrow
                      </button>
                    )}
                    {d.status !== "SETTLED" && (
                      <button
                        type="button"
                        onClick={() => {
                          updateAgencyDeal(d.id, { escrowStatus: "RELEASED" });
                          updateAgencyDealStatus(d.id, "SETTLED");
                          showToast(`Released escrow & settled "${d.campaignTitle}".`);
                        }}
                        className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white cursor-pointer"
                      >
                        Release &amp; Settle
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs">
            <h3 className="text-sm font-extrabold text-[var(--fg)]">Creator Roster Consent Audit ({ecosystem.agencyRoster.length})</h3>
            {ecosystem.agencyRoster.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] py-2.5 last:border-b-0">
                <div>
                  <span className="font-bold text-[var(--fg)]">{m.creatorName}</span>
                  <span className="text-[var(--fg-muted)] ml-2">{m.platform} · {m.handle} · Split {m.commissionPct}%</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    toggleAgencyConsent(m.id);
                    showToast(`Toggled consent for ${m.creatorName}.`);
                  }}
                  className={`rounded-full px-3 py-1 text-[10px] font-extrabold cursor-pointer ${
                    m.consentStatus === "AUTHORIZED"
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  {m.consentStatus} (Toggle)
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewMode === "ADVERTISERS" && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[var(--fg)]">Business Panel — Paid Ads &amp; CPC Campaigns</h3>
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
              Credit Wallet: {(ecosystem.advertiserCredits ?? 0).toLocaleString()} clicks
            </span>
          </div>
          {(ecosystem.adCampaigns ?? []).map((c) => {
            const ctr = c.impressions > 0 ? ((c.validClicks / c.impressions) * 100).toFixed(2) : "0.00";
            return (
              <div key={c.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-extrabold text-[var(--fg)]">{c.title}</p>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    {c.advertiserName} · {c.format} · {formatCampaignMoney(c.budgetCents, c.currency)} · {c.impressions.toLocaleString()} imp · {c.validClicks.toLocaleString()} clicks ({ctr}% CTR) · <span className="text-rose-600">{c.invalidClicksBlocked} bots blocked</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-500/15 px-2.5 py-0.5 text-[10px] font-bold text-[var(--fg)]">{c.status}</span>
                  {c.status !== "EXHAUSTED" && (
                    <button
                      type="button"
                      onClick={() => {
                        toggleAdCampaignStatus(c.id);
                        showToast(`Updated status for "${c.title}".`);
                      }}
                      className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
                    >
                      {c.status === "ACTIVE" ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      deleteAdCampaign(c.id);
                      showToast(`Deleted ad campaign "${c.title}".`);
                    }}
                    className="rounded-lg border border-[var(--border)] p-1.5 text-rose-600 cursor-pointer hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === "LEDGER" && (() => {
        const ledgerRows = [
          ...deals.map((d) => ({
            id: d.id,
            source: "Brand Escrow",
            party: `${d.brandName} → ${d.creatorName}`,
            title: d.campaignTitle,
            currency: d.currency,
            gross: d.amountCents,
            fee: d.platformFeeCents,
            status: d.status,
            date: d.createdAt.slice(0, 10),
          })),
          ...(ecosystem.agencyDeals ?? []).map((d) => ({
            id: d.id,
            source: "Agency Deal (Escrow)",
            party: `${d.brandName} → ${d.rosterMemberNames.join(", ")}`,
            title: d.campaignTitle,
            currency: d.currency,
            gross: d.grossBudgetCents,
            fee: d.platformFeeCents ?? Math.round((d.grossBudgetCents * (ecosystem.agencyPlatformFeePct ?? 3)) / 100),
            status: d.status,
            date: d.createdAt.slice(0, 10),
          })),
          ...(ecosystem.adCampaigns ?? []).map((c) => ({
            id: c.id,
            source: "Business Paid Ads (CPC)",
            party: c.advertiserName,
            title: c.title,
            currency: c.currency,
            gross: c.budgetCents,
            fee: c.budgetCents,
            status: c.status,
            date: c.createdAt.slice(0, 10),
          })),
          ...ecosystem.orders.map((o) => ({
            id: o.id,
            source: "Marketplace Order",
            party: `${o.buyerName} → ${o.creatorName}`,
            title: o.serviceTitle,
            currency: o.currency ?? "USD",
            gross: o.amountCents,
            fee: o.commissionCents,
            status: o.status,
            date: o.createdAt.slice(0, 10),
          })),
        ];

        function exportUnifiedCsv() {
          const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
          const csv = [
            ["ID", "Source", "Party", "Title", "Currency", "Gross", "Fee", "Status", "Date"].map(esc).join(","),
            ...ledgerRows.map((r) => [r.id, r.source, r.party, r.title, r.currency, Math.round(r.gross / 100), Math.round(r.fee / 100), r.status, r.date].map(esc).join(",")),
          ].join("\n");
          const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "degepe-unified-transactions-ledger.csv";
          a.click();
          URL.revokeObjectURL(url);
          showToast("Exported unified transactions ledger CSV!");
        }

        return (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[var(--fg)]">
                  Unified Cross-Panel Transaction Ledger ({ledgerRows.length})
                </h3>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Every Business Deal (Escrow + Paid Ads CPC), Agency Deal &amp; Marketplace/Sell order in one auditable history.
                </p>
              </div>
              <button
                type="button"
                onClick={exportUnifiedCsv}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Export Ledger CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[10.5px] font-extrabold uppercase text-[var(--fg-muted)]">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Source</th>
                    <th className="py-2 pr-3">Transaction</th>
                    <th className="py-2 pr-3">Party</th>
                    <th className="py-2 pr-3 text-right">Gross</th>
                    <th className="py-2 pr-3 text-right">Fee</th>
                    <th className="py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {ledgerRows.map((r) => (
                    <tr key={`${r.source}-${r.id}`} className="border-b border-[var(--border)]/60 last:border-b-0">
                      <td className="py-2.5 pr-3 tabular-nums text-[var(--fg-muted)] whitespace-nowrap">{r.date}</td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
                          {r.source}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 font-bold text-[var(--fg)]">{r.title}</td>
                      <td className="py-2.5 pr-3 text-[var(--fg-muted)]">{r.party}</td>
                      <td className="py-2.5 pr-3 text-right font-extrabold tabular-nums text-[var(--fg)] whitespace-nowrap">
                        {formatCampaignMoney(r.gross, r.currency)}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-bold tabular-nums text-emerald-600 whitespace-nowrap">
                        {formatCampaignMoney(r.fee, r.currency)}
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        <span className="rounded-full bg-slate-500/15 px-2 py-0.5 text-[10px] font-bold text-[var(--fg)]">
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {viewMode === "ORDERS" && (
        <div className="space-y-2.5">
          {ecosystem.orders.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--fg-muted)]">
              No marketplace orders yet.
            </div>
          ) : (
            ecosystem.orders.map((o) => {
              const cur = o.currency ?? "USD";
              return (
                <div
                  key={o.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-extrabold text-[var(--fg)]">
                      <span className="font-mono text-[10px] text-[var(--fg-muted)] mr-2">{o.id}</span>
                      {o.serviceTitle}
                    </p>
                    <p className="text-[11px] text-[var(--fg-muted)]">
                      <strong className="text-[var(--fg)]">{o.buyerName}</strong> →{" "}
                      <strong className="text-[var(--fg)]">{o.creatorName}</strong> · {o.createdAt}
                    </p>
                    {o.note && <p className="text-[11px] text-[var(--fg-muted)]">Note: {o.note}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="font-extrabold tabular-nums text-[var(--fg)]">
                        {formatCampaignMoney(o.amountCents, cur)}
                      </p>
                      <p className="text-[10px] text-[var(--fg-muted)]">
                        Fee: {formatCampaignMoney(o.commissionCents, cur)}
                      </p>
                    </div>
                    <select
                      aria-label={`Order ${o.id} status`}
                      value={o.status}
                      onChange={(e) => {
                        updateOrderStatus(o.id, e.target.value as MarketplaceOrder["status"]);
                        showToast(`Order ${o.id} updated to ${e.target.value}.`);
                      }}
                      className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--fg)]"
                    >
                      <option value="INQUIRY">INQUIRY</option>
                      <option value="ACCEPTED">ACCEPTED</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="SUBMITTED">SUBMITTED</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="DISPUTED">DISPUTED</option>
                    </select>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {viewMode === "SERVICES" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ecosystem.services.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--fg-muted)]">
              No marketplace services published yet.
            </div>
          ) : (
            ecosystem.services.map((srv) => (
              <div
                key={srv.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <p className="font-extrabold text-[var(--fg)] truncate">{srv.title}</p>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    {srv.creatorName} · {srv.platform} · {srv.deliveryDays} days · {srv.revisions} rev
                  </p>
                  <p className="font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                    {formatCampaignMoney(srv.priceCents, srv.currency ?? "USD")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    deleteService(srv.id);
                    showToast(`Removed service "${srv.title}".`);
                  }}
                  aria-label="Delete service"
                  className="shrink-0 rounded-lg border border-rose-500/30 p-1.5 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {viewMode === "ESCROW" && (
        <div className="space-y-5">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
            <Wallet className="h-3.5 w-3.5 text-blue-500" /> Active in Escrow
          </p>
          <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)] mt-1">
            {activeEscrowCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-amber-500" /> Payouts Queued
          </p>
          <p className="text-2xl font-extrabold tabular-nums text-amber-600 mt-1">
            {readyForPayoutCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
            <AlertTriangle className="h-3.5 w-3.5 text-rose-500" /> Disputed
          </p>
          <p className="text-2xl font-extrabold tabular-nums text-rose-600 mt-1">
            {disputedCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Completed Payouts
          </p>
          <p className="text-2xl font-extrabold tabular-nums text-emerald-600 mt-1">
            {releasedCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
            <Banknote className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} /> Fee Earned
          </p>
          <p className="text-sm font-extrabold tabular-nums text-[var(--fg)] mt-1">
            {formatCampaignMoney(feeUsd, "USD")} · {formatCampaignMoney(feeInr, "INR")}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            "ALL",
            "APPROVED_PAYOUT_PENDING",
            "DISPUTED",
            "WORK_SUBMITTED",
            "FUNDED_IN_ESCROW",
            "PENDING_FUNDING",
            "RELEASED_TO_CREATOR",
            "REFUNDED",
          ] as const
        ).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={`rounded-xl px-3 py-1.5 text-[11px] font-bold cursor-pointer transition-colors ${
              filter === s
                ? "bg-[var(--accent)] text-white"
                : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            {s === "ALL" ? `All (${deals.length})` : STATUS_META[s].label}
          </button>
        ))}
      </div>

      {/* Deals List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-xs text-[var(--fg-muted)]">
          No escrow deals in this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((deal) => {
            const meta = STATUS_META[deal.status];
            return (
              <div
                key={deal.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] font-bold text-[var(--fg-muted)]">
                        {deal.id}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold ${meta.badgeClass}`}>
                        {meta.label}
                      </span>
                      <span className="rounded-md bg-[var(--bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
                        {deal.platform} · {deal.currency}
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold text-[var(--fg)]">
                      {deal.campaignTitle}
                    </h3>
                    <p className="text-xs text-[var(--fg-muted)]">
                      <strong className="text-[var(--fg)]">{deal.brandName}</strong> →{" "}
                      <strong className="text-[var(--fg)]">{deal.creatorName}</strong>
                      {deal.creatorHandle ? ` (${deal.creatorHandle})` : ""}
                      {deal.paymentReference ? ` · Ref: ${deal.paymentReference}` : ""}
                    </p>
                  </div>

                  {/* Financial Breakdown */}
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5 text-center text-[11px] shrink-0">
                    <div className="px-2">
                      <p className="text-[10px] font-semibold text-[var(--fg-muted)]">Total</p>
                      <p className="font-extrabold tabular-nums text-[var(--fg)]">
                        {formatCampaignMoney(deal.amountCents, deal.currency)}
                      </p>
                    </div>
                    <div className="px-2 border-x border-[var(--border)]">
                      <p className="text-[10px] font-semibold text-[var(--fg-muted)]">
                        Fee ({deal.platformFeePct}%)
                      </p>
                      <p className="font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                        {formatCampaignMoney(deal.platformFeeCents, deal.currency)}
                      </p>
                    </div>
                    <div className="px-2">
                      <p className="text-[10px] font-semibold text-[var(--fg-muted)]">Creator Net</p>
                      <p className="font-extrabold tabular-nums text-emerald-600">
                        {formatCampaignMoney(deal.creatorNetCents, deal.currency)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Proof / Dispute Details */}
                {(deal.proofUrl || deal.proofNote || deal.disputeReason) && (
                  <div className="rounded-xl bg-[var(--bg)] p-3 text-xs space-y-1.5">
                    {deal.proofUrl && (
                      <a
                        href={deal.proofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-bold hover:underline"
                        style={{ color: "var(--accent)" }}
                      >
                        View Live Promotion Proof <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {deal.proofNote && (
                      <p className="text-[var(--fg-muted)]">
                        <strong className="text-[var(--fg)]">Creator Note:</strong> {deal.proofNote}
                      </p>
                    )}
                    {deal.disputeReason && (
                      <p className="text-rose-600 font-semibold">
                        <strong>Dispute Reason:</strong> {deal.disputeReason}
                      </p>
                    )}
                  </div>
                )}

                {/* Admin Actions */}
                {deal.status !== "RELEASED_TO_CREATOR" && deal.status !== "REFUNDED" ? (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border)]">
                    <input
                      value={adminNotes[deal.id] ?? deal.adminNote ?? ""}
                      onChange={(e) =>
                        setAdminNotes((prev) => ({ ...prev, [deal.id]: e.target.value }))
                      }
                      placeholder="Admin verification / payout reference note..."
                      className="flex-1 min-w-[200px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--fg)]"
                    />
                    {deal.status === "PENDING_FUNDING" && (
                      <button
                        type="button"
                        onClick={() => handleAction(deal, "VERIFY_DEPOSIT")}
                        className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Verify Deposit
                      </button>
                    )}
                    {(deal.status === "APPROVED_PAYOUT_PENDING" ||
                      deal.status === "WORK_SUBMITTED" ||
                      deal.status === "DISPUTED") && (
                      <button
                        type="button"
                        onClick={() => handleAction(deal, "RELEASE")}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                      >
                        <Banknote className="h-3.5 w-3.5" /> Release Payout
                      </button>
                    )}
                    {deal.status !== "PENDING_FUNDING" && (
                      <button
                        type="button"
                        onClick={() => handleAction(deal, "REFUND")}
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Refund Brand
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)] text-[11px] text-[var(--fg-muted)]">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      {deal.status === "RELEASED_TO_CREATOR" ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-zinc-500" />
                      )}
                      Settled {deal.settledAt ? new Date(deal.settledAt).toLocaleString() : ""}
                    </span>
                    {deal.adminNote && (
                      <span className="font-semibold text-[var(--fg)]">
                        Admin Note: {deal.adminNote}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
        </div>
      )}
    </div>
  );
}
