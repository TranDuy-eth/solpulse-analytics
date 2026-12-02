import type {
  LaunchpadSurvivalReport,
  NarrativeRotationReport
} from './analytics';
import type { OhlcvCandle } from './coingecko';
import type { SolanaTelemetry } from './solana';

export interface NarrativesApiResponse extends NarrativeRotationReport {
  dataTier: string;
  updatedAt: string;
}

export interface SurvivalApiResponse extends LaunchpadSurvivalReport {
  dataTier: string;
  updatedAt: string;
}

export interface DigestApiResponse {
  date: string;
  tweets: string[];
  markdown: string;
  contentHash: string;
  telemetry: SolanaTelemetry;
  dataTier: string;
}

export interface EmbedTokenResponse {
  mint: string;
  symbol: string;
  name: string;
  imageUrl: string | null;
  priceUsd: number;
  priceChange24hPct: number;
  liquidityUsd: number;
  volume24hUsd: number;
  marketCapUsd: number;
  holdersCount: number | null;
  gtScore: number | null;
  poolName: string;
  ohlcv: OhlcvCandle[];
  dataTier: string;
}
