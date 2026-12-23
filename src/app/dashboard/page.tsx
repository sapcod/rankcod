"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Plus,
  ExternalLink,
  ShieldCheck,
  Download,
  Heart,
  ThumbsUp,
  Settings,
  X,
  ArrowUpRight,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { INITIAL_CATEGORIES, PLATFORM_GROUPS } from "@/data/catalog";
import { AuthGuard } from "@/components/auth-guard";
import { formatUsdCents, formatCurrencyMinor, cn } from "@/lib/utils";

const ALL_PLATFORMS = PLATFORM_GROUPS.flatMap((g) => g.items);

export default function DashboardPage() {
  return (
    <AuthGuard allowedRoles={["ADMIN", "CREATOR", "USER"]}>
      <DashboardContent />
    </AuthGuard>
  );
}

function DashboardContent() {
  const { state, addListing } = useDemoStore();
  const { engagement, toggleFollow } = useEngagementStore();
  const [tab, setTab] = useState<"accounts" | "following" | "transactions">("accounts");
  const [showAddModal, setShowAddModal] = useState(false);

  const [newAcc, setNewAcc] = useState({
    displayName: "",
    platform: "Instagram",
    handle: "",
    publicUrl: "",
    title: "",
    categorySlug: INITIAL_CATEGORIES[0].slug,
    countryCode: "IN",
  });

  const myListings = useMemo(
    () => state.listings.filter((l) => l.ownerEmail === state.currentUserEmail),
    [state.listings, state.currentUserEmail]
  );

  const myTransactions = useMemo(
    () => state.transactions.filter((t) => t.userEmail === state.currentUserEmail),
    [state.transactions, state.currentUserEmail]
  );

  const followedListings = useMemo(
    () => state.listings.filter((l) => engagement.followedListingIds.includes(l.id)),
    [state.listings, engagement.followedListingIds]
  );

  const totalSpendCents = myTransactions
    .filter((t) => t.status === "SUCCEEDED")
    .reduce((acc, t) => acc + t.amountUsdCents, 0);

  const totalVotesReceived = myListings.reduce(
    (sum, l) => sum + (engagement.listingVotes[l.id] ?? 0),
    0
  );

  function handleAddAccount(e: React.FormEvent) {
    e.preventDefault();
    const cat = INITIAL_CATEGORIES.find((c) => c.slug === newAcc.categorySlug) ?? INITIAL_CATEGORIES[0];
    addListing({
      displayName: newAcc.displayName,
      title: newAcc.title || `${newAcc.platform} creator profile`,
      description: `Promoted ${newAcc.platform} account (${newAcc.handle}).`,
      platform: newAcc.platform,
      handle: newAcc.handle || newAcc.publicUrl,
      category: cat.name,
      categorySlug: cat.slug,
      countryCode: newAcc.countryCode,
      publicUrl: newAcc.publicUrl,
      autoApprove: true,
    });
    setNewAcc({
      displayName: "",
      platform: "Instagram",
      handle: "",
      publicUrl: "",
      title: "",
      categorySlug: INITIAL_CATEGORIES[0].slug,
      countryCode: "IN",
    });
    setShowAddModal(false);
  }

  function exportCsv() {
    const header = "Invoice,Account,Platform,Arena,Gateway,Status,AmountUSD,Currency,Date\n";
    const rows = myTransactions
      .map(
        (t) =>
          `${t.invoiceNumber},"${t.listingName}","${t.platform}",${t.arena},${t.gateway},${t.status},${(t.amountUsdCents / 100).toFixed(2)},${t.checkoutCurrency},${t.createdAt}`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "transactions.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      {/* Minimal Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
            Creator &amp; User Panel
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--fg)]">
            Welcome back
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">{state.currentUserEmail}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/account/security"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
          >
            <Settings className="h-3.5 w-3.5" /> Security
          </Link>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Plus className="h-4 w-4" /> Add Account
          </button>
        </div>
      </div>

      {/* Minimal 4-Stat Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--fg-muted)]">My Accounts</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--fg)]">{myListings.length}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--fg-muted)]">Free Votes Received</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--fg)]">{totalVotesReceived}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--fg-muted)]">Following</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--fg)]">{followedListings.length}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--fg-muted)]">Total Spend (USD)</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums" style={{ color: "var(--accent)" }}>
            {formatUsdCents(totalSpendCents, { compact: true })}
          </p>
        </div>
      </div>

      {/* Clean Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "accounts" as const, label: `My Profiles (${myListings.length})` },
            { id: "following" as const, label: `Following & Votes (${followedListings.length})` },
            { id: "transactions" as const, label: `Payments (${myTransactions.length})` },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  active
                    ? "bg-[#0B1221] text-white dark:bg-white dark:text-[#0B1221]"
                    : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === "transactions" && (
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3.5 py-1.5 text-xs font-semibold hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        )}
      </div>

      {/* Tab 1: My Social Accounts (Minimal Cards) */}
      {tab === "accounts" && (
        <div className="grid gap-4 md:grid-cols-2">
          {myListings.map((acc) => (
            <div
              key={acc.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-sm font-bold text-white",
                      acc.accentColor
                    )}
                  >
                    {acc.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="truncate text-sm font-bold text-[var(--fg)]">{acc.displayName}</h2>
                      {acc.isVerified && <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />}
                    </div>
                    <p className="truncate text-xs text-[var(--fg-muted)]">
                      {acc.platform} · {acc.handle}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#10B981]">
                  {acc.status.replace("_", " ")}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2 border-y border-[var(--border)] py-3 text-center">
                {(["ALL_TIME", "MONTHLY", "WEEKLY", "DAILY"] as const).map((arena) => (
                  <div key={arena}>
                    <p className="text-[10px] text-[var(--fg-muted)]">{arena.replace("_", " ").slice(0, 5)}</p>
                    <p className="text-xs font-bold tabular-nums" style={{ color: "var(--accent)" }}>
                      {formatUsdCents(acc.bids[arena], { compact: true })}
                    </p>
                  </div>
                ))}
                <div>
                  <p className="text-[10px] text-[var(--fg-muted)]">Votes</p>
                  <p className="text-xs font-bold tabular-nums text-[var(--fg)]">
                    {engagement.listingVotes[acc.id] ?? 0}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <a
                  href={acc.publicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
                >
                  Open <ExternalLink className="h-3 w-3" />
                </a>
                <Link
                  href={`/checkout?listing=${acc.id}&arena=all-time&bid=${Math.floor(acc.bids.ALL_TIME / 100) + 1}`}
                  className="inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  Promote <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Following & Votes (Visitor Experience) */}
      {tab === "following" && (
        <div className="space-y-3">
          {followedListings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--fg-muted)]">
              You are not following any creators yet. Click Follow on the leaderboard to build your feed.
            </div>
          ) : (
            followedListings.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-white",
                      item.accentColor
                    )}
                  >
                    {item.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[var(--fg)]">{item.displayName}</p>
                    <p className="truncate text-xs text-[var(--fg-muted)]">
                      {item.platform} · {item.category}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fg-muted)]">
                    <ThumbsUp className="h-3.5 w-3.5" /> {engagement.listingVotes[item.id] ?? 0}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleFollow(item.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1 text-xs font-medium hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    <Heart className="h-3 w-3 fill-rose-500 text-rose-500" /> Following
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Transaction History */}
      {tab === "transactions" && (
        <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-[13px]">
              <thead className="bg-[var(--surface-muted)]/60 text-left text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Invoice</th>
                  <th className="px-4 py-3 font-semibold">Account</th>
                  <th className="px-4 py-3 font-semibold">Arena</th>
                  <th className="px-4 py-3 font-semibold">Gateway</th>
                  <th className="px-4 py-3 font-semibold text-right">Amount</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {myTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-[var(--fg)]">{tx.invoiceNumber}</td>
                    <td className="px-4 py-3 font-medium text-[var(--fg)]">{tx.listingName}</td>
                    <td className="px-4 py-3 text-[var(--fg-muted)]">{tx.arena.replace("_", " ")}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-bold text-white",
                          tx.gateway === "STRIPE" ? "bg-[#635BFF]" : "bg-[#0070BA]"
                        )}
                      >
                        {tx.gateway}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <p className="font-bold text-[var(--fg)]">{formatUsdCents(tx.amountUsdCents)}</p>
                      {tx.checkoutCurrency !== "USD" && (
                        <p className="text-[10px] text-[var(--fg-muted)]">
                          {formatCurrencyMinor(tx.checkoutAmountMinor, tx.checkoutCurrency)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-bold",
                          tx.status === "SUCCEEDED"
                            ? "bg-emerald-500/10 text-[#10B981]"
                            : "bg-amber-500/10 text-amber-600"
                        )}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[var(--fg-muted)] whitespace-nowrap">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Account Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Connect Social Account</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close"
                className="rounded-full p-1 hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddAccount} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <select
                  aria-label="Platform"
                  value={newAcc.platform}
                  onChange={(e) => setNewAcc({ ...newAcc, platform: e.target.value })}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                >
                  {ALL_PLATFORMS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <select
                  aria-label="Category"
                  value={newAcc.categorySlug}
                  onChange={(e) => setNewAcc({ ...newAcc, categorySlug: e.target.value })}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                >
                  {INITIAL_CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>
              <input
                required
                placeholder="Display Name"
                value={newAcc.displayName}
                onChange={(e) => setNewAcc({ ...newAcc, displayName: e.target.value })}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="@handle or domain"
                value={newAcc.handle}
                onChange={(e) => setNewAcc({ ...newAcc, handle: e.target.value })}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
              <input
                type="url"
                required
                placeholder="https://instagram.com/yourbrand"
                value={newAcc.publicUrl}
                onChange={(e) => setNewAcc({ ...newAcc, publicUrl: e.target.value })}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Short tagline"
                value={newAcc.title}
                onChange={(e) => setNewAcc({ ...newAcc, title: e.target.value })}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-full py-2.5 text-sm font-semibold text-white cursor-pointer"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Save Account
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
