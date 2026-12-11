'use client';

import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { Activity, Code2, Layers, ShieldCheck } from 'lucide-react';
import { launchpadSurvivalToCsv, launchpadSurvivalToMarkdown } from '@/lib/analytics-exports';
import type { SurvivalApiResponse } from '@/lib/types';
import { ResearchExportButtons } from './ResearchExportButtons';

function fmtUsd(v: number): string {
  if (!Number.isFinite(v) || v <= 0) return '$0';
  if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(0)}K`;
  return `$${v.toFixed(0)}`;
}

interface LaunchpadSurvivalViewProps {
  data: SurvivalApiResponse;
  onSelectMintForEmbed: (mint: string) => void;
}

export function LaunchpadSurvivalView({
  data,
  onSelectMintForEmbed
}: LaunchpadSurvivalViewProps) {
  const [selectedLaunchpad, setSelectedLaunchpad] = useState<string>('ALL');

  const launchpadOptions = ['ALL', ...data.launchpads.map((l) => l.launchpad)];
  const filteredPools =
    selectedLaunchpad === 'ALL'
      ? data.pools
      : data.pools.filter((p) => p.launchpad === selectedLaunchpad);

  return (
    <div className="space-y-6">
      {/* Survival Insights Banner */}
      <section className="rounded-2xl border border-sky-500/30 bg-gradient-to-br from-[#131C2E] via-[#0E1523] to-[#0B101B] p-5 sm:p-7 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-sky-400" />
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Solana Launchpad &amp; DEX Liquidity Survival Study
            </h1>
          </div>
          <span className="text-xs font-mono text-sky-300 bg-sky-500/10 border border-sky-500/30 rounded-full px-3 py-1">
            {data.totalPoolsAnalyzed} Live Pools Sampled
          </span>
        </div>

        <div className="mb-4">
          <ResearchExportButtons
            fileName="solpulse-launchpad-survival.csv"
            getCsv={() => launchpadSurvivalToCsv(data)}
            getMarkdown={() => launchpadSurvivalToMarkdown(data)}
          />
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#080C14]/80 p-4 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-widest text-sky-300">
            Cohort Findings — Where Liquidity Actually Sticks
          </div>
          <ul className="space-y-2 text-sm text-slate-200">
            {data.insights.map((line, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-sky-400 shrink-0" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Top KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0E1523] p-5">
          <div className="text-xs text-slate-400">$25K+ Liquidity Survival</div>
          <div className="text-3xl font-extrabold text-emerald-400 mt-1">
            {data.overallSurvived25kPct}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Across new + trending cohorts</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0E1523] p-5">
          <div className="text-xs text-slate-400">$100K+ Institutional Depth</div>
          <div className="text-3xl font-extrabold text-sky-400 mt-1">
            {data.overallSurvived100kPct}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Pools holding &gt;=$100K reserve</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0E1523] p-5">
          <div className="text-xs text-slate-400">Median Pool Liquidity</div>
          <div className="text-3xl font-extrabold text-amber-300 mt-1">
            {fmtUsd(data.overallMedianLiquidityUsd)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Median reserve across sample</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0E1523] p-5">
          <div className="text-xs text-slate-400">DEX / Launchpad Venues</div>
          <div className="text-3xl font-extrabold text-white mt-1">
            {data.launchpads.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">PumpSwap, Raydium, Meteora, Orca…</div>
        </div>
      </section>

      {/* Chart + Age Cohort Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-[#0E1523] p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-white">
              Liquidity Retention Rate by Launchpad / DEX (%)
            </h2>
            <p className="text-xs text-slate-400">
              Percentage of sampled pools maintaining at least $25K and $100K in reserves
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.launchpads}>
                <XAxis dataKey="launchpad" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickFormatter={(v) => `${v}%`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#080C14',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    fontSize: '12px'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  name="Retained >= $25K (%)"
                  dataKey="survived25kPct"
                  fill="#10B981"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  name="Retained >= $100K (%)"
                  dataKey="survived100kPct"
                  fill="#38BDF8"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0E1523] p-5 space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <Layers className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold text-white">Age Cohort Decay Curve</h2>
          </div>
          <p className="text-xs text-slate-400">
            How median reserve liquidity scales as tokens survive past day 1 and day 30
          </p>

          <div className="space-y-2.5 pt-2">
            {data.ageCohorts.map((cohort) => (
              <div
                key={cohort.bucket}
                className="rounded-xl border border-slate-800 bg-[#080C14] p-3 flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-bold text-white">{cohort.bucket}</div>
                  <div className="text-[11px] text-slate-400">
                    {cohort.poolCount} pools · {cohort.survived25kPct}% &gt;=$25K
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-amber-300">
                    {fmtUsd(cohort.medianLiquidityUsd)}
                  </div>
                  <div className="text-[10px] text-slate-500">Median Liq</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Filterable Live Pools Table */}
      <section className="rounded-2xl border border-slate-800 bg-[#0E1523] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white">Live Tracked Solana Cohort Pools</h2>
            <p className="text-xs text-slate-400">
              Filter by launchpad venue or open any surviving token directly in the Live Embed Studio
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {launchpadOptions.map((lp) => (
              <button
                key={lp}
                type="button"
                onClick={() => setSelectedLaunchpad(lp)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition ${
                  selectedLaunchpad === lp
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {lp}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#0B101B] text-slate-400 uppercase text-[11px]">
              <tr>
                <th className="px-5 py-3">Pool</th>
                <th className="px-4 py-3">Venue</th>
                <th className="px-4 py-3">Age</th>
                <th className="px-4 py-3">Liquidity</th>
                <th className="px-4 py-3">24h Volume</th>
                <th className="px-4 py-3">24h Buy Ratio</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredPools.slice(0, 18).map((pool) => (
                <tr key={pool.address} className="hover:bg-slate-800/30">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      {pool.imageUrl ? (
                        <img
                          src={pool.imageUrl}
                          alt={pool.pairName}
                          className="w-6 h-6 rounded-full bg-slate-800 object-cover"
                        />
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-bold text-slate-400">
                          {pool.pairName.slice(0, 2)}
                        </div>
                      )}
                      <span className="font-semibold text-white">{pool.pairName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{pool.launchpad}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-400">{pool.ageLabel}</td>
                  <td className="px-4 py-3 font-medium text-slate-200">
                    {fmtUsd(pool.liquidityUsd)}
                  </td>
                  <td className="px-4 py-3 text-slate-300">{fmtUsd(pool.volume24hUsd)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`font-semibold ${
                        pool.buyRatio24hPct >= 50 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {pool.buyRatio24hPct}% Buys
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {pool.survived25k ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                        <ShieldCheck className="w-3 h-3" /> Retained &gt;$25K
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-slate-800 border border-slate-700 px-2 py-0.5 text-[11px] text-slate-400">
                        Sub-$25K
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {pool.mint ? (
                      <button
                        type="button"
                        onClick={() => onSelectMintForEmbed(pool.mint!)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-sky-500 hover:text-slate-950 text-slate-200 text-xs font-semibold px-2.5 py-1 transition"
                      >
                        <Code2 className="w-3.5 h-3.5" /> Embed
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
