"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Link2,
  Plus,
  ExternalLink,
  Eye,
  EyeOff,
  Check,
  Sparkles,
  Megaphone,
  Pause,
  Play,
  Download,
  CreditCard,
  AlertCircle,
} from "lucide-react";
import {
  usePlatformStore,
  type BioTemplateId,
  type CreatorBioPageState,
} from "@/lib/platform-store";
import { useDemoStore } from "@/lib/demo-store";
import { useLocalAuth } from "@/lib/client-auth";
import {
  SUBSCRIPTION_PLANS,
  getEffectiveAccountLimit,
  getPlanByTier,
  type SubscriptionTier,
} from "@/services/subscriptions";
import { computeEffectiveCpcCents } from "@/services/cpc";
import { PLATFORM_GROUPS } from "@/data/catalog";
import { formatUsdCents, cn } from "@/lib/utils";

const ALL_PLATFORMS = PLATFORM_GROUPS.flatMap((g) => g.items);

export function CreatorBioBuilderTab() {
  const { user } = useLocalAuth();
  const { platform, getSubscription, saveBioPage, addBioLink } = usePlatformStore();
  const ownerEmail = user?.email ?? "creator@degepe.com";
  const sub = getSubscription(ownerEmail);
  const plan = getPlanByTier(sub.tier);
  const accountLimit = getEffectiveAccountLimit(sub.tier);

  const existingPage =
    Object.values(platform.bioPages).find((p) => p.ownerEmail === ownerEmail) ??
    platform.bioPages["creator-demo"];

  const [username, setUsername] = useState(existingPage?.username ?? "creator-demo");
  const [displayName, setDisplayName] = useState(existingPage?.displayName ?? "My Creator Bio");
  const [headline, setHeadline] = useState(existingPage?.headline ?? "All my channels in one link");
  const [bioText, setBioText] = useState(existingPage?.bio ?? "");
  const [template, setTemplate] = useState<BioTemplateId>(existingPage?.template ?? "MINIMAL");
  const [published, setPublished] = useState(existingPage?.published ?? true);
  const [hideBranding, setHideBranding] = useState(existingPage?.hideBranding ?? false);

  const [newPlatform, setNewPlatform] = useState("YouTube");
  const [newLabel, setNewLabel] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const activeBio = platform.bioPages[username] ?? existingPage;
  const links = activeBio?.links ?? [];
  const visibleCount = links.filter((l) => l.isVisible).length;
  const hiddenCount = links.length - visibleCount;

  function flash(ok: boolean, text: string) {
    setMsg({ ok, text });
    setTimeout(() => setMsg(null), 2800);
  }

  function handleSaveBio(e: React.FormEvent) {
    e.preventDefault();
    const safeSlug = username.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-") || "creator-demo";
    const updated: CreatorBioPageState = {
      username: safeSlug,
      ownerEmail,
      displayName: displayName.trim() || "Creator",
      headline: headline.trim(),
      bio: bioText.trim(),
      initials: (displayName.trim() || "CR").slice(0, 2).toUpperCase(),
      accentColor: existingPage?.accentColor ?? "from-emerald-500 to-teal-600",
      coverGradient: existingPage?.coverGradient ?? "from-slate-900 via-indigo-950 to-slate-800",
      template: plan.allowsCustomTemplate ? template : "MINIMAL",
      hideBranding: plan.allowsRemoveBranding ? hideBranding : false,
      published,
      categorySlug: existingPage?.categorySlug ?? "technology-developers",
      countryCode: existingPage?.countryCode ?? "IN",
      links: links,
      updatedAt: new Date().toISOString(),
    };
    saveBioPage(updated);
    setUsername(safeSlug);
    flash(true, `Bio page saved at /bio/${safeSlug}`);
  }

  function handleAddLink(e: React.FormEvent) {
    e.preventDefault();
    if (!newLabel.trim() || !newUrl.trim()) {
      flash(false, "Please enter a link label and valid https:// URL.");
      return;
    }
    if (!/^https?:\/\//i.test(newUrl.trim())) {
      flash(false, "Only http:// or https:// links are permitted.");
      return;
    }
    const res = addBioLink(activeBio.username, ownerEmail, {
      platform: newPlatform,
      label: newLabel.trim(),
      url: newUrl.trim(),
    });
    if (!res.ok) {
      flash(false, res.error ?? "Plan limit reached.");
      return;
    }
    setNewLabel("");
    setNewUrl("");
    flash(true, "Added social link to Bio Page.");
  }

  function toggleLinkVisibility(linkId: string) {
    if (!activeBio) return;
    const target = activeBio.links.find((l) => l.id === linkId);
    if (!target) return;
    if (!target.isVisible && visibleCount >= accountLimit) {
      flash(false, `Your ${plan.name} plan allows up to ${accountLimit} visible links.`);
      return;
    }
    saveBioPage({
      ...activeBio,
      links: activeBio.links.map((l) =>
        l.id === linkId ? { ...l, isVisible: !l.isVisible } : l
      ),
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Editor */}
      <div className="lg:col-span-3 space-y-5">
        {msg && (
          <div
            role="status"
            className={cn(
              "flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold",
              msg.ok
                ? "border-emerald-500/30 bg-emerald-500/10 text-[#10B981]"
                : "border-rose-500/30 bg-rose-500/10 text-rose-500"
            )}
          >
            {msg.ok ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            {msg.text}
          </div>
        )}

        <form
          onSubmit={handleSaveBio}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--fg)]">Bio Page Builder</h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Plan: <strong>{plan.name}</strong> ({visibleCount} / {plan.maxSocialAccounts ?? "∞"} active links)
              </p>
            </div>
            <Link
              href={`/bio/${activeBio?.username ?? username}`}
              className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
              style={{ color: "var(--accent)" }}
            >
              Open Live Bio <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="bio-username" className="text-xs font-semibold text-[var(--fg-muted)]">
                Bio URL Slug
              </label>
              <input
                id="bio-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
              />
            </div>
            <div>
              <label htmlFor="bio-display" className="text-xs font-semibold text-[var(--fg-muted)]">
                Display Name
              </label>
              <input
                id="bio-display"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="bio-headline" className="text-xs font-semibold text-[var(--fg-muted)]">
              Headline
            </label>
            <input
              id="bio-headline"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
            />
          </div>

          <div>
            <label htmlFor="bio-desc" className="text-xs font-semibold text-[var(--fg-muted)]">
              Short Bio
            </label>
            <textarea
              id="bio-desc"
              rows={2}
              value={bioText}
              onChange={(e) => setBioText(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-sm text-[var(--fg)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-2 font-medium text-[var(--fg)] cursor-pointer">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
                className="rounded"
              />
              Published
            </label>
            <label
              className={cn(
                "inline-flex items-center gap-2 font-medium",
                plan.allowsRemoveBranding ? "text-[var(--fg)] cursor-pointer" : "text-[var(--fg-muted)] opacity-60"
              )}
            >
              <input
                type="checkbox"
                disabled={!plan.allowsRemoveBranding}
                checked={plan.allowsRemoveBranding && hideBranding}
                onChange={(e) => setHideBranding(e.target.checked)}
                className="rounded"
              />
              Hide Degepe footer (Pro+)
            </label>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-[var(--fg-muted)]">
              Template {plan.allowsCustomTemplate ? "" : "(Upgrade to Pro to unlock all)"}
            </p>
            <div className="flex flex-wrap gap-2">
              {(["MINIMAL", "EDITORIAL", "GRID", "ACCENT"] as BioTemplateId[]).map((tpl) => {
                const locked = !plan.allowsCustomTemplate && tpl !== "MINIMAL";
                return (
                  <button
                    key={tpl}
                    type="button"
                    disabled={locked}
                    onClick={() => setTemplate(tpl)}
                    className={cn(
                      "rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-45",
                      template === tpl
                        ? "border-transparent text-white"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]"
                    )}
                    style={template === tpl ? { backgroundColor: "var(--accent)" } : undefined}
                  >
                    {tpl}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="h-10 rounded-xl px-5 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Save Bio Settings
          </button>
        </form>

        {/* Add Social Account Link */}
        <form
          onSubmit={handleAddLink}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-[var(--fg)]">Add Connected Social Account</h3>
          <div className="grid gap-2.5 sm:grid-cols-3">
            <select
              aria-label="Social platform"
              value={newPlatform}
              onChange={(e) => setNewPlatform(e.target.value)}
              className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--fg)]"
            >
              {ALL_PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <input
              placeholder="Label (e.g. YouTube)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
            />
            <input
              placeholder="https://..."
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Plus className="h-3.5 w-3.5" /> Add Link
          </button>
          {hiddenCount > 0 && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400">
              {hiddenCount} extra link(s) are safely preserved &amp; hidden by your current plan limit. Upgrade anytime to restore them.
            </p>
          )}
        </form>

        {/* Link List */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]">
          {links.map((link) => (
            <div key={link.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
              <div className="min-w-0">
                <p className={cn("font-bold truncate", link.isVisible ? "text-[var(--fg)]" : "text-[var(--fg-muted)] line-through")}>
                  {link.label}
                </p>
                <p className="truncate text-[var(--fg-muted)]">
                  {link.platform} · {link.clicks} clicks
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleLinkVisibility(link.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--fg)] cursor-pointer"
              >
                {link.isVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                {link.isVisible ? "Visible" : "Hidden"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Live Preview */}
      <div className="lg:col-span-2">
        <div className="sticky top-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 text-center space-y-4">
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--fg-muted)]">
            <Link2 className="h-3 w-3" /> Live Preview · {template}
          </span>
          <div className={cn("h-20 rounded-2xl bg-gradient-to-r", activeBio?.coverGradient ?? "from-slate-800 to-indigo-900")} />
          <div className="-mt-10 mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-[var(--surface)] bg-gradient-to-br from-emerald-500 to-teal-600 text-base font-extrabold text-white">
            {(displayName || "CR").slice(0, 2).toUpperCase()}
          </div>
          <div>
            <p className="text-base font-bold text-[var(--fg)]">{displayName}</p>
            <p className="text-xs text-[var(--fg-muted)]">{headline}</p>
          </div>
          <div className={cn(template === "GRID" ? "grid grid-cols-2 gap-2" : "space-y-2")}>
            {links.filter((l) => l.isVisible).map((l) => (
              <div
                key={l.id}
                className={cn(
                  "rounded-xl border px-3 py-2 text-xs font-semibold truncate",
                  template === "ACCENT"
                    ? "border-transparent text-white"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]"
                )}
                style={template === "ACCENT" ? { backgroundColor: "var(--accent)" } : undefined}
              >
                {l.label}
              </div>
            ))}
          </div>
          {!hideBranding && (
            <p className="text-[10px] text-[var(--fg-muted)]">Powered by Degepe</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function CreatorSubscriptionTab() {
  const { user } = useLocalAuth();
  const { getSubscription, changeSubscriptionPlan, cancelSubscription } = usePlatformStore();
  const ownerEmail = user?.email ?? "creator@degepe.com";
  const sub = getSubscription(ownerEmail);
  const currentPlan = getPlanByTier(sub.tier);
  const [notice, setNotice] = useState<string | null>(null);

  function pick(tier: SubscriptionTier) {
    changeSubscriptionPlan(ownerEmail, tier);
    setNotice(`Switched to ${getPlanByTier(tier).name}. Excess links are safely preserved.`);
    setTimeout(() => setNotice(null), 2800);
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-[#10B981]">
          {notice}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" style={{ color: "var(--accent)" }} />
            <h2 className="text-base font-bold text-[var(--fg)]">Current Plan: {currentPlan.name}</h2>
            <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
              {sub.status}
            </span>
          </div>
          <p className="text-xs text-[var(--fg-muted)]">
            {formatUsdCents(currentPlan.priceMonthlyUsdCents, { compact: true })}/mo · Up to{" "}
            {currentPlan.maxSocialAccounts ?? "unlimited (fair usage)"} social accounts
          </p>
        </div>

        {sub.tier !== "FREE" && sub.status === "ACTIVE" && (
          <button
            type="button"
            onClick={() => {
              cancelSubscription(ownerEmail);
              setNotice("Subscription cancelled (local preview).");
            }}
            className="h-9 rounded-xl border border-rose-400/40 px-4 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer"
          >
            Cancel Plan
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isCurrent = sub.tier === plan.id && sub.status === "ACTIVE";
          return (
            <div
              key={plan.id}
              className={cn(
                "flex flex-col justify-between rounded-2xl border p-5 space-y-4",
                plan.recommended ? "border-[var(--accent)] bg-[var(--surface-tint-1)]" : "border-[var(--border)] bg-[var(--surface)]"
              )}
            >
              <div className="space-y-2">
                <p className="text-sm font-bold text-[var(--fg)]">{plan.name}</p>
                <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">
                  {formatUsdCents(plan.priceMonthlyUsdCents, { compact: true })}
                  <span className="text-xs font-normal text-[var(--fg-muted)]">/mo</span>
                </p>
                <p className="text-xs text-[var(--fg-muted)]">
                  {plan.maxSocialAccounts === null ? "Unlimited (fair usage)" : `Up to ${plan.maxSocialAccounts} accounts`}
                </p>
              </div>
              <button
                type="button"
                disabled={isCurrent}
                onClick={() => pick(plan.id)}
                className={cn(
                  "h-9 w-full rounded-xl text-xs font-bold cursor-pointer disabled:cursor-default",
                  isCurrent
                    ? "bg-[var(--surface-muted)] text-[var(--fg-muted)]"
                    : "text-white hover:opacity-90"
                )}
                style={!isCurrent ? { backgroundColor: "var(--accent)" } : undefined}
              >
                {isCurrent ? "Active" : `Select ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CreatorCpcTab() {
  const { user } = useLocalAuth();
  const { state } = useDemoStore();
  const { platform, createCpcCampaign, setCpcCampaignStatus } = usePlatformStore();
  const ownerEmail = user?.email ?? "creator@degepe.com";

  const [selectedListingId, setSelectedListingId] = useState(state.listings[0]?.id ?? "");
  const [selectedPkgId, setSelectedPkgId] = useState(platform.cpcPackages[1]?.id ?? "cpc-starter");
  const [notice, setNotice] = useState<string | null>(null);

  const myCampaigns = platform.cpcCampaigns.filter(
    (c) => user?.role === "ADMIN" || c.ownerEmail === ownerEmail
  );

  function handleLaunch(e: React.FormEvent) {
    e.preventDefault();
    const listing = state.listings.find((l) => l.id === selectedListingId) ?? state.listings[0];
    if (!listing) return;
    const res = createCpcCampaign({
      ownerEmail,
      listingId: listing.id,
      listingSlug: listing.slug,
      displayName: listing.displayName,
      title: listing.title,
      platform: listing.platform,
      category: listing.category,
      categorySlug: listing.categorySlug,
      initials: listing.initials,
      accentColor: listing.accentColor,
      packageId: selectedPkgId,
    });
    if (res.ok) {
      setNotice(`Launched CPC campaign for ${listing.displayName} (${res.campaign?.totalCredits.toLocaleString()} credits).`);
      setTimeout(() => setNotice(null), 3000);
    }
  }

  function exportCpcCsv() {
    const header = "Campaign,Package,TotalCredits,RemainingCredits,ValidClicks,RejectedClicks,Status\n";
    const rows = myCampaigns
      .map(
        (c) =>
          `"${c.displayName}","${c.packageName}",${c.totalCredits},${c.remainingCredits},${c.validClicks},${c.rejectedClicks},${c.status}`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cpc-campaigns.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-[#10B981]">
          {notice}
        </div>
      )}

      {/* Package Picker */}
      <form
        onSubmit={handleLaunch}
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--fg)] flex items-center gap-2">
              <Megaphone className="h-4 w-4" style={{ color: "var(--accent)" }} />
              Featured Creator CPC Campaigns
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Clearly labeled &ldquo;Sponsored&rdquo; placements on Organic Discovery. Pay only for verified clicks.
            </p>
          </div>
          <button
            type="button"
            onClick={exportCpcCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {platform.cpcPackages
            .filter((p) => p.isActive)
            .map((pkg) => {
              const active = selectedPkgId === pkg.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedPkgId(pkg.id)}
                  className={cn(
                    "rounded-2xl border p-4 text-left transition-all cursor-pointer",
                    active
                      ? "border-[var(--accent)] bg-[var(--surface-tint-1)]"
                      : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]/40"
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[var(--fg)]">{pkg.name}</span>
                    {pkg.badge && (
                      <span
                        className="rounded-md px-1.5 py-0.5 text-[9px] font-bold"
                        style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                      >
                        {pkg.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xl font-extrabold tabular-nums text-[var(--fg)]">
                    {formatUsdCents(pkg.priceUsdCents, { compact: true })}
                  </p>
                  <p className="text-xs font-semibold" style={{ color: "var(--accent)" }}>
                    {pkg.clickCredits.toLocaleString()} click credits
                  </p>
                  <p className="mt-0.5 text-[10px] text-[var(--fg-muted)]">
                    ~{computeEffectiveCpcCents(pkg.priceUsdCents, pkg.clickCredits)}¢ / click
                  </p>
                </button>
              );
            })}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <select
            aria-label="Select creator listing to boost"
            value={selectedListingId}
            onChange={(e) => setSelectedListingId(e.target.value)}
            className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--fg)]"
          >
            {state.listings.slice(0, 20).map((l) => (
              <option key={l.id} value={l.id}>
                {l.displayName} ({l.platform})
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="h-10 rounded-xl px-5 text-xs font-bold text-white cursor-pointer hover:opacity-90 whitespace-nowrap"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Sparkles className="inline h-3.5 w-3.5 mr-1" />
            Launch CPC Campaign (Preview)
          </button>
        </div>
      </form>

      {/* Active Campaigns */}
      <div className="space-y-2.5">
        {myCampaigns.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--fg-muted)]">
            No CPC campaigns launched yet.
          </div>
        ) : (
          myCampaigns.map((c) => {
            const pct = Math.round(((c.totalCredits - c.remainingCredits) / Math.max(1, c.totalCredits)) * 100);
            return (
              <div
                key={c.id}
                className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-[var(--fg)]">{c.displayName}</p>
                    <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-muted)]">
                      {c.packageName}
                    </span>
                    <span
                      className={cn(
                        "rounded-md px-2 py-0.5 text-[10px] font-bold",
                        c.status === "ACTIVE"
                          ? "bg-emerald-500/15 text-[#10B981]"
                          : "bg-amber-500/15 text-amber-600"
                      )}
                    >
                      {c.status}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--fg-muted)] tabular-nums">
                    <strong>{c.remainingCredits.toLocaleString()}</strong> / {c.totalCredits.toLocaleString()} credits left ·{" "}
                    {c.validClicks} valid clicks · {c.rejectedClicks} rejected ({pct}% used)
                  </p>
                </div>

                {c.status === "ACTIVE" || c.status === "PAUSED" ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCpcCampaignStatus(c.id, c.status === "ACTIVE" ? "PAUSED" : "ACTIVE")
                    }
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-semibold text-[var(--fg)] cursor-pointer"
                  >
                    {c.status === "ACTIVE" ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {c.status === "ACTIVE" ? "Pause" : "Resume"}
                  </button>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
