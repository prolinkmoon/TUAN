import { NextRequest, NextResponse } from "next/server";
import { CONTRACT_ADDRESS, GENLAYER_TESTNET_RPC } from "@/lib/contracts/config";
import { buildGenCallData, decodeGenCallResult } from "@/lib/genlayer/calldata";

// ── GET /api/contract/read ────────────────────────────────────
// Query params:
//   method=get_unlock_event&unlock_id=<id>
//   method=get_analysis&unlock_id=<id>
//   method=get_recent

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const method = searchParams.get("method");
  const unlockId = searchParams.get("unlock_id");

  if (!method) {
    return NextResponse.json({ success: false, error: "Missing method" }, { status: 400 });
  }

  let args: unknown[] = [];
  if (method === "get_unlock_event" || method === "get_analysis") {
    if (!unlockId) {
      return NextResponse.json({ success: false, error: "Missing unlock_id" }, { status: 400 });
    }
    args = [unlockId];
  }

  try {
    const result = await callContract(method, args);
    return NextResponse.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[/api/contract/read]", method, message);
    return NextResponse.json({ success: false, error: message, data: null }, { status: 200 });
  }
}

async function callContract(functionName: string, args: unknown[]): Promise<unknown> {
  const data = buildGenCallData(functionName, args);

  const response = await fetch(GENLAYER_TESTNET_RPC, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method: "gen_call",
      params: [
        {
          type: "read",
          to: CONTRACT_ADDRESS,
          from: "0x0000000000000000000000000000000000000000",
          data,
        },
      ],
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`RPC HTTP ${response.status}: ${response.statusText}`);
  }

  const json = (await response.json()) as {
    result?: unknown;
    error?: { message?: string; code?: number };
  };

  if (json.error) {
    throw new Error(`RPC error ${json.error.code}: ${json.error.message}`);
  }

  if (json.result == null) return null;

  // Studio returns result as a plain hex string — decodeGenCallResult handles both formats
  return decodeGenCallResult(json.result);
}
