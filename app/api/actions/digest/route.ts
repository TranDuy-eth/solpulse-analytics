import { NextRequest, NextResponse } from 'next/server';
import {
  computeLaunchpadSurvival,
  computeNarrativeRotation,
  formatCompactUsd,
  generateDailyDigest
} from '@/lib/analytics';
import {
  fetchGlobalMarketData,
  fetchMarketCategories,
  fetchSolanaEcosystemMarkets,
  fetchSolanaPoolsCohort
} from '@/lib/coingecko';
import {
  buildTipOrBookmarkTransaction,
  fetchSolanaNetworkTelemetry,
  isValidSolanaAddress
} from '@/lib/solana';

export const dynamic = 'force-dynamic';

const DEFAULT_TIP_WALLET =
  process.env.SOLPULSE_TIP_WALLET || 'FkaLnX17cXZGyeu3kZGdHCNdFMJJzBrPPYVvd18B3MZp';

const ACTION_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Authorization, Content-Encoding, Accept-Encoding, X-Accept-Action-Version, X-Accept-Blockchain-Ids',
  'Access-Control-Expose-Headers': 'X-Action-Version, X-Blockchain-Ids',
  'X-Action-Version': '2.1.3',
  'X-Blockchain-Ids': 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp',
  'Content-Type': 'application/json'
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: ACTION_HEADERS });
}

export async function GET(req: NextRequest) {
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

    const topNar = rotation.highlights.topGainingNarrative;
    const origin = req.nextUrl.origin;

    return NextResponse.json(
      {
        type: 'action',
        icon: `${origin}/icon.svg`,
        title: `SolPulse Daily Brief (${digest.date}) · ${
          topNar ? `${topNar.name} ${topNar.change24hPct >= 0 ? '+' : ''}${topNar.change24hPct}%` : 'Solana Intel'
        }`,
        description: `Solana TPS: ${telemetry.tps.toLocaleString()} (Epoch ${
          telemetry.epoch
        }) | Launchpad Survival: ${survival.overallSurvived25kPct}% hold >=$25K liquidity across ${
          survival.totalPoolsAnalyzed
        } live pools | Leading narrative MCap: ${formatCompactUsd(
          topNar?.marketCapUsd ?? 0
        )}. Bookmark this digest hash on-chain or tip the analyst.`,
        label: 'Bookmark Digest On-Chain',
        links: {
          actions: [
            {
              type: 'transaction',
              label: 'Bookmark Daily Digest On-Chain (Free Memo)',
              href: `/api/actions/digest?mode=bookmark`
            },
            {
              type: 'transaction',
              label: 'Tip SolPulse Analyst 0.01 SOL',
              href: `/api/actions/digest?mode=tip&amount=0.01`
            }
          ]
        }
      },
      { headers: ACTION_HEADERS }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to build Blink';
    return NextResponse.json({ message }, { status: 500, headers: ACTION_HEADERS });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { account?: string };
    const account = body?.account?.trim();
    if (!account || !isValidSolanaAddress(account)) {
      return NextResponse.json(
        { message: 'Valid Solana account public key required.' },
        { status: 400, headers: ACTION_HEADERS }
      );
    }

    const mode = req.nextUrl.searchParams.get('mode') || 'bookmark';
    const rawAmount = Number(req.nextUrl.searchParams.get('amount') || '0');
    const solAmount =
      mode === 'tip' && Number.isFinite(rawAmount) && rawAmount > 0 && rawAmount <= 1
        ? rawAmount
        : 0;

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

    const memo = `SolPulse ${mode === 'tip' ? 'Tip & ' : ''}Digest Bookmark | ${digest.date} | Hash: ${digest.contentHash.slice(0, 24)} | TPS: ${telemetry.tps}`;
    const transaction = await buildTipOrBookmarkTransaction(
      account,
      DEFAULT_TIP_WALLET,
      solAmount,
      memo
    );

    return NextResponse.json(
      {
        type: 'transaction',
        transaction,
        message:
          solAmount > 0
            ? `Thank you for tipping ${solAmount} SOL and bookmarking SolPulse Digest (${digest.date})!`
            : `Bookmarked SolPulse Daily Digest (${digest.date}) on Solana.`
      },
      { headers: ACTION_HEADERS }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to build action transaction';
    return NextResponse.json({ message }, { status: 500, headers: ACTION_HEADERS });
  }
}
