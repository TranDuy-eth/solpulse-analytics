# SolPulse: Judge Guide

Track 2: Analytics, Data & Media. Everything below can be checked from a browser or `curl`, with no wallet and no API key.

**Live app:** https://solpulse-analytics.vercel.app

## What it is

Turns CoinGecko market and onchain data plus Solana RPC telemetry into publishable narratives: a sector rotation radar, a launchpad liquidity survival study, and embeddable live chart widgets for writers.

## Check it in a few minutes

1. Open `/?tab=narratives` to see sectors ranked by 24h market-cap movement and capital velocity (24h volume over market cap). Use **Export CSV** or **Copy Markdown Table** to capture the sector metrics in one click.
2. Open `/?tab=survival` to see $25K and $100K liquidity retention across venues. The same export buttons capture overall, venue, and pool-age cohort metrics.
3. Use **Copy Shareable View Link** to open the same tab in a new window. In Embed Studio, select a token and verify the copied link includes `/?tab=embed&mint=<mint>`. Visit `/embed/<mint>` to see its standalone iframe widget.
4. Open `/?tab=digest` for the daily market brief and `/llms.txt` for plain-text discovery of the tools, APIs, and CoinGecko attribution. The `dataTier` field in `/api/narratives` shows which CoinGecko tier served the data.

```bash
curl -s https://solpulse-analytics.vercel.app/api/narratives
curl -s https://solpulse-analytics.vercel.app/api/survival
curl -s https://solpulse-analytics.vercel.app/actions.json
```

## Data sources

- **CoinGecko:** CoinGecko market and category endpoints for sector data, and CoinGecko Onchain pool endpoints for launchpad cohorts and chart data.
- **Solana:** Solana mainnet RPC for TPS and epoch telemetry, a Memo-program proof-of-publish for the daily digest hash, and a Solana Actions v2 Blink at `/api/actions/digest`.

## What is live and what is only built

| Part | Status |
|---|---|
| Narrative radar, survival study and embeds on live CoinGecko data | **Live** |
| Solana TPS and epoch telemetry | **Live** |
| Blink endpoint (`/actions.json`, `/api/actions/digest`) | **Live** |
| Memo-program proof-of-publish | **Built**: needs a connected wallet to sign, so it is not exercised without one |
| Automated tests | **Live in CI**. `npm test` runs 35+ offline unit tests covering analytics, exports, and digest generation. CI also runs the type check and production build. |

## Where to look in the code

- [`app/api/`](app/api/): API routes (narratives, survival, digest, embed-token, publish-proof, telemetry, search)
- [`app/api/actions/digest/route.ts`](app/api/actions/digest/route.ts): Blink endpoint
- [`app/llms.txt/route.ts`](app/llms.txt/route.ts) serves the agent discovery document.

## Build locally

```bash
npm ci
npx tsc --noEmit
npm test
npm run build
```

GitHub Actions runs the same steps on every push. License: MIT.

## Attribution, scope and builder record

- **CoinGecko attribution:** every page, including embeds, links to [Powered by CoinGecko API](https://www.coingecko.com/en/api). Verify the data tier: `curl -s https://solpulse-analytics.vercel.app/api/narratives | grep -o '"dataTier":"[^"]*"'`
- **Live vs. user-signed:** narrative rotation, launchpad survival study, embed widgets and the daily digest are computed server-side from live CoinGecko data and Solana RPC telemetry. The digest hash attestation (Blink) only lands on-chain when a connected wallet signs it.
- **Third parties:** CoinGecko, Solana RPC, the Solana Actions/Blinks spec and Phantom-style wallets are public APIs and open standards that we call. No partnership or endorsement is implied, and nothing here is published as an npm package.
- **Builder track record (@TranDuy-eth):** [stockguard-base](https://github.com/TranDuy-eth/stockguard-base) (Base mainnet vault, verified source), [treasuryguard-celo](https://github.com/TranDuy-eth/treasuryguard-celo), [veripulse-ai](https://github.com/TranDuy-eth/veripulse-ai), [tailguard-solana](https://github.com/TranDuy-eth/tailguard-solana), [solpulse-analytics](https://github.com/TranDuy-eth/solpulse-analytics), [solquant-markets](https://github.com/TranDuy-eth/solquant-markets), [geckopilot-agent](https://github.com/TranDuy-eth/geckopilot-agent), [seekertap-solana](https://github.com/TranDuy-eth/seekertap-solana) (native Android app, CI emulator demo).
