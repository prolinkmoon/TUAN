"use client";

// ============================================================
// GenLayer SDK client — browser-side only
// Uses genlayer-js SDK which handles:
//   - Reads:  gen_call with binary calldata encoding
//   - Writes: eth_sendTransaction to consensus contract via MetaMask
// ============================================================

import { createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { CONTRACT_ADDRESS, GENLAYER_TESTNET_RPC } from "@/lib/contracts/config";

// Studionet with our RPC endpoint override
const studionetWithRpc = {
  ...studionet,
  rpcUrls: {
    default: { http: [GENLAYER_TESTNET_RPC] as readonly string[] },
  },
} as const;

// ── Singleton client factory ──────────────────────────────────

let _client: ReturnType<typeof createClient> | null = null;

export function getGenLayerClient(provider?: {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}) {
  // Always create a fresh client when a provider (MetaMask) is passed for writes
  if (provider) {
    return createClient({
      chain: studionetWithRpc as any,
      endpoint: GENLAYER_TESTNET_RPC,
      provider: provider as any,
    });
  }

  // Read-only singleton
  if (!_client) {
    _client = createClient({
      chain: studionetWithRpc as any,
      endpoint: GENLAYER_TESTNET_RPC,
    });
  }
  return _client;
}

export { CONTRACT_ADDRESS };
