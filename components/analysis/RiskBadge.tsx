import { cn } from "@/lib/utils";
import type { Verdict, Confidence, SupplyImpactLevel } from "@/lib/types";

// ── Verdict badge ─────────────────────────────────────────────

interface VerdictBadgeProps {
  verdict: Verdict | string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function VerdictBadge({ verdict, size = "md", className }: VerdictBadgeProps) {
  const v = verdict?.toLowerCase();

  const variantMap: Record<string, string> = {
    bearish: "bg-risk-bearish/10 border-risk-bearish/25 text-risk-bearish",
    neutral: "bg-risk-neutral/10 border-risk-neutral/25 text-text-secondary",
    bullish: "bg-risk-bullish/10 border-risk-bullish/25 text-risk-bullish",
  };

  const sizeMap = {
    sm: "text-[10px] px-1.5 py-0.5 tracking-[0.15em]",
    md: "text-xs px-2 py-0.5 tracking-widest",
    lg: "text-sm px-3 py-1 tracking-widest",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded border font-mono font-medium uppercase",
        variantMap[v] ?? variantMap.neutral,
        sizeMap[size],
        className
      )}
    >
      {v === "bearish" && <span className="mr-1">▼</span>}
      {v === "bullish" && <span className="mr-1">▲</span>}
      {v === "neutral" && <span className="mr-1">—</span>}
      {verdict?.toUpperCase()}
    </span>
  );
}

// ── Confidence badge ──────────────────────────────────────────

interface ConfidenceBadgeProps {
  confidence: Confidence | string;
  className?: string;
}

export function ConfidenceBadge({ confidence, className }: ConfidenceBadgeProps) {
  const c = confidence?.toLowerCase();
  const variantMap: Record<string, string> = {
    high: "bg-accent-cyan/10 border-accent-cyan/25 text-accent-cyan",
    medium: "bg-accent-purple/10 border-accent-purple/25 text-accent-purple-glow",
    low: "bg-surface-3 border-border text-text-muted",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded border font-mono text-xs font-medium uppercase px-2 py-0.5 tracking-widest",
        variantMap[c] ?? variantMap.low,
        className
      )}
    >
      {c === "high" && <span className="w-1.5 h-1.5 rounded-full bg-accent-cyan inline-block" />}
      {c === "medium" && <span className="w-1.5 h-1.5 rounded-full bg-accent-purple inline-block" />}
      {c === "low" && <span className="w-1.5 h-1.5 rounded-full bg-text-muted inline-block" />}
      {confidence?.toUpperCase()} CONF
    </span>
  );
}

// ── Supply impact badge ────────────────────────────────────────

interface SupplyImpactBadgeProps {
  level: SupplyImpactLevel | string;
  pct?: string;
  className?: string;
}

export function SupplyImpactBadge({ level, pct, className }: SupplyImpactBadgeProps) {
  const variantMap: Record<string, string> = {
    critical: "bg-risk-bearish/15 border-risk-bearish/30 text-risk-bearish",
    high: "bg-orange-500/10 border-orange-500/25 text-orange-400",
    medium: "bg-yellow-500/10 border-yellow-500/25 text-yellow-400",
    low: "bg-surface-3 border-border text-text-secondary",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded border font-mono text-xs font-medium uppercase px-2 py-0.5 tracking-widest",
        variantMap[level] ?? variantMap.low,
        className
      )}
    >
      {level?.toUpperCase()}
      {pct && ` · ${pct}%`}
    </span>
  );
}

// ── Vesting type badge ─────────────────────────────────────────

interface VestingBadgeProps {
  type: "cliff" | "linear" | string;
  className?: string;
}

export function VestingBadge({ type, className }: VestingBadgeProps) {
  const isCliff = type === "cliff";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded border font-mono text-xs font-medium uppercase px-2 py-0.5 tracking-widest",
        isCliff
          ? "bg-risk-bearish/8 border-risk-bearish/20 text-risk-bearish/80"
          : "bg-risk-bullish/8 border-risk-bullish/20 text-risk-bullish/80",
        className
      )}
    >
      {isCliff ? "⬇ CLIFF" : "～ LINEAR"}
    </span>
  );
}

// ── Recipient type badge ───────────────────────────────────────

interface RecipientBadgeProps {
  type: string;
  className?: string;
}

const RECIPIENT_COLORS: Record<string, string> = {
  team: "bg-risk-bearish/10 border-risk-bearish/20 text-risk-bearish/80",
  investors: "bg-risk-bearish/10 border-risk-bearish/20 text-risk-bearish/80",
  community: "bg-risk-bullish/8 border-risk-bullish/20 text-risk-bullish/70",
  ecosystem: "bg-accent-cyan/8 border-accent-cyan/20 text-accent-cyan/80",
  mixed: "bg-surface-3 border-border text-text-secondary",
};

export function RecipientBadge({ type, className }: RecipientBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded border font-mono text-xs font-medium uppercase px-2 py-0.5 tracking-widest",
        RECIPIENT_COLORS[type] ?? RECIPIENT_COLORS.mixed,
        className
      )}
    >
      {type?.toUpperCase()}
    </span>
  );
}
