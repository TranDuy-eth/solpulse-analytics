import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  computeLaunchpadSurvival,
  computeNarrativeRotation,
  formatCompactUsd,
  generateDailyDigest,
  launchpadSurvivalToCsv,
  launchpadSurvivalToMarkdown,
  narrativesToCsv,
  narrativesToMarkdown,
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

const dexAliases = [
  ['pump-fun', 'PumpSwap / Pump.fun'],
  ['RAYDIUM-CPMM', 'Raydium'],
  ['Meteora-Dynamic-AMM', 'Meteora'],
  ['orca-whirlpool', 'Orca'],
  ['Boop.fun', 'Boop.fun'],
  ['unrecognized-dex', 'Other Solana DEX'],
] as const;

for (const [dex, expected] of dexAliases) {
  test(`normalizeLaunchpad maps ${dex} to ${expected}`, () => {
    assert.equal(normalizeLaunchpad(dex), expected);
  });
}

test('computeNarrativeRotation handles an empty category and market sample', () => {
  const report = computeNarrativeRotation([], [], globalData);
  assert.deepEqual(report.narratives, []);
  assert.deepEqual(report.highlights, {
    topGainingNarrative: null,
    highestVelocityNarrative: null,
    weakestNarrative: null,
    topSolana7dMover: null,
    totalSolanaEcoVolume24h: 0,
  });
  assert.deepEqual(report.editorialThesis, []);
});

test('computeNarrativeRotation sets zero velocity at zero market cap', () => {
  const report = computeNarrativeRotation([{ ...categories[0], market_cap: 0 }], [], globalData);
  assert.equal(report.narratives[0].capitalVelocityPct, 0);
  assert.equal(report.narratives[0].volume24hUsd, 10e9);
});

test('computeNarrativeRotation defaults missing and null 7-day data to zero', () => {
  const missing = coin('solana', 'sol', 12);
  delete missing.price_change_percentage_7d_in_currency;
  const nullChange = { ...coin('bonk', 'bonk', 12), price_change_percentage_7d_in_currency: null };
  const report = computeNarrativeRotation([], [missing, nullChange], globalData);
  assert.deepEqual(report.leaders.map(({ change7dPct, sparkline7d }) => ({ change7dPct, sparkline7d })), [
    { change7dPct: 0, sparkline7d: [] }, { change7dPct: 0, sparkline7d: [] },
  ]);
});

const stablecoins = ['tether', 'usd-coin', 'usds', 'ethena-usde'].map((id) => coin(id, id, 100));

test('computeNarrativeRotation filters multiple stablecoins from 7-day mover selection', () => {
  const report = computeNarrativeRotation([], [...stablecoins, coin('bonk', 'bonk', -2)], globalData);
  assert.equal(report.highlights.topSolana7dMover?.id, 'bonk');
  assert.equal(report.leaders.length, 5);
  assert.equal(report.highlights.totalSolanaEcoVolume24h, 5e8);
});

test('computeNarrativeRotation has no 7-day standout in a stablecoin-only sample', () => {
  const report = computeNarrativeRotation([], stablecoins, globalData);
  assert.equal(report.highlights.topSolana7dMover, null);
  assert.deepEqual(report.editorialThesis, []);
});

test('computeNarrativeRotation writes all three editorial theses with the computed values', () => {
  const report = computeNarrativeRotation(categories, [coin('bonk', 'bonk', 12)], globalData);
  assert.deepEqual(report.editorialThesis, [
    'Capital rotation spread is 6.8% today: AI leads at +4.5% (MCap $100.00B), while RWA lags at -2.25%.',
    'Speculative turnover is hottest in Meme, posting 50% daily volume-to-market-cap velocity ($20.00B traded in 24h).',
    'Inside the Solana ecosystem ($100.00M 24h top-30 volume), bonk ($BONK) is the 7-day momentum standout at +12%.',
  ]);
});

test('computeLaunchpadSurvival returns zero metrics for an empty pool sample', () => {
  const report = computeLaunchpadSurvival([], {});
  assert.equal(report.totalPoolsAnalyzed, 0);
  assert.equal(report.overallMedianLiquidityUsd, 0);
  assert.equal(report.overallSurvived25kPct, 0);
  assert.equal(report.overallSurvived100kPct, 0);
  assert.deepEqual(report.launchpads, []);
  assert.deepEqual(report.pools, []);
  assert.equal(report.ageCohorts.length, 4);
  assert.ok(report.ageCohorts.every((cohort) => cohort.poolCount === 0 && cohort.medianLiquidityUsd === 0));
});

const ageBoundaries = [
  [23.999, '<24h Fresh'],
  [24, '1–7d Early'],
  [7 * 24, '7–30d Maturing'],
  [30 * 24, '30d+ Survivors'],
] as const;

