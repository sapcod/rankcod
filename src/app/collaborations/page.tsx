"use client";

import { useState } from "react";
import { Handshake, Plus, CheckCircle2 } from "lucide-react";
import { PlatformIcon } from "@/components/creator-media";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";

export default function CollaborationsPage() {
  const { ecosystem, addCollab, sendCollabRequest } = useEcosystemStore();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [platformName, setPlatformName] = useState("YouTube");
  const [type, setType] = useState("Joint Video");
  const [toast, setToast] = useState<string | null>(null);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      openAuthModal("login", "/collaborations");
      return;
    }
    if (!title.trim()) return;
    addCollab({
      creatorName: user.displayName,
      platform: platformName,
      type,
      title: title.trim(),
      description: description.trim() || "Open to authentic creator partnerships.",
    });
    setTitle("");
    setDescription("");
    setToast("Collaboration opportunity published!");
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold" style={{ color: "var(--accent)" }}>
          <Handshake className="h-3.5 w-3.5" /> Creator-to-Creator Network
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">Collaboration Hub</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Find joint video partners, podcast guests, live stream co-hosts, and authentic cross-promotions.
        </p>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      <form onSubmit={handleCreate} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 grid grid-cols-1 md:grid-cols-4 gap-3">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Collab title (e.g. Co-host a YouTube tech breakdown)"
          className="md:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]"
        />
        <select value={platformName} onChange={(e) => setPlatformName(e.target.value)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]">
          <option>YouTube</option>
          <option>Instagram</option>
          <option>TikTok</option>
          <option>X</option>
          <option>Spotify</option>
          <option>Twitch</option>
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]">
          <option>Joint Video</option>
          <option>Podcast Guest</option>
          <option>Live Stream</option>
          <option>Cross-Promotion</option>
        </select>
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short requirements & timeline"
          className="md:col-span-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]"
        />
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
          <Plus className="h-4 w-4" /> Post Collab
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ecosystem.collaborations.map((c) => (
          <div key={c.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PlatformIcon platform={c.platform} sizePx={18} className="rounded-full" />
                <span className="text-xs font-bold text-[var(--fg)]">{c.creatorName}</span>
                <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">{c.type}</span>
              </div>
              <span className="text-[11px] text-[var(--fg-muted)]">{c.requests} requests</span>
            </div>
            <h2 className="text-base font-bold text-[var(--fg)]">{c.title}</h2>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{c.description}</p>
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  openAuthModal("login", "/collaborations");
                  return;
                }
                sendCollabRequest(c.id);
                setToast(`Collaboration request sent to ${c.creatorName}.`);
              }}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              Send Collab Request
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
