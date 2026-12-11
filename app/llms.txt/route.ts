const discovery = `# SolPulse Analytics

> Solana market intelligence and publishing tools for journalists and analysts. Powered by CoinGecko market and onchain data, with Solana Mainnet RPC telemetry.

## Research and publishing tools

- [Narrative Rotation Radar](/?tab=narratives): Sector-level 24-hour market-cap change, capital velocity (24-hour volume divided by market cap), and 7-day Solana ecosystem movers. Download CSV or copy a Markdown table. [Narratives API](/api/narratives).
- [Launchpad Survival Study](/?tab=survival): Measures the share of sampled Solana pools with at least $25K or $100K in reserve liquidity. Includes launchpad and pool-age cohorts with CSV and Markdown exports. [Survival API](/api/survival).
- [Embed Studio](/?tab=embed): Create a live token chart for an iframe. Use \`/embed/[mint]\` with a Solana token mint for the standalone widget, or \`/?tab=embed&mint=<mint>\` to share a selected token in the studio.
- [Daily Digest](/?tab=digest): Five ready-to-post updates, a Markdown market brief, and a SHA-256 digest hash at [\`/api/digest\`](/api/digest). Solana Actions and Blink metadata are available at [\`/api/actions/digest\`](/api/actions/digest).

## Data attribution

- [Powered by CoinGecko API](https://www.coingecko.com/en/api)
`;

export function GET() {
  return new Response(discovery, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
}
