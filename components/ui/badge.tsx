import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded font-mono text-xs font-medium uppercase tracking-widest px-2 py-0.5 border",
  {
    variants: {
      variant: {
        default: "bg-surface-2 border-border text-text-secondary",
        bearish:
          "bg-risk-bearish/10 border-risk-bearish/25 text-risk-bearish",
        neutral:
          "bg-risk-neutral/10 border-risk-neutral/25 text-text-secondary",
        bullish:
          "bg-risk-bullish/10 border-risk-bullish/25 text-risk-bullish",
        purple:
          "bg-accent-purple/10 border-accent-purple/25 text-accent-purple-glow",
        cyan: "bg-accent-cyan/10 border-accent-cyan/25 text-accent-cyan",
        high: "bg-orange-500/10 border-orange-500/25 text-orange-400",
        critical: "bg-risk-bearish/15 border-risk-bearish/30 text-risk-bearish",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
