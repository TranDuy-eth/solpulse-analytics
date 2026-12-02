import { getCached, setCached } from './cache';

export type DataTier =
  | 'CoinGecko Pro/Analyst API'
  | 'CoinGecko Demo API'
  | 'CoinGecko Public + Onchain API';

export interface CoinGeckoCategory {
  id: string;
  name: string;
  market_cap: number | null;
  market_cap_change_24h: number | null;
  volume_24h: number | null;
  top_3_coins: string[];
  updated_at?: string;
}

export interface CoinGeckoMarketCoin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number | null;
  total_volume: number;
  price_change_percentage_24h: number | null;
  price_change_percentage_7d_in_currency?: number | null;
  sparkline_in_7d?: { price?: number[] };
}

export interface CoinGeckoGlobalData {
  data?: {
    total_market_cap?: { usd?: number };
    total_volume?: { usd?: number };
    market_cap_percentage?: Record<string, number>;
    market_cap_change_percentage_24h_usd?: number;
  };
}

export interface TxWindowStats {
  buys: number;
  sells: number;
  buyers: number;
  sellers: number;
  unique_traders: number;
}

export interface OnchainPoolItem {
  id: string;
  type: string;
  attributes: {
    address: string;
    name: string;
    pool_created_at: string | null;
    base_token_price_usd: string | null;
    fdv_usd: string | null;
    market_cap_usd: string | null;
    reserve_in_usd: string | null;
    price_change_percentage?: Record<string, string>;
    transactions?: Record<string, TxWindowStats>;
    volume_usd?: Record<string, string>;
  };
  relationships?: {
    base_token?: { data?: { id?: string } };
    quote_token?: { data?: { id?: string } };
    dex?: { data?: { id?: string } };
  };
}

