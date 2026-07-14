// ============================================================
// GenLayer network configuration and contract addresses
// ============================================================

export const GENLAYER_TESTNET_CHAIN_ID = 961;
export const GENLAYER_LOCALNET_CHAIN_ID = 1337;

// Deployed contract address on GenLayer testnet
export const CONTRACT_ADDRESS =
  (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS as `0x${string}`) ??
  "0x4c0379CD977ee2984F48514d405134EC48D74856";

export const GENLAYER_TESTNET_RPC =
  process.env.NEXT_PUBLIC_GENLAYER_RPC ?? "https://studio.genlayer.com/api";

export const GENLAYER_STUDIO_URL = "https://studio.genlayer.com";

// GenLayer testnet chain definition for wagmi/viem
export const genLayerTestnet = {
  id: GENLAYER_TESTNET_CHAIN_ID,
  name: "GenLayer Testnet",
  nativeCurrency: {
    decimals: 18,
    name: "GEN",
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
      url: "https://studio.genlayer.com",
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
