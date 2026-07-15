"use client";

// ============================================================
// TUAN — GenLayer contract client
//
// READS:  via /api/contract/read  (server proxies gen_call)
// WRITES: via genlayer-js SDK writeContract() in the browser
//         → MetaMask signs → eth_sendTransaction to consensus
//         contract with properly encoded calldata
// ============================================================

import type { UnlockEvent, Analysis, AddUnlockEventInput } from "@/lib/types";
import { CONSENSUS_POLL_INTERVAL_MS, CONSENSUS_TIMEOUT_MS, CONTRACT_ADDRESS } from "@/lib/contracts/config";

// ── READ helpers (via API proxy) ─────────────────────────────

export async function readGetUnlockEvent(unlockId: string): Promise<UnlockEvent | null> {
  try {
    const res = await fetch(
      `/api/contract/read?method=get_unlock_event&unlock_id=${encodeURIComponent(unlockId)}`
    );
    const json = await res.json();
    if (!json.success || !json.data) return null;
    return typeof json.data === "string" ? (JSON.parse(json.data) as UnlockEvent) : (json.data as UnlockEvent);
  } catch {
    return null;
  }
}

export async function readGetAnalysis(unlockId: string): Promise<Analysis | null> {
  try {
    const res = await fetch(
      `/api/contract/read?method=get_analysis&unlock_id=${encodeURIComponent(unlockId)}`
    );
    const json = await res.json();
    if (!json.success || !json.data || json.data === "") return null;
    return typeof json.data === "string" ? (JSON.parse(json.data) as Analysis) : (json.data as Analysis);
  } catch {
    return null;
  }
}

export async function readGetRecent(): Promise<string[]> {
  // NOTE: the contract appends to history only inside analyze_unlock(),
  // so get_recent() only returns unlock IDs that have been analyzed.
  try {
    const res = await fetch(`/api/contract/read?method=get_recent`);
    const json = await res.json();
    if (!json.success || !json.data) return [];
    return Array.isArray(json.data) ? (json.data as string[]) : [];
  } catch {
    return [];
  }
}

// ── WRITE helpers (browser SDK) ──────────────────────────────

export interface WriteCallResult {
  txHash: string;
  unlockId?: string;
}

export type EIP1193Provider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

/**
 * Creates a genlayer-js client wired to the user's wallet.
 *
 * The SDK needs both:
 *   - provider: the EIP-1193 object (window.ethereum / MetaMask)
 *   - account:  the connected address so writeContract() knows the sender
 */
async function makeWriteClient(provider: EIP1193Provider, address: string) {
  const { createClient } = await import("genlayer-js");
  const { genLayerStudioConfig } = await import("./chain-config");

  return createClient({
    chain: genLayerStudioConfig as any,
    endpoint: (genLayerStudioConfig as any).rpcUrls.default.http[0],
    provider: provider as any,
    account: address as any,
  });
}

/**
 * Adds an unlock event using genlayer-js SDK.
 * Provider is window.ethereum; address is the connected wallet.
 */
export async function writeAddUnlockEvent(
  input: AddUnlockEventInput,
  provider: EIP1193Provider,
  address: string,
): Promise<WriteCallResult> {
  const client = await makeWriteClient(provider, address);

  const txHash = await client.writeContract({
    address: CONTRACT_ADDRESS,
    functionName: "add_unlock_event",
    args: [
      input.project,
      input.token_symbol,
      input.coingecko_id,
      input.unlock_date,
      input.amount_tokens,
      input.pct_of_circulating_supply,
      input.vesting_type,
      input.recipient_type,
    ],
    value: 0n,
  });

  const unlockId = await computeUnlockId(
    input.project.trim().toLowerCase(),
    input.token_symbol.trim().toLowerCase(),
    input.unlock_date.trim()
  );

  return { txHash: txHash as string, unlockId };
}

/**
 * Triggers AI consensus analysis using genlayer-js SDK.
 */
export async function writeAnalyzeUnlock(
  unlockId: string,
  provider: EIP1193Provider,
  address: string,
): Promise<WriteCallResult> {
  const client = await makeWriteClient(provider, address);

  const txHash = await client.writeContract({
    address: CONTRACT_ADDRESS,
    functionName: "analyze_unlock",
    args: [unlockId],
    value: 0n,
  });

  return { txHash: txHash as string, unlockId };
}

// ── Consensus polling ─────────────────────────────────────────

export async function pollForAnalysis(
  unlockId: string,
  onProgress?: (attempt: number) => void
): Promise<Analysis | null> {
  const start = Date.now();
  let attempt = 0;

  while (Date.now() - start < CONSENSUS_TIMEOUT_MS) {
    attempt++;
    onProgress?.(attempt);
    const analysis = await readGetAnalysis(unlockId);
    if (analysis) return analysis;
    await new Promise((r) => setTimeout(r, CONSENSUS_POLL_INTERVAL_MS));
  }

  return null;
}

// ── unlock_id pre-computation (mirrors contract.py _unlock_id()) ──

async function computeUnlockId(
  project: string,
  tokenSymbol: string,
  unlockDate: string,
): Promise<string> {
  const encoder = new TextEncoder();
  const parts = [project, tokenSymbol, unlockDate];
  const chunks: Uint8Array[] = [];
  for (const part of parts) {
    chunks.push(encoder.encode(part));
    chunks.push(new Uint8Array([0x00]));
  }
  const totalLen = chunks.reduce((s, c) => s + c.length, 0);
  const combined = new Uint8Array(totalLen);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.length;
  }
  const buf = await crypto.subtle.digest("SHA-256", combined);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 24);
}

export interface RPCCallOptions {
  method: string;
  args?: Record<string, unknown>;
  sender?: string;
}
