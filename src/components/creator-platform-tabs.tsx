"use client";

import { useState, useEffect, useMemo } from "react";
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
  RefreshCw,
  ShieldCheck,
  MousePointerClick,
  Activity,
  BarChart3,
  Trash2,
} from "lucide-react";
import {
  usePlatformStore,
  type BioTemplateId,
  type BioLinkItem,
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
import { PlatformIcon } from "@/components/creator-media";
import { formatUsdCents, cn } from "@/lib/utils";

const ALL_PLATFORMS = [...PLATFORM_GROUPS.flatMap((g) => g.items), "Website"];

const CPC_PACKAGE_DETAILS: Record<
  string,
  { placement: string; targeting: string; support: string; features: string[] }
> = {
  "cpc-starter": {
    placement: "Discovery Feed (Standard)",
    targeting: "Platform + Country",
    support: "Standard Email",
    features: [
      "1,000 verified human click credits",
      "Labeled 'Sponsored' card in Creators Directory",
      "Signed impression token verification",
      "Automatic bot & crawler exclusion",
      "Duplicate click dedup window protection",
      "Live pause / resume campaign control",
    ],
  },
  "cpc-growth": {
    placement: "Top Discovery Rotation",
    targeting: "Category + Platform + Region",
    support: "Priority Queue",
    features: [
      "2,500 verified human click credits",
      "Priority rotation in featured discovery slots",
      "Real-time CTR & valid vs rejected analytics",
      "Self-click exclusion (zero owner charges)",
      "CSV campaign & click-ledger export",
      "Automatic credit restoration on fraud",
    ],
  },
  "cpc-creator": {
    placement: "Inline + Top Discovery",
    targeting: "Multi-Category + Global",
    support: "Priority + Review",
    features: [
      "6,000 verified human click credits",
      "High-visibility inline feed & top card placements",
      "5-layer click fraud shield audit log",
      "Impression-to-click conversion tracking",
      "Custom destination profile routing",
      "Detailed invoice & spend breakdown",
    ],
  },
  "cpc-pro": {
    placement: "Max Share of Voice",
    targeting: "Full Global + All Arenas",
    support: "Dedicated Support",
    features: [
      "20,000 verified human click credits",
      "Maximum share-of-voice across all categories",
      "Full granular visitor fraud audit log",
      "Auto credit refund on invalidated clicks",
      "Multi-campaign budget tracking dashboard",
      "Priority review & campaign optimization tips",
    ],
  },
};

export function CreatorBioBuilderTab() {
  const { user } = useLocalAuth();
  const { state: demoState } = useDemoStore();
  const { platform, getSubscription, saveBioPage, addBioLink } = usePlatformStore();
  const ownerEmail = user?.email ?? "creator@degepe.com";
  const sub = getSubscription(ownerEmail);
  const plan = getPlanByTier(sub.tier);
  const accountLimit = getEffectiveAccountLimit(sub.tier);

  const myListings = useMemo(
    () =>
      demoState.listings.filter(
        (l) => l.ownerEmail.toLowerCase() === ownerEmail.toLowerCase()
      ),
    [demoState.listings, ownerEmail]
  );

  const existingPage =
    Object.values(platform.bioPages).find(
      (p) => p.ownerEmail.toLowerCase() === ownerEmail.toLowerCase()
    ) ?? platform.bioPages["creator-demo"];

  const [username, setUsername] = useState(existingPage?.username ?? "creator-demo");
  const [displayName, setDisplayName] = useState(existingPage?.displayName ?? user?.displayName ?? "My Creator Bio");
  const [headline, setHeadline] = useState(existingPage?.headline ?? "All my channels in one link");
  const [bioText, setBioText] = useState(existingPage?.bio ?? "");
  const [template, setTemplate] = useState<BioTemplateId>(existingPage?.template ?? "MINIMAL");
  const [published, setPublished] = useState(existingPage?.published ?? true);
  const [hideBranding, setHideBranding] = useState(existingPage?.hideBranding ?? false);

  const [newPlatform, setNewPlatform] = useState("YouTube");
  const [newLabel, setNewLabel] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [autoSyncedCount, setAutoSyncedCount] = useState(0);

  // Hydrate editor when stored Bio page loads on refresh/login
  useEffect(() => {
    if (!existingPage) return;
    setUsername(existingPage.username);
    setDisplayName(existingPage.displayName);
    setHeadline(existingPage.headline);
    setBioText(existingPage.bio);
    setTemplate(existingPage.template);
    setPublished(existingPage.published);
    setHideBranding(existingPage.hideBranding);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingPage?.username]);

  const activeBio = platform.bioPages[username] ?? existingPage;
  const links = useMemo(() => activeBio?.links ?? [], [activeBio?.links]);
  const visibleCount = links.filter((l) => l.isVisible).length;
  const hiddenCount = links.length - visibleCount;
  const totalBioClicks = links.reduce((sum, l) => sum + l.clicks, 0);

  function flash(ok: boolean, text: string) {
    setMsg({ ok, text });
    setTimeout(() => setMsg(null), 3000);
  }

  // Instant live auto-save helper for any field edit
  function livePersist(patch: Partial<CreatorBioPageState>) {
    setSaveState("saving");
    const targetSlug = (patch.username ?? username)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-") || "creator-demo";

    const nextDisplay = patch.displayName ?? displayName;
    const nextPage: CreatorBioPageState = {
      username: targetSlug,
      ownerEmail,
      displayName: nextDisplay.trim() || "Creator",
      headline: patch.headline ?? headline,
      bio: patch.bio ?? bioText,
      initials: (nextDisplay.trim() || "CR").slice(0, 2).toUpperCase(),
      accentColor: activeBio?.accentColor ?? "from-emerald-500 to-teal-600",
      coverGradient: activeBio?.coverGradient ?? "from-slate-900 via-indigo-950 to-slate-800",
      template: plan.allowsCustomTemplate ? (patch.template ?? template) : "MINIMAL",
      hideBranding: plan.allowsRemoveBranding ? (patch.hideBranding ?? hideBranding) : false,
      published: patch.published ?? published,
      categorySlug: activeBio?.categorySlug ?? "technology-developers",
      countryCode: activeBio?.countryCode ?? "IN",
      links: patch.links ?? links,
      updatedAt: new Date().toISOString(),
    };
    saveBioPage(nextPage);
    setTimeout(() => setSaveState("saved"), 220);
  }

  // Automatically fetch & sync all connected Social Channels into Bio Page links
  function syncConnectedProfiles(silent = false) {
    if (!activeBio || myListings.length === 0) {
      if (!silent) flash(false, "No connected Social Channels found to sync.");
      return;
    }
    const existingUrls = new Set(links.map((l) => l.url.trim().toLowerCase().replace(/\/+$/, "")));
    const added: BioLinkItem[] = [];
    let currentVisible = visibleCount;

    for (const acc of myListings) {
      const normalized = (acc.publicUrl || "").trim().toLowerCase().replace(/\/+$/, "");
      if (!normalized || existingUrls.has(normalized)) continue;
      const canShow = currentVisible < accountLimit;
      if (canShow) currentVisible++;
      added.push({
        id: `bl-auto-${acc.id}-${Date.now()}`,
        platform: acc.platform,
        label: `${acc.displayName} (${acc.platform})`,
        url: acc.publicUrl,
        clicks: 0,
        order: links.length + added.length,
        isVisible: canShow,
      });
      existingUrls.add(normalized);
    }

    if (added.length > 0) {
      const mergedLinks = [...links, ...added];
      saveBioPage({
        ...activeBio,
        links: mergedLinks,
        updatedAt: new Date().toISOString(),
      });
      setAutoSyncedCount((n) => n + added.length);
      flash(true, `Auto-fetched ${added.length} connected profile(s) into your Bio Page!`);
    } else if (!silent) {
      flash(true, "All connected Social Channels are already synced.");
    }
  }

  // Auto-sync on mount/when listings change so new profiles automatically appear in Bio Page
  useEffect(() => {
    if (activeBio && myListings.length > 0) {
      const existingUrls = new Set(
        (activeBio.links ?? []).map((l) => l.url.trim().toLowerCase().replace(/\/+$/, ""))
      );
      const missing = myListings.some(
        (acc) => acc.publicUrl && !existingUrls.has(acc.publicUrl.trim().toLowerCase().replace(/\/+$/, ""))
      );
      if (missing) {
        syncConnectedProfiles(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myListings.length, activeBio?.username]);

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
    flash(true, "Added social link to Bio Page — live preview updated!");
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
      updatedAt: new Date().toISOString(),
    });
  }

  function removeLink(linkId: string) {
    if (!activeBio) return;
    saveBioPage({
      ...activeBio,
      links: activeBio.links.filter((l) => l.id !== linkId),
      updatedAt: new Date().toISOString(),
    });
    flash(true, "Link removed from Bio Page.");
  }

  return (
    <div className="space-y-5">
      {/* Live Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 font-bold text-emerald-600">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            {saveState === "saving" ? "Syncing live…" : "Instant Live Save Active"}
          </span>
          <span className="text-[var(--fg-muted)]">
            <strong className="text-[var(--fg)]">{visibleCount}</strong> / {plan.maxSocialAccounts ?? "∞"} visible links ·{" "}
            <strong className="text-[var(--fg)]">{totalBioClicks}</strong> total clicks
            {autoSyncedCount > 0 && ` · ${autoSyncedCount} auto-fetched`}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => syncConnectedProfiles(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
            Auto-Fetch Profiles ({myListings.length})
          </button>
          <Link
            href={`/bio/${activeBio?.username ?? username}`}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold text-white hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Open Live Bio <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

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

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Editor */}
        <div className="lg:col-span-3 space-y-5">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--fg)]">Bio Page Builder (Live Update)</h2>
                <p className="text-xs text-[var(--fg-muted)]">
                  Every edit saves instantly and updates your live preview &amp; public `/bio/{activeBio?.username ?? username}` page.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="bio-username" className="text-xs font-semibold text-[var(--fg-muted)]">
                  Bio URL Slug
                </label>
                <input
                  id="bio-username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    livePersist({ username: e.target.value });
                  }}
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
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                    livePersist({ displayName: e.target.value });
                  }}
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
                onChange={(e) => {
                  setHeadline(e.target.value);
                  livePersist({ headline: e.target.value });
                }}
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
                onChange={(e) => {
                  setBioText(e.target.value);
                  livePersist({ bio: e.target.value });
                }}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-sm text-[var(--fg)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-2 font-medium text-[var(--fg)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => {
                    setPublished(e.target.checked);
                    livePersist({ published: e.target.checked });
                  }}
                  className="rounded"
                />
                Published (Live)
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
                  onChange={(e) => {
                    setHideBranding(e.target.checked);
                    livePersist({ hideBranding: e.target.checked });
                  }}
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
                      onClick={() => {
                        setTemplate(tpl);
                        livePersist({ template: tpl });
                      }}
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
          </div>

          {/* Add Custom Social Link */}
          <form
            onSubmit={handleAddLink}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-[var(--fg)]">Add Custom Link</h3>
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

          {/* Auto-Synced & Custom Link List */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]">
            <div className="px-4 py-3 text-xs font-bold text-[var(--fg-muted)] flex items-center justify-between">
              <span>Connected Bio Links ({links.length})</span>
              <span>Auto-persisted</span>
            </div>
            {links.map((link) => (
              <div key={link.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <PlatformIcon platform={link.platform} sizePx={22} className="rounded-md shrink-0" />
                  <div className="min-w-0">
                    <p className={cn("font-bold truncate", link.isVisible ? "text-[var(--fg)]" : "text-[var(--fg-muted)] line-through")}>
                      {link.label}
                    </p>
                    <p className="truncate text-[var(--fg-muted)]">
                      {link.platform} · {link.clicks} clicks
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleLinkVisibility(link.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--fg)] cursor-pointer"
                  >
                    {link.isVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    {link.isVisible ? "Visible" : "Hidden"}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeLink(link.id)}
                    aria-label={`Remove ${link.label}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Instant Live Preview */}
        <div className="lg:col-span-2">
          <div className="sticky top-20 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 text-center space-y-4 shadow-sm">
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[var(--fg-muted)]">
                <Link2 className="h-3 w-3" /> Live Preview · {template}
              </span>
              <span className={cn("rounded-full px-2 py-0.5", published ? "bg-emerald-500/15 text-emerald-600" : "bg-amber-500/15 text-amber-600")}>
                {published ? "LIVE" : "DRAFT"}
              </span>
            </div>
            <div className={cn("h-20 rounded-2xl bg-gradient-to-r", activeBio?.coverGradient ?? "from-slate-800 to-indigo-900")} />
            <div className="-mt-10 mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-[var(--surface)] bg-gradient-to-br from-emerald-500 to-teal-600 text-base font-extrabold text-white">
              {(displayName || "CR").slice(0, 2).toUpperCase()}
            </div>
            <div className="space-y-1">
              <p className="text-base font-bold text-[var(--fg)]">{displayName || "Your Name"}</p>
              <p className="text-xs font-medium text-[var(--fg-muted)]">{headline}</p>
              {bioText && (
                <p className="text-[11px] text-[var(--fg-muted)]/90 leading-relaxed line-clamp-3 px-2">{bioText}</p>
              )}
            </div>
            <div className={cn(template === "GRID" ? "grid grid-cols-2 gap-2" : "space-y-2")}>
              {links
                .filter((l) => l.isVisible)
                .map((l) => (
                  <div
                    key={l.id}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold truncate",
                      template === "ACCENT"
                        ? "border-transparent text-white"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]"
                    )}
                    style={template === "ACCENT" ? { backgroundColor: "var(--accent)" } : undefined}
                  >
                    <PlatformIcon platform={l.platform} sizePx={15} className="rounded shrink-0" />
                    <span className="truncate">{l.label}</span>
                  </div>
                ))}
            </div>
            {!hideBranding && (
              <p className="text-[10px] text-[var(--fg-muted)]">Powered by Degepe</p>
            )}
          </div>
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
    setNotice(`Switched to ${getPlanByTier(tier).name}. Excess links are safely preserved & persisted.`);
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

      {/* Premium Plan Cards with Bullet Benefits */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isCurrent = sub.tier === plan.id && sub.status === "ACTIVE";
          return (
            <div
              key={plan.id}
              className={cn(
                "flex flex-col justify-between rounded-2xl border p-5 space-y-4 transition-shadow hover:shadow-md",
                plan.recommended ? "border-[var(--accent)] bg-[var(--surface-tint-1)] shadow-sm" : "border-[var(--border)] bg-[var(--surface)]"
              )}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-[var(--fg)]">{plan.name}</p>
                  {plan.recommended && (
                    <span className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white" style={{ backgroundColor: "var(--accent)" }}>
                      Popular
                    </span>
                  )}
                </div>
                <p className="text-3xl font-extrabold tabular-nums text-[var(--fg)]">
                  {plan.priceMonthlyUsdCents === 0 ? "$0" : formatUsdCents(plan.priceMonthlyUsdCents, { compact: true })}
                  <span className="text-xs font-normal text-[var(--fg-muted)]">/mo</span>
                </p>
                <p className="text-xs font-semibold text-[var(--fg-muted)]">
                  {plan.maxSocialAccounts === null ? "Unlimited accounts (fair usage)" : `Up to ${plan.maxSocialAccounts} social accounts`}
                </p>
                <ul className="space-y-1.5 pt-2.5 border-t border-[var(--border)] text-xs text-[var(--fg-muted)]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-1.5">
                      <Check className="h-3.5 w-3.5 text-[#10B981] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                disabled={isCurrent}
                onClick={() => pick(plan.id)}
                className={cn(
                  "h-10 w-full rounded-xl text-xs font-bold cursor-pointer disabled:cursor-default transition-opacity",
                  isCurrent
                    ? "bg-emerald-500/15 text-[#10B981]"
                    : "text-white hover:opacity-90"
                )}
                style={!isCurrent ? { backgroundColor: "var(--accent)" } : undefined}
              >
                {isCurrent ? "Current Plan ✓" : `Select ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Side-by-Side Plan Comparison Table */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
              <th className="p-4 font-bold text-[var(--fg-muted)]">Plan Feature</th>
              {SUBSCRIPTION_PLANS.map((p) => (
                <th key={p.id} className="p-4 font-extrabold text-[var(--fg)]">{p.name}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            <tr>
              <td className="p-4 font-bold text-[var(--fg-muted)]">Monthly Price</td>
              {SUBSCRIPTION_PLANS.map((p) => (
                <td key={p.id} className="p-4 font-extrabold tabular-nums text-[var(--fg)]">
                  {p.priceMonthlyUsdCents === 0 ? "$0" : formatUsdCents(p.priceMonthlyUsdCents)}/mo
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-bold text-[var(--fg-muted)]">Social Accounts</td>
              {SUBSCRIPTION_PLANS.map((p) => (
                <td key={p.id} className="p-4 font-semibold text-[var(--fg)]">
                  {p.maxSocialAccounts === null ? "Unlimited (fair usage)" : p.maxSocialAccounts}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-bold text-[var(--fg-muted)]">Custom Templates</td>
              {SUBSCRIPTION_PLANS.map((p) => (
                <td key={p.id} className="p-4 font-semibold">
                  {p.allowsCustomTemplate ? <span className="text-emerald-600">All 4 Templates</span> : <span className="text-[var(--fg-muted)]">Minimal Only</span>}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-bold text-[var(--fg-muted)]">Remove Degepe Badge</td>
              {SUBSCRIPTION_PLANS.map((p) => (
                <td key={p.id} className="p-4 font-semibold">
                  {p.allowsRemoveBranding ? <span className="text-emerald-600">Included ✓</span> : <span className="text-[var(--fg-muted)]">—</span>}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* How to Use Bio Plans */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs">
        <h3 className="text-sm font-bold text-[var(--fg)]">How to Use Bio Plans</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[var(--fg-muted)]">
          <p><strong className="text-[var(--fg)]">1. Compare &amp; Select:</strong> Pick Free ($0), Starter ($1/mo), Pro ($3/mo), or Unlimited ($10/mo) based on how many links &amp; templates you need.</p>
          <p><strong className="text-[var(--fg)]">2. Build Your Bio Page:</strong> Open the <strong>Bio Page</strong> tab — all edits save instantly and connected profiles auto-fetch.</p>
          <p><strong className="text-[var(--fg)]">3. Share One Link:</strong> Put your `/bio/username` link in every social bio. Downgrades preserve all extra links safely.</p>
        </div>
      </div>
    </div>
  );
}

export function CreatorCpcTab() {
  const { user } = useLocalAuth();
  const { state } = useDemoStore();
  const { platform, createCpcCampaign, setCpcCampaignStatus, recordCpcClick } = usePlatformStore();
  const ownerEmail = user?.email ?? "creator@degepe.com";

  const [selectedListingId, setSelectedListingId] = useState(state.listings[0]?.id ?? "");
  const [selectedPkgId, setSelectedPkgId] = useState(platform.cpcPackages[1]?.id ?? "cpc-growth");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const myCampaigns = useMemo(
    () =>
      platform.cpcCampaigns.filter(
        (c) => user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" || c.ownerEmail === ownerEmail
      ),
    [platform.cpcCampaigns, ownerEmail, user?.role]
  );

  const myCampaignIds = useMemo(() => new Set(myCampaigns.map((c) => c.id)), [myCampaigns]);
  const myClickLogs = useMemo(
    () => platform.cpcClicks.filter((cl) => myCampaignIds.has(cl.campaignId)).slice(0, 12),
    [platform.cpcClicks, myCampaignIds]
  );

  const totalImpressions = myCampaigns.reduce((s, c) => s + (c.impressions || 0), 0);
  const totalValidClicks = myCampaigns.reduce((s, c) => s + c.validClicks, 0);
  const totalRejectedClicks = myCampaigns.reduce((s, c) => s + c.rejectedClicks, 0);
  const totalCreditsRemaining = myCampaigns.reduce((s, c) => s + c.remainingCredits, 0);
  const avgCtr = totalImpressions > 0 ? ((totalValidClicks / totalImpressions) * 100).toFixed(2) : "0.00";
  const activeCount = myCampaigns.filter((c) => c.status === "ACTIVE").length;

  function showNotice(ok: boolean, text: string) {
    setNotice({ ok, text });
    setTimeout(() => setNotice(null), 3500);
  }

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
      showNotice(true, `Launched CPC campaign for ${listing.displayName} (${res.campaign?.totalCredits.toLocaleString()} credits). Saved permanently!`);
    } else {
      showNotice(false, res.error ?? "Unable to launch campaign.");
    }
  }

  function handleTestTrackedClick(campaignId: string) {
    // Runs real fraud-shield tracking logic (visitor dedup, self-click check, credit deduction)
    const outcome = recordCpcClick(campaignId, null);
    if (outcome.billable) {
      showNotice(true, "Tracked Click Verified & Billable: 1 credit deducted and logged in Real-Time Tracking.");
    } else {
      showNotice(false, `Fraud Shield Blocked Click (${outcome.reason ?? "FILTERED"}): 0 credits deducted!`);
    }
  }

  function exportCpcCsv() {
    const header = "Campaign,Package,Impressions,ValidClicks,RejectedClicks,CTR%,TotalCredits,RemainingCredits,Status\n";
    const rows = myCampaigns
      .map((c) => {
        const ctr = c.impressions > 0 ? ((c.validClicks / c.impressions) * 100).toFixed(2) : "0.00";
        return `"${c.displayName}","${c.packageName}",${c.impressions},${c.validClicks},${c.rejectedClicks},${ctr},${c.totalCredits},${c.remainingCredits},${c.status}`;
      })
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cpc-campaigns-tracking.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const activePackages = platform.cpcPackages.filter((p) => p.isActive);

  return (
    <div className="space-y-6">
      {notice && (
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold",
            notice.ok
              ? "border-emerald-500/30 bg-emerald-500/10 text-[#10B981]"
              : "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300"
          )}
        >
          {notice.ok ? <Check className="h-4 w-4 shrink-0" /> : <ShieldCheck className="h-4 w-4 shrink-0" />}
          {notice.text}
        </div>
      )}

      {/* Real-Time CPC Analytics KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Active Campaigns", value: String(activeCount), sub: `${myCampaigns.length} total`, color: "var(--fg)" },
          { label: "Impressions", value: totalImpressions.toLocaleString(), sub: "Verified views", color: "var(--fg)" },
          { label: "Valid Clicks", value: totalValidClicks.toLocaleString(), sub: "Human verified", color: "#10B981" },
          { label: "Fraud Blocked", value: totalRejectedClicks.toLocaleString(), sub: "0¢ charged", color: "#F59E0B" },
          { label: "Average CTR", value: `${avgCtr}%`, sub: "Click-through rate", color: "var(--accent)" },
          { label: "Credits Left", value: totalCreditsRemaining.toLocaleString(), sub: "Ready to deliver", color: "var(--accent)" },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[11px] font-semibold text-[var(--fg-muted)]">{kpi.label}</p>
            <p className="mt-1 text-xl font-black tabular-nums" style={{ color: kpi.color }}>
              {kpi.value}
            </p>
            <p className="text-[10px] font-medium text-[var(--fg-muted)] mt-0.5">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Detailed Featured Creator CPC Campaigns (matching Bio Plan detail depth) */}
      <form
        onSubmit={handleLaunch}
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--fg)] flex items-center gap-2">
              <Megaphone className="h-5 w-5" style={{ color: "var(--accent)" }} />
              Featured Creator CPC Campaigns
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              Compare packages side-by-side just like Bio Plans. Clearly labeled &ldquo;Sponsored&rdquo; placements with 5-layer real-time click fraud protection.
            </p>
          </div>
          <button
            type="button"
            onClick={exportCpcCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export Tracking CSV
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {activePackages.map((pkg) => {
            const active = selectedPkgId === pkg.id;
            const details = CPC_PACKAGE_DETAILS[pkg.id];
            const cpcCents = computeEffectiveCpcCents(pkg.priceUsdCents, pkg.clickCredits);
            return (
              <div
                key={pkg.id}
                onClick={() => setSelectedPkgId(pkg.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && setSelectedPkgId(pkg.id)}
                className={cn(
                  "flex flex-col justify-between rounded-2xl border p-5 text-left transition-all cursor-pointer",
                  active
                    ? "border-[var(--accent)] bg-[var(--surface-tint-1)] shadow-sm ring-1 ring-[var(--accent)]/30"
                    : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]/50"
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-[var(--fg)]">{pkg.name}</span>
                    {pkg.badge && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                        style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                      >
                        {pkg.badge}
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-3xl font-black tabular-nums text-[var(--fg)]">
                      {formatUsdCents(pkg.priceUsdCents, { compact: true })}
                    </p>
                    <p className="text-xs font-bold text-emerald-600 mt-0.5">
                      {pkg.clickCredits.toLocaleString()} verified clicks (~{cpcCents}¢/click)
                    </p>
                  </div>
                  <p className="text-[11px] text-[var(--fg-muted)] leading-relaxed">{pkg.description}</p>
                  <ul className="space-y-1.5 pt-2.5 border-t border-[var(--border)] text-[11px] text-[var(--fg-muted)]">
                    {(details?.features ?? []).map((f) => (
                      <li key={f} className="flex items-start gap-1.5">
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#10B981] mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div
                  className={cn(
                    "mt-4 rounded-xl py-2 text-center text-xs font-bold",
                    active ? "text-white" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)]"
                  )}
                  style={active ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  {active ? "Selected Package ✓" : `Choose ${pkg.name}`}
                </div>
              </div>
            );
          })}
        </div>

        {/* CPC Comparison Matrix (just like Bio Plans table) */}
        <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--bg)]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
                <th className="p-3.5 font-bold text-[var(--fg-muted)]">Campaign Spec</th>
                {activePackages.map((p) => (
                  <th key={p.id} className="p-3.5 font-extrabold text-[var(--fg)]">{p.name}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              <tr>
                <td className="p-3.5 font-bold text-[var(--fg-muted)]">Click Credits</td>
                {activePackages.map((p) => (
                  <td key={p.id} className="p-3.5 font-bold tabular-nums text-emerald-600">
                    {p.clickCredits.toLocaleString()}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3.5 font-bold text-[var(--fg-muted)]">Effective Cost / Click</td>
                {activePackages.map((p) => (
                  <td key={p.id} className="p-3.5 font-bold tabular-nums text-[var(--fg)]">
                    ~{computeEffectiveCpcCents(p.priceUsdCents, p.clickCredits)}¢
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3.5 font-bold text-[var(--fg-muted)]">Ad Placement</td>
                {activePackages.map((p) => (
                  <td key={p.id} className="p-3.5 text-[var(--fg-muted)]">
                    {CPC_PACKAGE_DETAILS[p.id]?.placement ?? "Discovery"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3.5 font-bold text-[var(--fg-muted)]">Targeting</td>
                {activePackages.map((p) => (
                  <td key={p.id} className="p-3.5 text-[var(--fg-muted)]">
                    {CPC_PACKAGE_DETAILS[p.id]?.targeting ?? "Global"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3.5 font-bold text-[var(--fg-muted)]">Fraud Shield</td>
                {activePackages.map((p) => (
                  <td key={p.id} className="p-3.5 font-semibold text-emerald-600">
                    5-Layer Included ✓
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center pt-1">
          <select
            aria-label="Select creator listing to boost"
            value={selectedListingId}
            onChange={(e) => setSelectedListingId(e.target.value)}
            className="h-11 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-semibold text-[var(--fg)]"
          >
            {state.listings.slice(0, 25).map((l) => (
              <option key={l.id} value={l.id}>
                {l.displayName} ({l.platform})
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="h-11 rounded-xl px-6 text-xs font-bold text-white cursor-pointer hover:opacity-90 whitespace-nowrap"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Sparkles className="inline h-3.5 w-3.5 mr-1.5" />
            Launch CPC Campaign
          </button>
        </div>
      </form>

      {/* Active Campaigns with Real Progress Bars & Tracked Click Test */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
            <BarChart3 className="h-4 w-4" style={{ color: "var(--accent)" }} />
            Active &amp; Paused Campaigns ({myCampaigns.length})
          </h3>
        </div>
        {myCampaigns.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--fg-muted)]">
            No CPC campaigns launched yet. Select a package above to get started.
          </div>
        ) : (
          myCampaigns.map((c) => {
            const used = c.totalCredits - c.remainingCredits;
            const pct = Math.min(100, Math.round((used / Math.max(1, c.totalCredits)) * 100));
            const ctr = c.impressions > 0 ? ((c.validClicks / c.impressions) * 100).toFixed(2) : "0.00";
            return (
              <div
                key={c.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <PlatformIcon platform={c.platform} sizePx={18} className="rounded" />
                      <p className="text-sm font-extrabold text-[var(--fg)]">{c.displayName}</p>
                      <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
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
                      {c.impressions.toLocaleString()} impressions ·{" "}
                      <strong className="text-emerald-600">{c.validClicks} valid clicks</strong> ·{" "}
                      <strong className="text-amber-600">{c.rejectedClicks} blocked</strong> ·{" "}
                      CTR <strong>{ctr}%</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleTestTrackedClick(c.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                    >
                      <MousePointerClick className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                      Test Track Click
                    </button>
                    {(c.status === "ACTIVE" || c.status === "PAUSED") && (
                      <button
                        type="button"
                        onClick={() =>
                          setCpcCampaignStatus(c.id, c.status === "ACTIVE" ? "PAUSED" : "ACTIVE")
                        }
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-bold text-[var(--fg)] cursor-pointer"
                      >
                        {c.status === "ACTIVE" ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        {c.status === "ACTIVE" ? "Pause" : "Resume"}
                      </button>
                    )}
                  </div>
                </div>

                {/* Credit Consumption Progress Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums text-[var(--fg-muted)]">
                    <span>{used.toLocaleString()} credits used ({pct}%)</span>
                    <span className="text-[var(--fg)] font-bold">{c.remainingCredits.toLocaleString()} / {c.totalCredits.toLocaleString()} remaining</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${Math.max(2, pct)}%`, backgroundColor: "var(--accent)" }}
                    />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Real-Time Click Tracking & Fraud Shield Log */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="border-b border-[var(--border)] px-5 py-3.5 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
            <Activity className="h-4 w-4 text-emerald-500" />
            Real-Time Click Tracking &amp; Fraud Shield Log
          </h3>
          <span className="text-[11px] font-semibold text-[var(--fg-muted)]">
            Live dedup &amp; bot audit trail
          </span>
        </div>
        {myClickLogs.length === 0 ? (
          <p className="p-6 text-center text-xs text-[var(--fg-muted)]">
            No tracked clicks recorded yet. Click &ldquo;Test Track Click&rdquo; on any active campaign to verify real-time logging &amp; dedup protection.
          </p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)]/50 text-[var(--fg-muted)]">
              <tr>
                <th className="px-4 py-2.5 font-bold">Campaign</th>
                <th className="px-4 py-2.5 font-bold">Visitor ID</th>
                <th className="px-4 py-2.5 font-bold">Verification</th>
                <th className="px-4 py-2.5 font-bold">Reason</th>
                <th className="px-4 py-2.5 font-bold">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {myClickLogs.map((cl) => (
                <tr key={cl.id}>
                  <td className="px-4 py-2.5 font-bold text-[var(--fg)]">{cl.campaignName}</td>
                  <td className="px-4 py-2.5 font-mono text-[var(--fg-muted)]">{cl.visitorKey}</td>
                  <td className="px-4 py-2.5">
                    <span className={cn("rounded-md px-2 py-0.5 text-[10px] font-bold", cl.billable ? "bg-emerald-500/15 text-emerald-600" : "bg-amber-500/15 text-amber-600")}>
                      {cl.billable ? "BILLABLE ✓" : "BLOCKED"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-[var(--fg-muted)]">{cl.reason ?? "Verified human click"}</td>
                  <td className="px-4 py-2.5 text-[var(--fg-muted)] whitespace-nowrap">{new Date(cl.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
