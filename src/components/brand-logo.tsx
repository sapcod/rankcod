import Link from "next/link";

export function BrandLogo({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`group inline-flex items-center gap-2.5 select-none ${className}`}
    >
      <span
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl shadow-sm transition-transform group-hover:scale-105"
        style={{
          background:
            "linear-gradient(135deg, var(--accent, #2563EB) 0%, #7C3AED 62%, #10B981 100%)",
        }}
      >
        <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none" aria-hidden="true">
          {/* Geometric rising crown / apex mark */}
          <path
            d="M5.5 19.5L8.5 10.5L14 15L19.5 7.5L22.5 19.5H5.5Z"
            fill="white"
            fillOpacity="0.95"
          />
          <rect x="6.5" y="21" width="15" height="2" rx="1" fill="white" fillOpacity="0.8" />
        </svg>
      </span>
      <span className="text-[19px] font-extrabold tracking-tight leading-none">
        <span className="text-[var(--fg)]">Crest</span>
        <span style={{ color: "var(--accent, #2563EB)" }}>Rank</span>
      </span>
    </Link>
  );
}