for (const [hours, expected] of ageBoundaries) {
  test(`computeLaunchpadSurvival counts a ${hours}h pool in ${expected}`, (context) => {
    context.mock.method(Date, 'now', () => Date.UTC(2026, 0, 15));
    const report = computeLaunchpadSurvival([pool('A', 'orca', 25_000, hours)], {});
    assert.deepEqual(report.ageCohorts.filter((cohort) => cohort.poolCount > 0), [{
      bucket: expected, poolCount: 1, survived25kPct: 100,
      medianLiquidityUsd: 25_000, totalVolume24hUsd: 50_000,
    }]);
  });
}

for (const [reserves, expected] of [
  [[200_000, 10_000, 25_000], 25_000],
  [[200_000, 40_000, 10_000, 20_000], 30_000],
] as const) {
  test(`computeLaunchpadSurvival finds the median of ${reserves.length} unsorted reserves`, () => {
    const report = computeLaunchpadSurvival(reserves.map((v, i) => pool(String(i), 'orca', v, 2)), {});
    assert.equal(report.overallMedianLiquidityUsd, expected);
    assert.equal(report.launchpads[0].medianLiquidityUsd, expected);
    assert.equal(report.ageCohorts[0].medianLiquidityUsd, expected);
  });
}

test('computeLaunchpadSurvival treats both liquidity thresholds as inclusive', () => {
  const reserves = [24_999, 25_000, 99_999, 100_000];
  const report = computeLaunchpadSurvival(reserves.map((v, i) => pool(String(i), 'orca', v, 2)), {});
  assert.equal(report.launchpads[0].survived25kCount, 3);
  assert.equal(report.launchpads[0].survived100kCount, 1);
});

test('computeLaunchpadSurvival uses 50% for zero transactions and averages the cohort buy ratio', () => {
  const zeroTx = pool('A', 'orca', 50_000, 2);
  zeroTx.attributes.transactions = { h24: { buys: 0, sells: 0, buyers: 0, sellers: 0, unique_traders: 0 } };
  const report = computeLaunchpadSurvival([zeroTx, pool('B', 'orca', 25_000, 2)], {});
  assert.equal(report.pools[0].buyRatio24hPct, 50);
  assert.equal(report.launchpads[0].avgBuyRatioPct, 55);
});

test('computeLaunchpadSurvival defaults missing transaction data to a 50% buy ratio', () => {
  const noTx = pool('A', 'orca', 50_000, 2);
  delete noTx.attributes.transactions;
  assert.equal(computeLaunchpadSurvival([noTx], {}).pools[0].buyRatio24hPct, 50);
});

test('computeLaunchpadSurvival divides total volume by total reserves and rounds the ratio', () => {
  const small = pool('A', 'orca', 10_000, 2);
  const large = pool('B', 'orca', 90_000, 2);
  small.attributes.volume_usd = { h24: '125450' };
  large.attributes.volume_usd = { h24: '0' };
  const report = computeLaunchpadSurvival([small, large], {});
  assert.equal(report.launchpads[0].volumeToLiquidityRatio, 1.25);
});

test('computeLaunchpadSurvival sets zero volume-to-liquidity ratio at zero reserves', () => {
  const noReserve = pool('A', 'orca', 0, 2);
  noReserve.attributes.volume_usd = { h24: '123000' };
  const report = computeLaunchpadSurvival([noReserve], {});
  assert.equal(report.launchpads[0].totalVolume24hUsd, 123_000);
  assert.equal(report.launchpads[0].volumeToLiquidityRatio, 0);
});

const rotationFixture = computeNarrativeRotation(categories, [coin('bonk', 'bonk', 12)], globalData);
const survivalFixture = computeLaunchpadSurvival([pool('A', 'orca', 100_000, 2)], {});

test('narrativesToCsv emits a header even with no rows', () => {
  assert.equal(narrativesToCsv([]), 'Narrative ID,Narrative,Market Cap (USD),24h Volume (USD),24h Market Cap Change (%),Capital Velocity (%)');
});

test('narrativesToCsv preserves ranking and numeric values in USD', () => {
  assert.deepEqual(narrativesToCsv(rotationFixture.narratives).split('\r\n').slice(1), [
    'ai,AI,100000000000,10000000000,4.5,10',
    'meme,Meme,40000000000,20000000000,1,50',
    'rwa,RWA,50000000000,1000000000,-2.25,2',
  ]);
});

test('narrativesToCsv quotes commas, double quotes, and embedded line breaks', () => {
  const row = { ...rotationFixture.narratives[0], name: 'AI, "Data"\r\nInfra' };
  assert.ok(narrativesToCsv([row]).includes('\r\nai,"AI, ""Data""\r\nInfra",100000000000'));
});

