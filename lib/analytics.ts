import crypto from 'node:crypto';
import {
  extractMintFromRel,
  type CoinGeckoCategory,
  type CoinGeckoGlobalData,
  type CoinGeckoMarketCoin,
  type OnchainPoolItem
} from './coingecko';
import type { SolanaTelemetry } from './solana';

export {
  launchpadSurvivalToCsv,
  launchpadSurvivalToMarkdown,
  narrativesToCsv,
  narrativesToMarkdown
} from './analytics-exports';

const STABLECOIN_IDS = new Set([
  'tether',
  'usd-coin',
  'usds',
  'paypal-usd',
  'first-digital-usd',
  'ethena-usde',
  'ondo-us-dollar-yield',
  'pax-dollar'
]);

export interface NarrativeMetric {
  id: string;
  name: string;
  marketCapUsd: number;
  marketCapBillions: number;
  volume24hUsd: number;
  volume24hBillions: number;
  change24hPct: number;
  capitalVelocityPct: number;
  top3Coins: string[];
}

export interface SolanaEcoLeader {
  id: string;
  symbol: string;
  name: string;
  image: string;
  priceUsd: number;
  marketCapUsd: number;
  volume24hUsd: number;
  change24hPct: number;
  change7dPct: number;
  sparkline7d: number[];
}

export interface NarrativeRotationReport {
  narratives: NarrativeMetric[];
  leaders: SolanaEcoLeader[];
  globalSnapshot: {
    totalMarketCapUsd: number;
    totalVolume24hUsd: number;
    marketCapChange24hPct: number;
    solDominancePct: number;
  };
  highlights: {
    topGainingNarrative: NarrativeMetric | null;
    highestVelocityNarrative: NarrativeMetric | null;
    weakestNarrative: NarrativeMetric | null;
    topSolana7dMover: SolanaEcoLeader | null;
    totalSolanaEcoVolume24h: number;
  };
  editorialThesis: string[];
}

export interface LaunchpadCohortStat {
  launchpad: string;
  poolCount: number;
  survived25kCount: number;
  survived100kCount: number;
  survived25kPct: number;
  survived100kPct: number;
  medianLiquidityUsd: number;
  totalVolume24hUsd: number;
  avgBuyRatioPct: number;
  volumeToLiquidityRatio: number;
}

export interface AgeCohortStat {
  bucket: string;
  poolCount: number;
  survived25kPct: number;
  medianLiquidityUsd: number;
  totalVolume24hUsd: number;
}

export interface TrackedPoolRow {
  address: string;
  mint: string | null;
  pairName: string;
  launchpad: string;
  rawDex: string;
  imageUrl: string | null;
  priceUsd: number;
  liquidityUsd: number;
  volume24hUsd: number;
  priceChange24hPct: number;
  ageHours: number;
  ageLabel: string;
  buyRatio24hPct: number;
  survived25k: boolean;
}

