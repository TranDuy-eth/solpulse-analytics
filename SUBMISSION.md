# Superteam Earn Submission Kit — SolPulse (Track 2: Analytics, Data & Media)

Copy and paste directly into the **Long Tail: Build on Solana with CoinGecko Data** submission form for the **Analytics, Data & Media** track.

---

### 1. Project name and one-line pitch `*`
```text
SolPulse — A Solana market intelligence and media studio that turns CoinGecko category flows, launchpad pool cohorts, and Solana RPC telemetry into narrative rotation theses, liquidity survival benchmarks, and live embeddable charts for writers.
```

### 2. What role does Coingecko API play in your project? `*`
```text
CoinGecko powers both the macro narrative intelligence and granular Solana pool analytics in SolPulse. We combine /coins/categories, /coins/markets (solana-ecosystem with 7d sparklines), and /global to compute sector momentum and capital velocity (24h Volume / Market Cap), alongside CoinGecko Onchain endpoints (/networks/solana/new_pools, /trending_pools, /pools, /tokens/{mint}?include=top_pools, /info, /pools/{pool}/ohlcv/hour, and /search/pools) to analyze multi-launchpad liquidity survival cohorts and render self-updating newsletter iframe widgets. Supports Pro/Analyst, Demo, and public endpoints with server-side key isolation and TTL caching.
```

### 3. How does your project use Solana? `*`
```text
SolPulse integrates Solana in three ways: (1) Live Solana Mainnet RPC telemetry (getEpochInfo and getRecentPerformanceSamples) displaying real-time TPS, Epoch, and slot progress alongside market flows; (2) On-Chain Proof-of-Publish allowing writers to connect Phantom or Solflare (Wallet Standard) and sign a Solana Memo Program transaction anchoring the SHA-256 hash of their daily SolPulse digest; and (3) A native Solana Actions v2.1.3 / Blink endpoint (/actions.json and /api/actions/digest) enabling readers on X or Dialect to bookmark the daily brief on-chain or tip the analyst in SOL.
```

### 4. Team members' X handles `*`
Fill in your X handle (e.g., `@your_x_handle`).

### 5. Any feedback on building with Coingecko API?
```text
Combining /coins/categories with /coins/markets (sparkline=true) and Onchain /new_pools + /ohlcv made it seamless to connect macro narrative rotation to micro launchpad liquidity survival in one unified app. Having an optional category filter directly on /onchain/networks/solana/new_pools (e.g. grouping by DEX/launchpad slug) would make cross-launchpad cohort queries even faster.
```

### 6. Anything Else?
Replace `<VIDEO_URL>` after uploading `demo/solpulse-demo.mp4` to YouTube or Loom:
```text
GitHub Repository: https://github.com/TranDuy-eth/solpulse-analytics
Live App (Vercel): https://solpulse-analytics.vercel.app
Demo Video (2m12s): <VIDEO_URL>
Live Embed Widget Example: https://solpulse-analytics.vercel.app/embed/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN?theme=light
Solana Blink Endpoint: https://solpulse-analytics.vercel.app/api/actions/digest
```
