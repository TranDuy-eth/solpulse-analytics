import { NextResponse } from 'next/server';
import { fetchSolanaNetworkTelemetry } from '@/lib/solana';

export const dynamic = 'force-dynamic';

export async function GET() {
  const telemetry = await fetchSolanaNetworkTelemetry();
  return NextResponse.json(telemetry);
}
