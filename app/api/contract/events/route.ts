import { NextResponse } from "next/server";
import { CONTRACT_ADDRESS, GENLAYER_TESTNET_RPC } from "@/lib/contracts/config";
import type { UnlockEvent, Analysis } from "@/lib/types";

// ── GET /api/contract/events ──────────────────────────────────
// Batch-fetches all recent unlock IDs + their events + analyses.

export async function GET() {
  try {
    const recentIds = await callContract<string[]>("get_recent", []);

    if (!recentIds || recentIds.length === 0) {
      return NextResponse.json({ success: true, unlock_ids: [], events: [], analyses: [] });
    }

    const [events, analyses] = await Promise.all([
      Promise.all(
        recentIds.map((id) =>
          callContract<string>("get_unlock_event", [id])
            .then((raw) => (raw ? (JSON.parse(raw) as UnlockEvent) : null))
            .catch(() => null)
        )
      ),
      Promise.all(
        recentIds.map((id) =>
          callContract<string>("get_analysis", [id])
            .then((raw) => (raw && raw !== "" ? (JSON.parse(raw) as Analysis) : null))
            .catch(() => null)
        )
      ),
    ]);

    return NextResponse.json({ success: true, unlock_ids: recentIds, events, analyses });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[/api/contract/events]", message);
    return NextResponse.json(
      { success: false, error: message, unlock_ids: [], events: [], analyses: [] },
      { status: 200 }
    );
  }
}

async function callContract<T>(functionName: string, args: unknown[]): Promise<T | null> {
  const payload = {
    jsonrpc: "2.0",
    id: Date.now() + Math.random(),
    method: "gen_call",
    params: [
      {
        to: CONTRACT_ADDRESS,
        from: "0x0000000000000000000000000000000000000000",
        function_name: functionName,
        args,
      },
    ],
  };

  const res = await fetch(GENLAYER_TESTNET_RPC, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    next: { revalidate: 15 },
  });

  if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
  const json = await res.json();
  if (json.error) throw new Error(json.error.message ?? JSON.stringify(json.error));
  return json.result as T;
}
