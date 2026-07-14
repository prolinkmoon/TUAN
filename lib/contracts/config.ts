// ============================================================
// GenLayer network configuration and contract addresses
// ============================================================

// GenLayer Studionet — the hosted development environment
// Chain ID confirmed from genlayer-js SDK studionet definition
export const GENLAYER_STUDIONET_CHAIN_ID = 61999;

// Keep for backwards compat — points to the same studionet
export const GENLAYER_TESTNET_CHAIN_ID = GENLAYER_STUDIONET_CHAIN_ID;

export const GENLAYER_LOCALNET_CHAIN_ID = 1337;

// Deployed TokenUnlockAnalyzer contract address on GenLayer Studionet
export const CONTRACT_ADDRESS =
  (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS as `0x${string}`) ??
  "0x4c0379CD977ee2984F48514d405134EC48D74856";

export const GENLAYER_TESTNET_RPC =
  process.env.NEXT_PUBLIC_GENLAYER_RPC ?? "https://studio.genlayer.com/api";

export const GENLAYER_STUDIO_URL = "https://studio.genlayer.com";
export const GENLAYER_EXPLORER_URL = "https://explorer-studio.genlayer.com";

// GenLayer Studionet chain definition for wagmi/viem
// Mirrors the SDK's built-in studionet chain exactly
export const genLayerTestnet = {
  id: GENLAYER_STUDIONET_CHAIN_ID,
  name: "GenLayer Studionet",
  nativeCurrency: {
    decimals: 18,
    name: "GEN Token",
    symbol: "GEN",
  },
  rpcUrls: {
    default: {
      http: [GENLAYER_TESTNET_RPC],
    },
    public: {
      http: [GENLAYER_TESTNET_RPC],
    },
  },
  blockExplorers: {
    default: {
      name: "GenLayer Explorer",
      url: GENLAYER_EXPLORER_URL,
    },
  },
  testnet: true,
} as const;

// How long to poll for GenLayer consensus (ms)
export const CONSENSUS_POLL_INTERVAL_MS = 3000;
export const CONSENSUS_TIMEOUT_MS = 120_000;

// Approximate step durations for UX animation (ms)
export const STEP_DURATION = {
  submit: 2000,
  market_data: 4000,
  validators: 12000,
  assessment: 6000,
  finalize: 3000,
} as const;
