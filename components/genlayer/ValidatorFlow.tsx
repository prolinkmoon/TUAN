"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface Validator {
  id: number;
  status: "idle" | "fetching" | "reasoning" | "done";
  verdict?: string;
}

interface ValidatorFlowProps {
  active: boolean;
  onComplete?: () => void;
  className?: string;
}

const VALIDATOR_COUNT = 7;

export function ValidatorFlow({ active, onComplete, className }: ValidatorFlowProps) {
  const [validators, setValidators] = useState<Validator[]>(
    Array.from({ length: VALIDATOR_COUNT }, (_, i) => ({
      id: i + 1,
      status: "idle",
    }))
  );
  const [consensusLabel, setConsensusLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!active) {
      setValidators(
        Array.from({ length: VALIDATOR_COUNT }, (_, i) => ({
          id: i + 1,
          status: "idle",
        }))
      );
      setConsensusLabel(null);
      return;
    }

    const verdicts = ["bearish", "bearish", "bearish", "bearish", "neutral", "bearish", "bearish"];
    const timers: ReturnType<typeof setTimeout>[] = [];

    for (let i = 0; i < VALIDATOR_COUNT; i++) {
      const idx = i;
      timers.push(
        setTimeout(() => {
          setValidators((prev) =>
            prev.map((v) => (v.id === idx + 1 ? { ...v, status: "fetching" } : v))
          );
        }, idx * 400)
      );
      timers.push(
        setTimeout(() => {
          setValidators((prev) =>
            prev.map((v) => (v.id === idx + 1 ? { ...v, status: "reasoning" } : v))
          );
        }, idx * 400 + 1500)
      );
      timers.push(
        setTimeout(() => {
          setValidators((prev) =>
            prev.map((v) =>
              v.id === idx + 1
                ? { ...v, status: "done", verdict: verdicts[idx] }
                : v
            )
          );
        }, idx * 400 + 3500)
      );
    }

    timers.push(
      setTimeout(() => {
        setConsensusLabel("BEARISH");
        onComplete?.();
      }, VALIDATOR_COUNT * 400 + 3500)
    );

    return () => timers.forEach(clearTimeout);
  }, [active, onComplete]);

  const statusColor = {
    idle: "bg-surface-3 border-border",
    fetching: "bg-accent-cyan/10 border-accent-cyan/40",
    reasoning: "bg-accent-purple/10 border-accent-purple/50",
    done: "bg-risk-bearish/10 border-risk-bearish/30",
  };

  const statusLabel = {
    idle: "IDLE",
    fetching: "FETCHING",
    reasoning: "REASONING",
    done: "DONE",
  };

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between">
        <span className="label-mono">Validator Network</span>
        <AnimatePresence>
          {consensusLabel && (
            <motion.span
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="font-mono text-xs text-risk-bearish font-semibold uppercase tracking-widest"
            >
              Consensus: {consensusLabel}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {validators.map((v) => (
          <motion.div
            key={v.id}
            className={cn(
              "relative rounded-md border p-2 flex flex-col items-center gap-1 transition-all duration-300",
              statusColor[v.status]
            )}
            animate={
              v.status === "reasoning"
                ? { boxShadow: ["0 0 0px rgba(139,92,246,0)", "0 0 12px rgba(139,92,246,0.4)", "0 0 0px rgba(139,92,246,0)"] }
                : {}
            }
            transition={{ duration: 1, repeat: v.status === "reasoning" ? Infinity : 0 }}
          >
            <span className="font-mono text-[10px] text-text-muted">V{v.id}</span>

            {/* Activity indicator */}
            <div className="w-4 h-4 flex items-center justify-center">
              {v.status === "idle" && (
                <div className="w-1.5 h-1.5 rounded-full bg-text-muted" />
              )}
              {v.status === "fetching" && (
                <motion.div
                  className="w-1.5 h-1.5 rounded-full bg-accent-cyan"
                  animate={{ scale: [1, 1.5, 1] }}
                  transition={{ duration: 0.6, repeat: Infinity }}
                />
              )}
              {v.status === "reasoning" && (
                <motion.div
                  className="w-3 h-3 border border-accent-purple rounded-sm"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                />
              )}
              {v.status === "done" && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className={cn(
                    "w-2 h-2 rounded-full",
                    v.verdict === "bearish" && "bg-risk-bearish",
                    v.verdict === "neutral" && "bg-text-secondary",
                    v.verdict === "bullish" && "bg-risk-bullish"
                  )}
                />
              )}
            </div>

            <span
              className={cn(
                "font-mono text-[8px] uppercase tracking-wider text-center",
                v.status === "fetching" && "text-accent-cyan",
                v.status === "reasoning" && "text-accent-purple",
                v.status === "done" && v.verdict === "bearish" && "text-risk-bearish",
                v.status === "idle" && "text-text-muted"
              )}
            >
              {v.status === "done" && v.verdict
                ? v.verdict.slice(0, 4).toUpperCase()
                : statusLabel[v.status].slice(0, 4)}
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
