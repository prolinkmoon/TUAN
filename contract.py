# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }
"""
TokenUnlockAnalyzer — a GenLayer Intelligent Contract that produces
multi-validator AI consensus analyses of token unlock events, returning
a bearish / neutral / bullish probability distribution.

Flow per `analyze_unlock()` call:
  1. Read the manually-submitted unlock event (project, unlock date,
     amount unlocked, % of circulating supply, vesting type, recipient
     type) from on-chain storage. This is 100% manual input for now --
     NO DefiLlama integration yet, by design.
  2. Have every validator independently fetch LIVE market data (price,
     24h volume, market cap, circulating supply) from CoinGecko's
     public API.
  3. Have every validator independently run an LLM over the combined
     data (unlock event + live market data) to produce a bearish /
     neutral / bullish probability distribution.
  4. Reach consensus via the comparative equivalence principle:
     percentages must be within tolerance of each other, verdict label
     must match exactly.
  5. Persist the consensus verdict on-chain forever, keyed by unlock id.

NOTE ON SDK VERSIONS:
  This contract calls `gl.nondet.web.get(url, headers=...)` to fetch
  CoinGecko data from inside the non-deterministic block. Older
  GenLayer SDK versions exposed this as `gl.get_webpage(url, mode=...)`
  instead (which returns text/html directly rather than a Response
  object with `.body`/`.status_code`). Check the "Depends" version
  string above against your installed SDK and adjust
  `_fetch_market_data()` below if needed -- that's the only place
  version differences should matter.

NOTE ON CALLDATA ENCODING (fixed):
  GenVM's calldata encoder supports int, str, bool, bytes, list, dict,
  Address -- but NOT Python float. CoinGecko's JSON response contains
  floats (price, market cap, circulating supply, etc.), and those
  floats used to leak straight into `market_snapshot`, which is part
  of the dict returned by `analyze_unlock()` AND part of what gets
  json-encoded into on-chain storage. Returning a float caused the
  encoder to throw, which reverted the *entire* transaction -- including
  the `self.analyses[...] = ...` write that had already happened in that
  same call, which is why `get_analysis()` came back empty even though
  the LLM consensus itself was fine. Fix: every numeric value coming
  from CoinGecko is stringified via `_stringify_number()` before it
  touches storage or a return value, same pattern as `amount_tokens: str`
  in the manual-input path.
"""

from genlayer import *

import json
import hashlib
import typing


# Set this if/when you have a CoinGecko Demo/Pro API key. Left blank,
# calls fall back to CoinGecko's public (rate-limited) endpoint, which
# is fine for prototyping.
COINGECKO_API_KEY = "CG-Hjf14tD7YC9cvn54fA2BND5L"


SYSTEM_PROMPT = """You are a professional crypto tokenomics analyst specializing in token unlock / vesting event impact analysis.

You will be given:
1. UNLOCK EVENT DATA (manually submitted, treat as ground truth) - project, unlock date, amount of tokens unlocked, % of circulating supply, vesting type (cliff/linear), and who receives the tokens (team/investors/community/ecosystem/mixed).
2. CURRENT MARKET DATA (live) - price, 24h trading volume, market cap, circulating supply, 24h price change.

Analyze the likely short-term (roughly 3-14 day) price impact of this unlock event and respond with ONLY a valid JSON object -- no markdown, no explanation, no preamble, no trailing commentary:

{
  "bearish_pct": <integer 0-100>,
  "neutral_pct": <integer 0-100>,
  "bullish_pct": <integer 0-100>,
  "verdict": "bearish" | "neutral" | "bullish",
  "confidence": "low" | "medium" | "high",
  "key_factors": ["<factor 1>", "<factor 2>", "<factor 3>"],
  "reasoning": "<3-4 sentence explanation grounded in the specific numbers given>"
}

Rules:
- bearish_pct + neutral_pct + bullish_pct MUST sum to exactly 100.
- verdict MUST equal whichever of the three percentages is highest.
- Weigh, at minimum: (a) unlock amount vs 24h trading volume -- can the market realistically absorb the new supply without much slippage? (b) unlock size as % of circulating supply, (c) recipient type -- team/investor unlocks are historically more bearish than staking rewards, ecosystem, or community unlocks, (d) vesting type -- a single large cliff unlock is riskier than a linear/gradual drip.
- Ground every claim in the actual numbers provided. Do not invent data you were not given.
"""

