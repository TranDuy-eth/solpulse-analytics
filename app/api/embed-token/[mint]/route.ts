import { NextRequest, NextResponse } from 'next/server';
import { fetchSolanaTokenEmbedData, getActiveDataTier } from '@/lib/coingecko';
import { isValidSolanaAddress } from '@/lib/solana';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ mint: string }> }
) {
  try {
    const { mint } = await context.params;
    const cleanMint = mint.trim();
    if (!isValidSolanaAddress(cleanMint)) {
      return NextResponse.json({ error: 'Invalid Solana mint address.' }, { status: 400 });
    }

    const { tokenRes, infoRes, topPool, ohlcv } = await fetchSolanaTokenEmbedData(cleanMint);
    const attrs = tokenRes.data.attributes;
    const poolAttrs = topPool?.attributes;

    return NextResponse.json({
      mint: cleanMint,
      symbol: attrs.symbol || 'TOKEN',
      name: attrs.name || 'Solana Token',
      imageUrl: infoRes?.data?.attributes?.image_url || attrs.image_url || null,
      priceUsd: Number(attrs.price_usd || poolAttrs?.base_token_price_usd || 0),
      priceChange24hPct: Number(poolAttrs?.price_change_percentage?.h24 || 0),
      liquidityUsd: Number(attrs.total_reserve_in_usd || poolAttrs?.reserve_in_usd || 0),
      volume24hUsd: Number(attrs.volume_usd?.h24 || poolAttrs?.volume_usd?.h24 || 0),
      marketCapUsd: Number(attrs.market_cap_usd || attrs.fdv_usd || 0),
      holdersCount: infoRes?.data?.attributes?.holders?.count ?? null,
      gtScore:
        typeof infoRes?.data?.attributes?.gt_score === 'number'
          ? Math.round(infoRes.data.attributes.gt_score)
          : null,
      poolName: poolAttrs?.name || `${attrs.symbol} / SOL`,
      ohlcv,
      dataTier: getActiveDataTier()
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load embed data';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
