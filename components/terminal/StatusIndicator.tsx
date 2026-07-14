"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface StatusIndicatorProps {
  status: "active" | "pending" | "error" | "idle" | "complete";
  label?: string;
  className?: string;
  pulse?: boolean;
}

export function StatusIndicator({
  status,
  label,
  className,
  pulse = true,
}: StatusIndicatorProps) {
  const config = {
    active: { color: "bg-accent-cyan", glow: "0 0 8px rgba(34,211,238,0.7)" },
    pending: { color: "bg-accent-purple", glow: "0 0 8px rgba(139,92,246,0.7)" },
    error: { color: "bg-risk-bearish", glow: "0 0 8px rgba(248,113,113,0.7)" },
    idle: { color: "bg-text-muted", glow: "none" },
    complete: { color: "bg-risk-bullish", glow: "0 0 8px rgba(52,211,153,0.7)" },
  };

  const { color, glow } = config[status];

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span className="relative flex h-2 w-2">
        {pulse && status !== "idle" && (
          <motion.span
            className={cn("absolute inline-flex h-full w-full rounded-full opacity-60", color)}
            animate={{ scale: [1, 2], opacity: [0.6, 0] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        <span
          className={cn("relative inline-flex rounded-full h-2 w-2", color)}
          style={{ boxShadow: glow }}
        />
      </span>
      {label && (
        <span className="font-mono text-xs text-text-secondary uppercase tracking-widest">
          {label}
        </span>
      )}
    </span>
  );
}
