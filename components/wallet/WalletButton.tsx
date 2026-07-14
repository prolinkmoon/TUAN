"use client";

import { useState, useEffect } from "react";
import { useAccount, useConnect, useDisconnect, useChainId, useSwitchChain } from "wagmi";
import { motion, AnimatePresence } from "framer-motion";
import { Wallet, ChevronDown, LogOut, AlertTriangle, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, truncateAddress } from "@/lib/utils";
import { GENLAYER_TESTNET_CHAIN_ID } from "@/lib/contracts/config";

export function WalletButton() {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showConnectors, setShowConnectors] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Suppress SSR render to prevent wagmi hydration mismatch.
  // useAccount returns isConnected=false on the server, which differs
  // from the actual client state — causing a React hydration error.
  useEffect(() => { setMounted(true); }, []);

  if (!mounted) {
    return (
      <Button variant="terminal" size="sm" className="gap-2 opacity-0 pointer-events-none">
        <Wallet className="w-3.5 h-3.5" />
        Connect Wallet
      </Button>
    );
  }

  const isWrongNetwork = isConnected && chainId !== GENLAYER_TESTNET_CHAIN_ID;

  const handleCopy = () => {
    if (!address) return;
    navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isConnected) {
    return (
      <div className="relative">
        <Button
          variant="terminal"
          size="sm"
          onClick={() => setShowConnectors(!showConnectors)}
          className="gap-2"
        >
          <Wallet className="w-3.5 h-3.5" />
          Connect Wallet
        </Button>

        <AnimatePresence>
          {showConnectors && (
            <motion.div
              initial={{ opacity: 0, y: 4, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-full mt-2 w-56 bg-surface border border-border rounded-lg shadow-xl z-50 overflow-hidden"
            >
              <div className="p-2 border-b border-border">
                <p className="font-mono text-xs text-text-muted uppercase tracking-widest px-2 py-1">
                  Select Wallet
                </p>
              </div>
              <div className="p-2 space-y-1">
                {connectors.map((connector) => (
                  <button
                    key={connector.uid}
                    onClick={() => {
                      connect({ connector });
                      setShowConnectors(false);
                    }}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-text-primary",
                      "hover:bg-accent-purple/10 hover:text-accent-purple-glow transition-colors duration-150",
                      "font-mono text-xs"
                    )}
                  >
                    <Wallet className="w-3.5 h-3.5 text-text-secondary" />
                    {connector.name}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {showConnectors && (
          <div className="fixed inset-0 z-40" onClick={() => setShowConnectors(false)} />
        )}
      </div>
    );
  }

  if (isWrongNetwork) {
    return (
      <Button
        variant="destructive"
        size="sm"
        onClick={() => switchChain({ chainId: GENLAYER_TESTNET_CHAIN_ID })}
        className="gap-2"
      >
        <AlertTriangle className="w-3.5 h-3.5" />
        Switch Network
      </Button>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-all duration-200",
          "border border-border bg-surface hover:border-accent-purple/40 hover:bg-surface-2"
        )}
      >
        {/* Status dot */}
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-cyan opacity-60" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-cyan" />
        </span>
        <span className="font-mono text-xs text-text-primary">
          {truncateAddress(address ?? "")}
        </span>
        <ChevronDown
          className={cn(
            "w-3.5 h-3.5 text-text-secondary transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-64 bg-surface border border-border rounded-lg shadow-xl z-50"
          >
            {/* Header */}
            <div className="p-4 border-b border-border">
              <p className="font-mono text-xs text-text-muted uppercase tracking-widest mb-1">
                Connected
              </p>
              <p className="font-mono text-sm text-text-primary break-all">
                {address}
              </p>
            </div>

            {/* Network */}
            <div className="p-4 border-b border-border flex items-center justify-between">
              <div>
                <p className="font-mono text-xs text-text-muted uppercase tracking-widest mb-0.5">
                  Network
                </p>
                <p className="font-mono text-xs text-accent-cyan">
                  GenLayer Testnet
                </p>
              </div>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-cyan opacity-60" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-cyan" />
              </span>
            </div>

            {/* Actions */}
            <div className="p-2 space-y-1">
              <button
                onClick={handleCopy}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-mono text-text-secondary hover:bg-surface-2 hover:text-text-primary transition-colors"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-risk-bullish" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copied ? "Copied!" : "Copy Address"}
              </button>
              <button
                onClick={() => {
                  disconnect();
                  setOpen(false);
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-mono text-risk-bearish/70 hover:bg-risk-bearish/10 hover:text-risk-bearish transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Disconnect
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {open && (
        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
      )}
    </div>
  );
}
