import { NextRequest, NextResponse } from "next/server";

type SearchCoin = {
  id: string;
  name: string;
  symbol: string;
  market_cap_rank?: number | null;
};

export async function GET(req: NextRequest) {
  const name = req.nextUrl.searchParams.get("name")?.trim() ?? "";
  const symbol = req.nextUrl.searchParams.get("symbol")?.trim().toLowerCase() ?? "";
  const requestedId = req.nextUrl.searchParams.get("id")?.trim().toLowerCase() ?? "";

  if (!requestedId && !name && !symbol) {
    return NextResponse.json({ success: false, error: "Enter a project name or token symbol first" }, { status: 400 });
  }

  try {
    const id = requestedId || await resolveCoinId(name, symbol);
    const market = await fetchMarket(id);
    const circulatingSupply = market.circulating_supply;
    if (typeof circulatingSupply !== "number" || !Number.isFinite(circulatingSupply) || circulatingSupply <= 0) {
      throw new Error(`CoinGecko has no circulating supply for ${id}`);
    }
    return NextResponse.json({
      success: true,
      id: market.id,
      name: market.name,
      symbol: market.symbol,
      circulating_supply: String(circulatingSupply),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 404 });
  }
}

async function resolveCoinId(name: string, symbol: string): Promise<string> {
  const query = symbol || name;
  const url = new URL("https://api.coingecko.com/api/v3/search");
  url.searchParams.set("query", query);
  const response = await coinGeckoFetch(url);
  const payload = await response.json() as { coins?: SearchCoin[] };
  const coins = payload.coins ?? [];
  if (!coins.length) throw new Error(`CoinGecko found no token for ${query}`);

  const normalizedName = name.toLowerCase();
  const ranked = coins
    .map((coin) => ({
      coin,
      score:
        (symbol && coin.symbol.toLowerCase() === symbol ? 100 : 0) +
        (normalizedName && coin.name.toLowerCase() === normalizedName ? 80 : 0) +
        (normalizedName && coin.id.toLowerCase() === normalizedName.replace(/\s+/g, "-") ? 60 : 0) +
        (normalizedName && coin.name.toLowerCase().startsWith(normalizedName) ? 20 : 0) -
        Math.min(coin.market_cap_rank ?? 10_000, 10_000) / 10_000,
    }))
    .sort((a, b) => b.score - a.score);

  if (ranked[0].score < 50) throw new Error(`CoinGecko could not confidently match ${name || symbol}`);
  return ranked[0].coin.id;
}

async function fetchMarket(id: string) {
  const url = new URL("https://api.coingecko.com/api/v3/coins/markets");
  url.searchParams.set("vs_currency", "usd");
  url.searchParams.set("ids", id);
  const response = await coinGeckoFetch(url);
  const markets = await response.json() as Array<{
    id: string;
    name: string;
    symbol: string;
    circulating_supply: number | null;
  }>;
  if (!markets[0]) throw new Error(`CoinGecko returned no data for ${id}`);
  return markets[0];
}

async function coinGeckoFetch(url: URL) {
  const apiKey = process.env.COINGECKO_API_KEY;
  if (!apiKey) throw new Error("COINGECKO_API_KEY is not configured");
  const response = await fetch(url, {
    headers: { "x-cg-demo-api-key": apiKey },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`CoinGecko HTTP ${response.status}`);
  return response;
}
