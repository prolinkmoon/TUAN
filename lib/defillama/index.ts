// ============================================================
// DefiLlama integration stub
// Architecture is ready; implementation is intentionally empty.
// The current contract flow uses manual add_unlock_event() input.
// When DefiLlama integration lands, import from this module
// and map DefiLlamaUnlockEvent → AddUnlockEventInput before
// calling writeAddUnlockEvent() in lib/genlayer/client.ts.
// ============================================================

import type {
  DefiLlamaUnlockEvent,
  DefiLlamaProtocol,
  AddUnlockEventInput,
} from "@/lib/types";

export const DEFILLAMA_API_BASE = "https://api.llama.fi";
export const DEFILLAMA_UNLOCKS_API = "https://defillama-datasets.llama.fi/unlocks";

// ── Future: fetch upcoming unlock events from DefiLlama ───────

/**
 * Fetch all tracked upcoming unlock events.
 * NOT implemented yet — returns empty array.
 * TODO: implement when DefiLlama opens /unlocks endpoint publicly.
 */
export async function fetchUpcomingUnlocks(): Promise<DefiLlamaUnlockEvent[]> {
  // Future implementation:
  // const response = await fetch(`${DEFILLAMA_UNLOCKS_API}/events`);
  // const data = await response.json();
  // return data.events ?? [];
  return [];
}

/**
 * Fetch a single protocol's vesting schedule from DefiLlama.
 * NOT implemented yet.
 */
export async function fetchProtocolVesting(
  _protocolSlug: string
): Promise<DefiLlamaUnlockEvent[]> {
  // Future implementation:
  // const response = await fetch(`${DEFILLAMA_API_BASE}/protocol/${protocolSlug}`);
  // ...
  return [];
}

/**
 * Search for a protocol by name or symbol.
 * NOT implemented yet.
 */
export async function searchProtocol(
  _query: string
): Promise<DefiLlamaProtocol[]> {
  return [];
}

// ── Adapter: DefiLlama → TUAN contract input format ───────────

/**
 * Map a DefiLlama unlock event to the format expected by
 * TokenUnlockAnalyzer.add_unlock_event().
 *
 * This adapter exists so the DL integration can be dropped in
 * without touching the contract or the existing form flow.
 */
export function adaptDefiLlamaToContractInput(
  event: DefiLlamaUnlockEvent,
  geckoId: string
): AddUnlockEventInput {
  const date = new Date(event.unlockTimestamp * 1000)
    .toISOString()
    .split("T")[0];

  return {
    project: event.protocol,
    token_symbol: event.token,
    coingecko_id: geckoId,
    unlock_date: date,
    amount_tokens: String(event.amount),
    pct_of_circulating_supply: "0", // must be enriched with live supply data
    vesting_type: (event.vestingType as "cliff" | "linear") ?? "cliff",
    recipient_type: (event.recipient as AddUnlockEventInput["recipient_type"]) ?? "mixed",
  };
}

// ── Future: auto-suggest CoinGecko IDs from DL protocol list ──

/**
 * Try to resolve a CoinGecko ID from a DefiLlama protocol slug.
 * Placeholder — will be implemented with a cross-reference table.
 */
export async function resolveGeckoId(_protocolSlug: string): Promise<string | null> {
  // Future: maintain a mapping table or call DL /coins endpoint
  return null;
}
