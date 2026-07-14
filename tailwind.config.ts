import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#050505",
        surface: "#111111",
        "surface-2": "#1a1a1a",
        "surface-3": "#222222",
        border: "#2a2a2a",
        "border-subtle": "#1e1e1e",
        text: {
          primary: "#E8E8E8",
          secondary: "#888888",
          muted: "#555555",
          inverse: "#050505",
        },
        accent: {
          purple: "#8B5CF6",
          "purple-dim": "#6D3FB5",
          "purple-glow": "#A78BFA",
          cyan: "#22D3EE",
          "cyan-dim": "#0E8EA3",
          "cyan-glow": "#67E8F9",
        },
        risk: {
          bearish: "#F87171",
          "bearish-dim": "#7F1D1D",
          neutral: "#6B7280",
          "neutral-dim": "#374151",
          bullish: "#34D399",
          "bullish-dim": "#064E3B",
        },
      },
      fontFamily: {
        sans: ["Space Grotesk", "system-ui", "sans-serif"],
        display: ["Sora", "Space Grotesk", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      backgroundImage: {
        "grid-pattern":
          "linear-gradient(rgba(139,92,246,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(139,92,246,0.03) 1px, transparent 1px)",
        "radial-purple":
          "radial-gradient(ellipse at center, rgba(139,92,246,0.15) 0%, transparent 70%)",
        "radial-cyan":
          "radial-gradient(ellipse at center, rgba(34,211,238,0.1) 0%, transparent 70%)",
        "gradient-surface":
          "linear-gradient(135deg, #111111 0%, #0d0d0d 100%)",
        "gradient-card":
          "linear-gradient(135deg, rgba(139,92,246,0.05) 0%, rgba(34,211,238,0.03) 100%)",
      },
      backgroundSize: {
        grid: "40px 40px",
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "spin-slow": "spin 8s linear infinite",
        "ping-slow": "ping 3s cubic-bezier(0, 0, 0.2, 1) infinite",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        scanline: "scanline 2s linear infinite",
        flicker: "flicker 0.15s infinite",
        glow: "glow 2s ease-in-out infinite alternate",
        "border-pulse": "border-pulse 2s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        scanline: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100vh)" },
        },
        flicker: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.8" },
        },
        glow: {
          "0%": { boxShadow: "0 0 5px rgba(139,92,246,0.3)" },
          "100%": { boxShadow: "0 0 20px rgba(139,92,246,0.7), 0 0 40px rgba(139,92,246,0.3)" },
        },
        "border-pulse": {
          "0%, 100%": { borderColor: "rgba(139,92,246,0.3)" },
          "50%": { borderColor: "rgba(139,92,246,0.8)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
      },
      boxShadow: {
        "glow-purple": "0 0 20px rgba(139,92,246,0.4)",
        "glow-cyan": "0 0 20px rgba(34,211,238,0.4)",
        "glow-sm-purple": "0 0 8px rgba(139,92,246,0.3)",
        "glow-sm-cyan": "0 0 8px rgba(34,211,238,0.3)",
        card: "0 1px 3px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.04)",
        "card-hover": "0 4px 24px rgba(0,0,0,0.8), 0 0 0 1px rgba(139,92,246,0.2)",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
