import { NextResponse } from 'next/server';
import { computeLaunchpadSurvival } from '@/lib/analytics';
import { fetchSolanaPoolsCohort, getActiveDataTier } from '@/lib/coingecko';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { pools, tokenImages } = await fetchSolanaPoolsCohort();
    const report = computeLaunchpadSurvival(pools, tokenImages);

    return NextResponse.json({
      ...report,
      dataTier: getActiveDataTier(),
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load survival cohort';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