# Comparative equivalence principle: the LLM's output here is
# quantifiable (percentages), so -- like the "average rating must be
# within 0.1" example in GenLayer's docs -- we let each validator run
# the same task independently and accept the leader's result if it's
# close enough. Cheaper than exact-match, but still catches a leader
# that hallucinates wildly or ignores the supplied data.
EQUIVALENCE_PRINCIPLE = (
    "`verdict` field MUST match exactly (bearish/neutral/bullish). "
    "`bearish_pct`, `neutral_pct`, and `bullish_pct` must each be within "
    "15 percentage points of the corresponding value in the other answer, "
    "and all three must still sum to 100 in both answers. `key_factors` "
    "must cover substantially the same themes (order and exact wording "
    "may differ). `reasoning` may be phrased differently but must reach "
    "the same overall conclusion and reference the same key figures "
    "(unlock size, 24h volume, % of supply)."
)


def _unlock_id(project: str, token_symbol: str, unlock_date: str) -> str:
    """Stable id so the same unlock event can't be double-submitted."""
    h = hashlib.sha256()
    for part in (project.strip().lower(), token_symbol.strip().lower(), unlock_date.strip()):
        h.update(part.encode("utf-8"))
        h.update(b"\x00")
    return h.hexdigest()[:24]


def _stringify_number(value: typing.Any) -> str:
    """
    GenVM's calldata encoder only supports int, str, bool, bytes, list,
    dict, Address -- NOT float. Anything numeric that came from an
    external HTTP JSON response (CoinGecko, in this contract) must be
    coerced to `str` before it can safely be part of a `@gl.public.*`
    return value or be written into contract storage.

    Handles the common CoinGecko cases: plain float, plain int, and
    missing/None fields (which CoinGecko does return sometimes, e.g.
    for very new or illiquid listings).
    """
    if value is None:
        return "unknown"
    return str(value)


