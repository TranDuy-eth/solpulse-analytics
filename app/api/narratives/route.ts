import { NextResponse } from 'next/server';
import { computeNarrativeRotation } from '@/lib/analytics';
import {
  fetchGlobalMarketData,
  fetchMarketCategories,
  fetchSolanaEcosystemMarkets,
  getActiveDataTier
} from '@/lib/coingecko';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [categories, solanaCoins, globalData] = await Promise.all([
      fetchMarketCategories(),
      fetchSolanaEcosystemMarkets(),
      fetchGlobalMarketData()
    ]);

    const rotation = computeNarrativeRotation(categories, solanaCoins, globalData);

    return NextResponse.json({
      ...rotation,
      dataTier: getActiveDataTier(),
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load narratives';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
