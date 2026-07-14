import { NextRequest, NextResponse } from "next/server";
import type { AddUnlockEventInput } from "@/lib/types";

// ── POST /api/contract/write/prepare ─────────────────────────
// Pre-computes the deterministic unlock_id that the contract
// will assign to add_unlock_event(). This lets the frontend
// know the unlock_id immediately after submitting the form,
// without waiting for chain confirmation.
//
// The ACTUAL transaction is sent browser-side using genlayer-js
// SDK's writeContract() which routes through MetaMask → consensus
// contract via eth_sendTransaction with properly encoded calldata.
//
// This route does NOT send any transaction to the chain.

export async function POST(req: NextRequest) {
  let body: { method: string; args: AddUnlockEventInput | { unlock_id: string }; sender: string };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: "Invalid JSON" }, { status: 400 });
  }

  const { method, args } = body;

  if (!method || !args) {
    return NextResponse.json({ success: false, error: "Missing method or args" }, { status: 400 });
  }

  try {
    let unlockId: string | undefined;

    if (method === "add_unlock_event") {
      const a = args as AddUnlockEventInput;

      // Validate required fields
      if (!a.project || !a.token_symbol || !a.coingecko_id) {
        return NextResponse.json(
          { success: false, error: "project, token_symbol, coingecko_id are required" },
          { status: 400 }
        );
      }
      if (!["cliff", "linear"].includes(a.vesting_type)) {
        return NextResponse.json(
          { success: false, error: "vesting_type must be cliff or linear" },
          { status: 400 }
        );
      }

      // Mirror contract.py _unlock_id() exactly
      unlockId = await computeUnlockId(
        a.project.trim().toLowerCase(),
        a.token_symbol.trim().toLowerCase(),
        a.unlock_date.trim()
      );
    }

    // Return the pre-computed unlock_id — the frontend handles the actual tx
    return NextResponse.json({ success: true, unlock_id: unlockId });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// ── Mirrors _unlock_id() from contract.py ─────────────────────
// sha256(project\x00 + symbol\x00 + date\x00) → first 24 hex chars

async function computeUnlockId(project: string, tokenSymbol: string, unlockDate: string): Promise<string> {
  const encoder = new TextEncoder();
  const parts = [project, tokenSymbol, unlockDate];
  const chunks: Uint8Array[] = [];
  for (const part of parts) {
    chunks.push(encoder.encode(part));
    chunks.push(new Uint8Array([0x00]));
  }
  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const combined = new Uint8Array(totalLen);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.length;
  }
  const hashBuffer = await crypto.subtle.digest("SHA-256", combined);
  const hex = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return hex.slice(0, 24);
}