export interface LaunchpadSurvivalReport {
  totalPoolsAnalyzed: number;
  overallSurvived25kPct: number;
  overallSurvived100kPct: number;
  overallMedianLiquidityUsd: number;
  launchpads: LaunchpadCohortStat[];
  ageCohorts: AgeCohortStat[];
  pools: TrackedPoolRow[];
  insights: string[];
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function formatCompactUsd(v: number): string {
  if (!Number.isFinite(v) || v <= 0) return '$0';
  if (v >= 1_000_000_000_000) return `$${(v / 1_000_000_000_000).toFixed(2)}T`;
  if (v >= 1_000_000_000) return `$${(v / 1_000_000_000).toFixed(2)}B`;
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
}

export function normalizeLaunchpad(dexId: string): string {
  const id = dexId.toLowerCase();
  if (id.includes('pump')) return 'PumpSwap / Pump.fun';
  if (id.includes('raydium')) return 'Raydium';
  if (id.includes('meteora')) return 'Meteora';
  if (id.includes('orca')) return 'Orca';
  if (id.includes('boop')) return 'Boop.fun';
  return 'Other Solana DEX';
}

export function computeNarrativeRotation(
  categories: CoinGeckoCategory[],
  solanaCoins: CoinGeckoMarketCoin[],
  globalData: CoinGeckoGlobalData
): NarrativeRotationReport {
  const narratives: NarrativeMetric[] = categories.map((cat) => {
    const mcap = Number(cat.market_cap || 0);
    const vol = Number(cat.volume_24h || 0);
    const chg = Number(cat.market_cap_change_24h || 0);
    const velocity = mcap > 0 ? Number(((vol / mcap) * 100).toFixed(2)) : 0;

    return {
      id: cat.id,
      name: cat.name.replace('Real World Assets (RWA)', 'RWA').replace('Artificial Intelligence (AI)', 'AI'),
      marketCapUsd: mcap,
      marketCapBillions: Number((mcap / 1e9).toFixed(2)),
      volume24hUsd: vol,
      volume24hBillions: Number((vol / 1e9).toFixed(2)),
      change24hPct: Number(chg.toFixed(2)),
      capitalVelocityPct: velocity,
      top3Coins: cat.top_3_coins ?? []
    };
  });

  narratives.sort((a, b) => b.change24hPct - a.change24hPct);

  const leaders: SolanaEcoLeader[] = solanaCoins.map((c) => ({
    id: c.id,
    symbol: c.symbol.toUpperCase(),
    name: c.name,
    image: c.image,
    priceUsd: Number(c.current_price || 0),
    marketCapUsd: Number(c.market_cap || 0),
    volume24hUsd: Number(c.total_volume || 0),
    change24hPct: Number((c.price_change_percentage_24h ?? 0).toFixed(2)),
    change7dPct: Number((c.price_change_percentage_7d_in_currency ?? 0).toFixed(2)),
    sparkline7d: (c.sparkline_in_7d?.price ?? []).filter((_, idx) => idx % 4 === 0)
  }));

  const nonStableLeaders = leaders.filter((l) => !STABLECOIN_IDS.has(l.id));
  const topSolana7dMover =
    nonStableLeaders.slice().sort((a, b) => b.change7dPct - a.change7dPct)[0] ?? null;

  const topGainingNarrative = narratives[0] ?? null;
  const weakestNarrative = narratives[narratives.length - 1] ?? null;
  const highestVelocityNarrative =
    narratives.slice().sort((a, b) => b.capitalVelocityPct - a.capitalVelocityPct)[0] ?? null;

  const totalSolanaEcoVolume24h = leaders.reduce((sum, c) => sum + c.volume24hUsd, 0);

  const gData = globalData.data;
  const globalSnapshot = {
    totalMarketCapUsd: Number(gData?.total_market_cap?.usd || 0),
    totalVolume24hUsd: Number(gData?.total_volume?.usd || 0),
    marketCapChange24hPct: Number((gData?.market_cap_change_percentage_24h_usd ?? 0).toFixed(2)),
    solDominancePct: Number((gData?.market_cap_percentage?.sol ?? 0).toFixed(2))
  };

  const editorialThesis: string[] = [];
  if (topGainingNarrative && weakestNarrative) {
    const spread = (topGainingNarrative.change24hPct - weakestNarrative.change24hPct).toFixed(1);
    editorialThesis.push(
      `Capital rotation spread is ${spread}% today: ${topGainingNarrative.name} leads at ${
        topGainingNarrative.change24hPct >= 0 ? '+' : ''
      }${topGainingNarrative.change24hPct}% (MCap ${formatCompactUsd(
        topGainingNarrative.marketCapUsd
      )}), while ${weakestNarrative.name} lags at ${weakestNarrative.change24hPct}%.`
    );
  }
  if (highestVelocityNarrative) {
    editorialThesis.push(
      `Speculative turnover is hottest in ${highestVelocityNarrative.name}, posting ${highestVelocityNarrative.capitalVelocityPct}% daily volume-to-market-cap velocity (${formatCompactUsd(
        highestVelocityNarrative.volume24hUsd
      )} traded in 24h).`
    );
  }
  if (topSolana7dMover) {
    editorialThesis.push(
      `Inside the Solana ecosystem (${formatCompactUsd(
        totalSolanaEcoVolume24h
      )} 24h top-30 volume), ${topSolana7dMover.name} ($${topSolana7dMover.symbol}) is the 7-day momentum standout at ${
        topSolana7dMover.change7dPct >= 0 ? '+' : ''
      }${topSolana7dMover.change7dPct}%.`
    );
  }

  return {
    narratives,
    leaders,
    globalSnapshot,
    highlights: {
      topGainingNarrative,
      highestVelocityNarrative,
      weakestNarrative,
      topSolana7dMover,
      totalSolanaEcoVolume24h
    },
    editorialThesis
  };
}

export function computeLaunchpadSurvival(
  pools: OnchainPoolItem[],
  tokenImages: Record<string, string>
): LaunchpadSurvivalReport {
  const now = Date.now();
  const rows: TrackedPoolRow[] = pools.map((p) => {
    const a = p.attributes;
    const rawDex = p.relationships?.dex?.data?.id ?? 'solana';
    const launchpad = normalizeLaunchpad(rawDex);
    const mint = extractMintFromRel(p.relationships?.base_token?.data?.id);
    const liquidityUsd = Number(a.reserve_in_usd || 0);
    const volume24hUsd = Number(a.volume_usd?.h24 || 0);
    const priceUsd = Number(a.base_token_price_usd || 0);
    const priceChange24hPct = Number(a.price_change_percentage?.h24 || 0);

    const createdMs = a.pool_created_at ? new Date(a.pool_created_at).getTime() : now;
    const ageHours = Math.max(0.5, (now - createdMs) / (1000 * 60 * 60));
    const ageLabel =
      ageHours < 24
        ? `${Math.floor(ageHours)}h`
        : ageHours < 24 * 30
          ? `${Math.floor(ageHours / 24)}d`
          : `${Math.floor(ageHours / (24 * 30))}mo`;

    const h24 = a.transactions?.h24;
    const totalTx = (h24?.buys ?? 0) + (h24?.sells ?? 0);
    const buyRatio24hPct = totalTx > 0 ? Math.round(((h24?.buys ?? 0) / totalTx) * 100) : 50;

    return {
      address: a.address,
      mint,
      pairName: a.name,
      launchpad,
      rawDex,
      imageUrl: mint ? tokenImages[mint] || null : null,
      priceUsd,
      liquidityUsd,
      volume24hUsd,
      priceChange24hPct,
      ageHours,
      ageLabel,
      buyRatio24hPct,
      survived25k: liquidityUsd >= 25_000
    };
  });

  const totalPoolsAnalyzed = rows.length;
  const survived25kAll = rows.filter((r) => r.liquidityUsd >= 25_000).length;
  const survived100kAll = rows.filter((r) => r.liquidityUsd >= 100_000).length;
  const overallSurvived25kPct =
    totalPoolsAnalyzed > 0 ? Math.round((survived25kAll / totalPoolsAnalyzed) * 100) : 0;
  const overallSurvived100kPct =
    totalPoolsAnalyzed > 0 ? Math.round((survived100kAll / totalPoolsAnalyzed) * 100) : 0;
  const overallMedianLiquidityUsd = median(rows.map((r) => r.liquidityUsd));

  // Group by launchpad
  const groupMap = new Map<string, TrackedPoolRow[]>();
  for (const r of rows) {
    const arr = groupMap.get(r.launchpad) ?? [];
    arr.push(r);
    groupMap.set(r.launchpad, arr);
  }

  const launchpads: LaunchpadCohortStat[] = Array.from(groupMap.entries())
    .map(([launchpad, items]) => {
      const s25 = items.filter((i) => i.liquidityUsd >= 25_000).length;
      const s100 = items.filter((i) => i.liquidityUsd >= 100_000).length;
      const totalLiq = items.reduce((s, i) => s + i.liquidityUsd, 0);
      const totalVol = items.reduce((s, i) => s + i.volume24hUsd, 0);
      const avgBuy = Math.round(
        items.reduce((s, i) => s + i.buyRatio24hPct, 0) / items.length
      );
      return {
        launchpad,
        poolCount: items.length,
        survived25kCount: s25,
        survived100kCount: s100,
        survived25kPct: Math.round((s25 / items.length) * 100),
        survived100kPct: Math.round((s100 / items.length) * 100),
        medianLiquidityUsd: Math.round(median(items.map((i) => i.liquidityUsd))),
        totalVolume24hUsd: Math.round(totalVol),
        avgBuyRatioPct: avgBuy,
        volumeToLiquidityRatio: totalLiq > 0 ? Number((totalVol / totalLiq).toFixed(2)) : 0
      };
    })
    .sort((a, b) => b.poolCount - a.poolCount);

  // Age cohorts
  const bucketDefs: Array<{ label: string; test: (h: number) => boolean }> = [
    { label: '<24h Fresh', test: (h) => h < 24 },
    { label: '1–7d Early', test: (h) => h >= 24 && h < 24 * 7 },
    { label: '7–30d Maturing', test: (h) => h >= 24 * 7 && h < 24 * 30 },
    { label: '30d+ Survivors', test: (h) => h >= 24 * 30 }
  ];

  const ageCohorts: AgeCohortStat[] = bucketDefs.map((b) => {
    const items = rows.filter((r) => b.test(r.ageHours));
    const s25 = items.filter((i) => i.liquidityUsd >= 25_000).length;
    return {
      bucket: b.label,
      poolCount: items.length,
      survived25kPct: items.length > 0 ? Math.round((s25 / items.length) * 100) : 0,
      medianLiquidityUsd: Math.round(median(items.map((i) => i.liquidityUsd))),
      totalVolume24hUsd: Math.round(items.reduce((s, i) => s + i.volume24hUsd, 0))
    };
  });

  const bestLaunchpad = launchpads
    .filter((l) => l.poolCount >= 3)
    .slice()
    .sort((a, b) => b.survived25kPct - a.survived25kPct)[0];
  const freshCohort = ageCohorts[0];
  const matureCohort = ageCohorts[3];

  const insights: string[] = [
    `Across ${totalPoolsAnalyzed} live Solana pools sampled from CoinGecko Onchain, ${overallSurvived25kPct}% hold at least $25K in reserve liquidity and ${overallSurvived100kPct}% clear the $100K institutional threshold.`
  ];
  if (bestLaunchpad) {
    insights.push(
      `${bestLaunchpad.launchpad} shows the highest $25K+ liquidity retention at ${bestLaunchpad.survived25kPct}% across ${bestLaunchpad.poolCount} tracked pools (median reserve ${formatCompactUsd(
        bestLaunchpad.medianLiquidityUsd
      )}).`
    );
  }
  if (freshCohort && matureCohort) {
    insights.push(
      `Time-decay check: <24h launches carry a median pool reserve of ${formatCompactUsd(
        freshCohort.medianLiquidityUsd
      )}, compared to ${formatCompactUsd(
        matureCohort.medianLiquidityUsd
      )} among 30d+ surviving pools.`
    );
  }

  return {
    totalPoolsAnalyzed,
    overallSurvived25kPct,
    overallSurvived100kPct,
    overallMedianLiquidityUsd: Math.round(overallMedianLiquidityUsd),
    launchpads,
    ageCohorts,
    pools: rows.sort((a, b) => b.volume24hUsd - a.volume24hUsd),
    insights
  };
}

export function generateDailyDigest(
  rotation: NarrativeRotationReport,
  survival: LaunchpadSurvivalReport,
  telemetry: SolanaTelemetry
) {
  const dateStr = new Date().toISOString().slice(0, 10);
  const topNar = rotation.highlights.topGainingNarrative;
  const hotVel = rotation.highlights.highestVelocityNarrative;
  const topCoin = rotation.highlights.topSolana7dMover;
  const bestDex = survival.launchpads[0];

  const tweets = [
    `1/5 SolPulse Daily Solana Intelligence (${dateStr})\n\nWhere is capital rotating today?\n• Leading narrative: ${
      topNar?.name ?? 'N/A'
    } (${(topNar?.change24hPct ?? 0) >= 0 ? '+' : ''}${topNar?.change24hPct ?? 0}% 24h)\n• Solana Mainnet TPS: ${telemetry.tps.toLocaleString()} (Epoch ${telemetry.epoch})\n\nLive metrics via @coingecko API 👇`,
    `2/5 Capital Velocity Check:\n\nHighest turnover right now is ${
      hotVel?.name ?? 'N/A'
    } at ${hotVel?.capitalVelocityPct ?? 0}% Vol/MCap (${formatCompactUsd(
      hotVel?.volume24hUsd ?? 0
    )} 24h volume).\n\nHigh velocity signals active narrative trading rather than passive holding.`,
    `3/5 Solana Ecosystem Standout:\n\n${topCoin?.name ?? 'SOL'} ($${
      topCoin?.symbol ?? 'SOL'
    }) leads non-stablecoin ecosystem movers over 7 days at ${
      (topCoin?.change7dPct ?? 0) >= 0 ? '+' : ''
    }${topCoin?.change7dPct ?? 0}% (24h Vol: ${formatCompactUsd(topCoin?.volume24hUsd ?? 0)}).`,
    `4/5 Launchpad Liquidity Survival Study (${survival.totalPoolsAnalyzed} live pools):\n\n• ${survival.overallSurvived25kPct}% retain >=$25K liquidity\n• ${survival.overallSurvived100kPct}% retain >=$100K liquidity\n• Top volume venue: ${
      bestDex?.launchpad ?? 'Solana DEX'
    } (${formatCompactUsd(bestDex?.totalVolume24hUsd ?? 0)} 24h vol)`,
    `5/5 Writers & Analysts: embed live self-updating CoinGecko Solana charts in your newsletter or Substack with SolPulse Embed Studio — and verify this digest on-chain via our Solana Blink.`
  ];

  const markdown = [
    `# SolPulse Daily Solana Brief — ${dateStr}`,
    ``,
    `> Powered by CoinGecko API & Solana Mainnet RPC (${telemetry.tps.toLocaleString()} TPS · Epoch ${telemetry.epoch})`,
    ``,
    `## Key Narrative Takeaways`,
    ...rotation.editorialThesis.map((t) => `- ${t}`),
    ``,
    `## Launchpad Liquidity Survival Snapshot`,
    ...survival.insights.map((i) => `- ${i}`),
    ``,
    `## Global Market Context`,
    `- Total Crypto Market Cap: ${formatCompactUsd(rotation.globalSnapshot.totalMarketCapUsd)} (${
      rotation.globalSnapshot.marketCapChange24hPct >= 0 ? '+' : ''
    }${rotation.globalSnapshot.marketCapChange24hPct}% 24h)`,
    `- SOL Dominance: ${rotation.globalSnapshot.solDominancePct}%`
  ].join('\n');

  const contentHash = crypto.createHash('sha256').update(markdown).digest('hex');

  return {
    date: dateStr,
    tweets,
    markdown,
    contentHash
  };
}
