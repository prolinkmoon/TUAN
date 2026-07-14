import { NextResponse } from "next/server";
import {
  CONTRACT_ADDRESS,
  GENLAYER_TESTNET_RPC,
  GENLAYER_TESTNET_CHAIN_ID,
} from "@/lib/contracts/config";
import { buildGenCallData, decodeGenCallResult } from "@/lib/genlayer/calldata";

export async function GET() {
  let rpcReachable = false;
  let rpcLatencyMs: number | null = null;
  let rpcPingRaw: unknown = null;

  try {
    const start = Date.now();
    const res = await fetch(GENLAYER_TESTNET_RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "net_version", params: [] }),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    rpcLatencyMs = Date.now() - start;
    rpcPingRaw = await res.json();
    rpcReachable = res.ok;
  } catch (e) {
    rpcReachable = false;
    rpcPingRaw = String(e);
  }

  let contractDecoded: unknown = null;
  let contractError: string | null = null;
  let rawRpcResponse: unknown = null;
  let encodedData: string | null = null;

  try {
    encodedData = buildGenCallData("get_recent", []);

    const res = await fetch(GENLAYER_TESTNET_RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "gen_call",
        params: [
          {
            type: "read",
            to: CONTRACT_ADDRESS,
            from: "0x0000000000000000000000000000000000000000",
            data: encodedData,
          },
        ],
      }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });

    rawRpcResponse = await res.json();

    const json = rawRpcResponse as {
      result?: unknown;
      error?: { message?: string; code?: number };
    };

    if (json.error) {
      contractError = `JSON-RPC error ${json.error.code}: ${json.error.message}`;
    } else if (json.result == null) {
      contractError = "result is null/undefined";
    } else {
      // Studio returns result as a plain hex string — pass directly to decoder
      contractDecoded = decodeGenCallResult(json.result);
    }
  } catch (e) {
    contractError = e instanceof Error ? e.message : String(e);
  }

  return NextResponse.json({
    status: contractError ? "degraded" : "ok",
    timestamp: new Date().toISOString(),
    config: {
      contract_address: CONTRACT_ADDRESS,
      chain_id: GENLAYER_TESTNET_CHAIN_ID,
      rpc_url: GENLAYER_TESTNET_RPC,
    },
    rpc: {
      reachable: rpcReachable,
      latency_ms: rpcLatencyMs,
      ping_response: rpcPingRaw,
    },
    contract: {
      encoded_data_sent: encodedData,
      raw_rpc_response: rawRpcResponse,
      decoded_result: contractDecoded,
      error: contractError,
    },
  });
}
