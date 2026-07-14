"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface ProbabilityChartProps {
  bearish: number;
  neutral: number;
  bullish: number;
  className?: string;
  animated?: boolean;
}

export function ProbabilityChart({
  bearish,
  neutral,
  bullish,
  className,
  animated = true,
}: ProbabilityChartProps) {
  const bars = [
    {
      label: "BEARISH",
      value: bearish,
      color: "#F87171",
      bg: "rgba(248,113,113,0.12)",
      border: "rgba(248,113,113,0.3)",
    },
    {
      label: "NEUTRAL",
      value: neutral,
      color: "#6B7280",
      bg: "rgba(107,114,128,0.12)",
      border: "rgba(107,114,128,0.3)",
    },
    {
      label: "BULLISH",
      value: bullish,
      color: "#34D399",
      bg: "rgba(52,211,153,0.12)",
      border: "rgba(52,211,153,0.3)",
    },
  ];

  const max = Math.max(bearish, neutral, bullish);

  return (
    <div className={cn("space-y-3", className)}>
      {bars.map((bar) => (
        <div key={bar.label} className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs text-text-secondary uppercase tracking-widest">
              {bar.label}
            </span>
            <span
              className="font-mono text-sm font-semibold tabular-nums"
              style={{ color: bar.color }}
            >
              {bar.value}%
            </span>
          </div>
          <div className="relative h-6 rounded overflow-hidden" style={{ background: bar.bg, border: `1px solid ${bar.border}` }}>
            <motion.div
              className="absolute inset-y-0 left-0 rounded"
              style={{ background: bar.color, opacity: 0.85 }}
              initial={animated ? { width: 0 } : { width: `${bar.value}%` }}
              animate={{ width: `${bar.value}%` }}
              transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
            />
            {/* Dominant indicator */}
            {bar.value === max && (
              <motion.div
                className="absolute right-2 inset-y-0 flex items-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.9 }}
              >
                <span
                  className="font-mono text-[10px] font-bold uppercase tracking-widest"
                  style={{ color: bar.color }}
                >
                  ◀ DOMINANT
                </span>
              </motion.div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
