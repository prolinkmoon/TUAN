// ============================================================
// TokenUnlockAnalyzer — GenLayer contract ABI
// Mirrors the public methods in final_contract.py exactly
// ============================================================

export const TOKEN_UNLOCK_ANALYZER_ABI = [
  // ── View methods ────────────────────────────────────────────
  {
    name: "get_unlock_event",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "unlock_id", type: "string" }],
    outputs: [{ name: "", type: "string" }],
  },
  {
    name: "get_analysis",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "unlock_id", type: "string" }],
    outputs: [{ name: "", type: "string" }],
  },
  {
    name: "get_recent",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "string[]" }],
  },
  // ── Write methods ────────────────────────────────────────────
  {
    name: "add_unlock_event",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "project", type: "string" },
      { name: "token_symbol", type: "string" },
      { name: "coingecko_id", type: "string" },
      { name: "unlock_date", type: "string" },
      { name: "amount_tokens", type: "string" },
      { name: "pct_of_circulating_supply", type: "string" },
      { name: "vesting_type", type: "string" },
      { name: "recipient_type", type: "string" },
    ],
    outputs: [{ name: "", type: "string" }],
  },
  {
    name: "analyze_unlock",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "unlock_id", type: "string" },
      { name: "market_snapshot_json", type: "string" },
      { name: "oracle_signature_hex", type: "string" },
    ],
    outputs: [{ name: "", type: "string" }],
  },
] as const;

export type TokenUnlockAnalyzerABI = typeof TOKEN_UNLOCK_ANALYZER_ABI;
