"use client";

import { useId, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  KPI Stat Card — Crisp Mockup Style                                        */
/* -------------------------------------------------------------------------- */

export interface PanelKpiCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  iconTone?: "blue" | "violet" | "emerald" | "amber" | "rose";
  delta?: string;
  deltaPositive?: boolean;
  statusDot?: string;
  statusLabel?: string;
  sub?: string;
  onClick?: () => void;
  className?: string;
}

const ICON_TONES: Record<NonNullable<PanelKpiCardProps["iconTone"]>, string> = {
  blue: "bg-[#ebf0ff] text-[#143df5] dark:bg-[#143df5]/20 dark:text-[#7da0ff]",
  violet: "bg-[#f1ecff] text-[#6d28d9] dark:bg-[#6d28d9]/20 dark:text-[#c4b5fd]",
  emerald: "bg-[#e8f8f0] text-[#059669] dark:bg-[#059669]/20 dark:text-[#6ee7b7]",
  amber: "bg-[#fff4e5] text-[#d97706] dark:bg-[#d97706]/20 dark:text-[#fcd34d]",
  rose: "bg-[#feecef] text-[#e11d48] dark:bg-[#e11d48]/20 dark:text-[#fda4af]",
};

export function PanelKpiCard({
  label,
  value,
  icon: Icon,
  iconTone = "violet",
  delta,
  deltaPositive = true,
  statusDot,
  statusLabel,
  sub,
  onClick,
  className,
}: PanelKpiCardProps) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "group relative flex w-full flex-col sm:flex-row sm:items-center gap-2 sm:gap-3.5 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-3 sm:p-5 text-left shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-all",
        onClick && "cursor-pointer hover:border-[var(--accent)]/45 hover:shadow-[0_6px_20px_rgba(20,61,245,0.08)]",
        className
      )}
    >
      <div
        className={cn(
          "flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105",
          ICON_TONES[iconTone]
        )}
      >
        <Icon className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.1} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] sm:text-[12px] font-medium text-slate-500 dark:text-[var(--fg-muted)]">
          {label}
        </p>
        <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
          <p className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-950 dark:text-[var(--fg)] tabular-nums leading-tight">
            {value}
          </p>
          {statusLabel && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-[var(--fg-muted)] whitespace-nowrap">
              <span
                className="h-1.5 w-1.5 rounded-full shrink-0"
                style={{ backgroundColor: statusDot ?? "#10b981" }}
              />
              {statusLabel}
            </span>
          )}
        </div>
        {(delta || sub) && (
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
            {delta && (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 font-bold tabular-nums",
                  deltaPositive
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                )}
              >
                {deltaPositive ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {delta}
              </span>
            )}
            {sub && (
              <span className="truncate text-slate-500 dark:text-[var(--fg-muted)] font-medium">
                {sub}
              </span>
            )}
          </div>
        )}
      </div>
    </Tag>
  );
}

/* -------------------------------------------------------------------------- */
/*  Smooth Area / Line Chart — Crisp Mockup Style                             */
/* -------------------------------------------------------------------------- */

export interface AreaPoint {
  label: string;
  value: number;
}

