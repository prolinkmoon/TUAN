"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Loader2, X, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TxStage } from "@/lib/types";
import { GENLAYER_EXPLORER_URL } from "@/lib/contracts/config";

interface Step {
  id: string;
  label: string;
  description: string;
  stage: TxStage;
}

const STEPS: Step[] = [
  {
    id: "submit",
    label: "Unlock Event Verified",
    description: "Event data committed to GenLayer contract storage",
    stage: "pending",
  },
  {
    id: "market",
    label: "Market Data Collected",
    description: "Validators receive a signed, verified live CoinGecko snapshot",
    stage: "confirming",
  },
  {
    id: "validators",
    label: "Validator Consensus Running",
    description: "5 validators run independent LLM reasoning over combined data",
    stage: "validators_running",
  },
  {
    id: "assessment",
    label: "AI Risk Assessment",
    description: "Comparative equivalence principle applied to reach consensus",
    stage: "consensus_reached",
  },
  {
    id: "finalize",
    label: "Consensus Stored On-Chain",
    description: "Verdict permanently written to GenLayer contract storage",
    stage: "success",
  },
];

const STAGE_ORDER: TxStage[] = [
  "idle",
  "submitting",
  "pending",
  "confirming",
  "validators_running",
  "consensus_reached",
  "success",
  "error",
];

function stageIndex(stage: TxStage): number {
  return STAGE_ORDER.indexOf(stage);
}

function getStepStatus(
  step: Step,
  currentStage: TxStage
): "pending" | "active" | "complete" | "error" {
  if (currentStage === "error") {
    const stepIdx = STEPS.indexOf(step);
    const activeIdx = STEPS.findIndex(
      (s) => stageIndex(s.stage) >= stageIndex(currentStage)
    );
    if (stepIdx < activeIdx) return "complete";
    if (stepIdx === activeIdx) return "error";
    return "pending";
  }

  const currentIdx = stageIndex(currentStage);
  const stepStageIdx = stageIndex(step.stage);

  if (currentIdx > stepStageIdx) return "complete";
  if (currentIdx === stepStageIdx) return "active";
  return "pending";
}

interface ConsensusTrackerProps {
  stage: TxStage;
  txHash?: string;
  validatorAttempt?: number;
  className?: string;
}

export function ConsensusTracker({
  stage,
  txHash,
  validatorAttempt = 0,
  className,
}: ConsensusTrackerProps) {
  const [validatorCount, setValidatorCount] = useState(0);

  useEffect(() => {
    if (stage === "validators_running" && validatorCount < 5) {
      const interval = setInterval(() => {
        setValidatorCount((c) => Math.min(c + 1, 5));
      }, 800);
      return () => clearInterval(interval);
    }
    if (stage !== "validators_running") {
      setValidatorCount(0);
    }
  }, [stage, validatorCount]);

  return (
    <div
      className={cn(
        "bg-surface border border-border rounded-lg overflow-hidden",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-surface-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-text-muted uppercase tracking-widest">
            Analysis Status
          </span>
        </div>
        {txHash && (
          <a
            href={`${GENLAYER_EXPLORER_URL}/tx/${txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-xs text-accent-purple/60 hover:text-accent-purple transition-colors"
          >
            {txHash.slice(0, 10)}…
          </a>
        )}
      </div>

      {/* Steps */}
      <div className="p-5 space-y-0">
        {STEPS.map((step, i) => {
          const status = getStepStatus(step, stage);
          return (
            <div key={step.id} className="flex gap-4">
              {/* Spine */}
              <div className="flex flex-col items-center">
                <StepIcon status={status} />
                {i < STEPS.length - 1 && (
                  <motion.div
                    className={cn(
                      "w-px flex-1 mt-1 min-h-[20px]",
                      status === "complete"
                        ? "bg-accent-purple/40"
                        : "bg-border"
                    )}
                    initial={{ scaleY: 0, originY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ delay: i * 0.1 }}
                  />
                )}
              </div>

              {/* Content */}
              <div className={cn("pb-5", i === STEPS.length - 1 && "pb-0")}>
                <p
                  className={cn(
                    "font-mono text-sm font-medium transition-colors duration-300",
                    status === "complete" && "text-text-primary",
                    status === "active" && "text-accent-cyan",
                    status === "pending" && "text-text-muted",
                    status === "error" && "text-risk-bearish"
                  )}
                >
                  {step.label}
                </p>
                <AnimatePresence>
                  {(status === "active" || status === "complete") && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="text-xs text-text-secondary mt-0.5 font-mono"
                    >
                      {step.description}
                    </motion.p>
                  )}
                </AnimatePresence>

                {/* Validator progress */}
                {step.id === "validators" && status === "active" && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-2 flex items-center gap-2"
                  >
                    <div className="flex gap-1">
                      {Array.from({ length: 5 }).map((_, vi) => (
                        <motion.div
                          key={vi}
                          className={cn(
                            "w-3 h-3 rounded-sm border",
                            vi < validatorCount
                              ? "bg-accent-purple border-accent-purple/60"
                              : "bg-surface-3 border-border"
                          )}
                          initial={{ scale: 0 }}
                          animate={{ scale: vi < validatorCount ? 1 : 0.7 }}
                          transition={{ delay: vi * 0.1 }}
                        />
                      ))}
                    </div>
                    <span className="font-mono text-xs text-text-muted">
                      {validatorCount}/5 validators
                    </span>
                  </motion.div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom status bar */}
      <div
        className={cn(
          "px-5 py-3 border-t border-border font-mono text-xs flex items-center justify-between",
          stage === "success" && "bg-risk-bullish/5",
          stage === "error" && "bg-risk-bearish/5"
        )}
      >
        <span className="text-text-muted uppercase tracking-widest">
          {stage === "success" && "✓ Consensus Finalized"}
          {stage === "error" && "✗ Consensus Failed"}
          {stage === "validators_running" &&
            `Polling validators… attempt ${validatorAttempt}`}
          {stage !== "success" &&
            stage !== "error" &&
            stage !== "validators_running" && (
              <span className="animate-pulse">Processing…</span>
            )}
        </span>
        {stage === "validators_running" && (
          <span className="text-accent-purple">
            {validatorCount}/7 ACTIVE
          </span>
        )}
        {stage === "success" && (
          <span className="text-risk-bullish">STORED ON-CHAIN</span>
        )}
      </div>
    </div>
  );
}

function StepIcon({ status }: { status: "pending" | "active" | "complete" | "error" }) {
  return (
    <div
      className={cn(
        "w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-300 border",
        status === "complete" &&
          "bg-accent-purple/20 border-accent-purple/40",
        status === "active" &&
          "bg-accent-cyan/10 border-accent-cyan/50",
        status === "pending" && "bg-transparent border-border",
        status === "error" && "bg-risk-bearish/10 border-risk-bearish/40"
      )}
    >
      {status === "complete" && (
        <Check className="w-3 h-3 text-accent-purple" />
      )}
      {status === "active" && (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <Loader2 className="w-3 h-3 text-accent-cyan" />
        </motion.div>
      )}
      {status === "pending" && (
        <Circle className="w-3 h-3 text-text-muted" />
      )}
      {status === "error" && (
        <X className="w-3 h-3 text-risk-bearish" />
      )}
    </div>
  );
}
