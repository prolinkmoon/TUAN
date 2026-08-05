# TUAN — Token Unlock Analysis Network

> Before every unlock, ask TUAN.

TUAN is a token-unlock intelligence application built on GenLayer. A user records immutable unlock facts on-chain, the TUAN backend obtains and signs a short-lived CoinGecko market snapshot, and five GenLayer validators independently evaluate the likely 3–14 day market impact.

The application produces bearish, neutral, and bullish probabilities together with a verdict, confidence level, key factors, reasoning, and the exact event and market evidence used by consensus.

## Current deployment

| Setting         | Value                                                                 |
| --------------- | --------------------------------------------------------------------- |
| Network         | GenLayer Studionet                                                    |
| Chain ID        | `61999`                                                               |
| Contract        | `0x34c47619Ff276D8a6648B6885331B5e9c46aB8Cd`                          |
| RPC             | `https://studio.genlayer.com/api`                                     |
| Explorer        | [explorer-studio.genlayer.com](https://explorer-studio.genlayer.com/) |
| Contract source | `final_contract.py`                                                   |

Studionet Studio and Studionet Explorer are different services. `studio.genlayer.com` is the hosted development environment and RPC host; `explorer-studio.genlayer.com` is the block explorer.

## User workflow

1. Connect a wallet to GenLayer Studionet.
2. Open `/analyze`.
3. Enter the project name and token symbol.
4. Click **Get** beside **CoinGecko ID**. The server resolves the CoinGecko asset ID from the name and ticker. You can still enter the ID manually.
5. Enter the unlock date and amount of tokens.
6. Click **Get** beside **% of Circulating Supply**. The server fetches the current circulating supply and calculates:

   ```text
   unlock amount / circulating supply × 100
   ```

7. Choose the vesting and recipient types.
8. Submit the event. MetaMask signs `add_unlock_event(...)` and the immutable event is stored on-chain.
9. Run the AI consensus analysis. The server prepares a signed market snapshot and MetaMask signs `analyze_unlock(...)`.
10. After consensus completes, the application opens the report page.

CoinGecko IDs are not always the ticker. For example, the ticker `SEI` resolves to `sei-network`, not `sei`.

If analysis reports that the unlock event is not finalized yet, wait for the first transaction to finalize and retry. Events cannot be edited or deleted. Correcting any event field creates a different unlock ID and requires a new submission.

## End-to-end data flow

```text
Browser form
    |
    | optional GET /api/coingecko
    | resolves CoinGecko ID and circulating supply
    v
MetaMask -> add_unlock_event(...)
    |
    | immutable canonical event + full SHA-256 unlock ID
    v
Browser -> POST /api/contract/write
    |
    | read finalized event from contract
    | fetch CoinGecko market data
    | bind snapshot to chain + contract + unlock ID
    | add observed/expires timestamps and snapshot digest
    | sign canonical JSON with the server RSA private key
    v
MetaMask -> analyze_unlock(unlock_id, snapshot_json, signature)
    |
    | contract verifies canonical JSON, expiry, digest,
    | RSA signature, asset identity, and replay protection
    v
5-validator GenLayer consensus
    |
    | independent LLM analysis + validator checks
    v
Immutable analysis stored on-chain
    |
    v
API read routes -> Terminal / Reports / Report detail
```

The CoinGecko API key and RSA private key never enter the browser bundle. Only the canonical snapshot and its signature are sent to the wallet as contract arguments.

## Smart contract

`final_contract.py` defines `TokenUnlockAnalyzer`.

### Constructor

```python
TokenUnlockAnalyzer(oracle_rsa_modulus_hex: str)
```

The constructor requires the hexadecimal RSA public modulus corresponding to `SIGNER_PRIVATE_KEY`. It must be at least 2048 bits, use exponent `65537`, and be odd.

### Public methods

| Method                                                                                                                                       | Type  | Purpose                                                                                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `add_unlock_event(project, token_symbol, coingecko_id, unlock_date, amount_tokens, pct_of_circulating_supply, vesting_type, recipient_type)` | Write | Validates and stores immutable canonical event facts; returns a 64-character SHA-256 unlock ID.                                      |
| `analyze_unlock(unlock_id, market_snapshot_json, oracle_signature_hex)`                                                                      | Write | Verifies the signed snapshot, runs consensus, and stores the analysis. Returns a cached result when the unlock was already analyzed. |
| `get_unlock_event(unlock_id)`                                                                                                                | View  | Returns the JSON-encoded event or an empty string.                                                                                   |
| `get_analysis(unlock_id)`                                                                                                                    | View  | Returns the JSON-encoded analysis or an empty string.                                                                                |
| `get_recent()`                                                                                                                               | View  | Returns up to 50 recently analyzed unlock IDs, newest first.                                                                         |

### Important invariants

- Unlock events are immutable and exact duplicates are rejected.
- The unlock ID covers every canonical event fact, not only project, symbol, and date.
- A market snapshot is bound to one chain, contract, unlock ID, and CoinGecko asset.
- Snapshots expire after at most 15 minutes; the application currently issues them for 10 minutes.
- A snapshot ID can only be used once.
- The contract verifies an RSA PKCS#1 v1.5 SHA-256 signature before starting analysis.
- Stored reports include event and market snapshot digests for auditability.
- `get_recent()` contains analyzed events only; merely submitting an event does not add it to the feed.

## Application architecture

### Writes

Writes happen in the browser through `genlayer-js` and the connected EIP-1193 wallet:

- `lib/genlayer/client.ts` builds contract calls.
- `lib/genlayer/hooks.ts` manages wallet, transaction, polling, loading, and error state.
- MetaMask signs both event submission and analysis transactions.

Before the analysis write, the browser calls the server-only snapshot preparation endpoint. The wallet never receives either server secret.

### Reads

Reads are proxied through Next.js route handlers. They encode `gen_call` calldata with `lib/genlayer/calldata.ts`, call the Studionet RPC, and decode the result.

### API routes

| Route                                | Method | Purpose                                                                                                                            |
| ------------------------------------ | ------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `/api/coingecko?name=...&symbol=...` | GET    | Resolves the best CoinGecko asset and returns circulating supply.                                                                  |
| `/api/coingecko?id=...`              | GET    | Validates an explicit CoinGecko ID and returns circulating supply.                                                                 |
| `/api/contract/write`                | POST   | Reads the event, builds a canonical market snapshot, and signs it for `analyze_unlock`. It does not submit the wallet transaction. |
| `/api/contract/read`                 | GET    | Proxies `get_unlock_event`, `get_analysis`, and `get_recent`.                                                                      |
| `/api/contract/events`               | GET    | Loads recent IDs and batches their event and analysis reads.                                                                       |
| `/api/health`                        | GET    | Checks RPC connectivity and the configured contract read path.                                                                     |

## Project structure

```text
final_contract.py                  GenLayer intelligent contract
app/
  analyze/page.tsx                 Event submission and analysis workflow
  terminal/page.tsx                Recent analyzed unlock feed
  reports/page.tsx                 Analysis report list
  token/[unlockId]/page.tsx        Individual report
  api/
    coingecko/route.ts             Coin lookup and circulating supply
    contract/write/route.ts        Signed market snapshot preparation
    contract/read/route.ts         Contract read proxy
    contract/events/route.ts       Batched recent-event reads
    health/route.ts                RPC and contract diagnostics
lib/
  contracts/
    abi.ts                         Current final_contract.py ABI
    config.ts                      Contract and network configuration
  genlayer/
    client.ts                      Browser read/write helpers
    hooks.ts                       React contract hooks and state
    calldata.ts                    gen_call encoder/decoder
    chain-config.ts                genlayer-js Studionet configuration
    wagmi-config.ts                Wallet configuration
  types.ts                         Contract and application types
components/
  genlayer/                        Consensus and transaction status UI
  wallet/                          Wallet connection UI
  charts/                          Report charts
  analysis/                        Risk and classification components
```

## Local development

### Requirements

- Node.js `20.9.0` or newer
- npm
- MetaMask or another supported injected wallet
- A CoinGecko Demo API key
- An RSA-2048 signing key whose public modulus matches the deployed contract

### Install and run

```bash
git clone https://github.com/prolinkmoon/TUAN.git .
npm ci
cp .env.example .env
npm run dev
```

On Windows PowerShell, copy the environment file with:

```powershell
Copy-Item .env.example .env
```

Open `http://localhost:3000`.

### Environment variables

```env
# Required. Deployed TokenUnlockAnalyzer on Studionet.
GENLAYER_CONTRACT_ADDRESS=0x34c47619Ff276D8a6648B6885331B5e9c46aB8Cd

# Required. Server-only CoinGecko Demo key.
COINGECKO_API_KEY=your-demo-api-key

# Required. Server-only base64 PKCS#8 RSA private key.
SIGNER_PRIVATE_KEY=your-base64-pkcs8-private-key

# Studionet RPC used by the browser and Next.js server.
NEXT_PUBLIC_GENLAYER_RPC=https://studio.genlayer.com/api

# Canonical application URL used by metadata.
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

`SIGNER_PRIVATE_KEY` accepts either a base64-encoded PKCS#8 PEM or a PEM string whose newlines are written as `\n`. Never prefix it with `NEXT_PUBLIC_` and never commit `.env`.

The contract address is exposed to the browser at build time by `next.config.ts`; it is not a secret. When changing the address in Vercel, redeploy the application so the browser bundle receives the new value.

### Studionet wallet settings

| Field        | Value                                   |
| ------------ | --------------------------------------- |
| Network name | GenLayer Studionet                      |
| RPC URL      | `https://studio.genlayer.com/api`       |
| Chain ID     | `61999`                                 |
| Currency     | `GEN`                                   |
| Explorer     | `https://explorer-studio.genlayer.com/` |

Studionet is gasless. A zero GEN balance does not prevent contract interactions.

## RSA key and contract deployment

The backend signer and contract constructor must use the same RSA key pair. Rotating only the Vercel private key breaks every analysis signature. Rotating the signer requires a new contract deployment because the contract has no oracle-key mutation method.

Generate an RSA-2048 PKCS#8 key pair using a trusted key-management process. Store the private key as base64 in `SIGNER_PRIVATE_KEY`, and derive the public modulus as a lowercase hexadecimal string with no `0x` prefix.

Deploy with the GenLayer CLI:

```bash
genlayer network set studionet
genlayer deploy --contract final_contract.py --args YOUR_RSA_MODULUS_HEX
```

Then wait for finality and inspect execution success:

```bash
genlayer receipt YOUR_DEPLOYMENT_TX_HASH --status FINALIZED
genlayer receipt YOUR_DEPLOYMENT_TX_HASH --stdout --stderr
```

`FINALIZED` describes transaction lifecycle state; also confirm the receipt execution result is `SUCCESS`.

After deployment:

1. Set `GENLAYER_CONTRACT_ADDRESS` to the new address locally and in Vercel.
2. Set the matching `SIGNER_PRIVATE_KEY` and `COINGECKO_API_KEY` in Vercel as server-only variables.
3. Redeploy the Next.js application.
4. Call `/api/health` and confirm `status: "ok"`.
5. Submit a small labeled event and verify both wallet transactions and the final report.

## Verification commands

```bash
npm run typecheck
npm run lint
npm run build
```

Useful application checks:

- `/api/health` reports the intended contract address and chain ID.
- Coin lookup resolves known mismatched ticker IDs, such as `SEI` to `sei-network`.
- No server secret appears in client JavaScript or a `NEXT_PUBLIC_*` variable.
- Transaction links open `https://explorer-studio.genlayer.com/tx/{hash}`.
- Consensus UI and copy use the initial five-validator set.

## Technology

| Layer                | Technology                                                     |
| -------------------- | -------------------------------------------------------------- |
| Application          | Next.js 16, React 19, TypeScript 6                             |
| Styling              | Tailwind CSS, Framer Motion, Radix UI                          |
| Wallet               | wagmi, viem, MetaMask/EIP-1193                                 |
| GenLayer SDK         | `genlayer-js`                                                  |
| Intelligent contract | Python on GenVM                                                |
| Market data          | CoinGecko Demo API through server-side routes                  |
| Consensus            | GenLayer Optimistic Democracy and validator equivalence checks |

## Operational notes

- Studionet is a shared, rate-limited development environment.
- CoinGecko Demo API requests are rate limited and may return `429`.
- An incorrect CoinGecko ID cannot be repaired inside an already submitted immutable event; submit a corrected event.
- The signing key is production-sensitive. Prefer a managed secret store and restrict access to the Vercel project.
- Do not run `npm audit fix --force` blindly; wallet and SDK dependency upgrades require regression testing.

## License

MIT · Built by [Prolinkmoon](https://x.com/ProlinkMoon)
