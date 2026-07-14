"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Search,
  Filter,
  TrendingDown,
  TrendingUp,
  Minus,
  Clock,
  BarChart3,
  Plus,
  RefreshCw,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  VerdictBadge,
  ConfidenceBadge,
  VestingBadge,
  RecipientBadge,
} from "@/components/analysis/RiskBadge";
import { StatusIndicator } from "@/components/terminal/StatusIndicator";
import {
  cn,
  formatTokenAmount,
  getDaysUntil,
  estimateUnlockValueUsd,
} from "@/lib/utils";
import { useContractEvents } from "@/lib/genlayer/hooks";
import type { UnlockWithAnalysis } from "@/lib/types";

// ── Report card ───────────────────────────────────────────────

function ReportCard({
  item,
  index,
}: {
  item: UnlockWithAnalysis;
  index: number;
}) {
  const { event, analysis } = item;
  const days = getDaysUntil(event.unlock_date);
  const estimatedValue =
    analysis?.market_snapshot
      ? estimateUnlockValueUsd(
        event.amount_tokens,
        analysis.market_snapshot.price_usd
      )
      : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
    >
      <Link href={`/token/${event.unlock_id}`}>
        <div
          className={cn(
            "group border rounded-lg p-5 transition-all duration-300 cursor-pointer",
            "bg-surface hover:shadow-card-hover",
            analysis?.verdict === "bearish" &&
            "border-risk-bearish/15 hover:border-risk-bearish/30",
            analysis?.verdict === "bullish" &&
            "border-risk-bullish/15 hover:border-risk-bullish/30",
            analysis?.verdict === "neutral" &&
            "border-border hover:border-text-muted/30",
            !analysis && "border-border hover:border-accent-purple/20"
          )}
        >
          <div className="flex items-start justify-between gap-4">
            {/* Token info */}
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded border border-accent-purple/20 bg-accent-purple/8 flex items-center justify-center flex-shrink-0">
                <span className="font-mono text-xs font-bold text-accent-purple-glow">
                  {event.token_symbol.slice(0, 2)}
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-semibold text-text-primary">
                    {event.token_symbol}
                  </span>
                  <span className="font-mono text-xs text-text-muted">
                    {event.project}
                  </span>
                  {analysis && (
                    <VerdictBadge verdict={analysis.verdict} size="sm" />
                  )}
                  {!analysis && (
                    <span className="font-mono text-[10px] text-text-muted border border-border px-1.5 py-0.5 rounded uppercase tracking-widest">
                      Pending
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                  <div className="flex items-center gap-1 font-mono text-xs text-text-muted">
                    <Clock className="w-3 h-3" />
                    {days < 0
                      ? `${Math.abs(days)}d ago`
                      : days === 0
                        ? "Today"
                        : `${days}d`}
                  </div>
                  <span className="font-mono text-xs text-text-muted">
                    {formatTokenAmount(event.amount_tokens)} {event.token_symbol}
                  </span>
                  {estimatedValue && (
                    <span className="font-mono text-xs text-text-muted">
                      {estimatedValue}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right side */}
            <div className="flex flex-col items-end gap-2 flex-shrink-0">
              {analysis ? (
                <>
                  <ConfidenceBadge confidence={analysis.confidence} />
                  <div className="flex gap-3">
                    <div className="text-right">
                      <p className="font-mono text-lg font-bold text-risk-bearish tabular-nums">
                        {analysis.bearish_pct}%
                      </p>
                      <p className="font-mono text-[10px] text-text-muted uppercase tracking-widest">
                        Bearish
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <StatusIndicator status="pending" label="Awaiting AI" />
              )}
            </div>
          </div>

          {/* Analysis excerpt */}
          {analysis?.reasoning && (
            <p className="font-mono text-[11px] text-text-muted mt-3 line-clamp-2 leading-relaxed border-t border-border/50 pt-3">
              {analysis.reasoning}
            </p>
          )}

          {/* Tags */}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <VestingBadge type={event.vesting_type} />
            <RecipientBadge type={event.recipient_type} />
            <span className="font-mono text-[10px] text-text-muted">
              {event.pct_of_circulating_supply}% of supply
            </span>
          </div>

          {/* View arrow */}
          <div className="flex items-center justify-end mt-3">
            <span className="font-mono text-xs text-accent-purple/50 group-hover:text-accent-purple transition-colors flex items-center gap-1">
              View Full Report <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

// ── Skeleton card ─────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="border border-border rounded-lg p-5 bg-surface space-y-3">
      <div className="flex items-start gap-3">
        <div className="shimmer w-9 h-9 rounded" />
        <div className="flex-1 space-y-2">
          <div className="shimmer h-4 w-32 rounded" />
          <div className="shimmer h-3 w-48 rounded" />
        </div>
      </div>
      <div className="shimmer h-3 w-full rounded" />
      <div className="shimmer h-3 w-4/5 rounded" />
    </div>
  );
}

// ── Empty state ───────────────────────────────────────────────

function EmptyState({ searching }: { searching: boolean }) {
  return (
    <div className="border border-border rounded-lg bg-surface p-16 text-center space-y-4">
      <BarChart3 className="w-8 h-8 text-text-muted mx-auto" />
      <div>
        <p className="font-display font-semibold text-text-primary">
          {searching ? "No matching reports" : "No analyses yet"}
        </p>
        <p className="font-mono text-xs text-text-muted mt-1">
          {searching
            ? "Try a different search term or filter"
            : "Submit an unlock event to generate the first AI verdict"}
        </p>
      </div>
      {!searching && (
        <Button asChild variant="terminal" size="sm">
          <Link href="/analyze" className="gap-1.5">
            <Plus className="w-3 h-3" />
            Submit Unlock Event
          </Link>
        </Button>
      )}
    </div>
  );
}

// ── Error state ───────────────────────────────────────────────

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="border border-risk-bearish/20 bg-risk-bearish/5 rounded-lg p-12 text-center space-y-4">
      <AlertCircle className="w-8 h-8 text-risk-bearish mx-auto" />
      <div>
        <p className="font-display font-semibold text-text-primary">
          Failed to load reports
        </p>
        <p className="font-mono text-xs text-text-muted mt-1 max-w-sm mx-auto">
          {message}
        </p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry} className="gap-1.5">
        <RefreshCw className="w-3.5 h-3.5" />
        Retry
      </Button>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────

type FilterType = "all" | "analyzed" | "pending";
type VerdictFilter = "all" | "bearish" | "neutral" | "bullish";

export default function ReportsPage() {
  const { items, loading, error, refetch } = useContractEvents();
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [verdictFilter, setVerdictFilter] = useState<VerdictFilter>("all");

  const filtered = items.filter((item) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      item.event.token_symbol.toLowerCase().includes(q) ||
      item.event.project.toLowerCase().includes(q) ||
      item.event.unlock_id.includes(q);

    const matchType =
      filterType === "all" ||
      (filterType === "analyzed" && item.hasAnalysis) ||
      (filterType === "pending" && !item.hasAnalysis);

    const matchVerdict =
      verdictFilter === "all" || item.analysis?.verdict === verdictFilter;

    return matchSearch && matchType && matchVerdict;
  });

  const analyzedCount = items.filter((i) => i.hasAnalysis).length;
  const bearishCount = items.filter(
    (i) => i.analysis?.verdict === "bearish"
  ).length;

  const isSearching =
    !!search || filterType !== "all" || verdictFilter !== "all";

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-terminal-grid fixed inset-0 pointer-events-none opacity-40" />

      <div className="relative max-w-4xl mx-auto px-6 py-10">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between gap-4 mb-3">
            <div>
              <h1 className="font-display text-3xl font-bold text-text-primary mb-1">
                AI Analysis Reports
              </h1>
              <p className="font-mono text-xs text-text-muted">
                Historical token unlock analyses · AI verdicts stored permanently on-chain
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={refetch}
                disabled={loading}
                className="gap-1.5"
              >
                {loading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">Refresh</span>
              </Button>
              <Button asChild variant="default" size="sm" className="gap-1.5">
                <Link href="/analyze">
                  <Plus className="w-3.5 h-3.5" />
                  New Analysis
                </Link>
              </Button>
            </div>
          </div>

          {/* Stats bar */}
          <div className="flex gap-4 flex-wrap mt-4">
            {[
              {
                label: "Total Events",
                value: loading ? "—" : String(items.length),
                color: "text-text-primary",
              },
              {
                label: "Analyzed",
                value: loading ? "—" : String(analyzedCount),
                color: "text-accent-cyan",
              },
              {
                label: "Bearish Verdicts",
                value: loading ? "—" : String(bearishCount),
                color: "text-risk-bearish",
              },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-2">
                <span
                  className={cn(
                    "font-mono text-2xl font-bold tabular-nums",
                    s.color
                  )}
                >
                  {s.value}
                </span>
                <span className="font-mono text-[10px] text-text-muted uppercase tracking-widest">
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Search & filters */}
        <div className="space-y-3 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
            <Input
              placeholder="Search by token, project, or unlock ID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            {/* Type filter */}
            <div className="flex items-center gap-1">
              <Filter className="w-3 h-3 text-text-muted" />
              {(["all", "analyzed", "pending"] as FilterType[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilterType(f)}
                  className={cn(
                    "font-mono text-xs px-2.5 py-1 rounded uppercase tracking-widest transition-colors",
                    filterType === f
                      ? "bg-accent-purple/15 text-accent-purple-glow border border-accent-purple/30"
                      : "text-text-muted hover:text-text-secondary"
                  )}
                >
                  {f}
                </button>
              ))}
            </div>

            {/* Verdict filter */}
            <div className="flex items-center gap-1">
              {(
                ["all", "bearish", "neutral", "bullish"] as VerdictFilter[]
              ).map((f) => (
                <button
                  key={f}
                  onClick={() => setVerdictFilter(f)}
                  className={cn(
                    "font-mono text-xs px-2.5 py-1 rounded uppercase tracking-widest transition-colors flex items-center gap-1",
                    verdictFilter === f
                      ? f === "bearish"
                        ? "bg-risk-bearish/10 text-risk-bearish border border-risk-bearish/25"
                        : f === "bullish"
                          ? "bg-risk-bullish/10 text-risk-bullish border border-risk-bullish/25"
                          : "bg-accent-purple/15 text-accent-purple-glow border border-accent-purple/30"
                      : "text-text-muted hover:text-text-secondary"
                  )}
                >
                  {f === "bearish" && <TrendingDown className="w-3 h-3" />}
                  {f === "bullish" && <TrendingUp className="w-3 h-3" />}
                  {f === "neutral" && <Minus className="w-3 h-3" />}
                  {f}
                </button>
              ))}
            </div>

            <span className="font-mono text-xs text-text-muted ml-auto">
              {loading
                ? "Loading…"
                : `${filtered.length} result${filtered.length !== 1 ? "s" : ""}`}
            </span>
          </div>
        </div>

        {/* Results */}
        {loading && items.length === 0 ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : error && items.length === 0 ? (
          <ErrorState message={error} onRetry={refetch} />
        ) : filtered.length === 0 ? (
          <EmptyState searching={isSearching} />
        ) : (
          <div className="space-y-3">
            {filtered.map((item, i) => (
              <ReportCard key={item.event.unlock_id} item={item} index={i} />
            ))}
          </div>
        )}

        {/* Data note */}
        <p className="font-mono text-[10px] text-text-muted text-center mt-8">
          All analyses stored immutably on GenLayer · Data from CoinGecko Live API
        </p>
      </div>
    </div>
  );
}
