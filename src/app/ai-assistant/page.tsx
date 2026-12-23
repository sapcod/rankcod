"use client";

import { useState } from "react";
import { Sparkles, Copy, Check, AlertCircle } from "lucide-react";

type ToolKey = "bio" | "caption" | "hashtags" | "ideas" | "pitch" | "script";

const TOOLS: Array<{ key: ToolKey; label: string; hint: string }> = [
  { key: "bio", label: "Bio Generator", hint: "Short social profile bio" },
  { key: "caption", label: "Social Caption", hint: "Engaging post caption + CTA" },
  { key: "hashtags", label: "Hashtags", hint: "Balanced reach & niche tags" },
  { key: "ideas", label: "Content Ideas", hint: "5 weekly post concepts" },
  { key: "pitch", label: "Brand Pitch", hint: "Concise sponsorship email" },
  { key: "script", label: "Video Script Hook", hint: "30–60s short-form outline" },
];

function generateDraft(tool: ToolKey, topic: string, platform: string, tone: string): string {
  const t = topic.trim() || "creator growth & storytelling";
  switch (tool) {
    case "bio":
      return `Helping ${platform} audiences master ${t} with ${tone.toLowerCase()} breakdowns.\nNew drops every week · DM/link below for collabs.\n#CreatorEconomy`;
    case "caption":
      return `Most people overcomplicate ${t}. Here's the simple 3-step breakdown we actually use on ${platform}:\n\n1) Start with one clear problem.\n2) Show the real process — not just the highlight.\n3) End with one actionable takeaway.\n\nSave this for your next upload. What part of ${t} should we cover next?`;
    case "hashtags":
      return `#${platform.replace(/\s+/g, "")}Creators #${t.replace(/[^a-zA-Z0-9]/g, "").slice(0, 18) || "CreatorTips"} #ContentStrategy #BuildInPublic #DigitalCreators #OrganicGrowth #CreatorCommunity`;
    case "ideas":
      return `5 ${tone} ${platform} ideas about "${t}":\n1. 3 mistakes beginners make with ${t}\n2. My honest behind-the-scenes setup for ${t}\n3. Myth vs Reality: ${t} in 60 seconds\n4. Step-by-step workflow checklist (saveable)\n5. Q&A answering the top comment on ${t}`;
    case "pitch":
      return `Subject: ${platform} Collaboration Idea — ${t}\n\nHi [Brand Team],\n\nI create ${tone.toLowerCase()} content around ${t} on ${platform}. I'd love to propose a transparent, clearly disclosed integration highlighting [Product] for our engaged community.\n\nMedia kit & past work available on request. Happy to share a short concept if this aligns!\n\nBest,\n[Your Name]`;
    case "script":
      return `[0–3s Hook] "Stop scrolling — this changed how I approach ${t}."\n[3–15s Context] Show the common frustration briefly.\n[15–45s Value] Demonstrate the 2-step solution clearly on screen.\n[45–60s CTA] "Follow for more ${platform} breakdowns & drop your question below."`;
  }
}

export default function AiAssistantPage() {
  const [tool, setTool] = useState<ToolKey>("bio");
  const [topic, setTopic] = useState("");
  const [platform, setPlatform] = useState("YouTube");
  const [tone, setTone] = useState("Friendly");
  const [output, setOutput] = useState("");
  const [copied, setCopied] = useState(false);

  function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setOutput(generateDraft(tool, topic, platform, tone));
    setCopied(false);
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold" style={{ color: "var(--accent)" }}>
          <Sparkles className="h-3.5 w-3.5" /> AI Creator Assistant
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">Creator Writing Toolkit</h1>
        <p className="text-sm text-[var(--fg-muted)]">Draft bios, captions, hashtags, content ideas, brand pitches, and short-form scripts in seconds.</p>
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>
          <strong>Configuration status:</strong> External LLM API key (`OPENAI_API_KEY` / `GEMINI_API_KEY`) is not configured in this local environment. Tool runs a fast local structured draft generator — always review before publishing.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-2">
          {TOOLS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTool(t.key)}
              className={`w-full rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                tool === t.key ? "border-transparent text-white" : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:bg-[var(--surface-muted)]"
              }`}
              style={tool === t.key ? { backgroundColor: "var(--accent)" } : undefined}
            >
              <p className="text-sm font-bold">{t.label}</p>
              <p className={`text-[11px] ${tool === t.key ? "text-white/80" : "text-[var(--fg-muted)]"}`}>{t.hint}</p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <form onSubmit={handleGenerate} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-[var(--fg)] mb-1">Topic / Niche</label>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. mobile photography tips for beginners"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[var(--fg)] mb-1">Platform</label>
                <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs font-bold text-[var(--fg)]">
                  <option>YouTube</option>
                  <option>Instagram</option>
                  <option>TikTok</option>
                  <option>X</option>
                  <option>LinkedIn</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--fg)] mb-1">Tone</label>
                <select value={tone} onChange={(e) => setTone(e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs font-bold text-[var(--fg)]">
                  <option>Friendly</option>
                  <option>Professional</option>
                  <option>Bold</option>
                  <option>Educational</option>
                </select>
              </div>
            </div>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
              <Sparkles className="h-4 w-4" /> Generate Draft
            </button>
          </form>

          {output && (
            <div className="space-y-2 pt-3 border-t border-[var(--border)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--fg-muted)]">Draft Output (review before publishing)</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(output);
                    setCopied(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1 text-[11px] font-bold text-[var(--fg)] cursor-pointer"
                >
                  {copied ? <><Check className="h-3.5 w-3.5 text-emerald-500" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy</>}
                </button>
              </div>
              <pre className="whitespace-pre-wrap rounded-xl bg-[var(--bg)] border border-[var(--border)] p-4 text-xs font-sans leading-relaxed text-[var(--fg)]">
                {output}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
