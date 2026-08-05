"use client";

import { use, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ExternalLink,
  RefreshCw,
  Brain,
  ChevronRight,
  Copy,
  Check,
  AlertCircle,
  Loader2,
  Play,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ProbabilityChart } from "@/components/charts/ProbabilityChart";
import { SupplyImpactChart } from "@/components/charts/SupplyImpactChart";
import { MarketSnapshotCard } from "@/components/charts/MarketSnapshotCard";
import { ConsensusTracker } from "@/components/genlayer/ConsensusTracker";
import { ValidatorFlow } from "@/components/genlayer/ValidatorFlow";
import {
  VerdictBadge,
  ConfidenceBadge,
  VestingBadge,
  RecipientBadge,
  SupplyImpactBadge,
} from "@/components/analysis/RiskBadge";
import { StatusIndicator } from "@/components/terminal/StatusIndicator";
import { useUnlockEvent, useAnalysis, useAnalyzeUnlock } from "@/lib/genlayer/hooks";
import {
  cn,
  formatTokenAmount,
  getSupplyImpactLevel,
  estimateUnlockValueUsd,
  getDaysUntil,
  formatUnlockDate,
} from "@/lib/utils";
import { GENLAYER_EXPLORER_URL } from "@/lib/contracts/config";
import type { Analysis, UnlockEvent } from "@/lib/types";

// ── Loading skeleton ──────────────────────────────────────────

function Skeleton({ className }: { className?: string }) {
  return <div className={cn("shimmer rounded", className)} />;
}

function LoadingState() {
  return (
    <div className="space-y-6">
      <div className="border border-border rounded-lg bg-surface p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
        <div className="grid grid-cols-3 gap-4 mt-4">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      </div>
      <div className="border border-border rounded-lg bg-surface p-6 space-y-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-6 w-4/5" />
      </div>
    </div>
  );
}

// ── Not found state ───────────────────────────────────────────

function NotFoundState({ unlockId }: { unlockId: string }) {
  return (
    <div className="border border-border rounded-lg bg-surface p-12 text-center space-y-4">
      <AlertCircle className="w-8 h-8 text-text-muted mx-auto" />
      <div>
        <p className="font-display font-semibold text-text-primary">
          Unlock event not found
        </p>
        <p className="font-mono text-xs text-text-muted mt-1 break-all max-w-sm mx-auto">
          No on-chain event found for ID:{" "}
          <span className="text-accent-cyan">{unlockId}</span>
        </p>
      </div>
      <Button asChild variant="outline" size="sm">
        <Link href="/terminal">Back to Terminal</Link>
      </Button>
    </div>
  );
}

// ── Error state ───────────────────────────────────────────────

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="border border-risk-bearish/20 bg-risk-bearish/5 rounded-lg p-8 text-center space-y-4">
      <AlertCircle className="w-8 h-8 text-risk-bearish mx-auto" />
      <div>
        <p className="font-display font-semibold text-text-primary">
          Failed to load
        </p>
        <p className="font-mono text-xs text-text-muted mt-1">{message}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </Button>
      )}
    </div>
  );
}

// ── Pending analysis state ────────────────────────────────────

function PendingAnalysisState({
  event,
  onAnalyze,
  analyzing,
}: {
  event: UnlockEvent;
  onAnalyze: () => void;
  analyzing: boolean;
}) {
  return (
    <div className="border border-accent-purple/20 bg-accent-purple/5 rounded-lg p-8 text-center space-y-5">
      <motion.div
        animate={{ rotate: [0, 360] }}
        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
        className="w-12 h-12 rounded-full border border-accent-purple/30 flex items-center justify-center mx-auto"
      >
        <Brain className="w-5 h-5 text-accent-purple" />
      </motion.div>
      <div>
        <p className="font-display font-semibold text-text-primary">
          Analysis not yet triggered
        </p>
        <p className="font-mono text-xs text-text-muted mt-1">
          The unlock event exists on-chain but no AI verdict has been generated
          yet.
        </p>
      </div>
      <Button
        onClick={onAnalyze}
        disabled={analyzing}
        variant="default"
        className="gap-2"
      >
        {analyzing ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Running consensus…
          </>
        ) : (
          <>
            <Play className="w-4 h-4" />
            Run AI Analysis
          </>
        )}
      </Button>
    </div>
  );
}

