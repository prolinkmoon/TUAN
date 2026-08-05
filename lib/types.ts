// ============================================================
// TUAN — TypeScript interfaces mirroring the on-chain contract
// All numeric values from CoinGecko are stored as strings
// (GenVM calldata encoder cannot serialize Python floats)
// ============================================================

// ── Enums ────────────────────────────────────────────────────

export type VestingType = "cliff" | "linear";

export type RecipientType =
  | "team"
  | "investors"
  | "community"
  | "ecosystem"
  | "mixed";

export type Verdict = "bearish" | "neutral" | "bullish";

export type Confidence = "low" | "medium" | "high";

export type SupplyImpactLevel = "critical" | "high" | "medium" | "low";

// ── On-chain storage types ───────────────────────────────────

/**
 * Mirrors the dict stored by add_unlock_event() — all fields are strings.
 */
export interface UnlockEvent {
  unlock_id: string;
  project: string;
  token_symbol: string;             // always uppercased on-chain
  coingecko_id: string;             // CoinGecko internal id, e.g. "arbitrum"
  unlock_date: string;              // ISO date "YYYY-MM-DD"
  amount_tokens: string;            // stringified number
  pct_of_circulating_supply: string; // stringified number
  vesting_type: VestingType;
  recipient_type: RecipientType;
  submitted_by: string;             // wallet address that submitted the event
}

/**
 * Live CoinGecko snapshot fetched by each validator independently.
 * All numeric values are canonical decimal strings from final_contract.py.
 */
export interface MarketSnapshot {
  price_usd: string;
  volume_24h_usd: string;
  market_cap_usd: string;
  circulating_supply: string;
  price_change_24h_pct: string;
  source: "coingecko";
  source_asset_id: string;
}

/**
 * Consensus analysis stored by analyze_unlock().
 */
export interface Analysis {
  unlock_id: string;
  project: string;
  token_symbol: string;
  bearish_pct: number;
  neutral_pct: number;
  bullish_pct: number;
  verdict: Verdict;
  confidence: Confidence;
  key_factors: string[];
  reasoning: string;
  market_snapshot: MarketSnapshot;
  cached: boolean;
  event_snapshot?: string;
  event_digest?: string;
  market_snapshot_json?: string;
  market_snapshot_digest?: string;
  market_snapshot_id?: string;
  oracle_signature_hex?: string;
  oracle_key_digest?: string;
}

// ── Combined view model ───────────────────────────────────────

/**
 * Frontend view model combining UnlockEvent + Analysis for display.
 */
export interface UnlockWithAnalysis {
  event: UnlockEvent;
  analysis: Analysis | null;
  hasAnalysis: boolean;
}

// ── Form input types ─────────────────────────────────────────

export interface AddUnlockEventInput {
  project: string;
  token_symbol: string;
  coingecko_id: string;
  unlock_date: string;
  amount_tokens: string;
  pct_of_circulating_supply: string;
  vesting_type: VestingType;
  recipient_type: RecipientType;
}

// ── Transaction / UI state types ─────────────────────────────

export type TxStage =
  | "idle"
  | "submitting"
  | "pending"
  | "confirming"
  | "validators_running"
  | "consensus_reached"
  | "success"
  | "error";

export interface TxState {
  stage: TxStage;
  txHash?: string;
  error?: string;
  unlockId?: string;
}

/**
 * Individual step shown in the ConsensusTracker component.
 */
export interface ConsensusStep {
  id: string;
  label: string;
  description: string;
  status: "pending" | "active" | "complete" | "error";
}

// ── GenLayer specific ─────────────────────────────────────────

export interface GenLayerTxReceipt {
  hash: string;
  status: "success" | "pending" | "reverted";
  blockNumber?: bigint;
  gasUsed?: bigint;
}

// ── API response types ────────────────────────────────────────

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  success: boolean;
}

export interface AddUnlockEventResponse {
  unlock_id: string;
  tx_hash: string;
}

export interface AnalyzeUnlockResponse {
  analysis: Analysis;
  tx_hash: string;
  cached: boolean;
}

export interface RecentUnlocksResponse {
  unlock_ids: string[];
  events: UnlockEvent[];
  analyses: (Analysis | null)[];
}

// ── Chart data types ──────────────────────────────────────────

export interface ProbabilityDataPoint {
  name: string;
  value: number;
  color: string;
}

export interface SupplyChartDataPoint {
  label: string;
  circulating: number;
  unlocking: number;
}

// ── DefiLlama integration (future) ────────────────────────────

/**
 * Future: shape of a DefiLlama vesting/unlock event.
 * Intentionally kept separate from UnlockEvent so the manual
 * flow is not broken when DL integration lands.
 */
export interface DefiLlamaUnlockEvent {
  protocol: string;
  token: string;
  unlockTimestamp: number;
  amount: number;
  usdValue?: number;
  vestingType?: string;
  recipient?: string;
}

export interface DefiLlamaProtocol {
  id: string;
  name: string;
  symbol: string;
  gecko_id?: string;
  tvl?: number;
  chains?: string[];
}

// ── Mock data shape (used for SSR fallback / empty states) ───

export interface MockUnlock {
  event: UnlockEvent;
  analysis?: Analysis;
  estimatedValueUsd?: string;
}
