import { createHash, createSign } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { CONTRACT_ADDRESS, GENLAYER_STUDIONET_CHAIN_ID, GENLAYER_TESTNET_RPC } from "@/lib/contracts/config";
import { buildGenCallData, decodeGenCallResult } from "@/lib/genlayer/calldata";
import type { UnlockEvent } from "@/lib/types";

type RequestBody = {
  method: string;
  args: { unlock_id?: string };
  sender: string;
};

export async function POST(req: NextRequest) {
  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: "Invalid JSON" }, { status: 400 });
  }

  if (body.method !== "analyze_unlock" || !body.args?.unlock_id) {
    return NextResponse.json({ success: false, error: "Unsupported method or missing unlock_id" }, { status: 400 });
  }

  try {
    const unlockId = body.args.unlock_id;
    const rawEvent = await callContract("get_unlock_event", [unlockId]);
    if (typeof rawEvent !== "string" || !rawEvent) throw new Error("Unlock event is not finalized yet");
    const event = JSON.parse(rawEvent) as UnlockEvent;
    const market = await fetchMarket(event.coingecko_id);
    const observedAt = Math.floor(Date.now() / 1000);

    const identity = {
      chain_id: String(GENLAYER_STUDIONET_CHAIN_ID),
      coingecko_id: event.coingecko_id,
      contract_address: CONTRACT_ADDRESS.toLowerCase(),
      circulating_supply: decimalString(market.circulating_supply, "circulating_supply"),
      expires_at: observedAt + 600,
      market_cap_usd: decimalString(market.market_cap, "market_cap_usd"),
      observed_at: observedAt,
      price_change_24h_pct: market.price_change_percentage_24h == null
        ? "unknown"
        : signedDecimalString(market.price_change_percentage_24h),
      price_usd: decimalString(market.current_price, "price_usd"),
      source: "coingecko",
      source_asset_id: event.coingecko_id,
      unlock_id: unlockId,
      volume_24h_usd: decimalString(market.total_volume, "volume_24h_usd", true),
    };
    const identityJson = JSON.stringify(sortObject(identity));
    const snapshot = {
      ...identity,
      snapshot_id: createHash("sha256").update(identityJson).digest("hex"),
    };
    const canonicalSnapshot = JSON.stringify(sortObject(snapshot));
    const privateKey = signerPrivateKey();
    const signature = createSign("RSA-SHA256").update(canonicalSnapshot).end().sign(privateKey, "hex");

    return NextResponse.json({
      success: true,
      market_snapshot_json: canonicalSnapshot,
      oracle_signature_hex: signature,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[/api/contract/write]", message);
    return NextResponse.json({ success: false, error: message }, { status: 502 });
  }
}

async function fetchMarket(coingeckoId: string) {
  const url = new URL("https://api.coingecko.com/api/v3/coins/markets");
  url.searchParams.set("vs_currency", "usd");
  url.searchParams.set("ids", coingeckoId);
  const apiKey = process.env.COINGECKO_API_KEY;
  if (!apiKey) throw new Error("COINGECKO_API_KEY is not configured");
  const response = await fetch(url, {
    headers: { "x-cg-demo-api-key": apiKey },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`CoinGecko HTTP ${response.status}`);
  const results = await response.json() as Array<Record<string, unknown>>;
  if (!Array.isArray(results) || !results[0]) throw new Error(`CoinGecko returned no data for ${coingeckoId}`);
  return results[0];
}

async function callContract(method: string, args: unknown[]) {
  const response = await fetch(GENLAYER_TESTNET_RPC, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method: "gen_call",
      params: [{ type: "read", to: CONTRACT_ADDRESS, from: "0x0000000000000000000000000000000000000000", data: buildGenCallData(method, args) }],
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`GenLayer RPC HTTP ${response.status}`);
  const json = await response.json() as { result?: unknown; error?: { message?: string } };
  if (json.error) throw new Error(json.error.message ?? "GenLayer RPC error");
  return decodeGenCallResult(json.result);
}

function signerPrivateKey() {
  const configured = process.env.SIGNER_PRIVATE_KEY;
  if (!configured) throw new Error("SIGNER_PRIVATE_KEY is not configured");
  if (configured.includes("BEGIN")) return configured.replace(/\\n/g, "\n");
  return Buffer.from(configured, "base64").toString("utf8");
}

function decimalString(value: unknown, field: string, allowZero = false): string {
  if (typeof value !== "number" && typeof value !== "string") throw new Error(`CoinGecko returned invalid ${field}`);
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || (!allowZero && number === 0)) throw new Error(`CoinGecko returned invalid ${field}`);
  return expandNumber(number);
}

function signedDecimalString(value: unknown): string {
  const number = Number(value);
  if (!Number.isFinite(number)) throw new Error("CoinGecko returned invalid price_change_24h_pct");
  return number < 0 ? `-${expandNumber(Math.abs(number))}` : expandNumber(number);
}

function expandNumber(value: number): string {
  const text = String(value);
  if (!/[eE]/.test(text)) return text;
  const [coefficient, exponentText] = text.toLowerCase().split("e");
  const exponent = Number(exponentText);
  const [whole, fraction = ""] = coefficient.split(".");
  const digits = whole + fraction;
  const decimalPosition = whole.length + exponent;
  if (decimalPosition <= 0) return `0.${"0".repeat(-decimalPosition)}${digits}`;
  if (decimalPosition >= digits.length) return digits + "0".repeat(decimalPosition - digits.length);
  return `${digits.slice(0, decimalPosition)}.${digits.slice(decimalPosition)}`;
}

function sortObject<T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b))) as T;
}
