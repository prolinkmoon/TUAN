"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  RefreshCw,
  Filter,
  TrendingDown,
  TrendingUp,
  Minus,
  Clock,
  AlertCircle,
  Plus,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  VerdictBadge,
  ConfidenceBadge,
  VestingBadge,
  RecipientBadge,
  SupplyImpactBadge,
} from "@/components/analysis/RiskBadge";
import { StatusIndicator } from "@/components/terminal/StatusIndicator";
import {
  cn,
  formatTokenAmount,
  getDaysUntil,
  getSupplyImpactLevel,
  estimateUnlockValueUsd,
} from "@/lib/utils";
import { useContractEvents } from "@/lib/genlayer/hooks";
import type { UnlockWithAnalysis } from "@/lib/types";

// 30-second auto-refresh keeps the terminal "live"
const REFRESH_INTERVAL_MS = 30_000;

// ── Terminal header bar ───────────────────────────────────────

function TerminalHeader({
  lastUpdated,
  onRefresh,
  refreshing,
}: {
  lastUpdated: Date | null;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const [now, setNow] = useState(new Date());
  // tick every second for the live clock
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const secondsAgo = lastUpdated
    ? Math.round((now.getTime() - lastUpdated.getTime()) / 1000)
    : null;

  return (
    <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-surface-2 font-mono text-xs">
      <div className="flex items-center gap-4">
        <StatusIndicator status="active" label="LIVE" />
        <span className="text-text-muted">
          TUAN · UNLOCK INTELLIGENCE TERMINAL
        </span>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-text-muted hidden sm:block">
          {now.toUTCString().replace("GMT", "UTC")}
        </span>
        {secondsAgo !== null && (
          <span className="text-text-muted hidden sm:block">
            Updated {secondsAgo}s ago
          </span>
        )}
        <button
          onClick={onRefresh}
          disabled={refreshing}
          className="flex items-center gap-1.5 text-accent-purple/70 hover:text-accent-purple transition-colors disabled:opacity-50"
        >
          <RefreshCw className={cn("w-3 h-3", refreshing && "animate-spin")} />
          REFRESH
        </button>
      </div>
    </div>
  );
}

// ── Column header ─────────────────────────────────────────────

function ColHeader({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <th
      className={cn(
        "px-4 py-3 text-left font-mono text-[10px] text-text-muted uppercase tracking-widest border-b border-border bg-surface-2 font-normal",
        className
      )}
    >
      {children}
    </th>
  );
}

// ── Countdown cell ────────────────────────────────────────────

function CountdownCell({ date }: { date: string }) {
  const days = getDaysUntil(date);
  const color =
    days < 0
      ? "text-text-muted"
      : days <= 7
        ? "text-risk-bearish"
        : days <= 14
          ? "text-orange-400"
          : "text-text-secondary";

  return (
    <div
      className={cn(
        "font-mono text-xs tabular-nums flex items-center gap-1",
        color
      )}
    >
      <Clock className="w-3 h-3 flex-shrink-0" />
      {days < 0 ? `${Math.abs(days)}d ago` : days === 0 ? "Today" : `${days}d`}
    </div>
  );
}

// ── Verdict cell ──────────────────────────────────────────────

function VerdictCell({
  analysis,
}: {
  analysis: UnlockWithAnalysis["analysis"];
}) {
  if (!analysis) {
    return (
      <div className="flex items-center gap-2">
        <span className="font-mono text-xs text-text-muted italic">Pending</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2">
      {analysis.verdict === "bearish" && (
        <TrendingDown className="w-3.5 h-3.5 text-risk-bearish flex-shrink-0" />
      )}
      {analysis.verdict === "bullish" && (
        <TrendingUp className="w-3.5 h-3.5 text-risk-bullish flex-shrink-0" />
      )}
      {analysis.verdict === "neutral" && (
        <Minus className="w-3.5 h-3.5 text-text-secondary flex-shrink-0" />
      )}
      <VerdictBadge verdict={analysis.verdict} size="sm" />
      <span className="font-mono text-xs text-text-muted tabular-nums">
        {analysis.verdict === "bearish"
          ? analysis.bearish_pct
          : analysis.verdict === "bullish"
            ? analysis.bullish_pct
            : analysis.neutral_pct}
        %
      </span>
    </div>
  );
}

// ── Table row ─────────────────────────────────────────────────

function UnlockRow({
  item,
  index,
}: {
  item: UnlockWithAnalysis;
  index: number;
}) {
  const { event, analysis } = item;
  const impactLevel = getSupplyImpactLevel(event.pct_of_circulating_supply);
  const estimatedValue =
    analysis?.market_snapshot
      ? estimateUnlockValueUsd(
        event.amount_tokens,
        analysis.market_snapshot.price_usd
      )
      : "—";

  return (
    <motion.tr
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className="group border-b border-border/50 hover:bg-surface-2/60 transition-colors duration-150 cursor-pointer"
    >
      {/* Token */}
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded bg-accent-purple/10 border border-accent-purple/20 flex items-center justify-center flex-shrink-0">
            <span className="font-mono text-[10px] font-bold text-accent-purple-glow">
              {event.token_symbol.slice(0, 2)}
            </span>
          </div>
          <div>
            <p className="font-mono text-sm font-semibold text-text-primary">
              {event.token_symbol}
            </p>
            <p className="font-mono text-[10px] text-text-muted">
              {event.project}
            </p>
          </div>
        </div>
      </td>

      {/* Unlock date / countdown */}
      <td className="px-4 py-3.5">
        <div className="space-y-1">
          <p className="font-mono text-xs text-text-primary">{event.unlock_date}</p>
          <CountdownCell date={event.unlock_date} />
        </div>
      </td>

      {/* Amount */}
      <td className="px-4 py-3.5">
        <div className="space-y-0.5">
          <p className="font-mono text-sm text-text-primary tabular-nums">
            {formatTokenAmount(event.amount_tokens)}
          </p>
          {estimatedValue !== "—" && (
            <p className="font-mono text-[10px] text-text-muted">
              {estimatedValue}
            </p>
          )}
        </div>
      </td>

      {/* Supply impact */}
      <td className="px-4 py-3.5">
        <SupplyImpactBadge
          level={impactLevel}
          pct={parseFloat(event.pct_of_circulating_supply).toFixed(1)}
        />
      </td>

      {/* Type */}
      <td className="px-4 py-3.5">
        <div className="flex flex-col gap-1">
          <VestingBadge type={event.vesting_type} />
          <RecipientBadge type={event.recipient_type} />
        </div>
      </td>

      {/* TUAN Verdict */}
      <td className="px-4 py-3.5">
        <VerdictCell analysis={analysis} />
      </td>

      {/* Confidence */}
      <td className="px-4 py-3.5">
        {analysis ? (
          <ConfidenceBadge confidence={analysis.confidence} />
        ) : (
          <span className="font-mono text-xs text-text-muted">—</span>
        )}
      </td>

      {/* Action */}
      <td className="px-4 py-3.5">
        <Link
          href={`/token/${event.unlock_id}`}
          className="inline-flex items-center gap-1 font-mono text-xs text-accent-purple/60 hover:text-accent-purple transition-colors"
        >
          VIEW <ArrowRight className="w-3 h-3" />
        </Link>
      </td>
    </motion.tr>
  );
}

// ── Loading skeleton rows ─────────────────────────────────────

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 4 }).map((_, i) => (
        <tr key={i} className="border-b border-border/50">
          {Array.from({ length: 8 }).map((_, j) => (
            <td key={j} className="px-4 py-4">
              <div className="shimmer h-4 rounded w-full max-w-[120px]" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

// ── Error state ───────────────────────────────────────────────

function ErrorRow({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <tr>
      <td colSpan={8} className="px-4 py-12 text-center">
        <div className="flex flex-col items-center gap-4">
          <AlertCircle className="w-7 h-7 text-risk-bearish" />
          <div>
            <p className="font-mono text-sm text-text-secondary">
              Failed to load on-chain data
            </p>
            <p className="font-mono text-xs text-text-muted mt-1 max-w-xs mx-auto">
              {message}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={onRetry} className="gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </Button>
        </div>
      </td>
    </tr>
  );
}

// ── Empty state ───────────────────────────────────────────────

function EmptyRow() {
  return (
    <tr>
      <td colSpan={8} className="px-4 py-20 text-center">
        <div className="flex flex-col items-center gap-4">
          <AlertCircle className="w-8 h-8 text-text-muted" />
          <div>
            <p className="font-mono text-sm text-text-secondary">
              No unlock events on-chain yet
            </p>
            <p className="font-mono text-xs text-text-muted mt-1">
              Submit the first unlock event to get started
            </p>
          </div>
          <Button asChild variant="terminal" size="sm">
            <Link href="/analyze" className="gap-1.5">
              <Plus className="w-3 h-3" />
              Submit Unlock Event
            </Link>
          </Button>
        </div>
      </td>
    </tr>
  );
}

// ── Filter bar ────────────────────────────────────────────────

type FilterVerdict = "all" | "bearish" | "neutral" | "bullish" | "pending";

function FilterBar({
  active,
  onChange,
}: {
  active: FilterVerdict;
  onChange: (v: FilterVerdict) => void;
}) {
  const filters: { value: FilterVerdict; label: string }[] = [
    { value: "all", label: "All" },
    { value: "bearish", label: "Bearish" },
    { value: "neutral", label: "Neutral" },
    { value: "bullish", label: "Bullish" },
    { value: "pending", label: "Pending" },
  ];
  return (
    <div className="flex items-center gap-1">
      <Filter className="w-3 h-3 text-text-muted mr-1" />
      {filters.map((f) => (
        <button
          key={f.value}
          onClick={() => onChange(f.value)}
          className={cn(
            "font-mono text-xs px-3 py-1.5 rounded transition-all duration-150 uppercase tracking-widest",
            active === f.value
              ? "bg-accent-purple/15 text-accent-purple-glow border border-accent-purple/30"
              : "text-text-muted hover:text-text-secondary hover:bg-surface-3"
          )}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}

// ── Summary strip ─────────────────────────────────────────────

function SummaryStrip({ items }: { items: UnlockWithAnalysis[] }) {
  const analyzed = items.filter((i) => i.hasAnalysis);
  const bearish = analyzed.filter((i) => i.analysis?.verdict === "bearish").length;
  const bullish = analyzed.filter((i) => i.analysis?.verdict === "bullish").length;
  const neutral = analyzed.filter((i) => i.analysis?.verdict === "neutral").length;
  const upcoming7d = items.filter((i) => {
    const d = getDaysUntil(i.event.unlock_date);
    return d >= 0 && d <= 7;
  }).length;

  const stats = [
    { label: "Total Events", value: String(items.length), color: "text-text-primary" },
    { label: "Analyzed", value: String(analyzed.length), color: "text-accent-cyan" },
    { label: "Bearish", value: String(bearish), color: "text-risk-bearish" },
    { label: "Neutral", value: String(neutral), color: "text-text-secondary" },
    { label: "Bullish", value: String(bullish), color: "text-risk-bullish" },
    { label: "Unlocking ≤7d", value: String(upcoming7d), color: "text-orange-400" },
  ];

  return (
    <div className="grid grid-cols-3 sm:grid-cols-6 border-b border-border">
      {stats.map((s, i) => (
        <div
          key={s.label}
          className={cn(
            "px-4 py-3 border-r border-border last:border-r-0",
            i >= 3 && "border-t sm:border-t-0"
          )}
        >
          <p className="font-mono text-[10px] text-text-muted uppercase tracking-widest mb-0.5">
            {s.label}
          </p>
          <p className={cn("font-mono text-lg font-bold tabular-nums", s.color)}>
            {s.value}
          </p>
        </div>
      ))}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────

export default function TerminalPage() {
  const { items, loading, error, lastUpdated, refetch } = useContractEvents(
    REFRESH_INTERVAL_MS
  );
  const [filter, setFilter] = useState<FilterVerdict>("all");
  const [manualRefreshing, setManualRefreshing] = useState(false);

  const handleRefresh = async () => {
    setManualRefreshing(true);
    await refetch();
    setManualRefreshing(false);
  };

  const filtered = items.filter((item) => {
    if (filter === "all") return true;
    if (filter === "pending") return !item.hasAnalysis;
    return item.analysis?.verdict === filter;
  });

  const isRefreshing = loading || manualRefreshing;

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-terminal-grid fixed inset-0 pointer-events-none opacity-40" />

      <div className="relative max-w-screen-2xl mx-auto">
        {/* Page title */}
        <div className="px-6 pt-8 pb-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-text-primary mb-1">
                Unlock Intelligence Terminal
              </h1>
              <p className="font-mono text-xs text-text-muted">
                Upcoming token unlock events · TUAN AI predictions · Live supply pressure analysis
              </p>
            </div>
            <Button asChild variant="default" size="sm">
              <Link href="/analyze" className="gap-1.5 shrink-0">
                <Plus className="w-3.5 h-3.5" />
                Submit Event
              </Link>
            </Button>
          </div>
        </div>

        {/* Main terminal panel */}
        <div className="mx-6 mb-8 border border-border rounded-lg overflow-hidden shadow-card">
          {/* Terminal chrome header */}
          <TerminalHeader
            lastUpdated={lastUpdated}
            onRefresh={handleRefresh}
            refreshing={isRefreshing}
          />

          {/* Summary strip — show real counts or zeros while loading */}
          <SummaryStrip items={items} />

          {/* Filter bar */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-surface-2/40">
            <FilterBar active={filter} onChange={setFilter} />
            <div className="flex items-center gap-2">
              {loading && (
                <Loader2 className="w-3 h-3 text-accent-purple animate-spin" />
              )}
              <span className="font-mono text-xs text-text-muted">
                {loading
                  ? "Loading…"
                  : `${filtered.length} event${filtered.length !== 1 ? "s" : ""}`}
              </span>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <ColHeader>Token</ColHeader>
                  <ColHeader>Unlock Date</ColHeader>
                  <ColHeader>Amount</ColHeader>
                  <ColHeader>Supply Impact</ColHeader>
                  <ColHeader>Type</ColHeader>
                  <ColHeader>TUAN Prediction</ColHeader>
                  <ColHeader>Confidence</ColHeader>
                  <ColHeader>
                    <span className="sr-only">Actions</span>
                  </ColHeader>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence mode="popLayout">
                  {loading && items.length === 0 ? (
                    <SkeletonRows />
                  ) : error && items.length === 0 ? (
                    <ErrorRow message={error} onRetry={handleRefresh} />
                  ) : filtered.length === 0 ? (
                    <EmptyRow />
                  ) : (
                    filtered.map((item, i) => (
                      <UnlockRow
                        key={item.event.unlock_id}
                        item={item}
                        index={i}
                      />
                    ))
                  )}
                </AnimatePresence>
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-4 py-2.5 border-t border-border bg-surface-2/40">
            <span className="font-mono text-[10px] text-text-muted uppercase tracking-widest">
              Data · GenLayer On-Chain · CoinGecko Live
            </span>
            <Link
              href="/reports"
              className="font-mono text-[10px] text-accent-purple/60 hover:text-accent-purple transition-colors uppercase tracking-widest flex items-center gap-1"
            >
              Historical Reports <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Info strip */}
        <div className="mx-6 mb-8 grid sm:grid-cols-3 gap-4">
          {[
            {
              label: "AI Consensus Engine",
              value: "GenLayer · 7 Validators",
              color: "text-accent-purple",
            },
            {
              label: "Market Data",
              value: "CoinGecko Live API",
              color: "text-accent-cyan",
            },
            {
              label: "Storage",
              value: "Immutable On-Chain",
              color: "text-risk-bullish",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="border border-border rounded-lg px-4 py-3 bg-surface flex items-center justify-between"
            >
              <span className="font-mono text-xs text-text-muted uppercase tracking-widest">
                {item.label}
              </span>
              <span className={cn("font-mono text-xs font-semibold", item.color)}>
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