export function PanelAreaChart({
  title,
  subtitle,
  data,
  timeframes,
  defaultTimeframe,
  onTimeframeChange,
  valuePrefix = "",
  valueSuffix = "",
  badgeLabel,
  height = 200,
}: {
  title: string;
  subtitle?: string;
  data: AreaPoint[];
  timeframes?: string[];
  defaultTimeframe?: string;
  onTimeframeChange?: (tf: string) => void;
  valuePrefix?: string;
  valueSuffix?: string;
  badgeLabel?: string;
  height?: number;
}) {
  const [selectedTf, setSelectedTf] = useState(
    defaultTimeframe ?? timeframes?.[0] ?? ""
  );
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const safeData = data.length >= 2 ? data : [{ label: "Start", value: 0 }, { label: "Now", value: 0 }];
  const maxVal = Math.max(...safeData.map((d) => d.value), 1);
  const minVal = Math.min(...safeData.map((d) => d.value), 0);
  const padMin = Math.max(0, Math.floor(minVal * 0.85));
  const padMax = Math.ceil(maxVal * 1.12) || 1;
  const range = Math.max(padMax - padMin, 1);

  const W = 640;
  const H = height;
  const padL = 46;
  const padR = 18;
  const padT = 22;
  const padB = 30;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  const pts = safeData.map((d, i) => ({
    x: padL + (i / (safeData.length - 1)) * chartW,
    y: padT + chartH - ((d.value - padMin) / range) * chartH,
    ...d,
  }));

  const linePath = pts
    .map((p, i) => {
      if (i === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      const prev = pts[i - 1];
      const cx = ((prev.x + p.x) / 2).toFixed(1);
      return `C ${cx} ${prev.y.toFixed(1)}, ${cx} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    })
    .join(" ");

  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + chartH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + chartH).toFixed(1)} Z`;

  const activeIdx = hoverIdx ?? pts.length - 1;
  const activePt = pts[activeIdx] ?? pts[pts.length - 1];
  const reactId = useId().replace(/[^a-z0-9]/gi, "");
  const gradId = `panelAreaGrad-${reactId}`;

  const formatCompact = (n: number) => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}K`;
    return n.toLocaleString("en-US");
  };

  const ticks = 4;
  const yTicks = Array.from({ length: ticks + 1 }, (_, i) => {
    const val = padMin + (range * i) / ticks;
    const y = padT + chartH - ((val - padMin) / range) * chartH;
    return { val, y };
  });

  return (
    <div className="rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-[var(--fg)]">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-[var(--fg-muted)]">
              {subtitle}
            </p>
          )}
        </div>
        {timeframes && timeframes.length > 0 && (
          <div className="inline-flex items-center rounded-xl bg-[#f3f6fc] dark:bg-[var(--bg)] p-1 border border-[#e6ebf5] dark:border-[var(--border)]">
            {timeframes.map((tf) => {
              const active = selectedTf === tf;
              return (
                <button
                  key={tf}
                  type="button"
                  onClick={() => {
                    setSelectedTf(tf);
                    onTimeframeChange?.(tf);
                  }}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer",
                    active
                      ? "bg-[#143df5] text-white shadow-xs"
                      : "text-slate-600 dark:text-[var(--fg-muted)] hover:text-slate-950 dark:hover:text-[var(--fg)]"
                  )}
                >
                  {tf}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label={title}
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#143df5" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#143df5" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines + Y Labels */}
          {yTicks.map((t, idx) => (
            <g key={idx}>
              <line
                x1={padL}
                y1={t.y}
                x2={W - padR}
                y2={t.y}
                stroke="currentColor"
                strokeOpacity="0.08"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={t.y + 4}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500"
                fontSize="10.5"
                fontWeight="600"
              >
                {valuePrefix}
                {formatCompact(Math.round(t.val))}
              </text>
            </g>
          ))}

          {/* Area & Smooth Line */}
          <path d={areaPath} fill={`url(#${gradId})`} />
          <path
            d={linePath}
            fill="none"
            stroke="#143df5"
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* X Axis Labels */}
          {pts.map((p, i) => {
            const show =
              pts.length <= 8 || i === 0 || i === pts.length - 1 || i % Math.ceil(pts.length / 7) === 0;
            if (!show) return null;
            return (
              <text
                key={i}
                x={p.x}
                y={H - 8}
                textAnchor={i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle"}
                className="fill-slate-400 dark:fill-slate-500"
                fontSize="10.5"
                fontWeight="600"
              >
                {p.label}
              </text>
            );
          })}

          {/* Hover vertical guide & points */}
          <line
            x1={activePt.x}
            y1={padT}
            x2={activePt.x}
            y2={padT + chartH}
            stroke="#143df5"
            strokeOpacity="0.22"
            strokeDasharray="3 3"
          />
          {pts.map((p, i) => (
            <g key={i}>
              <circle
                cx={p.x}
                cy={p.y}
                r={i === activeIdx ? 5.5 : 3.2}
                fill={i === activeIdx ? "#143df5" : "#ffffff"}
                stroke="#143df5"
                strokeWidth="2"
              />
              <rect
                x={p.x - chartW / pts.length / 2}
                y={padT}
                width={chartW / pts.length}
                height={chartH}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoverIdx(i)}
              />
            </g>
          ))}

          {/* Floating Value Pill */}
          {(() => {
            const pillW = 82;
            const pillH = 22;
            const px = Math.min(Math.max(activePt.x - pillW / 2, padL), W - padR - pillW);
            const py = Math.max(activePt.y - 32, 2);
            return (
              <g>
                <rect
                  x={px}
                  y={py}
                  width={pillW}
                  height={pillH}
                  rx="7"
                  fill="#143df5"
                />
                <text
                  x={px + pillW / 2}
                  y={py + 14.5}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="10.5"
                  fontWeight="800"
                >
                  {badgeLabel && activeIdx === pts.length - 1
                    ? badgeLabel
                    : `${valuePrefix}${activePt.value.toLocaleString("en-US")}${valueSuffix}`}
                </text>
              </g>
            );
          })()}
        </svg>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Donut / Ring Chart — Crisp Mockup Style                                   */
/* -------------------------------------------------------------------------- */

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
  displayValue?: string;
}

export function PanelDonutChart({
  title,
  subtitle,
  centerValue,
  centerLabel,
  segments,
  size = 132,
  footer,
}: {
  title: string;
  subtitle?: string;
  centerValue: string;
  centerLabel?: string;
  segments: DonutSegment[];
  size?: number;
  footer?: React.ReactNode;
}) {
  const total = Math.max(
    segments.reduce((sum, s) => sum + Math.max(0, s.value), 0),
    1
  );
  const stroke = 16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  let offsetAcc = 0;

  return (
    <div className="rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
      <div>
        <h3 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-[var(--fg)]">
          {title}
        </h3>
        {subtitle && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-[var(--fg-muted)]">
            {subtitle}
          </p>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5">
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.08"
              strokeWidth={stroke}
            />
            {segments.map((seg, i) => {
              const frac = Math.max(0, seg.value) / total;
              const dash = frac * c;
              const dashOffset = -offsetAcc;
              offsetAcc += dash;
              if (dash <= 0) return null;
              return (
                <circle
                  key={`${seg.label}-${i}`}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={stroke}
                  strokeDasharray={`${dash} ${c - dash}`}
                  strokeDashoffset={dashOffset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  className="transition-all duration-300"
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-xl font-black text-slate-950 dark:text-[var(--fg)] tabular-nums leading-none">
              {centerValue}
            </span>
            {centerLabel && (
              <span className="mt-1 text-[10.5px] font-medium text-slate-500 dark:text-[var(--fg-muted)]">
                {centerLabel}
              </span>
            )}
          </div>
        </div>

        <div className="w-full min-w-0 flex-1 space-y-2">
          {segments.map((seg, i) => {
            const pct = Math.round((Math.max(0, seg.value) / total) * 100);
            return (
              <div
                key={`${seg.label}-leg-${i}`}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="truncate font-medium text-slate-700 dark:text-[var(--fg-secondary)]">
                    {seg.label}
                  </span>
                </span>
                <span className="flex items-center gap-2.5 shrink-0 tabular-nums">
                  <span className="text-slate-400 dark:text-[var(--fg-muted)] font-semibold">
                    {pct}%
                  </span>
                  <span className="font-bold text-slate-900 dark:text-[var(--fg)] min-w-[2.5rem] text-right">
                    {seg.displayValue ?? seg.value.toLocaleString("en-US")}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {footer && <div className="pt-1">{footer}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Vertical Bar Chart — Mobile-friendly, Theme-aware                         */
/* -------------------------------------------------------------------------- */

export interface BarItem {
  label: string;
  value: number;
  color?: string;
  displayValue?: string;
}

export function PanelBarChart({
  title,
  subtitle,
  items,
  height = 160,
}: {
  title: string;
  subtitle?: string;
  items: BarItem[];
  height?: number;
}) {
  const safeItems = items.length > 0 ? items : [{ label: "—", value: 0 }];
  const maxVal = Math.max(...safeItems.map((i) => Math.max(0, i.value)), 1);

  return (
    <div className="rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-4 sm:p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
      <div>
        <h3 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-[var(--fg)]">
          {title}
        </h3>
        {subtitle && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-[var(--fg-muted)]">
            {subtitle}
          </p>
        )}
      </div>

      <div
        className="flex items-end justify-between gap-2 sm:gap-3 pt-4 border-b border-slate-200/70 dark:border-[var(--border)] pb-1"
        style={{ height }}
      >
        {safeItems.map((item, idx) => {
          const pct = Math.max(6, Math.round((Math.max(0, item.value) / maxVal) * 100));
          const barColor = item.color || "var(--accent, #143df5)";
          return (
            <div key={`${item.label}-${idx}`} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5 min-w-0">
              <span className="text-[10px] sm:text-[11px] font-bold text-slate-700 dark:text-[var(--fg-secondary)] tabular-nums truncate max-w-full">
                {item.displayValue ?? item.value.toLocaleString("en-US")}
              </span>
              <div
                className="w-full max-w-[44px] rounded-t-lg transition-all duration-500"
                style={{
                  height: `${pct}%`,
                  backgroundColor: barColor,
                }}
                title={`${item.label}: ${item.displayValue ?? item.value}`}
              />
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2 sm:gap-3">
        {safeItems.map((item, idx) => (
          <span
            key={`${item.label}-lbl-${idx}`}
            className="flex-1 text-center text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-[var(--fg-muted)] truncate"
          >
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