export interface OhlcvCandle {
  timestamp: number;
  timeLabel: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const TRACKED_NARRATIVE_IDS = [
  'real-world-assets-rwa',
  'decentralized-finance-defi',
  'artificial-intelligence',
  'ai-agents',
  'depin',
  'solana-meme-coins',
  'liquid-staking',
  'prediction-markets',
  'gaming',
  'stablecoins'
];

const PUBLIC_CG_BASE = 'https://api.coingecko.com/api/v3';
const PUBLIC_ONCHAIN_BASE = 'https://api.geckoterminal.com/api/v2';

function getMarketConfig(): {
  baseUrl: string;
  headers: Record<string, string>;
  tier: DataTier;
} {
  const apiKey = process.env.COINGECKO_API_KEY?.trim();
  const tierEnv = (process.env.COINGECKO_API_TIER || 'pro').toLowerCase();

  if (apiKey && tierEnv === 'pro') {
    return {
      baseUrl: 'https://pro-api.coingecko.com/api/v3',
      headers: { accept: 'application/json', 'x-cg-pro-api-key': apiKey },
      tier: 'CoinGecko Pro/Analyst API'
    };
  }
  if (apiKey && tierEnv === 'demo') {
    return {
      baseUrl: 'https://api.coingecko.com/api/v3',
      headers: { accept: 'application/json', 'x-cg-demo-api-key': apiKey },
      tier: 'CoinGecko Demo API'
    };
  }
  return {
    baseUrl: PUBLIC_CG_BASE,
    headers: { accept: 'application/json' },
    tier: 'CoinGecko Public + Onchain API'
  };
}

function getOnchainConfig(): { baseUrl: string; headers: Record<string, string> } {
  const apiKey = process.env.COINGECKO_API_KEY?.trim();
  const tierEnv = (process.env.COINGECKO_API_TIER || 'pro').toLowerCase();

  if (apiKey && tierEnv === 'pro') {
    return {
      baseUrl: 'https://pro-api.coingecko.com/api/v3/onchain',
      headers: { accept: 'application/json', 'x-cg-pro-api-key': apiKey }
    };
  }
  if (apiKey && tierEnv === 'demo') {
    return {
      baseUrl: 'https://api.coingecko.com/api/v3/onchain',
      headers: { accept: 'application/json', 'x-cg-demo-api-key': apiKey }
    };
  }
  return {
    baseUrl: PUBLIC_ONCHAIN_BASE,
    headers: { accept: 'application/json;version=20230302' }
  };
}

export function getActiveDataTier(): DataTier {
  return getMarketConfig().tier;
}

async function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchWithFallback<T>(
  cacheKey: string,
  attempts: Array<{ url: string; headers: Record<string, string> }>,
  ttlMs: number
): Promise<T> {
  const cached = getCached<T>(cacheKey);
  if (cached) return cached;

  let lastError: Error | null = null;
  for (const attempt of attempts) {
    for (let retry = 0; retry < 3; retry++) {
      try {
        const res = await fetch(attempt.url, {
          headers: attempt.headers,
          cache: 'no-store'
        });

        if (res.status === 429 && retry < 2) {
          await sleep(1600 * (retry + 1));
          continue;
        }
        if (res.status === 401 || res.status === 403) {
          lastError = new Error(`Auth error ${res.status}`);
          break;
        }
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} on ${attempt.url}`);
        }

        const data = (await res.json()) as T;
        setCached(cacheKey, data, ttlMs);
        return data;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (retry === 0) await sleep(600);
      }
    }
  }
  throw lastError || new Error(`Failed request for ${cacheKey}`);
}

function marketFetch<T>(path: string, ttlMs = 180_000): Promise<T> {
  const cfg = getMarketConfig();
  const attempts = [{ url: `${cfg.baseUrl}${path}`, headers: cfg.headers }];
  if (cfg.baseUrl !== PUBLIC_CG_BASE) {
    attempts.push({ url: `${PUBLIC_CG_BASE}${path}`, headers: { accept: 'application/json' } });
  }
  return fetchWithFallback<T>(`cgm:${path}`, attempts, ttlMs);
}

function onchainFetch<T>(path: string, ttlMs = 90_000): Promise<T> {
  const cfg = getOnchainConfig();
  const attempts = [{ url: `${cfg.baseUrl}${path}`, headers: cfg.headers }];
  if (cfg.baseUrl !== PUBLIC_ONCHAIN_BASE) {
    attempts.push({
      url: `${PUBLIC_ONCHAIN_BASE}${path}`,
      headers: { accept: 'application/json;version=20230302' }
    });
  }
  return fetchWithFallback<T>(`cgo:${path}`, attempts, ttlMs);
}

export async function fetchMarketCategories(): Promise<CoinGeckoCategory[]> {
  const all = await marketFetch<CoinGeckoCategory[]>(
    '/coins/categories?order=market_cap_change_24h_desc',
    180_000
  );
  return all.filter(
    (c) => TRACKED_NARRATIVE_IDS.includes(c.id) && (c.market_cap ?? 0) > 0
  );
}

export async function fetchSolanaEcosystemMarkets(): Promise<CoinGeckoMarketCoin[]> {
  return marketFetch<CoinGeckoMarketCoin[]>(
    '/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=30&page=1&sparkline=true&price_change_percentage=24h,7d',
    180_000
  );
}

export async function fetchGlobalMarketData(): Promise<CoinGeckoGlobalData> {
  return marketFetch<CoinGeckoGlobalData>('/global', 180_000);
}

export async function fetchSolanaPoolsCohort(): Promise<{
  pools: OnchainPoolItem[];
  tokenImages: Record<string, string>;
}> {
  const cacheKey = 'cohort:solana-pools';
  const cached = getCached<{ pools: OnchainPoolItem[]; tokenImages: Record<string, string> }>(
    cacheKey
  );
  if (cached) return cached;

  // Fetch 3 diverse cohorts sequentially with tiny spacing to stay well within public rate limits
  type CohortRes = {
    data?: OnchainPoolItem[];
    included?: Array<{ id: string; type: string; attributes?: { image_url?: string } }>;
  };
  const r1 = await onchainFetch<CohortRes>(
    '/networks/solana/new_pools?include=base_token&page=1',
    300_000
  ).catch(() => ({ data: [], included: [] }));
  await sleep(250);
  const r2 = await onchainFetch<CohortRes>(
    '/networks/solana/trending_pools?include=base_token&page=1',
    300_000
  ).catch(() => ({ data: [], included: [] }));
  await sleep(250);
  const r3 = await onchainFetch<CohortRes>(
    '/networks/solana/pools?include=base_token&page=1',
    300_000
  ).catch(() => ({ data: [], included: [] }));

  const responses = [r1, r2, r3];

  const poolMap = new Map<string, OnchainPoolItem>();
  const tokenImages: Record<string, string> = {};

  for (const res of responses) {
    for (const inc of res.included ?? []) {
      if (inc.type === 'token' && inc.attributes?.image_url) {
        const mint = extractMintFromRel(inc.id);
        if (mint) tokenImages[mint] = inc.attributes.image_url;
      }
    }
    for (const pool of res.data ?? []) {
      const addr = pool.attributes?.address;
      if (addr && !poolMap.has(addr)) {
        poolMap.set(addr, pool);
      }
    }
  }

  const out = { pools: Array.from(poolMap.values()), tokenImages };
  if (out.pools.length > 0) setCached(cacheKey, out, 300_000);
  return out;
}

export async function fetchSolanaTokenEmbedData(mint: string) {
  const [tokenRes, infoRes] = await Promise.all([
    onchainFetch<{
      data: {
        id: string;
        attributes: {
          address: string;
          name: string;
          symbol: string;
          image_url: string | null;
          coingecko_coin_id: string | null;
          price_usd: string | null;
          fdv_usd: string | null;
          market_cap_usd: string | null;
          total_reserve_in_usd: string | null;
          volume_usd?: { h24?: string };
        };
      };
      included?: OnchainPoolItem[];
    }>(`/networks/solana/tokens/${encodeURIComponent(mint)}?include=top_pools`, 120_000),
    onchainFetch<{
      data?: {
        attributes?: {
          image_url?: string | null;
          gt_score?: number | null;
          holders?: { count?: number };
        };
      };
    }>(`/networks/solana/tokens/${encodeURIComponent(mint)}/info`, 180_000).catch(() => null)
  ]);

  const topPool = tokenRes.included?.[0];
  let ohlcv: OhlcvCandle[] = [];
  if (topPool?.attributes?.address) {
    try {
      const ohlcvRes = await onchainFetch<{
        data?: { attributes?: { ohlcv_list?: number[][] } };
      }>(
        `/networks/solana/pools/${encodeURIComponent(topPool.attributes.address)}/ohlcv/hour?aggregate=1&limit=24`,
        180_000
      );
      ohlcv = (ohlcvRes.data?.attributes?.ohlcv_list ?? [])
        .slice()
        .sort((a, b) => a[0] - b[0])
        .map((c) => {
          const d = new Date(c[0] * 1000);
          return {
            timestamp: c[0],
            timeLabel: `${String(d.getUTCHours()).padStart(2, '0')}:00`,
            open: Number(c[1]),
            high: Number(c[2]),
            low: Number(c[3]),
            close: Number(c[4]),
            volume: Number(c[5])
          };
        });
    } catch {
      ohlcv = [];
    }
  }

  // Fallback to CoinGecko Market Chart API if Onchain OHLCV pool call was rate-limited
  const cgCoinId = tokenRes.data.attributes.coingecko_coin_id;
  if (ohlcv.length === 0 && cgCoinId) {
    try {
      const mc = await marketFetch<{ prices?: Array<[number, number]> }>(
        `/coins/${encodeURIComponent(cgCoinId)}/market_chart?vs_currency=usd&days=1`,
        180_000
      );
      const pts = mc.prices ?? [];
      const step = Math.max(1, Math.floor(pts.length / 24));
      ohlcv = pts
        .filter((_, idx) => idx % step === 0)
        .slice(-24)
        .map(([ms, price]) => {
          const d = new Date(ms);
          return {
            timestamp: Math.floor(ms / 1000),
            timeLabel: `${String(d.getUTCHours()).padStart(2, '0')}:${String(
              d.getUTCMinutes()
            ).padStart(2, '0')}`,
            open: price,
            high: price,
            low: price,
            close: price,
            volume: 0
          };
        });
    } catch {
      ohlcv = [];
    }
  }

  return { tokenRes, infoRes, topPool, ohlcv };
}

export async function searchSolanaTokens(query: string) {
  return onchainFetch<{
    data?: OnchainPoolItem[];
    included?: Array<{
      id: string;
      type: string;
      attributes?: { name?: string; symbol?: string; image_url?: string };
    }>;
  }>(`/search/pools?query=${encodeURIComponent(query)}&network=solana&include=base_token`, 60_000);
}

export function extractMintFromRel(id?: string): string | null {
  if (!id) return null;
  return id.startsWith('solana_') ? id.slice('solana_'.length) : id;
}
