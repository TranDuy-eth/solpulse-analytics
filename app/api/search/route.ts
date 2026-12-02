import { NextRequest, NextResponse } from 'next/server';
import { extractMintFromRel, searchSolanaTokens } from '@/lib/coingecko';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim() || '';
  if (!q) return NextResponse.json({ results: [] });

  try {
    const res = await searchSolanaTokens(q);
    const metaMap = new Map<string, { name?: string; symbol?: string; imageUrl?: string }>();
    for (const inc of res.included ?? []) {
      if (inc.type === 'token') {
        const mint = extractMintFromRel(inc.id);
        if (mint) {
          metaMap.set(mint, {
            name: inc.attributes?.name,
            symbol: inc.attributes?.symbol,
            imageUrl: inc.attributes?.image_url
          });
        }
      }
    }

    const seen = new Set<string>();
    const results = [];
    for (const pool of res.data ?? []) {
      const mint = extractMintFromRel(pool.relationships?.base_token?.data?.id);
      if (!mint || seen.has(mint)) continue;
      seen.add(mint);
      const meta = metaMap.get(mint);
      const sym = meta?.symbol || pool.attributes.name.split('/')[0]?.trim() || 'TOKEN';
      results.push({
        mint,
        symbol: sym,
        name: meta?.name || pool.attributes.name,
        imageUrl: meta?.imageUrl || null,
        liquidityUsd: Number(pool.attributes.reserve_in_usd || 0)
      });
      if (results.length >= 8) break;
    }

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [] });
  }
}
