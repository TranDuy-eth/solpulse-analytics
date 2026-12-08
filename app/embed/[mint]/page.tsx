'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Loader2 } from 'lucide-react';
import type { EmbedTokenResponse } from '@/lib/types';

function fmtPrice(p: number): string {
  if (!Number.isFinite(p) || p <= 0) return '$0.00';
  if (p >= 1) return `$${p.toLocaleString(undefined, { maximumFractionDigits: 4 })}`;
  if (p >= 0.0001) return `$${p.toFixed(6)}`;
  return `$${p.toExponential(3)}`;
}

function fmtCompact(v: number): string {
  if (!Number.isFinite(v) || v <= 0) return '$0';
  if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
}

export default function EmbedWidgetPage() {
  const params = useParams<{ mint: string }>();
  const searchParams = useSearchParams();
  const mint = params?.mint || 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN';

  const isLight = searchParams.get('theme') === 'light';
  const showLiq = searchParams.get('liq') !== '0';
  const showHolders = searchParams.get('holders') !== '0';
  const showVol = searchParams.get('vol') !== '0';

  const [data, setData] = useState<EmbedTokenResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/embed-token/${encodeURIComponent(mint)}`)
      .then((r) => r.json())
      .then((d: EmbedTokenResponse & { error?: string }) => {
        if (!active) return;
        if (d.error) setError(d.error);
        else setData(d);
      })
      .catch(() => {
        if (active) setError('Unable to load widget data');
      });
    return () => {
      active = false;
    };
  }, [mint]);

  if (error) {
    return (
      <div
        className={`h-screen flex items-center justify-center p-4 text-sm ${
          isLight ? 'bg-stone-50 text-rose-700' : 'bg-[#080C14] text-rose-300'
        }`}
      >
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div
        className={`h-screen flex items-center justify-center ${
          isLight ? 'bg-stone-50 text-slate-700' : 'bg-[#080C14] text-slate-300'
        }`}
      >
        <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
      </div>
    );
  }

  const positive = data.priceChange24hPct >= 0;
  const strokeColor = positive ? '#10B981' : '#F43F5E';

  return (
    <div
      className={`min-h-screen p-4 sm:p-5 flex flex-col justify-between ${
        isLight ? 'bg-[#FAF8F5] text-slate-900' : 'bg-[#080C14] text-slate-100'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {data.imageUrl ? (
            <img
              src={data.imageUrl}
              alt={data.symbol}
              className="w-9 h-9 rounded-full object-cover border border-slate-500/20"
            />
          ) : null}
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-base">{data.name}</span>
              <span className={`text-xs font-mono ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                ${data.symbol}
              </span>
            </div>
            <div className="text-[11px] opacity-70">{data.poolName} · 24h Live</div>
          </div>
        </div>

        <div className="text-right">
          <div className="text-lg font-extrabold">{fmtPrice(data.priceUsd)}</div>
          <div className={`text-xs font-bold ${positive ? 'text-emerald-500' : 'text-rose-500'}`}>
            {positive ? '+' : ''}
            {data.priceChange24hPct.toFixed(2)}% (24h)
          </div>
        </div>
      </div>

      <div className="h-44 w-full my-3">
        {data.ohlcv.length > 1 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.ohlcv}>
              <defs>
                <linearGradient id="embedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={strokeColor} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={strokeColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="timeLabel"
                stroke={isLight ? '#94A3B8' : '#475569'}
                fontSize={10}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                domain={['auto', 'auto']}
                stroke={isLight ? '#94A3B8' : '#475569'}
                fontSize={10}
                tickLine={false}
                axisLine={false}
                width={58}
                tickFormatter={(v: number) => fmtPrice(v)}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: isLight ? '#FFFFFF' : '#0E1523',
                  borderColor: isLight ? '#E2E8F0' : '#334155',
                  borderRadius: '0.5rem',
                  fontSize: '11px'
                }}
                formatter={(v: number) => [fmtPrice(v), 'Price']}
              />
              <Area
                type="monotone"
                dataKey="close"
                stroke={strokeColor}
                strokeWidth={2}
                fill="url(#embedGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-xs opacity-60">
            24h candle data unavailable for this pool.
          </div>
        )}
      </div>

      <div
        className={`pt-3 border-t flex flex-wrap items-center justify-between gap-2 text-xs ${
          isLight ? 'border-slate-200 text-slate-600' : 'border-slate-800 text-slate-400'
        }`}
      >
        <div className="flex flex-wrap items-center gap-3">
          {showLiq && (
            <span>
              Liq: <strong className={isLight ? 'text-slate-900' : 'text-white'}>{fmtCompact(data.liquidityUsd)}</strong>
            </span>
          )}
          {showVol && (
            <span>
              24h Vol: <strong className={isLight ? 'text-slate-900' : 'text-white'}>{fmtCompact(data.volume24hUsd)}</strong>
            </span>
          )}
          {showHolders && data.holdersCount && (
            <span>
              Holders: <strong className={isLight ? 'text-slate-900' : 'text-white'}>{data.holdersCount.toLocaleString()}</strong>
            </span>
          )}
        </div>
        <span className="text-[10px] font-mono opacity-85">
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:opacity-100"
          >
            Powered by CoinGecko API
          </a>{' '}
          · SolPulse
        </span>
      </div>
    </div>
  );
}
