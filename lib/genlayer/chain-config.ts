"use client";

// ============================================================
// GenLayer chain config for the genlayer-js SDK (browser writes).
//
// We import the SDK's built-in `studionet` chain directly so the
// chain ID (61999), isStudio flag, and contract addresses are
// always in sync with the installed SDK version.
//
// The only override is `rpcUrls` — we point it at whatever the
// env var says (defaults to https://studio.genlayer.com/api).
// ============================================================

import { studionet } from "genlayer-js/chains";
import { GENLAYER_TESTNET_RPC } from "@/lib/contracts/config";

export const genLayerStudioConfig = {
  ...studionet,
  rpcUrls: {
    default: { http: [GENLAYER_TESTNET_RPC] as readonly string[] },
  },
} as const;
