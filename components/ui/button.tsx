import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-purple disabled:pointer-events-none disabled:opacity-40 select-none",
  {
    variants: {
      variant: {
        default:
          "bg-accent-purple text-white hover:bg-accent-purple-dim shadow-glow-sm-purple hover:shadow-glow-purple",
        cyan: "bg-accent-cyan text-background hover:bg-accent-cyan-dim font-semibold shadow-glow-sm-cyan hover:shadow-glow-cyan",
        outline:
          "border border-border bg-transparent text-text-primary hover:border-accent-purple/40 hover:bg-surface-2",
        ghost:
          "bg-transparent text-text-secondary hover:bg-surface-2 hover:text-text-primary",
        destructive:
          "bg-risk-bearish/10 text-risk-bearish border border-risk-bearish/20 hover:bg-risk-bearish/20",
        terminal:
          "border border-accent-purple/30 bg-accent-purple/5 text-accent-purple-glow hover:border-accent-purple/60 hover:bg-accent-purple/10 font-mono uppercase tracking-widest text-xs",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-8 px-3 py-1.5 text-xs",
        lg: "h-12 px-8 py-3 text-base",
        xl: "h-14 px-10 py-4 text-lg",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
