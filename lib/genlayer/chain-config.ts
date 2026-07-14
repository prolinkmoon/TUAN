"use client";

import { GENLAYER_TESTNET_RPC } from "@/lib/contracts/config";

// GenLayer Studio testnet chain config for the genlayer-js SDK.
// isStudio=true tells the SDK this is a Studio-backed chain where
// eth_sendRawTransaction returns the GenLayer tx hash directly.
export const genLayerStudioConfig = {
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
  // These are set by the Studio chain — leave undefined so SDK falls back to Studio mode
  consensusMainContract: undefined as any,
  feeManagerContract: undefined as any,
  roundsStorageContract: undefined as any,
  appealsContract: undefined as any,
  testnet: true,
} as const;
