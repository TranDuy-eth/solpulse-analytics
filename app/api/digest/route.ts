import { NextResponse } from 'next/server';
import {
  computeLaunchpadSurvival,
  computeNarrativeRotation,
  generateDailyDigest
} from '@/lib/analytics';
import {
  fetchGlobalMarketData,
  fetchMarketCategories,
  fetchSolanaEcosystemMarkets,
  fetchSolanaPoolsCohort,
  getActiveDataTier
} from '@/lib/coingecko';
import { fetchSolanaNetworkTelemetry } from '@/lib/solana';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [categories, solanaCoins, globalData, cohort, telemetry] = await Promise.all([
      fetchMarketCategories(),
      fetchSolanaEcosystemMarkets(),
      fetchGlobalMarketData(),
      fetchSolanaPoolsCohort(),
      fetchSolanaNetworkTelemetry()
    ]);

    const rotation = computeNarrativeRotation(categories, solanaCoins, globalData);
    const survival = computeLaunchpadSurvival(cohort.pools, cohort.tokenImages);
    const digest = generateDailyDigest(rotation, survival, telemetry);

    return NextResponse.json({
      ...digest,
      telemetry,
      dataTier: getActiveDataTier()
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate digest';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
