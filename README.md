# SolPulse — Solana Narrative Rotation, Launchpad Survival & Live Chart Embed Studio

[![CI](https://github.com/TranDuy-eth/solpulse-analytics/actions/workflows/ci.yml/badge.svg)](https://github.com/TranDuy-eth/solpulse-analytics/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**For judges:** [Judge guide (`JUDGES.md`)](JUDGES.md) · [Live app](https://solpulse-analytics.vercel.app)

> **Built for "Long Tail: A CoinGecko API Hackathon on Solana" (Track 2: Analytics, Data & Media)**

Raw market tables do not tell a story — writers, analysts, and newsletters need **insight**. **SolPulse** turns live **CoinGecko market & onchain data** and **Solana Mainnet RPC telemetry** into clear, publishable market narratives, launchpad liquidity survival benchmarks, and self-updating chart widgets.

---

## Core Modules

1. **Solana & Crypto Narrative Rotation Radar**
   - Tracks live 24h market-cap momentum and **Capital Velocity (24h Volume / Market Cap %)** across Web3 & Solana sectors (`RWA`, `DeFi`, `AI`, `AI Agents`, `DePIN`, `Solana Meme`, `Liquid Staking`, `Prediction Markets`, `Gaming`, `Stablecoins`).
   - Generates an automated **Editorial Market Thesis** explaining *what the numbers mean*, paired with **7-day Solana ecosystem sparklines** and live **Solana Mainnet TPS / Epoch telemetry**.

2. **Launchpad & DEX Liquidity Survival Study**
   - Samples live cohorts of newly launched and trending Solana pools across **PumpSwap / Pump.fun**, **Raydium**, **Meteora**, and **Orca**.
   - Quantifies **$25K+ and $100K+ liquidity retention rates**, median pool liquidity, and **Age Cohort Decay (`<24h` vs `1–7d` vs `7–30d` vs `30d+`)**.

3. **Live Chart Embed Studio for Writers (`/embed/[mint]`)**
   - Drop-in, zero-chrome, self-updating `<iframe>` widgets (`CSP: frame-ancestors *`) for Substack, Mirror, Ghost, and Notion.
   - Supports **Dark Editorial** and **Light Paper** themes, custom metric toggles (Liquidity, Volume, Holders), and live CoinGecko hourly OHLCV charts.

4. **Daily Media Digest, On-Chain Proof-of-Publish & Solana Blink (`/actions.json` & `/api/actions/digest`)**
   - Compiles live market intelligence into a ready-to-post **5-Tweet X Thread** and **Markdown Newsletter Brief** with a deterministic **SHA-256 content hash**.
   - Connects Phantom/Solflare to timestamp the digest hash on-chain via the **Solana Memo Program**, and exposes a **Solana Actions v2.1.3 Blink** so readers can bookmark the digest or tip the analyst straight from X or Dialect.

---

## Research exports and shareable views

- **Narrative Rotation Radar** exports the sector metrics as a CSV download or a Markdown table ready to paste into a brief.
- **Launchpad Survival Study** exports overall, venue, and pool-age cohort metrics in the same two formats. Each export takes one click.
- **Copy Shareable View Link** copies a URL for the current tab (`/?tab=narratives`, `/?tab=survival`, `/?tab=embed`, or `/?tab=digest`). Embed Studio links also carry the selected token as `/?tab=embed&mint=<mint>`.
- `/llms.txt` lists the research views, API endpoints, and data attribution for automated discovery.

---

## CoinGecko API Endpoints Used

Supports **CoinGecko Pro / Analyst API** (`pro-api.coingecko.com/api/v3` with `x-cg-pro-api-key`), **CoinGecko Demo API** (`x-cg-demo-api-key`), and clean public fallback (`api.coingecko.com/api/v3` + `api.geckoterminal.com/api/v2`):

- `GET /coins/categories?order=market_cap_change_24h_desc`
- `GET /coins/markets?vs_currency=usd&category=solana-ecosystem&sparkline=true&price_change_percentage=24h,7d`
- `GET /global`
- `GET /onchain/networks/solana/new_pools?include=base_token&page=1,2`
- `GET /onchain/networks/solana/trending_pools?include=base_token&page=1`
- `GET /onchain/networks/solana/pools?include=base_token&page=1`
- `GET /onchain/networks/solana/tokens/{mint}?include=top_pools`, `/info`, and `/pools/{pool}/ohlcv/hour`
- `GET /onchain/search/pools?query={q}&network=solana`

---

## Local Setup & Run Instructions

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). To build for production:

```bash
npm run build
npm run start
```

> All CoinGecko API keys are strictly server-side (`process.env.COINGECKO_API_KEY`). Leave blank to run immediately on the public CoinGecko + Onchain fallback.

---

Run `npm ci && npm test` for 35+ offline unit tests covering analytics, research exports, and digest generation. See the verification commands in the [judge guide](JUDGES.md).

[Powered by CoinGecko API](https://www.coingecko.com/en/api)
