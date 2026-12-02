import { NextRequest, NextResponse } from 'next/server';
import { buildPublishMemoTransaction, isValidSolanaAddress } from '@/lib/solana';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      account?: string;
      contentHash?: string;
      date?: string;
    };

    const account = body.account?.trim();
    if (!account || !isValidSolanaAddress(account)) {
      return NextResponse.json({ error: 'Valid Solana address required.' }, { status: 400 });
    }

    const hash = (body.contentHash || '').slice(0, 64);
    const date = (body.date || new Date().toISOString().slice(0, 10)).slice(0, 16);
    const memo = `SolPulse Proof-of-Publish | Date: ${date} | SHA256: ${hash} | Data: CoinGecko + Solana RPC`;

    const transaction = await buildPublishMemoTransaction(account, memo);
    return NextResponse.json({ transaction, memo });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to build publish proof';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
