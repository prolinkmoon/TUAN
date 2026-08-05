"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAccount } from "wagmi";
import {
  Info,
  ArrowRight,
  HelpCircle,
  Calendar,
  Hash,
  Coins,
  Percent,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { WalletButton } from "@/components/wallet/WalletButton";
import { ConsensusTracker } from "@/components/genlayer/ConsensusTracker";
import { TxStatus } from "@/components/genlayer/TxStatus";
import { VestingBadge, RecipientBadge } from "@/components/analysis/RiskBadge";
import { useAddUnlockEvent, useAnalyzeUnlock } from "@/lib/genlayer/hooks";
import { cn } from "@/lib/utils";
import type { AddUnlockEventInput, VestingType, RecipientType } from "@/lib/types";

// ── Field wrapper ─────────────────────────────────────────────

function Field({
  label,
  hint,
  required,
  children,
  error,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
  error?: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <label className="font-mono text-xs text-text-secondary uppercase tracking-widest">
          {label}
          {required && <span className="text-accent-purple ml-1">*</span>}
        </label>
        {hint && (
          <div className="relative group">
            <HelpCircle className="w-3 h-3 text-text-muted cursor-help" />
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-surface-2 border border-border rounded-md font-mono text-[11px] text-text-secondary invisible group-hover:visible z-10 shadow-xl">
              {hint}
            </div>
          </div>
        )}
      </div>
      {children}
      {error && (
        <p className="font-mono text-[11px] text-risk-bearish">{error}</p>
      )}
    </div>
  );
}

// ── Section header ────────────────────────────────────────────

function SectionHeader({ step, title, description }: { step: string; title: string; description: string }) {
  return (
    <div className="flex items-start gap-4 mb-6">
      <div className="w-7 h-7 rounded border border-accent-purple/30 bg-accent-purple/8 flex items-center justify-center flex-shrink-0 mt-0.5">
        <span className="font-mono text-xs text-accent-purple font-semibold">{step}</span>
      </div>
      <div>
        <h2 className="font-display font-semibold text-text-primary">{title}</h2>
        <p className="font-mono text-xs text-text-muted mt-0.5">{description}</p>
      </div>
    </div>
  );
}

// ── Empty wallet state ────────────────────────────────────────

function WalletGate() {
  return (
    <div className="flex flex-col items-center justify-center py-20 space-y-5">
      <div className="w-12 h-12 rounded-full border border-border bg-surface-2 flex items-center justify-center">
        <Info className="w-5 h-5 text-text-muted" />
      </div>
      <div className="text-center">
        <p className="font-display font-semibold text-text-primary mb-1">
          Connect your wallet
        </p>
        <p className="font-mono text-xs text-text-muted">
          A wallet connection is required to submit unlock events to the GenLayer contract.
        </p>
      </div>
      <WalletButton />
    </div>
  );
}

// ── Initial form defaults ─────────────────────────────────────

const DEFAULT_FORM: AddUnlockEventInput = {
  project: "",
  token_symbol: "",
  coingecko_id: "",
  unlock_date: "",
  amount_tokens: "",
  pct_of_circulating_supply: "",
  vesting_type: "cliff",
  recipient_type: "investors",
};

// ── Page ──────────────────────────────────────────────────────

export default function AnalyzePage() {
  const router = useRouter();
  const { isConnected } = useAccount();
  const [form, setForm] = useState<AddUnlockEventInput>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof AddUnlockEventInput, string>>>({});
  const [phase, setPhase] = useState<"form" | "submitted" | "analyzing" | "done">("form");
  const [unlockId, setUnlockId] = useState<string | null>(null);
  const [fetchingCoinId, setFetchingCoinId] = useState(false);
  const [fetchingSupplyPct, setFetchingSupplyPct] = useState(false);

  const { txState: submitTx, submit, reset: resetSubmit } = useAddUnlockEvent();
  const { txState: analyzeTx, analyze, validatorAttempt, reset: resetAnalyze } = useAnalyzeUnlock();

  // Active tx state for the tracker
  const activeTx = phase === "analyzing" ? analyzeTx : submitTx;

  function setField<K extends keyof AddUnlockEventInput>(key: K, value: AddUnlockEventInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate(): boolean {
    const errs: typeof errors = {};
    if (!form.project.trim()) errs.project = "Required";
    if (!form.token_symbol.trim()) errs.token_symbol = "Required";
    if (!form.coingecko_id.trim()) errs.coingecko_id = "Required";
    if (!form.unlock_date) errs.unlock_date = "Required";
    if (!form.amount_tokens || isNaN(parseFloat(form.amount_tokens)))
      errs.amount_tokens = "Enter a valid number";
    if (!form.pct_of_circulating_supply || isNaN(parseFloat(form.pct_of_circulating_supply)))
      errs.pct_of_circulating_supply = "Enter a valid percentage";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function getCoinGeckoData(useExistingId: boolean) {
    const params = new URLSearchParams();
    if (useExistingId && form.coingecko_id.trim()) {
      params.set("id", form.coingecko_id.trim());
    } else {
      if (form.project.trim()) params.set("name", form.project.trim());
      if (form.token_symbol.trim()) params.set("symbol", form.token_symbol.trim());
    }
    const response = await fetch(`/api/coingecko?${params.toString()}`, { cache: "no-store" });
    const result = await response.json() as {
      success: boolean;
      id?: string;
      circulating_supply?: string;
      error?: string;
    };
    if (!response.ok || !result.success || !result.id || !result.circulating_supply) {
      throw new Error(result.error ?? "Unable to fetch CoinGecko data");
    }
    return result as { success: true; id: string; circulating_supply: string };
  }

  async function handleGetCoinGeckoId() {
    if (!form.project.trim() && !form.token_symbol.trim()) {
      setErrors((prev) => ({ ...prev, coingecko_id: "Enter Project Name or Token Symbol first" }));
      return;
    }
    setFetchingCoinId(true);
    try {
      const result = await getCoinGeckoData(false);
      setField("coingecko_id", result.id);
    } catch (error) {
      setErrors((prev) => ({
        ...prev,
        coingecko_id: error instanceof Error ? error.message : "CoinGecko lookup failed",
      }));
    } finally {
      setFetchingCoinId(false);
    }
  }

  async function handleGetSupplyPercentage() {
    const amount = Number(form.amount_tokens);
    if (!Number.isFinite(amount) || amount <= 0) {
      setErrors((prev) => ({ ...prev, amount_tokens: "Enter Amount of Tokens first" }));
      return;
    }
    setFetchingSupplyPct(true);
    try {
      const result = await getCoinGeckoData(true);
      const circulatingSupply = Number(result.circulating_supply);
      const percentage = amount / circulatingSupply * 100;
      const formatted = percentage.toFixed(8).replace(/0+$/, "").replace(/\.$/, "");
      setForm((prev) => ({
        ...prev,
        coingecko_id: result.id,
        pct_of_circulating_supply: formatted,
      }));
      setErrors((prev) => ({
        ...prev,
        coingecko_id: undefined,
        pct_of_circulating_supply: undefined,
      }));
    } catch (error) {
      setErrors((prev) => ({
        ...prev,
        pct_of_circulating_supply: error instanceof Error ? error.message : "Supply lookup failed",
      }));
    } finally {
      setFetchingSupplyPct(false);
    }
  }

  async function handleSubmit() {
    if (!validate()) return;
    const id = await submit(form);
    if (id) {
      setUnlockId(id);
      setPhase("submitted");
    }
  }

  async function handleAnalyze() {
    if (!unlockId) return;
    setPhase("analyzing");
    const result = await analyze(unlockId);
    if (result) {
      setPhase("done");
      setTimeout(() => router.push(`/token/${unlockId}`), 1500);
    }
  }

  function handleReset() {
    setForm(DEFAULT_FORM);
    setErrors({});
    setPhase("form");
    setUnlockId(null);
    resetSubmit();
    resetAnalyze();
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-terminal-grid fixed inset-0 pointer-events-none opacity-40" />

      <div className="relative max-w-3xl mx-auto px-6 py-10">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <span className="label-mono">New Analysis</span>
            <ChevronRight className="w-3 h-3 text-text-muted" />
            <span className="font-mono text-xs text-accent-purple">Submit Unlock Event</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-text-primary mb-2">
            Analyze Upcoming Unlock
          </h1>
          <p className="font-mono text-xs text-text-muted leading-relaxed">
            Submit a token unlock event to the GenLayer contract. After submission, trigger
            the AI consensus process — 5 validators will independently analyze verified live market data
            and deliver a bearish/neutral/bullish verdict.
          </p>
        </div>

        {/* Wallet gate */}
        {!isConnected ? (
          <div className="border border-border rounded-lg bg-surface">
            <WalletGate />
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {/* ── Step 1: Form ─────────────────────────────── */}
            {phase === "form" && (
              <motion.div
                key="form"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="space-y-4"
              >
                {/* Section 1 — Token Info */}
                <div className="border border-border rounded-lg bg-surface p-6">
                  <SectionHeader
                    step="1"
                    title="Token Identity"
                    description="Identify the token being unlocked"
                  />
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field label="Project Name" required error={errors.project}>
                      <div className="relative">
                        <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
                        <Input
                          placeholder="e.g. Arbitrum"
                          value={form.project}
                          onChange={(e) => setField("project", e.target.value)}
                          className={cn("pl-8", errors.project && "border-risk-bearish/50")}
                        />
                      </div>
                    </Field>
                    <Field label="Token Symbol" required error={errors.token_symbol}>
                      <Input
                        placeholder="e.g. ARB"
                        value={form.token_symbol}
                        onChange={(e) => setField("token_symbol", e.target.value.toUpperCase())}
                        className={cn("font-mono uppercase", errors.token_symbol && "border-risk-bearish/50")}
                      />
                    </Field>
                    <Field
                      label="CoinGecko ID"
                      required
                      hint="The CoinGecko internal ID, not the ticker. e.g. 'arbitrum' for ARB. Find it in the CoinGecko URL."
                      error={errors.coingecko_id}
                    >
                      <div className="flex gap-2">
                        <Input
                          placeholder="e.g. arbitrum"
                          value={form.coingecko_id}
                          onChange={(e) => setField("coingecko_id", e.target.value.toLowerCase())}
                          className={cn("font-mono lowercase", errors.coingecko_id && "border-risk-bearish/50")}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-10 font-mono"
                          disabled={fetchingCoinId}
                          onClick={handleGetCoinGeckoId}
                        >
                          {fetchingCoinId ? "..." : "Get"}
                        </Button>
                      </div>
                    </Field>
                  </div>
                </div>

                {/* Section 2 — Unlock Details */}
                <div className="border border-border rounded-lg bg-surface p-6">
                  <SectionHeader
                    step="2"
                    title="Unlock Details"
                    description="Specifics of the token release event"
                  />
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field label="Unlock Date" required error={errors.unlock_date}>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
                        <Input
                          type="date"
                          value={form.unlock_date}
                          onChange={(e) => setField("unlock_date", e.target.value)}
                          className={cn("pl-8", errors.unlock_date && "border-risk-bearish/50")}
                        />
                      </div>
                    </Field>
                    <Field
                      label="Amount of Tokens"
                      required
                      hint="Raw token count being unlocked, not USD value."
                      error={errors.amount_tokens}
                    >
                      <div className="relative">
                        <Coins className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
                        <Input
                          type="text"
                          placeholder="e.g. 700000000"
                          value={form.amount_tokens}
                          onChange={(e) => setField("amount_tokens", e.target.value)}
                          className={cn("pl-8 font-mono", errors.amount_tokens && "border-risk-bearish/50")}
                        />
                      </div>
                    </Field>
                    <Field
                      label="% of Circulating Supply"
                      required
                      hint="The unlock amount expressed as a percentage of current circulating supply."
                      error={errors.pct_of_circulating_supply}
                    >
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Percent className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
                          <Input
                            type="text"
                            placeholder="e.g. 8.2"
                            value={form.pct_of_circulating_supply}
                            onChange={(e) => setField("pct_of_circulating_supply", e.target.value)}
                            className={cn("pl-8 font-mono", errors.pct_of_circulating_supply && "border-risk-bearish/50")}
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-10 font-mono"
                          disabled={fetchingSupplyPct}
                          onClick={handleGetSupplyPercentage}
                        >
                          {fetchingSupplyPct ? "..." : "Get"}
                        </Button>
                      </div>
                    </Field>
                  </div>
                </div>

                {/* Section 3 — Classification */}
                <div className="border border-border rounded-lg bg-surface p-6">
                  <SectionHeader
                    step="3"
                    title="Classification"
                    description="Vesting type and recipient — key factors in the AI analysis"
                  />
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field
                      label="Vesting Type"
                      hint="Cliff = single large release. Linear = gradual drip over time."
                    >
                      <Select
                        value={form.vesting_type}
                        onValueChange={(v) => setField("vesting_type", v as VestingType)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="cliff">⬇ Cliff — Single large unlock</SelectItem>
                          <SelectItem value="linear">～ Linear — Gradual release</SelectItem>
                        </SelectContent>
                      </Select>
                      <div className="mt-1.5">
                        <VestingBadge type={form.vesting_type} />
                      </div>
                    </Field>
                    <Field
                      label="Recipient Type"
                      hint="Team/investor unlocks are historically more bearish than community or ecosystem allocations."
                    >
                      <Select
                        value={form.recipient_type}
                        onValueChange={(v) => setField("recipient_type", v as RecipientType)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="team">Team</SelectItem>
                          <SelectItem value="investors">Investors</SelectItem>
                          <SelectItem value="community">Community</SelectItem>
                          <SelectItem value="ecosystem">Ecosystem</SelectItem>
                          <SelectItem value="mixed">Mixed</SelectItem>
                        </SelectContent>
                      </Select>
                      <div className="mt-1.5">
                        <RecipientBadge type={form.recipient_type} />
                      </div>
                    </Field>
                  </div>
                </div>

                {/* What happens next info */}
                <div className="border border-accent-purple/15 rounded-lg bg-accent-purple/5 p-4 flex gap-3">
                  <Info className="w-4 h-4 text-accent-purple flex-shrink-0 mt-0.5" />
                  <div className="font-mono text-xs text-text-secondary leading-relaxed">
                    Submitting this form calls{" "}
                    <code className="text-accent-cyan">add_unlock_event()</code> on the GenLayer
                    contract. A stable <code className="text-accent-cyan">unlock_id</code> is
                    generated from project + symbol + date. After submission you can trigger the
                    AI consensus analysis.
                  </div>
                </div>

                {/* Submit */}
                <TxStatus txState={submitTx} />
                <Button
                  onClick={handleSubmit}
                  disabled={submitTx.stage !== "idle"}
                  size="lg"
                  className="w-full gap-2"
                >
                  {submitTx.stage === "idle" ? (
                    <>Submit Unlock Event <ArrowRight className="w-4 h-4" /></>
                  ) : (
                    <>Processing…</>
                  )}
                </Button>
              </motion.div>
            )}

            {/* ── Step 2: Submitted — trigger analysis ──────── */}
            {(phase === "submitted" || phase === "analyzing" || phase === "done") && (
              <motion.div
                key="submitted"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                {/* Success confirmation */}
                <div className="border border-risk-bullish/20 bg-risk-bullish/5 rounded-lg p-5 flex items-start gap-4">
                  <div className="w-8 h-8 rounded-full bg-risk-bullish/10 border border-risk-bullish/30 flex items-center justify-center flex-shrink-0">
                    <span className="text-risk-bullish text-sm">✓</span>
                  </div>
                  <div>
                    <p className="font-display font-semibold text-text-primary mb-0.5">
                      Unlock event submitted
                    </p>
                    <p className="font-mono text-xs text-text-secondary">
                      Unlock ID:{" "}
                      <span className="text-accent-cyan break-all">{unlockId}</span>
                    </p>
                  </div>
                </div>

                {/* Consensus tracker */}
                <ConsensusTracker
                  stage={activeTx.stage}
                  txHash={activeTx.txHash}
                  validatorAttempt={validatorAttempt}
                />

                {/* Analyze CTA */}
                {phase === "submitted" && (
                  <div className="space-y-3">
                    <div className="border border-accent-purple/15 rounded-lg bg-accent-purple/5 p-4 flex gap-3">
                      <Info className="w-4 h-4 text-accent-purple flex-shrink-0 mt-0.5" />
                      <p className="font-mono text-xs text-text-secondary leading-relaxed">
                        The unlock event is now on-chain. Click below to call{" "}
                        <code className="text-accent-cyan">analyze_unlock()</code>. This
                        triggers GenLayer validators to fetch live market data and run AI
                        consensus. The process takes approximately 30–90 seconds.
                      </p>
                    </div>
                    <Button
                      onClick={handleAnalyze}
                      size="lg"
                      variant="cyan"
                      className="w-full gap-2"
                    >
                      Run AI Consensus Analysis
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                    <button
                      onClick={handleReset}
                      className="w-full text-center font-mono text-xs text-text-muted hover:text-text-secondary transition-colors"
                    >
                      Submit another event instead
                    </button>
                  </div>
                )}

                {/* Analyzing state */}
                {phase === "analyzing" && (
                  <TxStatus txState={analyzeTx} />
                )}

                {/* Done — redirect pending */}
                {phase === "done" && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-6"
                  >
                    <p className="font-mono text-sm text-risk-bullish">
                      ✓ Analysis complete — redirecting to report…
                    </p>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
