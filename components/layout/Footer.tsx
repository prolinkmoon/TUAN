import Link from "next/link";
import { TuanLogo } from "@/components/terminal/TuanLogo";
import { ExternalLink } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface mt-auto">
      <div className="max-w-screen-2xl mx-auto px-6 py-8">
        <div className="grid sm:grid-cols-3 gap-8">
          {/* Brand */}
          <div className="space-y-3">
            <TuanLogo size="sm" href="/" />
            <p className="font-mono text-xs text-text-muted leading-relaxed max-w-xs">
              Autonomous AI tokenomics intelligence. Predicting supply pressure before
              the market reacts.
            </p>
            <p className="font-mono text-[10px] text-text-muted italic">
              "Before every unlock, ask TUAN."
            </p>
          </div>

          {/* Navigation */}
          <div className="space-y-3">
            <p className="label-mono">Navigation</p>
            <nav className="space-y-2">
              {[
                { href: "/", label: "Home" },
                { href: "/terminal", label: "Terminal" },
                { href: "/analyze", label: "Analyze" },
                { href: "/reports", label: "Reports" },
              ].map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className="block font-mono text-xs text-text-muted hover:text-text-secondary transition-colors"
                >
                  {label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Stack */}
          <div className="space-y-3">
            <p className="label-mono">Powered By</p>
            <div className="space-y-2">
              {[
                { label: "GenLayer", href: "https://genlayer.com", desc: "AI consensus network" },
                { label: "CoinGecko", href: "https://coingecko.com", desc: "Live market data" },
                { label: "Next.js 15", href: "https://nextjs.org", desc: "React framework" },
              ].map(({ label, href, desc }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 font-mono text-xs text-text-muted hover:text-text-secondary transition-colors"
                >
                  <ExternalLink className="w-3 h-3 flex-shrink-0" />
                  <span className="text-text-secondary">{label}</span>
                  <span className="text-text-muted">· {desc}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border/50 flex items-center justify-between flex-wrap gap-4">
          <p className="font-mono text-[10px] text-text-muted">
            TUAN · Token Unlock Analysis Network · Built on GenLayer
          </p>
          <div className="flex items-center gap-4 flex-wrap">
            <span className="font-mono text-[10px] text-text-muted">
              Built by{" "}
              <a
                href="https://x.com/ProlinkMoon"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent-purple/70 hover:text-accent-purple transition-colors"
              >
                @ProlinkMoon
              </a>
            </span>
            <a
              href="https://github.com/prolinkmoon/TUAN"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 font-mono text-[10px] text-text-muted hover:text-text-secondary transition-colors"
            >
              <ExternalLink className="w-2.5 h-2.5" />
              Source Code
            </a>
            <p className="font-mono text-[10px] text-text-muted">
              Not financial advice
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
