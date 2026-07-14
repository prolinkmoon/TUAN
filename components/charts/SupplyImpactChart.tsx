"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from "recharts";
import { cn } from "@/lib/utils";

interface SupplyImpactChartProps {
  circulatingSupply: string;
  unlockAmount: string;
  tokenSymbol: string;
  className?: string;
}

function formatShort(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(n);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface border border-border rounded-lg p-3 shadow-xl font-mono text-xs">
      <p className="text-text-secondary mb-1">{payload[0]?.name}</p>
      <p className="text-text-primary font-semibold">
        {formatShort(payload[0]?.value)}
      </p>
    </div>
  );
}

export function SupplyImpactChart({
  circulatingSupply,
  unlockAmount,
  tokenSymbol,
  className,
}: SupplyImpactChartProps) {
  const circulating = parseFloat(circulatingSupply) || 0;
  const unlock = parseFloat(unlockAmount) || 0;
  const existing = Math.max(0, circulating - unlock);

  const data = [
    {
      name: "Existing Supply",
      value: existing,
      fill: "rgba(139,92,246,0.5)",
    },
    {
      name: "Unlock Amount",
      value: unlock,
      fill: "rgba(248,113,113,0.7)",
    },
  ];

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between">
        <span className="label-mono">Supply Composition ({tokenSymbol})</span>
        <span className="font-mono text-xs text-text-secondary">
          +{((unlock / circulating) * 100).toFixed(1)}% dilution
        </span>
      </div>
      <ResponsiveContainer width="100%" height={120}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        >
          <XAxis
            type="number"
            hide
            domain={[0, circulating * 1.05]}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={110}
            tick={{ fill: "#888", fontSize: 11, fontFamily: "var(--font-jetbrains-mono)" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
          <Bar dataKey="value" radius={[0, 3, 3, 0]} maxBarSize={28}>
            {data.map((entry, index) => (
              <Cell key={index} fill={entry.fill} />
            ))}
          </Bar>
          <ReferenceLine
            x={circulating}
            stroke="rgba(34,211,238,0.3)"
            strokeDasharray="4 4"
          />
        </BarChart>
      </ResponsiveContainer>
      <div className="flex items-center gap-4 text-xs font-mono text-text-muted">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: "rgba(139,92,246,0.5)" }} />
          Existing: {formatShort(existing)}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: "rgba(248,113,113,0.7)" }} />
          Unlock: {formatShort(unlock)}
        </span>
      </div>
    </div>
  );
}
