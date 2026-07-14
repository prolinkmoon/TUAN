"use client";

// ============================================================
// GenLayer SDK client — browser-side only
// Uses genlayer-js SDK which handles:
//   - Reads:  gen_call with binary calldata encoding
//   - Writes: eth_sendTransaction to consensus contract via MetaMask
// ============================================================

import { createClient } from "genlayer-js";
import { CONTRACT_ADDRESS, GENLAYER_TESTNET_RPC } from "@/lib/contracts/config";

// ── Chain definition matching GenLayer Studio testnet ────────

const genLayerStudioChain = {
  id: 961,
  name: "GenLayer Testnet",
  nativeCurrency: { name: "GEN", symbol: "GEN", decimals: 18 },
  rpcUrls: {
    default: { http: [GENLAYER_TESTNET_RPC] as readonly string[] },
  },
  blockExplorers: {
    default: { name: "GenLayer Studio", url: "https://studio.genlayer.com" },
  },
  isStudio: true,
  defaultNumberOfInitialValidators: 5,
  defaultConsensusMaxRotations: 3,
  consensusMainContract: undefined,
  feeManagerContract: undefined,
  roundsStorageContract: undefined,
  appealsContract: undefined,
  testnet: true,
} as const;

// ── Singleton client factory ──────────────────────────────────

let _client: ReturnType<typeof createClient> | null = null;

export function getGenLayerClient(provider?: { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> }) {
  // Always create a fresh client when a provider (MetaMask) is passed for writes
  if (provider) {
    return createClient({
      chain: genLayerStudioChain as any,
      endpoint: GENLAYER_TESTNET_RPC,
      provider: provider as any,
    });
  }

  // Read-only singleton
  if (!_client) {
    _client = createClient({
      chain: genLayerStudioChain as any,
      endpoint: GENLAYER_TESTNET_RPC,
    });
  }
  return _client;
}

export { CONTRACT_ADDRESS };
