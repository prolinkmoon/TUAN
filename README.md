# TUAN — Token Unlock Analysis Network

> *"Before every unlock, ask TUAN."*

TUAN is a decentralized AI tokenomics intelligence application built on [GenLayer](https://genlayer.com). Submit any upcoming token unlock event — 7 independent validators fetch live market data from CoinGecko, run LLM reasoning, and reach on-chain consensus on the likely price impact.

**Live app:** [studio.genlayer.com](https://studio.genlayer.com) · **X:** [@ProlinkMoon](https://x.com/ProlinkMoon)

---

## How It Works

```
User submits unlock event
        ↓
add_unlock_event() → stored on-chain → unlock_id returned
        ↓
analyze_unlock(unlock_id)
        ↓
7 GenLayer validators each independently:
  • Fetch live price/volume/market cap from CoinGecko
  • Run LLM reasoning over unlock + market data
  • Produce bearish / neutral / bullish probability distribution
        ↓
Comparative equivalence consensus
        ↓
AI verdict stored immutably on-chain
        ↓
get_analysis(unlock_id) → display result
```

---

## Smart Contract

**File:** `contract.py`  
**Class:** `TokenUnlockAnalyzer`  
**Network:** GenLayer Studionet (Chain ID: 61999)  
**Address:** `0x4c0379CD977ee2984F48514d405134EC48D74856`

### Public Functions

| Function | Type | Description |
|---|---|---|
| `add_unlock_event(project, token_symbol, coingecko_id, unlock_date, amount_tokens, pct_of_circulating_supply, vesting_type, recipient_type)` | write | Submits a new unlock event on-chain. Returns `unlock_id`. |
| `analyze_unlock(unlock_id)` | write | Triggers AI consensus analysis. Validators fetch live data and run LLM reasoning. |
| `get_unlock_event(unlock_id)` | read | Returns JSON-encoded unlock event data. |
| `get_analysis(unlock_id)` | read | Returns JSON-encoded consensus analysis result. |
| `get_recent()` | read | Returns list of up to 50 most recent analyzed unlock IDs. |

### Analysis Output

```json
{
  "unlock_id": "6d88b6d574de025c1da0b35a",
  "project": "Arbitrum",
  "token_symbol": "ARB",
  "bearish_pct": 72,
  "neutral_pct": 20,
  "bullish_pct": 8,
  "verdict": "bearish",
  "confidence": "high",
  "key_factors": ["...", "...", "..."],
  "reasoning": "3-4 sentence explanation grounded in the data",
  "market_snapshot": {
    "price_usd": "0.74",
    "volume_24h_usd": "182000000",
    "market_cap_usd": "2800000000",
    "circulating_supply": "8531250000",
    "price_change_24h_pct": "-2.3"
  }
}
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Smart contract | Python · GenLayer Intelligent Contract |
| AI consensus | GenLayer multi-validator equivalence principle |
| Market data | CoinGecko API (fetched live inside validators) |
| Frontend | Next.js 15 · React 19 · TypeScript |
| Styling | Tailwind CSS · Framer Motion |
| Wallet | wagmi · viem · MetaMask |
| SDK | genlayer-js |

---

## Project Structure

```
├── contract.py                  # GenLayer intelligent contract
├── app/
│   ├── page.tsx                 # Landing page
│   ├── analyze/page.tsx         # Submit unlock + trigger analysis
│   ├── terminal/page.tsx        # Live unlock feed table
│   ├── reports/page.tsx         # Analysis reports list
│   ├── token/[unlockId]/        # Individual analysis report
│   └── api/
│       ├── contract/read/       # Server-side gen_call proxy (reads)
│       ├── contract/events/     # Batch fetch all recent events
│       └── health/              # RPC connectivity check
├── lib/
│   ├── genlayer/
│   │   ├── calldata.ts          # Binary encoder/decoder (ports genlayer-js)
│   │   ├── client.ts            # Read/write helpers
│   │   ├── hooks.ts             # React hooks for contract interactions
│   │   ├── chain-config.ts      # Studionet chain definition
│   │   └── wagmi-config.ts      # Wagmi setup
│   ├── contracts/
│   │   ├── abi.ts               # Contract ABI
│   │   └── config.ts            # Addresses, chain ID, constants
│   └── types.ts                 # TypeScript types matching contract output
└── components/
    ├── genlayer/                # ConsensusTracker, TxStatus, ValidatorFlow
    ├── charts/                  # ProbabilityChart, SupplyImpactChart
    ├── analysis/                # RiskBadge, verdict/confidence badges
    ├── wallet/                  # WalletButton
    └── layout/                  # Navigation, Footer, Providers
```

---

## Local Development

**Prerequisites:** Node.js 18+, MetaMask with GenLayer Studionet configured.

```bash
# Install dependencies
npm install

# Copy env file
cp .env.example .env.local

# Start dev server
npm run dev
```

### Environment Variables

```env
# Contract address on GenLayer Studionet
NEXT_PUBLIC_CONTRACT_ADDRESS=0x4c0379CD977ee2984F48514d405134EC48D74856

# GenLayer Studionet RPC
NEXT_PUBLIC_GENLAYER_RPC=https://studio.genlayer.com/api

# App URL (for OG metadata)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### MetaMask Network Setup

Add GenLayer Studionet manually if prompted:

| Field | Value |
|---|---|
| Network Name | GenLayer Studionet |
| RPC URL | `https://studio.genlayer.com/api` |
| Chain ID | `61999` |
| Currency | `GEN` |
| Explorer | `https://explorer-studio.genlayer.com` |

Get test GEN from the built-in faucet (💧 button) in [GenLayer Studio](https://studio.genlayer.com).

---

## Deploying the Contract

1. Go to [studio.genlayer.com](https://studio.genlayer.com)
2. Upload `contract.py`
3. Deploy — copy the contract address
4. Update `NEXT_PUBLIC_CONTRACT_ADDRESS` in `.env.local`

---

## Architecture Notes

**Reads** are proxied through Next.js API routes (`/api/contract/read`, `/api/contract/events`). The server encodes the function call using a custom binary format that mirrors the genlayer-js SDK (see `lib/genlayer/calldata.ts`) and sends a `gen_call` JSON-RPC request directly to the Studio RPC.

**Writes** go browser-side: MetaMask signs the transaction via the genlayer-js SDK `writeContract()`, which encodes the calldata and routes it through the consensus contract.

**Why server-side reads?** The genlayer-js SDK is ESM-only and has bundling issues in Next.js API routes. The custom `calldata.ts` encoder/decoder ports the SDK's binary format without the import overhead.

---

## License

MIT · Built by [Prolinkmoon](https://x.com/ProlinkMoon)
