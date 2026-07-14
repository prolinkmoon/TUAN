"use client";

import { motion } from "framer-motion";
import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { cn, formatPrice, formatNumber, formatTokenAmount, formatPercent } from "@/lib/utils";
import type { MarketSnapshot } from "@/lib/types";

interface MarketSnapshotCardProps {
  snapshot: MarketSnapshot;
  tokenSymbol?: string;
  className?: string;
}

interface StatRowProps {
  label: string;
  value: string;
  accent?: boolean;
  positive?: boolean | null;
  delay?: number;
}

function StatRow({ label, value, accent, positive, delay = 0 }: StatRowProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay, duration: 0.3 }}
      className="flex items-center justify-between py-2.5 border-b border-border/50 last:border-0"
    >
      <span className="font-mono text-xs text-text-secondary uppercase tracking-wider">
        {label}
      </span>
      <div className="flex items-center gap-1.5">
        {positive === true && <TrendingUp className="w-3 h-3 text-risk-bullish" />}
        {positive === false && <TrendingDown className="w-3 h-3 text-risk-bearish" />}
        {positive === null && <Minus className="w-3 h-3 text-text-muted" />}
        <span
          className={cn(
            "font-mono text-sm tabular-nums font-medium",
            accent && positive === true && "text-risk-bullish",
            accent && positive === false && "text-risk-bearish",
            accent && positive === null && "text-text-secondary",
            !accent && "text-text-primary"
          )}
        >
          {value}
        </span>
      </div>
    </motion.div>
  );
}

export function MarketSnapshotCard({
  snapshot,
  tokenSymbol = "TOKEN",
  className,
}: MarketSnapshotCardProps) {
  const priceChange = parseFloat(snapshot.price_change_24h_pct);
  const pricePositive =
    isNaN(priceChange) ? null : priceChange > 0 ? true : priceChange < 0 ? false : null;

  return (
    <div className={cn("space-y-0", className)}>
      {/* Live badge */}
      <div className="flex items-center gap-2 mb-3">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-cyan opacity-60" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-cyan" />
        </span>
        <span className="font-mono text-xs text-accent-cyan uppercase tracking-widest">
          Live Market Data · {tokenSymbol}
        </span>
      </div>

      <StatRow
        label="Price"
        value={formatPrice(snapshot.price_usd)}
        accent
        positive={pricePositive}
        delay={0}
      />
      <StatRow
        label="24h Change"
        value={formatPercent(snapshot.price_change_24h_pct, true)}
        accent
        positive={pricePositive}
        delay={0.05}
      />
      <StatRow
        label="24h Volume"
        value={formatNumber(snapshot.volume_24h_usd)}
        delay={0.1}
      />
      <StatRow
        label="Market Cap"
        value={formatNumber(snapshot.market_cap_usd)}
        delay={0.15}
      />
      <StatRow
        label="Circ. Supply"
        value={`${formatTokenAmount(snapshot.circulating_supply)} ${tokenSymbol}`}
        delay={0.2}
      />
    </div>
  );
}