// ── CopyId ────────────────────────────────────────────────────

function CopyId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 font-mono text-xs text-text-muted hover:text-text-primary transition-colors"
    >
      {copied ? (
        <Check className="w-3 h-3 text-risk-bullish" />
      ) : (
        <Copy className="w-3 h-3" />
      )}
      {id}
    </button>
  );
}

// ── Main analysis view ────────────────────────────────────────

function AnalysisReport({
  event,
  analysis,
}: {
  event: UnlockEvent;
  analysis: Analysis;
}) {
  const impactLevel = getSupplyImpactLevel(event.pct_of_circulating_supply);
  const estimatedValue = analysis.market_snapshot
    ? estimateUnlockValueUsd(
      event.amount_tokens,
      analysis.market_snapshot.price_usd
    )
    : "—";
  const daysUntil = getDaysUntil(event.unlock_date);

  const verdictBorder =
    analysis.verdict === "bearish"
      ? "rgba(248,113,113,0.2)"
      : analysis.verdict === "bullish"
        ? "rgba(52,211,153,0.2)"
        : "rgba(107,114,128,0.2)";
  const verdictBg =
    analysis.verdict === "bearish"
      ? "rgba(248,113,113,0.05)"
      : analysis.verdict === "bullish"
        ? "rgba(52,211,153,0.05)"
        : "rgba(107,114,128,0.05)";

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      {/* Header verdict card */}
      <div
        className="border rounded-lg p-6"
        style={{ background: verdictBg, borderColor: verdictBorder }}
      >
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-3">
            {/* Token */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded border border-accent-purple/20 bg-accent-purple/10 flex items-center justify-center">
                <span className="font-mono text-sm font-bold text-accent-purple-glow">
                  {event.token_symbol.slice(0, 2)}
                </span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-2xl font-bold text-text-primary">
                    {event.token_symbol}
                  </h1>
                  <span className="font-mono text-sm text-text-muted">
                    {event.project}
                  </span>
                </div>
                <CopyId id={event.unlock_id} />
              </div>
            </div>

            {/* Verdict badges */}
            <div className="flex flex-wrap items-center gap-2">
              <VerdictBadge verdict={analysis.verdict} size="lg" />
              <ConfidenceBadge confidence={analysis.confidence} />
              {analysis.cached && (
                <span className="font-mono text-xs text-text-muted border border-border px-2 py-0.5 rounded uppercase tracking-widest">
                  Cached
                </span>
              )}
            </div>
          </div>

          {/* Quick probability stats */}
          <div className="flex gap-6">
            {[
              {
                label: "Bearish",
                value: `${analysis.bearish_pct}%`,
                hex: "#F87171",
              },
              {
                label: "Neutral",
                value: `${analysis.neutral_pct}%`,
                hex: "#6B7280",
              },
              {
                label: "Bullish",
                value: `${analysis.bullish_pct}%`,
                hex: "#34D399",
              },
            ].map((s) => (
              <div key={s.label} className="text-right">
                <p
                  className="font-mono text-2xl font-bold tabular-nums"
                  style={{ color: s.hex }}
                >
                  {s.value}
                </p>
                <p className="font-mono text-[10px] text-text-muted uppercase tracking-widest">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Unlock info strip */}
        <div
          className="mt-5 pt-5 border-t grid grid-cols-2 sm:grid-cols-4 gap-4"
          style={{ borderColor: "rgba(255,255,255,0.06)" }}
        >
          {[
            { label: "Unlock Date", value: formatUnlockDate(event.unlock_date) },
            {
              label: "Amount",
              value: `${formatTokenAmount(event.amount_tokens)} ${event.token_symbol}`,
            },
            { label: "Est. Value", value: estimatedValue },
            {
              label: "Days Until",
              value:
                daysUntil < 0
                  ? `${Math.abs(daysUntil)}d ago`
                  : `${daysUntil}d`,
            },
          ].map((s) => (
            <div key={s.label}>
              <p className="label-mono mb-0.5">{s.label}</p>
              <p className="font-mono text-sm font-semibold text-text-primary">
                {s.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 2-col layout */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Left — analysis details */}
        <div className="lg:col-span-2 space-y-4">
          {/* Probability distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Probability Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <ProbabilityChart
                bearish={analysis.bearish_pct}
                neutral={analysis.neutral_pct}
                bullish={analysis.bullish_pct}
              />
            </CardContent>
          </Card>

          {/* AI Reasoning */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Brain className="w-4 h-4 text-accent-purple" />
                <CardTitle className="text-sm">AI Reasoning</CardTitle>
                <StatusIndicator status="complete" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="font-mono text-sm text-text-secondary leading-relaxed">
                {analysis.reasoning}
              </p>
            </CardContent>
          </Card>

          {/* Key Factors */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Key Factors</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {analysis.key_factors.map((factor, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.08 }}
                    className="flex items-start gap-3"
                  >
                    <span className="font-mono text-xs text-accent-purple mt-0.5 flex-shrink-0">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <p className="font-mono text-xs text-text-secondary leading-relaxed">
                      {factor}
                    </p>
                  </motion.li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Supply impact chart */}
          {analysis.market_snapshot && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Supply Impact Visualization</CardTitle>
              </CardHeader>
              <CardContent>
                <SupplyImpactChart
                  circulatingSupply={analysis.market_snapshot.circulating_supply}
                  unlockAmount={event.amount_tokens}
                  tokenSymbol={event.token_symbol}
                />
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right — sidebar */}
        <div className="space-y-4">
          {/* Market snapshot */}
          {analysis.market_snapshot && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Market Snapshot</CardTitle>
              </CardHeader>
              <CardContent>
                <MarketSnapshotCard
                  snapshot={analysis.market_snapshot}
                  tokenSymbol={event.token_symbol}
                />
              </CardContent>
            </Card>
          )}

          {/* Event metadata */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Event Metadata</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="label-mono mb-1">Vesting Type</p>
                <VestingBadge type={event.vesting_type} />
              </div>
              <Separator />
              <div>
                <p className="label-mono mb-1">Recipient</p>
                <RecipientBadge type={event.recipient_type} />
              </div>
              <Separator />
              <div>
                <p className="label-mono mb-1">Supply Impact Level</p>
                <SupplyImpactBadge
                  level={impactLevel}
                  pct={parseFloat(
                    event.pct_of_circulating_supply
                  ).toFixed(1)}
                />
              </div>
              <Separator />
              <div>
                <p className="label-mono mb-1">CoinGecko ID</p>
                <p className="font-mono text-xs text-text-secondary">
                  {event.coingecko_id}
                </p>
              </div>
              <Separator />
              <div>
                <p className="label-mono mb-1">Submitted By</p>
                <p className="font-mono text-[11px] text-text-muted break-all">
                  {event.submitted_by}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* GenLayer info */}
          <Card>
            <CardContent className="pt-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="label-mono">Consensus</span>
                <StatusIndicator status="complete" label="VERIFIED" />
              </div>
              <div className="flex items-center justify-between">
                <span className="label-mono">Validators</span>
                <span className="font-mono text-xs text-accent-cyan">5 / 5</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="label-mono">Network</span>
                <span className="font-mono text-xs text-text-secondary">
                  GenLayer Studionet
                </span>
              </div>
              <a
                href={GENLAYER_EXPLORER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 font-mono text-xs text-accent-purple/60 hover:text-accent-purple transition-colors mt-2"
              >
                View on GenLayer Explorer
                <ExternalLink className="w-3 h-3" />
              </a>
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}

// ── Page ──────────────────────────────────────────────────────

export default function TokenPage({
  params,
}: {
  params: Promise<{ unlockId: string }>;
}) {
  const { unlockId } = use(params);

  const {
    event,
    loading: eventLoading,
    error: eventError,
  } = useUnlockEvent(unlockId);

  const {
    analysis,
    loading: analysisLoading,
    error: analysisError,
    refresh,
  } = useAnalysis(unlockId);

  const { txState: analyzeTx, analyze, validatorAttempt } = useAnalyzeUnlock();
  const [triggeredAnalysis, setTriggeredAnalysis] = useState(false);

  const loading = eventLoading || analysisLoading;
  const error = eventError || analysisError;

  const handleAnalyze = async () => {
    setTriggeredAnalysis(true);
    const result = await analyze(unlockId);
    if (result) refresh();
  };

  // ── Render states ────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-6xl mx-auto px-6 py-10">
          <div className="h-8 w-48 shimmer rounded mb-8" />
          <LoadingState />
        </div>
      </div>
    );
  }

  // Hard error (RPC failure, not just "event doesn't exist")
  if (error && !event) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-6xl mx-auto px-6 py-10">
          <ErrorState message={error} />
        </div>
      </div>
    );
  }

  // Event genuinely doesn't exist on-chain
  if (!event) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-6xl mx-auto px-6 py-10">
          <NotFoundState unlockId={unlockId} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-terminal-grid fixed inset-0 pointer-events-none opacity-40" />
      <div className="relative max-w-6xl mx-auto px-6 py-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-6 font-mono text-xs text-text-muted">
          <Link
            href="/reports"
            className="hover:text-text-secondary transition-colors"
          >
            Reports
          </Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-text-secondary">
            {event.token_symbol} · {event.project}
          </span>
        </div>

        {/* Nav row */}
        <div className="flex items-center justify-between mb-6">
          <Button asChild variant="ghost" size="sm" className="gap-1.5">
            <Link href="/terminal">
              <ArrowLeft className="w-3.5 h-3.5" />
              Terminal
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={refresh}
            disabled={analysisLoading}
            className="gap-1.5"
          >
            {analysisLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            Refresh
          </Button>
        </div>

        {/* No analysis yet — show event header + trigger button */}
        {!analysis && !triggeredAnalysis && (
          <div className="space-y-4">
            <div className="border border-border rounded-lg bg-surface p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded border border-accent-purple/20 bg-accent-purple/10 flex items-center justify-center">
                  <span className="font-mono text-sm font-bold text-accent-purple-glow">
                    {event.token_symbol.slice(0, 2)}
                  </span>
                </div>
                <div>
                  <h1 className="font-display text-xl font-bold text-text-primary">
                    {event.token_symbol} · {event.project}
                  </h1>
                  <p className="font-mono text-xs text-text-muted">
                    {event.unlock_date}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <VestingBadge type={event.vesting_type} />
                <RecipientBadge type={event.recipient_type} />
                <SupplyImpactBadge
                  level={getSupplyImpactLevel(event.pct_of_circulating_supply)}
                  pct={parseFloat(event.pct_of_circulating_supply).toFixed(1)}
                />
              </div>
            </div>
            <PendingAnalysisState
              event={event}
              onAnalyze={handleAnalyze}
              analyzing={analyzeTx.stage !== "idle"}
            />
          </div>
        )}

        {/* Analysis triggered — show consensus tracker */}
        {triggeredAnalysis && !analysis && (
          <div className="space-y-4">
            <ConsensusTracker
              stage={analyzeTx.stage}
              txHash={analyzeTx.txHash}
              validatorAttempt={validatorAttempt}
            />
            <ValidatorFlow active={analyzeTx.stage === "validators_running"} />
          </div>
        )}

        {/* Analysis ready — show full report */}
        {analysis && <AnalysisReport event={event} analysis={analysis} />}
      </div>
    </div>
  );
}