class TokenUnlockAnalyzer(gl.Contract):
    # unlock_id -> JSON-encoded raw unlock event (manual input, ground truth)
    unlock_events: TreeMap[str, str]
    # unlock_id -> JSON-encoded consensus analysis
    analyses: TreeMap[str, str]
    # rolling log of unlock ids, newest last
    history: DynArray[str]
    owner: Address

    def __init__(self):
        self.owner = gl.message.sender_address

    # -- Reads ---------------------------------------------------------------

    @gl.public.view
    def get_unlock_event(self, unlock_id: str) -> str:
        return self.unlock_events.get(unlock_id, "")

    @gl.public.view
    def get_analysis(self, unlock_id: str) -> str:
        return self.analyses.get(unlock_id, "")

    @gl.public.view
    def get_recent(self) -> list[str]:
        items = list(self.history)
        items.reverse()
        return items[:50]

    # -- Manual data input (no DefiLlama yet, by design) ----------------------

    @gl.public.write
    def add_unlock_event(
        self,
        project: str,
        token_symbol: str,
        coingecko_id: str,          # e.g. "arbitrum", "optimism" -- CoinGecko's internal id, not the ticker
        unlock_date: str,           # ISO date, e.g. "2026-07-20"
        amount_tokens: str,         # string to sidestep float precision issues on-chain
        pct_of_circulating_supply: str,
        vesting_type: str,          # "cliff" | "linear"
        recipient_type: str,        # "team" | "investors" | "community" | "ecosystem" | "mixed"
    ) -> str:
        if not project or not token_symbol or not coingecko_id:
            raise Exception("project, token_symbol, and coingecko_id are required")
        if vesting_type not in ("cliff", "linear"):
            raise Exception("vesting_type must be 'cliff' or 'linear'")

        unlock_id = _unlock_id(project, token_symbol, unlock_date)

        event = {
            "unlock_id": unlock_id,
            "project": project,
            "token_symbol": token_symbol.upper(),
            "coingecko_id": coingecko_id,
            "unlock_date": unlock_date,
            "amount_tokens": amount_tokens,
            "pct_of_circulating_supply": pct_of_circulating_supply,
            "vesting_type": vesting_type,
            "recipient_type": recipient_type,
            "submitted_by": str(gl.message.sender_address),
        }
        self.unlock_events[unlock_id] = json.dumps(event, sort_keys=True)
        return unlock_id

    # -- Analysis --------------------------------------------------------------

    @gl.public.write
    def analyze_unlock(self, unlock_id: str) -> typing.Any:
        if unlock_id not in self.unlock_events:
            raise Exception("unknown unlock_id -- call add_unlock_event first")

        # Idempotent: don't burn validator/LLM calls twice on the same event.
        if unlock_id in self.analyses:
            cached = json.loads(self.analyses[unlock_id])
            cached["cached"] = True
            return cached

        event = json.loads(self.unlock_events[unlock_id])

        def leader_and_validator() -> str:
            market_summary = _fetch_market_data(event["coingecko_id"])

            prompt = (
                f"{SYSTEM_PROMPT}\n\n"
                f"=== UNLOCK EVENT DATA ===\n{json.dumps(event, indent=2)}\n\n"
                f"=== CURRENT MARKET DATA ===\n{json.dumps(market_summary, indent=2)}\n"
                f"=== End ==="
            )
            raw = gl.nondet.exec_prompt(prompt)
            cleaned = raw.replace("```json", "").replace("```", "").strip()
            start = cleaned.find("{")
            end = cleaned.rfind("}")
            if start == -1 or end == -1 or end <= start:
                raise Exception(f"LLM did not return JSON: {raw[:200]}")
            parsed = json.loads(cleaned[start : end + 1])

            for field in (
                "bearish_pct", "neutral_pct", "bullish_pct",
                "verdict", "confidence", "key_factors", "reasoning",
            ):
                if field not in parsed:
                    raise Exception(f"missing field in LLM response: {field}")

            # Guard against the LLM emitting floats (e.g. 33.3) instead of
            # clean ints -- round first, THEN cast, so we don't silently
            # truncate and break the "sums to 100" invariant.
            b = int(round(float(parsed["bearish_pct"])))
            n = int(round(float(parsed["neutral_pct"])))
            u = int(round(float(parsed["bullish_pct"])))
            if b + n + u != 100:
                raise Exception(f"percentages don't sum to 100: {b}+{n}+{u}")

            parsed["bearish_pct"], parsed["neutral_pct"], parsed["bullish_pct"] = b, n, u
            parsed["verdict"] = str(parsed["verdict"]).lower()
            parsed["confidence"] = str(parsed["confidence"]).lower()
            # `market_summary` is already all-string values at this point
            # (see `_fetch_market_data` / `_stringify_number`), so it's
            # safe to nest directly -- no floats leak into the eventual
            # return value or on-chain storage.
            parsed["market_snapshot"] = market_summary

            # Canonical ordering so validator string-comparison is stable.
            return json.dumps(parsed, sort_keys=True)

        verdict_json = gl.eq_principle.prompt_comparative(
            leader_and_validator,
            principle=EQUIVALENCE_PRINCIPLE,
        )

        verdict = json.loads(verdict_json)
        verdict["unlock_id"] = unlock_id
        verdict["project"] = event["project"]
        verdict["token_symbol"] = event["token_symbol"]
        verdict["cached"] = False

        stored = json.dumps(verdict, sort_keys=True)
        self.analyses[unlock_id] = stored
        self.history.append(unlock_id)

        return verdict


def _fetch_market_data(coingecko_id: str) -> dict:
    """
    Must only ever be called from inside a function passed to
    gl.eq_principle.* -- non-deterministic web access is mandatory to
    contain there, same as gl.get_webpage() in GenLayer's own examples.

    NOTE: if your installed SDK version doesn't expose
    `gl.nondet.web.get`, swap this block for the older
    `gl.get_webpage(url, mode='html')` style call and parse accordingly.

    IMPORTANT: every value returned here is a `str`, never a raw
    `float`/`int` from the CoinGecko response -- GenVM's calldata
    encoder can't serialize Python floats, and this dict eventually
    ends up nested inside `analyze_unlock()`'s return value and inside
    on-chain storage. See `_stringify_number()`.
    """
    url = (
        "https://api.coingecko.com/api/v3/coins/markets"
        f"?vs_currency=usd&ids={coingecko_id}"
    )
    headers = {}
    if COINGECKO_API_KEY:
        headers["x-cg-demo-api-key"] = COINGECKO_API_KEY

    resp = gl.nondet.web.get(url, headers=headers)
    market_list = json.loads(resp.body)
    if not market_list:
        raise Exception(f"CoinGecko returned no data for id: {coingecko_id}")
    market = market_list[0]

    return {
        "price_usd": _stringify_number(market.get("current_price")),
        "volume_24h_usd": _stringify_number(market.get("total_volume")),
        "market_cap_usd": _stringify_number(market.get("market_cap")),
        "circulating_supply": _stringify_number(market.get("circulating_supply")),
        "price_change_24h_pct": _stringify_number(market.get("price_change_percentage_24h")),
    }