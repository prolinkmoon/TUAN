import { NextResponse } from "next/server";
import { CONTRACT_ADDRESS, GENLAYER_TESTNET_RPC, GENLAYER_TESTNET_CHAIN_ID } from "@/lib/contracts/config";

// ── GET /api/health ───────────────────────────────────────────
// Simple health check + config echo for debugging.

export async function GET() {
  let rpcReachable = false;
  let rpcLatencyMs: number | null = null;

  try {
    const start = Date.now();
    const res = await fetch(GENLAYER_TESTNET_RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "net_version",
        params: [],
      }),
      signal: AbortSignal.timeout(5000),
    });
    rpcLatencyMs = Date.now() - start;
    rpcReachable = res.ok;
  } catch {
    rpcReachable = false;
  }

  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    config: {
      contract_address: CONTRACT_ADDRESS,
      chain_id: GENLAYER_TESTNET_CHAIN_ID,
      rpc_url: GENLAYER_TESTNET_RPC,
    },
    rpc: {
      reachable: rpcReachable,
      latency_ms: rpcLatencyMs,
    },
  });
}
