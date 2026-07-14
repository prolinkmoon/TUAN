import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(value: string | number | undefined, decimals = 2): string {
  if (value === undefined || value === null || value === "unknown") return "—";
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return "—";
  if (Math.abs(num) >= 1e9) return `$${(num / 1e9).toFixed(decimals)}B`;
  if (Math.abs(num) >= 1e6) return `$${(num / 1e6).toFixed(decimals)}M`;
  if (Math.abs(num) >= 1e3) return `$${(num / 1e3).toFixed(decimals)}K`;
  return `$${num.toFixed(decimals)}`;
}

export function formatTokenAmount(value: string | number | undefined): string {
  if (value === undefined || value === null || value === "unknown") return "—";
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return "—";
  if (Math.abs(num) >= 1e9) return `${(num / 1e9).toFixed(2)}B`;
  if (Math.abs(num) >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
  if (Math.abs(num) >= 1e3) return `${(num / 1e3).toFixed(2)}K`;
  return num.toFixed(2);
}

export function formatPercent(value: string | number | undefined, showSign = false): string {
  if (value === undefined || value === null || value === "unknown") return "—";
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return "—";
  const sign = showSign && num > 0 ? "+" : "";
  return `${sign}${num.toFixed(2)}%`;
}

export function formatPrice(value: string | number | undefined): string {
  if (value === undefined || value === null || value === "unknown") return "—";
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return "—";
  if (num < 0.01) return `$${num.toFixed(6)}`;
  if (num < 1) return `$${num.toFixed(4)}`;
  if (num < 100) return `$${num.toFixed(2)}`;
  return `$${num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function getDaysUntil(dateStr: string): number {
  const now = new Date();
  const target = new Date(dateStr);
  const diff = target.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function formatUnlockDate(dateStr: string): string {
  const days = getDaysUntil(dateStr);
  const date = new Date(dateStr);
  const formatted = date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  if (days < 0) return `${formatted} (${Math.abs(days)}d ago)`;
  if (days === 0) return `${formatted} (Today)`;
  if (days === 1) return `${formatted} (Tomorrow)`;
  return `${formatted} (${days}d)`;
}

export function getVerdictColor(verdict: string): string {
  switch (verdict?.toLowerCase()) {
    case "bearish": return "text-risk-bearish";
    case "bullish": return "text-risk-bullish";
    default: return "text-text-secondary";
  }
}

export function getVerdictBg(verdict: string): string {
  switch (verdict?.toLowerCase()) {
    case "bearish": return "rgba(248,113,113,0.1)";
    case "bullish": return "rgba(52,211,153,0.1)";
    default: return "rgba(107,114,128,0.1)";
  }
}

export function getConfidenceColor(confidence: string): string {
  switch (confidence?.toLowerCase()) {
    case "high": return "text-accent-cyan";
    case "medium": return "text-accent-purple-glow";
    default: return "text-text-secondary";
  }
}

export function truncateAddress(address: string, chars = 4): string {
  if (!address) return "";
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

export function estimateUnlockValueUsd(
  amountTokens: string,
  priceUsd: string
): string {
  const amount = parseFloat(amountTokens);
  const price = parseFloat(priceUsd);
  if (isNaN(amount) || isNaN(price)) return "—";
  return formatNumber(amount * price);
}

export function getSupplyImpactLevel(pct: string): "critical" | "high" | "medium" | "low" {
  const num = parseFloat(pct);
  if (isNaN(num)) return "low";
  if (num >= 10) return "critical";
  if (num >= 5) return "high";
  if (num >= 2) return "medium";
  return "low";
}

export function getSupplyImpactColor(level: string): string {
  switch (level) {
    case "critical": return "text-risk-bearish";
    case "high": return "text-orange-400";
    case "medium": return "text-yellow-400";
    default: return "text-text-secondary";
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
