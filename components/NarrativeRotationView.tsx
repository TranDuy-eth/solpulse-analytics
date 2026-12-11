'use client';

import React from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { Flame, Sparkles, TrendingUp, Code2, Radio } from 'lucide-react';
import { narrativesToCsv, narrativesToMarkdown } from '@/lib/analytics-exports';
import type { NarrativesApiResponse } from '@/lib/types';
import type { SolanaTelemetry } from '@/lib/solana';
import { ResearchExportButtons } from './ResearchExportButtons';

function fmtUsd(v: number): string {
  if (!Number.isFinite(v) || v <= 0) return '$0';
  if (v >= 1e12) return `$${(v / 1e12).toFixed(2)}T`;
  if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(0)}K`;
  return `$${v.toFixed(2)}`;
}

interface NarrativeRotationViewProps {
  data: NarrativesApiResponse;
  telemetry: SolanaTelemetry | null;
  onOpenEmbedBySearch: (symbol: string) => void;
}

export function NarrativeRotationView({
  data,
  telemetry,
  onOpenEmbedBySearch
}: NarrativeRotationViewProps) {
  const { narratives, leaders, globalSnapshot, highlights, editorialThesis } = data;

  return (
    <div className="space-y-6">
      {/* Editorial Thesis Banner */}
      <section className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-[#131C2E] via-[#0E1523] to-[#0B101B] p-5 sm:p-7 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Solana &amp; Crypto Narrative Rotation Radar
            </h1>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Global MCap: {fmtUsd(globalSnapshot.totalMarketCapUsd)} (
            <span
              className={
                globalSnapshot.marketCapChange24hPct >= 0
                  ? 'text-emerald-400'
                  : 'text-rose-400'
              }
            >
              {globalSnapshot.marketCapChange24hPct >= 0 ? '+' : ''}
              {globalSnapshot.marketCapChange24hPct}%
            </span>
            ) · SOL Dom {globalSnapshot.solDominancePct}%
          </span>
        </div>

        <div className="mb-4">
          <ResearchExportButtons
            fileName="solpulse-narrative-rotation.csv"
            getCsv={() => narrativesToCsv(narratives)}
            getMarkdown={() => narrativesToMarkdown(narratives)}
          />
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#080C14]/80 p-4 space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
            Automated Editorial Market Thesis — What The Numbers Mean
          </div>
          <ul className="space-y-2 text-sm text-slate-200 leading-relaxed">
            {editorialThesis.map((line, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0E1523] p-5">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            Leading Narrative (24h)
          </div>
          <div className="text-lg font-bold text-white mt-1.5 truncate">
            {highlights.topGainingNarrative?.name ?? '—'}
          </div>
          <div className="text-sm font-semibold text-emerald-400 mt-0.5">
            {(highlights.topGainingNarrative?.change24hPct ?? 0) >= 0 ? '+' : ''}
            {highlights.topGainingNarrative?.change24hPct ?? 0}% · MCap{' '}
            {fmtUsd(highlights.topGainingNarrative?.marketCapUsd ?? 0)}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0E1523] p-5">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            Highest Capital Velocity
          </div>
          <div className="text-lg font-bold text-white mt-1.5 truncate">
            {highlights.highestVelocityNarrative?.name ?? '—'}
          </div>
          <div className="text-sm font-semibold text-amber-300 mt-0.5">
            {highlights.highestVelocityNarrative?.capitalVelocityPct ?? 0}% Vol / MCap ratio
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0E1523] p-5">
          <div className="text-xs text-slate-400">Solana Top-30 24h Volume</div>
          <div className="text-2xl font-extrabold text-white mt-1.5">
            {fmtUsd(highlights.totalSolanaEcoVolume24h)}
          </div>
          <div className="text-xs text-sky-300 mt-0.5">
            Top 7d mover: ${highlights.topSolana7dMover?.symbol ?? 'SOL'} (
            {(highlights.topSolana7dMover?.change7dPct ?? 0) >= 0 ? '+' : ''}
            {highlights.topSolana7dMover?.change7dPct ?? 0}%)
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0E1523] p-5">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-sky-400" />
            Solana Mainnet Telemetry
          </div>
          <div className="text-2xl font-extrabold text-sky-300 mt-1.5">
            {telemetry && telemetry.tps > 0 ? `${telemetry.tps.toLocaleString()} TPS` : 'Live RPC'}
          </div>
          <div className="text-xs text-slate-400 mt-0.5 font-mono">
            {telemetry && telemetry.epoch > 0
              ? `Epoch ${telemetry.epoch} (${telemetry.epochProgressPct}%)`
              : 'Solana Mainnet-Beta'}
          </div>
        </div>
      </section>

      {/* Dual Charts: 24h Momentum & Capital Velocity */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0E1523] p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-white">Sector 24h Market-Cap Momentum (%)</h2>
            <p className="text-xs text-slate-400">
              Which Web3 &amp; Solana sectors are attracting inflows vs pulling back today
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={narratives}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <XAxis type="number" stroke="#64748B" fontSize={11} tickFormatter={(v) => `${v}%`} />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#94A3B8"
                  fontSize={11}
                  width={130}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#080C14',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    fontSize: '12px'
                  }}
                  formatter={(v: number) => [`${v >= 0 ? '+' : ''}${v}%`, '24h Change']}
                />
                <Bar dataKey="change24hPct" radius={[0, 6, 6, 0]}>
                  {narratives.map((entry) => (
                    <Cell
                      key={entry.id}
                      fill={entry.change24hPct >= 0 ? '#10B981' : '#FB7185'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0E1523] p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-white">
              Capital Velocity (24h Volume / Market Cap %)
            </h2>
            <p className="text-xs text-slate-400">
              High turnover highlights where active traders are concentrating right now
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={narratives
                  .slice()
                  .sort((a, b) => b.capitalVelocityPct - a.capitalVelocityPct)}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <XAxis type="number" stroke="#64748B" fontSize={11} tickFormatter={(v) => `${v}%`} />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#94A3B8"
                  fontSize={11}
                  width={130}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#080C14',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    fontSize: '12px'
                  }}
                  formatter={(v: number) => [`${v}%`, 'Vol / MCap']}
                />
                <Bar dataKey="capitalVelocityPct" fill="#F59E0B" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Solana Ecosystem Leaders with 7d Sparklines */}
      <section className="rounded-2xl border border-slate-800 bg-[#0E1523] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white">
              Solana Ecosystem Leaders &amp; 7-Day Trend Sparklines
            </h2>
            <p className="text-xs text-slate-400">
              Click &ldquo;Embed Chart&rdquo; on any asset to generate a live newsletter widget
            </p>
          </div>
          <span className="text-xs text-slate-500">Top {leaders.length} by Market Cap</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#0B101B] text-slate-400 uppercase text-[11px]">
              <tr>
                <th className="px-5 py-3">Asset</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">24h %</th>
                <th className="px-4 py-3">7d %</th>
                <th className="px-4 py-3">Market Cap</th>
                <th className="px-4 py-3">24h Volume</th>
                <th className="px-4 py-3">7d Sparkline</th>
                <th className="px-4 py-3 text-right">Writer Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {leaders.slice(0, 15).map((coin) => {
                const sparkData = coin.sparkline7d.map((p, i) => ({ i, p }));
                const strokeColor = coin.change7dPct >= 0 ? '#10B981' : '#FB7185';
                return (
                  <tr key={coin.id} className="hover:bg-slate-800/30">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={coin.image}
                          alt={coin.symbol}
                          className="w-7 h-7 rounded-full bg-slate-800 object-cover"
                        />
                        <div>
                          <div className="font-bold text-white">{coin.symbol}</div>
                          <div className="text-[11px] text-slate-400">{coin.name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-200">
                      ${coin.priceUsd >= 1 ? coin.priceUsd.toLocaleString(undefined, { maximumFractionDigits: 2 }) : coin.priceUsd.toFixed(5)}
                    </td>
                    <td
                      className={`px-4 py-3 font-semibold ${
                        coin.change24hPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {coin.change24hPct >= 0 ? '+' : ''}
                      {coin.change24hPct}%
                    </td>
                    <td
                      className={`px-4 py-3 font-semibold ${
                        coin.change7dPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {coin.change7dPct >= 0 ? '+' : ''}
                      {coin.change7dPct}%
                    </td>
                    <td className="px-4 py-3 text-slate-300">{fmtUsd(coin.marketCapUsd)}</td>
                    <td className="px-4 py-3 text-slate-300">{fmtUsd(coin.volume24hUsd)}</td>
                    <td className="px-4 py-3 w-32">
                      {sparkData.length > 2 ? (
                        <div className="h-9 w-28">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={sparkData}>
                              <Line
                                type="monotone"
                                dataKey="p"
                                stroke={strokeColor}
                                strokeWidth={1.75}
                                dot={false}
                                isAnimationActive={false}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenEmbedBySearch(coin.symbol)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-200 text-xs font-semibold px-3 py-1.5 transition"
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        Embed Chart
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
