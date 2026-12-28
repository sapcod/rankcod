"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  PauseCircle,
  Play,
  Shield,
  Store,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Zap,
} from "lucide-react";
import { useCreatorStudioStore } from "@/services/creator-studio/store";
import { formatStudioMoney } from "@/services/creator-studio/pricing";
import type { StudioPlanCode, StudioState } from "@/services/creator-studio/types";
import { AdminReferralsPanel } from "@/components/creator-studio/admin-referrals-panel";
import { cn } from "@/lib/utils";

export type AdminStudioSection =
  | "overview"
  | "referrals"
  | "products"
  | "courses"
  | "stores"
  | "orders"
  | "automation"
  | "plans";

export function AdminNativeStudioTab({
  actorEmail = "admin@degepe.com",
  section: controlledSection,
  onSectionChange,
}: {
  actorEmail?: string;
  section?: AdminStudioSection;
  onSectionChange?: (s: AdminStudioSection) => void;
}) {
  const {
    studio,
    setOfferStatus,
    deleteOffer,
    setStoreStatus,
    updateAutomationConfig,
    processPendingOutboxJobs,
    toggleFlag,
    addPlanVersion,
  } = useCreatorStudioStore();

  const [internalSection, setInternalSection] = useState<AdminStudioSection>("overview");
  const active = controlledSection ?? internalSection;
  const setActive = onSectionChange ?? setInternalSection;

  const [newFeeBps, setNewFeeBps] = useState("200");
  const [planCode, setPlanCode] = useState<StudioPlanCode>("PRO");
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  }

  const auto = studio.automationConfig ?? {
    autoApproveOffers: true,
    autoFulfillDownloads: true,
    autoQueueReceiptEmails: true,
    autoCaptureLeads: true,
    autoRunAutoDmMatcher: true,
    autoAcceptPaymentLinks: true,
  };

  const allowedOffers = studio.offers.filter((o) => o.type === "DIGITAL_DOWNLOAD" || o.type === "COURSE");
  const products = allowedOffers.filter((o) => o.type === "DIGITAL_DOWNLOAD");
  const courses = allowedOffers.filter((o) => o.type === "COURSE");
  const storesList = Object.values(studio.stores);
  const storeOrders = studio.orders.filter(
    (o) => o.purpose === "STORE_ORDER" && (o.status === "SUCCEEDED" || o.status === "PARTIALLY_REFUNDED")
  );
  const gmvMinor = storeOrders.reduce((s, o) => s + o.totalPayableMinor, 0);
  const feesMinor = storeOrders.reduce((s, o) => s + o.platformFeeMinor, 0);
  const pendingJobs = studio.outboxJobs.filter((j) => j.status === "PENDING").length;

  function renderOfferTable(list: typeof allowedOffers, emptyLabel: string) {
    if (list.length === 0) {
      return <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] py-10 text-center text-xs text-[var(--fg-muted)]">{emptyLabel}</div>;
    }
    return (
      <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] uppercase tracking-wider text-[var(--fg-muted)]">
              <th className="px-4 py-3">Item</th>
              <th className="px-3 py-3">Creator</th>
              <th className="px-3 py-3">Price</th>
              <th className="px-3 py-3">Files</th>
              <th className="px-3 py-3">Payment Link</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {list.map((o) => {
              const st = studio.stores[o.storeId];
              const fileCount = o.uploadedFiles?.length ?? 0;
              return (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-bold text-[var(--fg)]">
                    <div className="flex items-center gap-2">
                      {o.coverUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={o.coverUrl} alt="" className="h-8 w-10 rounded-md object-cover border border-[var(--border)] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate">{o.title}</p>
                        {o.isFeatured && <span className="text-[10px] font-bold text-amber-600">★ Featured</span>}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-[var(--fg-muted)]">@{st?.handle ?? "store"}</td>
                  <td className="px-3 py-3 font-bold tabular-nums">
                    {o.priceMinor === 0 ? "Free" : formatStudioMoney(o.priceMinor, o.currency, { compact: true })}
                    {o.compareAtPriceMinor && o.compareAtPriceMinor > o.priceMinor && (
                      <p className="text-[10px] line-through font-normal text-[var(--fg-muted)]">
                        {formatStudioMoney(o.compareAtPriceMinor, o.currency, { compact: true })}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3 text-[11px]">
                    {fileCount > 0 ? (
                      <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-bold" style={{ color: "var(--accent)" }}>
                        {fileCount} file{fileCount === 1 ? "" : "s"}
                      </span>
                    ) : o.deliveryUrl ? (
                      <span className="text-sky-600 font-semibold">URL</span>
                    ) : (
                      <span className="text-[var(--fg-muted)]">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3">{o.paymentLinkUrl ? <a href={o.paymentLinkUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-600 font-semibold hover:underline">Link Active ↗</a> : <span className="text-[var(--fg-muted)]">Checkout</span>}</td>
                  <td className="px-3 py-3"><span className={cn("rounded-full px-2 py-0.5 font-bold", o.status === "LIVE" ? "bg-emerald-500/14 text-emerald-700" : "bg-amber-500/14 text-amber-700")}>{o.status}</span></td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button type="button" onClick={() => { setOfferStatus(o.id, "LIVE", actorEmail, true); notify(`Approved "${o.title}"`); }} className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-2 text-white font-bold cursor-pointer"><CheckCircle2 className="h-3 w-3" /> Live</button>
                      <button type="button" onClick={() => { setOfferStatus(o.id, "PAUSED", actorEmail); notify(`Paused "${o.title}"`); }} className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border)] px-2 font-semibold cursor-pointer"><PauseCircle className="h-3 w-3" /> Pause</button>
                      <button type="button" onClick={() => { deleteOffer(o.id, actorEmail); notify(`Deleted "${o.title}"`); }} className="inline-flex h-7 items-center rounded-lg border border-rose-500/30 px-2 text-rose-500 cursor-pointer"><Trash2 className="h-3 w-3" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {toast && (
        <div role="status" className="fixed bottom-6 right-4 z-50 rounded-full bg-[#0B1221] dark:bg-white dark:text-[#0B1221] px-4 py-2 text-xs font-bold text-white shadow-xl">
          {toast}
        </div>
      )}

      {!controlledSection && (
        <div className="flex flex-wrap gap-2">
          {[
            { id: "overview", label: "Overview" },
            { id: "referrals", label: "Refer & Earn" },
            { id: "products", label: `Digital Products (${products.length})` },
            { id: "courses", label: `Courses (${courses.length})` },
            { id: "stores", label: `Stores (${storesList.length})` },
            { id: "orders", label: `Orders (${storeOrders.length})` },
            { id: "automation", label: "Automation" },
            { id: "plans", label: "Plans & Flags" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActive(t.id as AdminStudioSection)}
              className={cn("h-9 rounded-xl px-3.5 text-xs font-bold cursor-pointer border", active === t.id ? "text-white border-transparent" : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)]")}
              style={active === t.id ? { backgroundColor: "var(--accent)" } : undefined}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {active === "overview" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: "Creator Stores", value: storesList.length },
              { label: "Digital Products", value: products.length },
              { label: "Courses", value: courses.length },
              { label: "Store GMV", value: formatStudioMoney(gmvMinor, "INR", { compact: true }) },
              { label: "Platform Fees", value: formatStudioMoney(feesMinor, "INR") },
            ].map((k) => (
              <div key={k.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <p className="text-[11px] font-semibold text-[var(--fg-muted)]">{k.label}</p>
                <p className="mt-1 text-xl font-extrabold tabular-nums text-[var(--fg)]">{k.value}</p>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <h3 className="text-sm font-bold text-[var(--fg)] flex items-center gap-2"><Shield className="h-4 w-4" style={{ color: "var(--accent)" }} /> Unified Studio &amp; Referral Control</h3>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">Manage Digital Products, Courses, Merged Bio Stores, Payment Links, Automation Queue &amp; Refer &amp; Earn analytics directly from this Admin Panel.</p>
          </div>
          <AdminReferralsPanel actorEmail={actorEmail} />
        </div>
      )}

      {active === "referrals" && <AdminReferralsPanel actorEmail={actorEmail} />}
      {active === "products" && renderOfferTable(products, "No digital products yet.")}
      {active === "courses" && renderOfferTable(courses, "No courses yet.")}

      {active === "stores" && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]">
          {storesList.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
              <div className="flex items-center gap-3">
                <Store className="h-5 w-5" style={{ color: "var(--accent)" }} />
                <div>
                  <p className="font-bold text-[var(--fg)]">{s.displayName} <span className="text-xs font-normal text-[var(--fg-muted)]">@{s.handle}</span></p>
                  <p className="text-xs text-[var(--fg-muted)]">{s.ownerEmail} · {s.lifetimeVisits.toLocaleString("en-IN")} visits</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link href={`/bio/${s.handle}`} target="_blank" className="h-8 inline-flex items-center rounded-lg border border-[var(--border)] px-3 text-xs font-semibold">View Bio Store</Link>
                <button type="button" onClick={() => setStoreStatus(s.id, s.status === "LIVE" ? "SUSPENDED" : "LIVE", actorEmail)} className="h-8 rounded-lg px-3 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: s.status === "LIVE" ? "#dc2626" : "#16a34a" }}>{s.status === "LIVE" ? "Suspend" : "Activate"}</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {active === "orders" && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)] text-xs">
          {storeOrders.slice(0, 20).map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div>
                <p className="font-bold text-[var(--fg)]">{o.orderNumber} · @{o.sellerHandle}</p>
                <p className="text-[var(--fg-muted)]">{o.buyerEmail} · {o.items.map((i) => i.title).join(", ")}</p>
              </div>
              <div className="text-right tabular-nums">
                <p className="font-bold text-[var(--fg)]">{formatStudioMoney(o.totalPayableMinor, o.currency, { compact: true })}</p>
                <p className="text-[var(--fg-muted)]">Fee: {formatStudioMoney(o.platformFeeMinor, o.currency)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {active === "automation" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h3 className="text-sm font-bold text-[var(--fg)] flex items-center gap-2"><Zap className="h-4 w-4 text-amber-500" /> Full Platform Automation Rules</h3>
            {[
              { key: "autoApproveOffers" as const, label: "Auto-approve new Digital Products & Courses" },
              { key: "autoAcceptPaymentLinks" as const, label: "Allow direct Payment Links (Razorpay / Stripe / UPI)" },
              { key: "autoFulfillDownloads" as const, label: "Auto-fulfill instant downloads & entitlements" },
              { key: "autoQueueReceiptEmails" as const, label: "Auto-queue buyer receipt emails" },
            ].map((item) => {
              const on = auto[item.key];
              return (
                <button key={item.key} type="button" onClick={() => { updateAutomationConfig({ [item.key]: !on }, actorEmail); notify(`${item.label}: ${!on ? "ON" : "OFF"}`); }} className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-xs font-semibold cursor-pointer">
                  <span>{item.label}</span>
                  {on ? <ToggleRight className="h-6 w-6 text-emerald-500" /> : <ToggleLeft className="h-6 w-6 text-[var(--fg-muted)]" />}
                </button>
              );
            })}
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--fg)]">Outbox Queue</h3>
              <button type="button" onClick={() => { processPendingOutboxJobs(actorEmail); notify("Processed pending queue!"); }} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}><Play className="h-3 w-3" /> Run Now ({pendingJobs})</button>
            </div>
            <div className="divide-y divide-[var(--border)] text-xs max-h-60 overflow-y-auto">
              {studio.outboxJobs.length === 0 ? <p className="py-6 text-center text-[var(--fg-muted)]">All caught up!</p> : studio.outboxJobs.slice(0, 12).map((j) => (
                <div key={j.id} className="flex items-center justify-between py-2">
                  <span><strong>{j.jobType}</strong> · {j.businessKey}</span>
                  <span className="rounded-full px-2 py-0.5 text-[10px] font-bold bg-emerald-500/14 text-emerald-700">{j.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {active === "plans" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-[var(--fg)]">Feature Flags</h3>
            {(Object.keys(studio.flags) as Array<keyof StudioState["flags"]>).map((key) => {
              const on = studio.flags[key];
              return (
                <button key={key} type="button" onClick={() => toggleFlag(key, actorEmail)} className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-semibold cursor-pointer">
                  <span>{key}</span>
                  {on ? <ToggleRight className="h-5 w-5 text-emerald-500" /> : <ToggleLeft className="h-5 w-5 text-[var(--fg-muted)]" />}
                </button>
              );
            })}
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h3 className="text-sm font-bold text-[var(--fg)]">Create Plan Version</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const existing = studio.planVersions.filter((p) => p.code === planCode);
                const maxVer = Math.max(0, ...existing.map((p) => p.version));
                const latest = existing[0] ?? studio.planVersions[0];
                addPlanVersion({ ...latest, code: planCode, version: maxVer + 1, platformFeeBps: Math.max(0, Math.min(2000, Number(newFeeBps) || 200)), isActive: true }, actorEmail);
                notify(`Published ${planCode} v${maxVer + 1}`);
              }}
              className="flex flex-wrap gap-2"
            >
              <select value={planCode} onChange={(e) => setPlanCode(e.target.value as StudioPlanCode)} className="h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs">
                <option value="FREE">FREE</option>
                <option value="PRO">PRO</option>
                <option value="AGENCY">AGENCY</option>
              </select>
              <input type="number" value={newFeeBps} onChange={(e) => setNewFeeBps(e.target.value)} className="h-9 w-24 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs" />
              <button type="submit" className="h-9 rounded-lg px-3.5 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>Save Version</button>
            </form>
            <div className="divide-y divide-[var(--border)] text-xs">
              {studio.planVersions.map((p) => (
                <div key={`${p.code}-${p.version}`} className="flex justify-between py-2">
                  <span className="font-semibold">{p.name} v{p.version}</span>
                  <span className="tabular-nums text-[var(--fg-muted)]">{formatStudioMoney(p.priceMonthlyMinor, "INR", { compact: true })}/mo · {p.platformFeeBps / 100}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
