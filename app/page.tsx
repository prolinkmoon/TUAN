"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  Brain,
  Shield,
  Zap,
  BarChart3,
  Network,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { TuanLogo } from "@/components/terminal/TuanLogo";
import { VerdictBadge, ConfidenceBadge } from "@/components/analysis/RiskBadge";
import { StatusIndicator } from "@/components/terminal/StatusIndicator";

// ── AI Oracle Core visual ─────────────────────────────────────

function OracleCore() {
  return (
    <div className="relative flex items-center justify-center w-full h-[420px] select-none">
      {/* Outer rings */}
      {[240, 192, 144].map((size, i) => (
        <motion.div
          key={size}
          className="absolute rounded-full border border-accent-purple/10"
          style={{ width: size, height: size }}
          animate={{ rotate: i % 2 === 0 ? 360 : -360 }}
          transition={{ duration: 20 + i * 8, repeat: Infinity, ease: "linear" }}
        />
      ))}

      {/* Node dots on rings */}
      {[
        { r: 120, count: 6, color: "bg-accent-purple/60" },
        { r: 96, count: 4, color: "bg-accent-cyan/50" },
      ].map(({ r, count, color }, ri) =>
        Array.from({ length: count }).map((_, i) => {
          const angle = (i / count) * 2 * Math.PI;
          const x = Math.cos(angle) * r;
          const y = Math.sin(angle) * r;
          return (
            <motion.div
              key={`${ri}-${i}`}
              className={`absolute w-2 h-2 rounded-full ${color}`}
              style={{ left: `calc(50% + ${x}px - 4px)`, top: `calc(50% + ${y}px - 4px)` }}
              animate={{ opacity: [0.4, 1, 0.4], scale: [0.8, 1.2, 0.8] }}
              transition={{ duration: 2 + i * 0.3, repeat: Infinity, delay: i * 0.2 }}
            />
          );
        })
      )}

      {/* Connecting lines (simulated) */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{ opacity: 0.15 }}
      >
        {Array.from({ length: 8 }).map((_, i) => {
          const a1 = (i / 8) * 2 * Math.PI;
          const a2 = ((i + 3) / 8) * 2 * Math.PI;
          const x1 = 50 + Math.cos(a1) * 30;
          const y1 = 50 + Math.sin(a1) * 30;
          const x2 = 50 + Math.cos(a2) * 30;
          const y2 = 50 + Math.sin(a2) * 30;
          return (
            <line
              key={i}
              x1={`${x1}%`}
              y1={`${y1}%`}
              x2={`${x2}%`}
              y2={`${y2}%`}
              stroke="#8B5CF6"
              strokeWidth="0.5"
            />
          );
        })}
      </svg>

      {/* Core */}
      <motion.div
        className="absolute w-28 h-28 rounded-full flex flex-col items-center justify-center z-10"
        style={{
          background: "radial-gradient(circle at center, rgba(139,92,246,0.2) 0%, rgba(139,92,246,0.05) 60%, transparent 100%)",
          border: "1px solid rgba(139,92,246,0.4)",
          boxShadow: "0 0 40px rgba(139,92,246,0.3), inset 0 0 20px rgba(139,92,246,0.1)",
        }}
        animate={{
          boxShadow: [
            "0 0 20px rgba(139,92,246,0.2), inset 0 0 10px rgba(139,92,246,0.05)",
            "0 0 50px rgba(139,92,246,0.5), inset 0 0 30px rgba(139,92,246,0.15)",
            "0 0 20px rgba(139,92,246,0.2), inset 0 0 10px rgba(139,92,246,0.05)",
          ],
        }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
      >
        <span className="font-display font-bold text-lg text-accent-purple-glow tracking-wider">
          TUAN
        </span>
        <span className="font-mono text-[10px] text-accent-cyan uppercase tracking-widest mt-0.5">
          CORE
        </span>
      </motion.div>

      {/* Floating status card */}
      <motion.div
        className="absolute top-8 right-4 bg-surface border border-border rounded-lg p-3 min-w-[140px] shadow-xl"
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        <p className="label-mono mb-2">TUAN CORE</p>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[10px] text-text-muted">Reasoning</span>
            <StatusIndicator status="active" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[10px] text-text-muted">Validators</span>
            <span className="font-mono text-[10px] text-accent-cyan">7</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[10px] text-text-muted">Consensus</span>
            <span className="font-mono text-[10px] text-risk-bullish">Verified</span>
          </div>
        </div>
      </motion.div>

      {/* Latest verdict card */}
      <motion.div
        className="absolute bottom-10 left-2 bg-surface border border-border rounded-lg p-3 shadow-xl"
        animate={{ y: [0, 5, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
      >
        <p className="label-mono mb-2">Latest Analysis</p>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold text-text-primary">ARB</span>
          <VerdictBadge verdict="bearish" size="sm" />
          <ConfidenceBadge confidence="high" className="text-[9px] px-1.5" />
        </div>
        <p className="font-mono text-[10px] text-text-muted mt-1">72% probability</p>
      </motion.div>
    </div>
  );
}

// ── Feature cards ─────────────────────────────────────────────

const FEATURES = [
  {
    icon: Brain,
    title: "Multi-Validator AI Consensus",
    description:
      "5 GenLayer validators run LLM reasoning independently. Consensus is reached through validator equivalence checks — not a single model opinion.",
    color: "text-accent-purple",
    bg: "rgba(139,92,246,0.06)",
    border: "rgba(139,92,246,0.15)",
  },
  {
    icon: BarChart3,
    title: "Live Market Integration",
    description:
      "Each validator independently fetches real-time CoinGecko data — price, volume, market cap, circulating supply — before reasoning. No stale data.",
    color: "text-accent-cyan",
    bg: "rgba(34,211,238,0.06)",
    border: "rgba(34,211,238,0.15)",
  },
  {
    icon: Shield,
    title: "Immutable On-Chain Storage",
    description:
      "Every verdict is permanently stored on GenLayer. Bearish 72%, Neutral 20%, Bullish 8% — plus reasoning and key factors — all on-chain forever.",
    color: "text-risk-bullish",
    bg: "rgba(52,211,153,0.06)",
    border: "rgba(52,211,153,0.15)",
  },
  {
    icon: Zap,
    title: "Tokenomics-Aware Reasoning",
    description:
      "Weighs unlock size vs daily volume, vesting type (cliff vs linear), and recipient type (team/investors historically more bearish than community).",
    color: "text-orange-400",
    bg: "rgba(251,146,60,0.06)",
    border: "rgba(251,146,60,0.15)",
  },
  {
    icon: Network,
    title: "Decentralized Intelligence",
    description:
      "No central API. No single point of failure. GenLayer's consensus layer ensures the analysis cannot be manipulated by any single party.",
    color: "text-accent-purple-glow",
    bg: "rgba(167,139,250,0.06)",
    border: "rgba(167,139,250,0.15)",
  },
  {
    icon: BarChart3,
    title: "DefiLlama Ready",
    description:
      "Architecture is prepared for automatic unlock event ingestion from DefiLlama. Manual submission is the current flow — automation coming.",
    color: "text-text-secondary",
    bg: "rgba(107,114,128,0.06)",
    border: "rgba(107,114,128,0.15)",
  },
];

// ── How it works steps ─────────────────────────────────────────

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Submit Unlock Event",
    description:
      "Enter the token unlock details — project, date, amount, vesting type, and recipient type. This commits the event permanently to the GenLayer contract.",
  },
  {
    step: "02",
    title: "Validators Fetch Live Data",
    description:
      "Each of 7 GenLayer validators independently fetches current price, volume, market cap, and circulating supply from CoinGecko in real time.",
  },
  {
    step: "03",
    title: "LLM Reasoning Per Validator",
    description:
      "Every validator runs the same LLM prompt over the combined data, producing a bearish/neutral/bullish probability distribution independently.",
  },
  {
    step: "04",
    title: "Consensus & On-Chain Storage",
    description:
      "GenLayer's comparative equivalence principle verifies all validators agree within tolerance. The final verdict is stored immutably on-chain.",
  },
];

// ── Page ──────────────────────────────────────────────────────

export default function LandingPage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const heroY = useTransform(scrollYProgress, [0, 1], [0, -80]);

  return (
    <main className="relative overflow-hidden">
      {/* Background grid */}
      <div className="fixed inset-0 bg-terminal-grid pointer-events-none opacity-60" />
      <div className="fixed inset-0 bg-radial-purple pointer-events-none" />

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section
        ref={heroRef}
        className="relative min-h-screen flex flex-col items-center justify-center px-6 pt-24 pb-16"
      >
        <motion.div
          style={{ opacity: heroOpacity, y: heroY }}
          className="w-full max-w-6xl mx-auto grid lg:grid-cols-2 gap-16 items-center"
        >
          {/* Left — copy */}
          <div className="space-y-8">
            {/* Pre-label */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="flex items-center gap-2"
            >
              <StatusIndicator status="active" />
              <span className="font-mono text-xs text-accent-cyan uppercase tracking-[0.2em]">
                Powered by GenLayer · AI Consensus Live
              </span>
            </motion.div>

            {/* Headline */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="space-y-3"
            >
              <h1 className="font-display text-5xl lg:text-6xl xl:text-7xl font-bold leading-[1.05] tracking-tight">
                <span className="text-text-primary">Predicting</span>
                <br />
                <span className="gradient-text-brand">supply pressure</span>
                <br />
                <span className="text-text-primary">before the</span>
                <br />
                <span className="text-text-primary">market reacts.</span>
              </h1>
            </motion.div>

            {/* Sub */}
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-lg text-text-secondary leading-relaxed max-w-xl"
            >
              TUAN is an autonomous AI tokenomics intelligence agent. Submit any
              token unlock event — 5 validators independently analyze verified live market data,
              run LLM reasoning, and reach decentralized consensus on the likely price
              impact.
            </motion.p>

            {/* Brand phrases */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35 }}
              className="flex flex-col gap-1"
            >
              <p className="font-mono text-xs text-text-muted italic">
                "Before every unlock, ask TUAN."
              </p>
              <p className="font-mono text-xs text-text-muted italic">
                "The market sees unlocks. TUAN sees consequences."
              </p>
            </motion.div>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="flex flex-wrap gap-3"
            >
              <Button asChild size="lg" variant="default">
                <Link href="/analyze" className="gap-2">
                  Analyze Upcoming Unlock
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/terminal" className="gap-2">
                  Explore AI Reports
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </Button>
            </motion.div>

            {/* Stats strip */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.55 }}
              className="flex gap-8 pt-2"
            >
              {[
                { label: "Validators", value: "7" },
                { label: "Consensus Method", value: "GenLayer" },
                { label: "Data Source", value: "CoinGecko" },
                { label: "Storage", value: "On-Chain" },
              ].map((s) => (
                <div key={s.label}>
                  <p className="font-mono text-xs text-text-muted uppercase tracking-widest">
                    {s.label}
                  </p>
                  <p className="font-mono text-sm font-semibold text-text-primary mt-0.5">
                    {s.value}
                  </p>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right — oracle visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <OracleCore />
          </motion.div>
        </motion.div>

        {/* Scroll hint */}
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <div className="w-px h-8 bg-gradient-to-b from-transparent to-border" />
          <span className="font-mono text-[10px] text-text-muted uppercase tracking-widest">
            Scroll
          </span>
        </motion.div>
      </section>

      {/* ── How It Works ─────────────────────────────────────── */}
      <section className="relative px-6 py-24">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="mb-14 text-center"
          >
            <p className="label-mono mb-3">How It Works</p>
            <h2 className="font-display text-3xl lg:text-4xl font-bold text-text-primary">
              Decentralized AI reasoning,
              <br />
              <span className="gradient-text-purple">step by step.</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-0">
            {HOW_IT_WORKS.map((step, i) => (
              <motion.div
                key={step.step}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="relative p-6 border-r border-b border-border last:border-r-0 md:[&:nth-child(2)]:border-r-0 lg:[&:nth-child(2)]:border-r lg:[&:nth-child(4)]:border-r-0 [&:nth-last-child(-n+2)]:border-b-0 lg:[&:nth-last-child(-n+4)]:border-b-0"
              >
                <span className="font-mono text-4xl font-bold text-accent-purple/15 block mb-4">
                  {step.step}
                </span>
                <h3 className="font-display font-semibold text-text-primary mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-text-secondary leading-relaxed">
                  {step.description}
                </p>
                {i < HOW_IT_WORKS.length - 1 && (
                  <ArrowRight className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-border z-10" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────── */}
      <section className="relative px-6 py-24 border-t border-border">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-14 text-center"
          >
            <p className="label-mono mb-3">Intelligence Layer</p>
            <h2 className="font-display text-3xl lg:text-4xl font-bold text-text-primary">
              Not a dashboard.
              <br />
              <span className="gradient-text-cyan">An AI analyst.</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((feat, i) => {
              const Icon = feat.icon;
              return (
                <motion.div
                  key={feat.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.08 }}
                  className="group p-5 rounded-lg border transition-all duration-300 hover:shadow-card-hover"
                  style={{ background: feat.bg, borderColor: feat.border }}
                >
                  <Icon className={`w-5 h-5 mb-4 ${feat.color}`} />
                  <h3 className="font-display font-semibold text-text-primary mb-2 text-sm">
                    {feat.title}
                  </h3>
                  <p className="text-xs text-text-secondary leading-relaxed">
                    {feat.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ───────────────────────────────────────── */}
      <section className="relative px-6 py-24 border-t border-border">
        <div className="max-w-2xl mx-auto text-center space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <TuanLogo size="lg" href="/" animate className="justify-center mb-8" />
            <h2 className="font-display text-3xl lg:text-4xl font-bold text-text-primary mb-4">
              Before every unlock,
              <br />
              <span className="gradient-text-brand">ask TUAN.</span>
            </h2>
            <p className="text-text-secondary mb-8">
              Connect your wallet and submit the first unlock event. The GenLayer
              consensus network will deliver an AI-powered risk verdict in minutes.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Button asChild size="xl" variant="default">
                <Link href="/analyze" className="gap-2">
                  Start Analysis
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </Button>
              <Button asChild size="xl" variant="outline">
                <Link href="/reports">View Reports</Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </main>
  );
}
