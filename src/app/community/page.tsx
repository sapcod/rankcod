"use client";

import { useState } from "react";
import { Users, Heart, Send, Sparkles } from "lucide-react";
import { PlatformIcon } from "@/components/creator-media";
import { useEcosystemStore, type CommunityStory } from "@/lib/ecosystem-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";

export default function CommunityPage() {
  const { ecosystem, addStory, toggleLikeStory, toggleJoinClub } = useEcosystemStore();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();
  const [content, setContent] = useState("");
  const [kind, setKind] = useState<CommunityStory["kind"]>("Milestone");

  function handlePost(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      openAuthModal("login", "/community");
      return;
    }
    if (!content.trim()) return;
    addStory(user.displayName, "YouTube", kind, content.trim());
    setContent("");
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold" style={{ color: "var(--accent)" }}>
          <Users className="h-3.5 w-3.5" /> Creator Stories &amp; Fan Clubs
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">Community Hub</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Share milestones, behind-the-scenes updates, and join creator-owned fan clubs. Fan clubs never grant extra voting power.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stories Feed */}
        <div className="lg:col-span-2 space-y-4">
          <form onSubmit={handlePost} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={2}
              placeholder="Share a creator milestone, lesson, or behind-the-scenes update..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as CommunityStory["kind"])}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-bold text-[var(--fg)]"
              >
                <option value="Milestone">Milestone</option>
                <option value="Behind the Scenes">Behind the Scenes</option>
                <option value="Collab">Collab</option>
                <option value="Tip">Tip</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <Send className="h-3.5 w-3.5" /> Publish Update
              </button>
            </div>
          </form>

          {ecosystem.stories.map((st) => {
            const liked = ecosystem.likedStoryIds.includes(st.id);
            return (
              <div key={st.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PlatformIcon platform={st.platform} sizePx={18} className="rounded-full" />
                    <span className="text-sm font-bold text-[var(--fg)]">{st.author}</span>
                    <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
                      {st.kind}
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--fg-muted)]">{st.createdAt}</span>
                </div>
                <p className="text-sm text-[var(--fg)] leading-relaxed">{st.content}</p>
                <button
                  type="button"
                  onClick={() => toggleLikeStory(st.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    liked
                      ? "border-rose-500/40 bg-rose-500/10 text-rose-500"
                      : "border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} /> {st.likes}
                </button>
              </div>
            );
          })}
        </div>

        {/* Fan Clubs Sidebar */}
        <div className="space-y-3">
          <h2 className="text-base font-bold text-[var(--fg)] flex items-center gap-1.5">
            <Sparkles className="h-4 w-4" style={{ color: "var(--accent)" }} /> Fan Clubs
          </h2>
          {ecosystem.fanClubs.map((club) => {
            const joined = ecosystem.joinedClubIds.includes(club.id);
            return (
              <div key={club.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
                <div>
                  <p className="text-sm font-bold text-[var(--fg)]">{club.name}</p>
                  <p className="text-[11px] text-[var(--fg-muted)]">By {club.creatorName} · {club.members} members</p>
                </div>
                <p className="text-xs text-[var(--fg-muted)]">{club.description}</p>
                <button
                  type="button"
                  onClick={() => toggleJoinClub(club.id)}
                  className={`w-full rounded-xl px-3 py-2 text-xs font-bold cursor-pointer ${
                    joined
                      ? "border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]"
                      : "text-white"
                  }`}
                  style={!joined ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  {joined ? "Joined ✓" : "Join Fan Club"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
