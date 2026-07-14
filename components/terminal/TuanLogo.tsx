"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface TuanLogoProps {
  size?: "sm" | "md" | "lg";
  animate?: boolean;
  href?: string;
  className?: string;
}

export function TuanLogo({
  size = "md",
  animate = false,
  href = "/",
  className,
}: TuanLogoProps) {
  const sizeConfig = {
    sm: { text: "text-lg", sub: "text-[9px]", dot: "w-1.5 h-1.5" },
    md: { text: "text-2xl", sub: "text-[10px]", dot: "w-2 h-2" },
    lg: { text: "text-4xl", sub: "text-xs", dot: "w-2.5 h-2.5" },
  };
  const s = sizeConfig[size];

  const inner = (
    <motion.div
      className={cn("flex items-center gap-2.5 group", className)}
      whileHover={animate ? { scale: 1.02 } : undefined}
      transition={{ duration: 0.2 }}
    >
      {/* Icon — stylized hex node */}
      <div className="relative flex-shrink-0">
        <motion.div
          className={cn(
            "relative rounded border border-accent-purple/40 bg-accent-purple/5",
            "flex items-center justify-center",
            size === "sm" ? "w-7 h-7" : size === "md" ? "w-9 h-9" : "w-12 h-12"
          )}
          animate={
            animate
              ? {
                  borderColor: [
                    "rgba(139,92,246,0.4)",
                    "rgba(139,92,246,0.8)",
                    "rgba(139,92,246,0.4)",
                  ],
                  boxShadow: [
                    "0 0 8px rgba(139,92,246,0.2)",
                    "0 0 16px rgba(139,92,246,0.5)",
                    "0 0 8px rgba(139,92,246,0.2)",
                  ],
                }
              : undefined
          }
          transition={animate ? { duration: 2.5, repeat: Infinity, ease: "easeInOut" } : undefined}
        >
          {/* Inner cross pattern */}
          <div className="relative">
            <div
              className={cn(
                "bg-accent-purple rounded-sm",
                size === "sm" ? "w-3 h-3" : size === "md" ? "w-4 h-4" : "w-5 h-5"
              )}
              style={{
                clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
              }}
            />
          </div>
        </motion.div>
        {/* Pulse dot */}
        <span className="absolute -top-0.5 -right-0.5">
          <span className="relative flex">
            <span
              className={cn(
                "animate-ping absolute inline-flex rounded-full bg-accent-cyan opacity-60",
                s.dot
              )}
            />
            <span
              className={cn("relative inline-flex rounded-full bg-accent-cyan", s.dot)}
            />
          </span>
        </span>
      </div>

      {/* Wordmark */}
      <div>
        <div className={cn("font-display font-bold tracking-tight leading-none", s.text)}>
          <span className="text-text-primary">T</span>
          <span className="text-accent-purple">U</span>
          <span className="text-text-primary">A</span>
          <span className="text-accent-cyan">N</span>
        </div>
        <div
          className={cn(
            "font-mono uppercase tracking-[0.2em] text-text-muted leading-tight mt-0.5",
            s.sub
          )}
        >
          Token Unlock Analysis Network
        </div>
      </div>
    </motion.div>
  );

  if (href) {
    return <Link href={href}>{inner}</Link>;
  }
  return inner;
}
