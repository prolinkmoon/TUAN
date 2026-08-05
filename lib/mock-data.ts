import type { UnlockEvent, Analysis, UnlockWithAnalysis } from "./types";

// ── Mock unlock events for empty / loading states ─────────────

export const MOCK_UNLOCK_EVENTS: UnlockEvent[] = [
  {
    unlock_id: "a1b2c3d4e5f6a7b8c9d0e1f2",
    project: "Arbitrum",
    token_symbol: "ARB",
    coingecko_id: "arbitrum",
    unlock_date: "2026-07-28",
    amount_tokens: "700000000",
    pct_of_circulating_supply: "8.2",
    vesting_type: "cliff",
    recipient_type: "investors",
    submitted_by: "0x1234567890abcdef1234567890abcdef12345678",
  },
  {
    unlock_id: "b2c3d4e5f6a7b8c9d0e1f2a3",
    project: "Optimism",
    token_symbol: "OP",
    coingecko_id: "optimism",
    unlock_date: "2026-08-05",
    amount_tokens: "250000000",
    pct_of_circulating_supply: "3.1",
    vesting_type: "linear",
    recipient_type: "community",
    submitted_by: "0xabcdef1234567890abcdef1234567890abcdef12",
  },
  {
    unlock_id: "c3d4e5f6a7b8c9d0e1f2a3b4",
    project: "Aptos",
    token_symbol: "APT",
    coingecko_id: "aptos",
    unlock_date: "2026-08-12",
    amount_tokens: "45000000",
    pct_of_circulating_supply: "5.7",
    vesting_type: "cliff",
    recipient_type: "team",
    submitted_by: "0xdeadbeef1234567890abcdef1234567890abcdef",
  },
  {
    unlock_id: "d4e5f6a7b8c9d0e1f2a3b4c5",
    project: "Celestia",
    token_symbol: "TIA",
    coingecko_id: "celestia",
    unlock_date: "2026-09-01",
    amount_tokens: "120000000",
    pct_of_circulating_supply: "12.4",
    vesting_type: "cliff",
    recipient_type: "investors",
    submitted_by: "0x9876543210fedcba9876543210fedcba98765432",
  },
];

export const MOCK_ANALYSES: Analysis[] = [
  {
    unlock_id: "a1b2c3d4e5f6a7b8c9d0e1f2",
    project: "Arbitrum",
    token_symbol: "ARB",
    bearish_pct: 72,
    neutral_pct: 20,
    bullish_pct: 8,
    verdict: "bearish",
    confidence: "high",
    key_factors: [
      "700M token cliff unlock represents 8.2% of circulating supply — significant dilution pressure",
      "Investor recipient type historically correlated with immediate selling pressure",
      "24h volume of ~$180M likely insufficient to absorb $52M+ of new supply without slippage",
    ],
    reasoning:
      "The combination of a large cliff unlock from investors at 8.2% of circulating supply creates substantial selling pressure. With current 24h volume around $180M, the market would need to sustain elevated activity to absorb the unlock without notable price impact. Investor unlocks are historically bearish in the 3-14 day window around the event.",
    market_snapshot: {
      price_usd: "0.74",
      volume_24h_usd: "182000000",
      market_cap_usd: "2800000000",
      circulating_supply: "8531250000",
      price_change_24h_pct: "-2.3",
      source: "coingecko",
      source_asset_id: "arbitrum",
    },
    cached: false,
  },
  {
    unlock_id: "b2c3d4e5f6a7b8c9d0e1f2a3",
    project: "Optimism",
    token_symbol: "OP",
    bearish_pct: 35,
    neutral_pct: 45,
    bullish_pct: 20,
    verdict: "neutral",
    confidence: "medium",
    key_factors: [
      "Linear vesting reduces single-day dump risk significantly",
      "Community recipient type carries lower sell pressure than team or investor unlocks",
      "3.1% supply impact is moderate — within typical market absorption range",
    ],
    reasoning:
      "The linear vesting schedule distributes the 250M OP release over time, reducing concentrated selling pressure. Community allocations are generally used for grants and ecosystem growth rather than immediate liquidation. At 3.1% of circulating supply with current trading volume, neutral short-term impact is most likely.",
    market_snapshot: {
      price_usd: "1.24",
      volume_24h_usd: "120000000",
      market_cap_usd: "1600000000",
      circulating_supply: "8062500000",
      price_change_24h_pct: "1.1",
      source: "coingecko",
      source_asset_id: "optimism",
    },
    cached: false,
  },
];

export const MOCK_UNLOCKS_WITH_ANALYSIS: UnlockWithAnalysis[] = [
  {
    event: MOCK_UNLOCK_EVENTS[0],
    analysis: MOCK_ANALYSES[0],
    hasAnalysis: true,
  },
  {
    event: MOCK_UNLOCK_EVENTS[1],
    analysis: MOCK_ANALYSES[1],
    hasAnalysis: true,
  },
  {
    event: MOCK_UNLOCK_EVENTS[2],
    analysis: null,
    hasAnalysis: false,
  },
  {
    event: MOCK_UNLOCK_EVENTS[3],
    analysis: null,
    hasAnalysis: false,
  },
];
