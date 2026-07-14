import { NextRequest, NextResponse } from "next/server";
import { CONTRACT_ADDRESS, GENLAYER_TESTNET_RPC } from "@/lib/contracts/config";

// ── GET /api/contract/read ────────────────────────────────────
// Server-side proxy that calls the GenLayer RPC using the correct
// gen_call format that the genlayer-js SDK expects.
//
// The GenLayer `gen_call` for reads uses:
//   { type: "read", to, from, data: <binary-encoded calldata> }
// where `data` is the SDK's msgpack-based encoding.
//
// Since we can't easily reproduce the SDK encoding server-side without
// importing the full SDK (which has ESM issues in Next.js API routes),
// we use the Studio's simpler HTTP API that accepts function name + args
// directly as a plain JSON body — the Studio JSON-RPC mode.
//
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
    // GenLayer Studio supports a readable gen_call format where you pass
    // the function and args directly. The Studio RPC decodes them.
    const payload = {
      jsonrpc: "2.0",
      id: Date.now(),
      method: "gen_call",
      params: [
        {
          to: CONTRACT_ADDRESS,
          // Use zero address for reads (no sender needed)
          from: "0x0000000000000000000000000000000000000000",
          // The Studio accepts a human-readable function call format
          // in addition to binary-encoded calldata
          function_name: method,
          args: args,
        },
      ],
    };

    const response = await fetch(GENLAYER_TESTNET_RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      next: { revalidate: 0 },
    });

    if (!response.ok) {
      throw new Error(`RPC HTTP ${response.status}`);
    }

    const json = await response.json();

    if (json.error) {
      throw new Error(json.error.message ?? JSON.stringify(json.error));
    }

    // Studio returns result as the decoded value directly
    return NextResponse.json({ success: true, data: json.result });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[/api/contract/read]", method, message);
    return NextResponse.json({ success: false, error: message, data: null }, { status: 200 });
  }
}