test('narrativesToCsv treats formula-like labels as text', () => {
  const row = { ...rotationFixture.narratives[0], name: '=1+1' };
  assert.ok(narrativesToCsv([row]).includes("\r\nai,'=1+1,"));
});

test('narrativesToMarkdown emits a header and delimiter with no rows', () => {
  const rows = narrativesToMarkdown([]).split('\n');
  assert.equal(rows.length, 2);
  assert.equal(rows[1], '| --- | --- | --- | --- | --- | --- |');
});

test('narrativesToMarkdown preserves quotes and commas and escapes pipes and line breaks', () => {
  const row = { ...rotationFixture.narratives[0], name: 'AI, "Data" | Infra\nStack' };
  const rows = narrativesToMarkdown([row]).split('\n');
  assert.equal(rows.length, 3);
  assert.equal(rows[2], '| ai | AI, "Data" \\| Infra Stack | 100000000000 | 10000000000 | 4.5 | 10 |');
});

test('launchpadSurvivalToCsv includes overall, launchpad, and age cohorts in one table', () => {
  const rows = launchpadSurvivalToCsv(survivalFixture).split('\r\n');
  assert.equal(rows.length, 7);
  assert.match(rows[0], /\$25K\+ Retention \(%\).*\$100K\+ Retention \(%\)/);
  assert.equal(rows[1], 'Overall,All pools,1,,100,,100,100000,,,');
  assert.equal(rows[2], 'Launchpad,Orca,1,1,100,1,100,100000,200000,60,2');
  assert.equal(rows[3], 'Pool age,<24h Fresh,1,,100,,,100000,200000,,');
  assert.ok(rows.every((row) => row.split(',').length === 11));
});

test('launchpadSurvivalToCsv escapes commas and quotes in cohort names', () => {
  const report = { ...survivalFixture, launchpads: [{ ...survivalFixture.launchpads[0], launchpad: 'Orca, "Whirlpools"' }] };
  assert.ok(launchpadSurvivalToCsv(report).includes('\r\nLaunchpad,"Orca, ""Whirlpools""",1,'));
});

test('launchpadSurvivalToMarkdown includes both thresholds and venue and age rows', () => {
  const markdown = launchpadSurvivalToMarkdown(survivalFixture);
  assert.match(markdown, /\$25K\+ Retention \(%\).*\$100K\+ Retention \(%\)/);
  assert.ok(markdown.includes('| Launchpad | Orca | 1 | 1 | 100 | 1 | 100 | 100000 | 200000 | 60 | 2 |'));
  assert.ok(markdown.includes('| Pool age | &lt;24h Fresh | 1 |'));
});

test('launchpadSurvivalToMarkdown preserves commas and quotes and escapes pipes in labels', () => {
  const report = { ...survivalFixture, launchpads: [{ ...survivalFixture.launchpads[0], launchpad: 'Orca, "DEX" | <test>' }] };
  assert.ok(launchpadSurvivalToMarkdown(report).includes('| Launchpad | Orca, "DEX" \\| &lt;test&gt; |'));
});

test('generateDailyDigest numbers all five tweets in order', () => {
  const digest = generateDailyDigest(rotationFixture, survivalFixture, telemetry);
  assert.deepEqual(digest.tweets.map((tweet) => tweet.split(' ')[0]), ['1/5', '2/5', '3/5', '4/5', '5/5']);
});

test('generateDailyDigest includes the editorial, survival, and global Markdown sections', () => {
  const { date, markdown } = generateDailyDigest(rotationFixture, survivalFixture, telemetry);
  assert.ok(markdown.startsWith(`# SolPulse Daily Solana Brief — ${date}\n`));
  assert.deepEqual(markdown.split('\n').filter((line) => line.startsWith('## ')), [
    '## Key Narrative Takeaways', '## Launchpad Liquidity Survival Snapshot', '## Global Market Context',
  ]);
  assert.ok(markdown.includes(`- ${rotationFixture.editorialThesis[0]}`));
  assert.ok(markdown.includes(`- ${survivalFixture.insights[0]}`));
});

test('generateDailyDigest hashes the exact Markdown as SHA-256', () => {
  const { contentHash, markdown } = generateDailyDigest(rotationFixture, survivalFixture, telemetry);
  assert.equal(contentHash, createHash('sha256').update(markdown, 'utf8').digest('hex'));
});

test('generateDailyDigest changes the SHA-256 when the published content changes', () => {
  const original = generateDailyDigest(rotationFixture, survivalFixture, telemetry);
  const updated = generateDailyDigest(rotationFixture, survivalFixture, { ...telemetry, epoch: 801 });
  assert.notEqual(original.contentHash, updated.contentHash);
});


