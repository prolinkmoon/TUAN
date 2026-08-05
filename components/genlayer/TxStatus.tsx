"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Loader2, CheckCircle2, XCircle, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TxState } from "@/lib/types";
import { GENLAYER_EXPLORER_URL } from "@/lib/contracts/config";

interface TxStatusProps {
  txState: TxState;
  className?: string;
  compact?: boolean;
}

const STAGE_MESSAGES: Record<string, { label: string; sub: string }> = {
  submitting: {
    label: "Submitting unlock event…",
    sub: "Broadcasting transaction to GenLayer network",
  },
  pending: {
    label: "Waiting for confirmation…",
    sub: "Transaction is in the mempool",
  },
  confirming: {
    label: "Confirming on-chain…",
    sub: "Block confirmation in progress",
  },
  validators_running: {
    label: "AI consensus running…",
    sub: "5 validators independently running LLM reasoning over verified market data",
  },
  consensus_reached: {
    label: "Consensus finalized…",
    sub: "Writing verdict permanently to on-chain storage",
  },
  success: {
    label: "Complete",
    sub: "Analysis is ready",
  },
  error: {
    label: "Transaction failed",
    sub: "",
  },
};

export function TxStatus({ txState, className, compact = false }: TxStatusProps) {
  const { stage, txHash, error } = txState;

  if (stage === "idle") return null;

  const msg = STAGE_MESSAGES[stage] ?? { label: stage, sub: "" };
  const isLoading = !["success", "error"].includes(stage);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        className={cn(
          "relative rounded-lg border p-4 flex items-start gap-3 overflow-hidden",
          stage === "success" && "border-risk-bullish/20 bg-risk-bullish/5",
          stage === "error" && "border-risk-bearish/20 bg-risk-bearish/5",
          !["success", "error"].includes(stage) &&
          "border-accent-purple/20 bg-accent-purple/5",
          className
        )}
      >
        {/* Icon */}
        <div className="mt-0.5 flex-shrink-0">
          {isLoading && (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            >
              <Loader2 className="w-4 h-4 text-accent-purple" />
            </motion.div>
          )}
          {stage === "success" && (
            <CheckCircle2 className="w-4 h-4 text-risk-bullish" />
          )}
          {stage === "error" && (
            <XCircle className="w-4 h-4 text-risk-bearish" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className="font-mono text-sm font-medium text-text-primary">
            {msg.label}
          </p>
          {!compact && (
            <>
              {error ? (
                <p className="font-mono text-xs text-risk-bearish mt-1 break-all">
                  {error}
                </p>
              ) : (
                msg.sub && (
                  <p className="font-mono text-xs text-text-secondary mt-1">
                    {msg.sub}
                  </p>
                )
              )}
              {txHash && (
                <a
                  href={`${GENLAYER_EXPLORER_URL}/tx/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 mt-2 font-mono text-xs text-accent-purple/70 hover:text-accent-purple transition-colors"
                >
                  {txHash.slice(0, 18)}…
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </>
          )}
        </div>

        {/* Pulsing bar for active states */}
        {isLoading && (
          <div className="absolute bottom-0 left-0 right-0 h-0.5 overflow-hidden rounded-b-lg">
            <motion.div
              className="h-full bg-accent-purple"
              animate={{ x: ["-100%", "100%"] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
