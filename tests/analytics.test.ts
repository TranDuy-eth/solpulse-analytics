import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLaunchpadSurvival,
  computeNarrativeRotation,
  formatCompactUsd,
  generateDailyDigest,
  normalizeLaunchpad,
} from '../lib/analytics';
import type { CoinGeckoCategory, CoinGeckoGlobalData, CoinGeckoMarketCoin, OnchainPoolItem } from '../lib/coingecko';
import type { SolanaTelemetry } from '../lib/solana';

const categories: CoinGeckoCategory[] = [
  { id: 'ai', name: 'Artificial Intelligence (AI)', market_cap: 100e9, market_cap_change_24h: 4.5, volume_24h: 10e9, top_3_coins: ['a', 'b', 'c'] },
  { id: 'rwa', name: 'Real World Assets (RWA)', market_cap: 50e9, market_cap_change_24h: -2.25, volume_24h: 1e9, top_3_coins: [] },
  { id: 'meme', name: 'Meme', market_cap: 40e9, market_cap_change_24h: 1.0, volume_24h: 20e9, top_3_coins: [] },
];

function coin(id: string, symbol: string, change7d: number): CoinGeckoMarketCoin {
  return {
    id, symbol, name: symbol, image: '', current_price: 1, market_cap: 1e9, market_cap_rank: 1,
    total_volume: 1e8, price_change_percentage_24h: 1, price_change_percentage_7d_in_currency: change7d,
  };
}

const globalData: CoinGeckoGlobalData = {
  data: {
    total_market_cap: { usd: 3e12 }, total_volume: { usd: 1e11 },
    market_cap_percentage: { sol: 2.5 }, market_cap_change_percentage_24h_usd: 0.8,
  },
};

function pool(address: string, dex: string, liquidity: number, ageHours: number): OnchainPoolItem {
  return {
    id: `solana_${address}`,
    type: 'pool',
    attributes: {
      address, name: `${address} / SOL`,
      pool_created_at: new Date(Date.now() - ageHours * 3600_000).toISOString(),
      base_token_price_usd: '0.01', fdv_usd: null, market_cap_usd: null,
      reserve_in_usd: String(liquidity),
      volume_usd: { h24: String(liquidity * 2) },
      price_change_percentage: { h24: '5' },
      transactions: { h24: { buys: 60, sells: 40, buyers: 30, sellers: 20, unique_traders: 50 } },
    },
    relationships: { base_token: { data: { id: `solana_mint${address}` } }, dex: { data: { id: dex } } },
  };
}

const telemetry: SolanaTelemetry = {
  tps: 3200, epoch: 800, epochProgressPct: 40, slot: 1, network: 'Solana Mainnet-Beta', updatedAt: '2026-01-01T00:00:00Z',
};

test('normalizeLaunchpad maps DEX ids to launchpad cohorts', () => {
  assert.equal(normalizeLaunchpad('pumpswap'), 'PumpSwap / Pump.fun');
  assert.equal(normalizeLaunchpad('raydium-clmm'), 'Raydium');
  assert.equal(normalizeLaunchpad('meteora-dlmm'), 'Meteora');
  assert.equal(normalizeLaunchpad('something-new'), 'Other Solana DEX');
});

test('formatCompactUsd formats T/B/M/K', () => {
  assert.equal(formatCompactUsd(2.5e12), '$2.50T');
  assert.equal(formatCompactUsd(3e9), '$3.00B');
  assert.equal(formatCompactUsd(4.2e6), '$4.20M');
  assert.equal(formatCompactUsd(7500), '$7.5K');
  assert.equal(formatCompactUsd(-1), '$0');
});

test('computeNarrativeRotation sorts by 24h change and computes velocity', () => {
  const r = computeNarrativeRotation(categories, [coin('usd-coin', 'usdc', 99), coin('bonk', 'bonk', 12)], globalData);
  assert.deepEqual(r.narratives.map((n) => n.id), ['ai', 'meme', 'rwa']);
  assert.equal(r.narratives[0].name, 'AI');
  assert.equal(r.narratives.find((n) => n.id === 'rwa')?.name, 'RWA');
  assert.equal(r.highlights.highestVelocityNarrative?.id, 'meme'); // 20/40 = 50%
  assert.equal(r.highlights.highestVelocityNarrative?.capitalVelocityPct, 50);
  assert.equal(r.highlights.weakestNarrative?.id, 'rwa');
  assert.equal(r.highlights.topSolana7dMover?.symbol, 'BONK'); // stablecoin excluded
  assert.equal(r.globalSnapshot.solDominancePct, 2.5);
});

test('computeLaunchpadSurvival computes $25K / $100K retention per cohort', () => {
  const pools = [
    pool('A', 'raydium', 200_000, 100),
    pool('B', 'raydium', 30_000, 50),
    pool('C', 'raydium', 5_000, 2),
    pool('D', 'pumpswap', 120_000, 800),
  ];
  const r = computeLaunchpadSurvival(pools, {});
  assert.equal(r.totalPoolsAnalyzed, 4);
  assert.equal(r.overallSurvived25kPct, 75);
  assert.equal(r.overallSurvived100kPct, 50);
  const ray = r.launchpads.find((l) => l.launchpad === 'Raydium');
  assert.equal(ray?.poolCount, 3);
  assert.equal(ray?.survived25kPct, 67);
  assert.equal(ray?.survived100kPct, 33);
  const mature = r.ageCohorts.find((c) => c.bucket.startsWith('30d+'));
  assert.equal(mature?.poolCount, 1);
  assert.equal(r.pools[0].address, 'A'); // highest 24h volume first
});

test('generateDailyDigest is deterministic for identical inputs', () => {
  const rotation = computeNarrativeRotation(categories, [coin('bonk', 'bonk', 12)], globalData);
  const survival = computeLaunchpadSurvival([pool('A', 'raydium', 200_000, 100)], {});
  const d1 = generateDailyDigest(rotation, survival, telemetry);
  const d2 = generateDailyDigest(rotation, survival, telemetry);
  assert.equal(d1.tweets.length, 5);
  assert.match(d1.contentHash, /^[0-9a-f]{64}$/);
  assert.equal(d1.contentHash, d2.contentHash);
  assert.ok(d1.markdown.includes('Powered by CoinGecko API'));
});


