'use client';

import React, { useState } from 'react';
import { Check, Code2, Copy, ExternalLink, Search, Sun, Moon } from 'lucide-react';

export const EMBED_PRESETS = [
  { symbol: 'JUP', mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN' },
  { symbol: 'BONK', mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263' },
  { symbol: 'WIF', mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm' },
  { symbol: 'PYTH', mint: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3' },
  { symbol: 'RAY', mint: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R' }
];

interface EmbedStudioViewProps {
  selectedMint: string;
  onSelectMint: (mint: string) => void;
}

export function EmbedStudioView({ selectedMint, onSelectMint }: EmbedStudioViewProps) {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [showLiquidity, setShowLiquidity] = useState(true);
  const [showHolders, setShowHolders] = useState(true);
  const [showVolume, setShowVolume] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<
    Array<{ mint: string; symbol: string; name: string; liquidityUsd: number }>
  >([]);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const queryParams = new URLSearchParams({
    theme,
    liq: showLiquidity ? '1' : '0',
    holders: showHolders ? '1' : '0',
    vol: showVolume ? '1' : '0'
  }).toString();

  const embedPath = `/embed/${encodeURIComponent(selectedMint)}?${queryParams}`;
  const fullEmbedUrl = `${origin}${embedPath}`;
  const iframeSnippet = `<iframe src="${fullEmbedUrl}" width="100%" height="360" style="border:0;border-radius:16px;overflow:hidden;" loading="lazy" title="SolPulse Live Token Chart"></iframe>`;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    if (q.length >= 32 && q.length <= 48 && !q.includes(' ')) {
      onSelectMint(q);
      setSearchResults([]);
      return;
    }
    const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
    const data = (await res.json()) as {
      results?: Array<{ mint: string; symbol: string; name: string; liquidityUsd: number }>;
    };
    setSearchResults(data.results ?? []);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-purple-500/30 bg-gradient-to-br from-[#131C2E] via-[#0E1523] to-[#0B101B] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2">
            <Code2 className="w-5 h-5 text-purple-400" />
            <h1 className="text-xl sm:text-2xl font-bold text-white">
              Live Chart Embed Studio for Writers &amp; Newsletters
            </h1>
          </div>
          <a
            href={embedPath}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-semibold text-purple-300 hover:text-white inline-flex items-center gap-1"
          >
            Open Standalone Widget <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
        <p className="text-sm text-slate-300">
          Drop self-updating CoinGecko price, liquidity, and holder widgets into Substack, Mirror,
          Ghost, or Notion. Charts keep updating live long after your article is published.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Controls */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0E1523] p-5 space-y-5">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-2">
              1. Pick or Search a Solana Token
            </label>
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Symbol or mint address..."
                  className="w-full rounded-xl bg-[#080C14] border border-slate-700 pl-9 pr-3 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-400"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-purple-500 hover:bg-purple-400 text-white text-xs font-semibold px-3.5 py-2"
              >
                Find
              </button>
            </form>

            {searchResults.length > 0 && (
              <div className="mt-2 rounded-xl border border-slate-700 bg-[#080C14] divide-y divide-slate-800 max-h-44 overflow-y-auto">
                {searchResults.map((r) => (
                  <button
                    key={r.mint}
                    type="button"
                    onClick={() => {
                      onSelectMint(r.mint);
                      setSearchResults([]);
                    }}
                    className="w-full px-3 py-2 text-left text-xs hover:bg-slate-800 flex items-center justify-between"
                  >
                    <span className="font-semibold text-white">
                      {r.symbol} <span className="text-slate-400 font-normal">{r.name}</span>
                    </span>
                    <span className="text-slate-400 font-mono">
                      ${Math.round(r.liquidityUsd).toLocaleString()}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 mt-3">
              {EMBED_PRESETS.map((p) => (
                <button
                  key={p.mint}
                  type="button"
                  data-embed-preset={p.symbol}
                  onClick={() => onSelectMint(p.mint)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition ${
                    selectedMint === p.mint
                      ? 'bg-purple-500/20 border-purple-400 text-purple-200'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {p.symbol}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 space-y-3">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              2. Widget Theme &amp; Metrics
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-theme-btn="dark"
                onClick={() => setTheme('dark')}
                className={`rounded-xl py-2 px-3 text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                  theme === 'dark'
                    ? 'bg-slate-800 border-purple-400 text-white'
                    : 'bg-[#080C14] border-slate-800 text-slate-400'
                }`}
              >
                <Moon className="w-3.5 h-3.5" /> Dark Editorial
              </button>
              <button
                type="button"
                data-theme-btn="light"
                onClick={() => setTheme('light')}
                className={`rounded-xl py-2 px-3 text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                  theme === 'light'
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-[#080C14] border-slate-800 text-slate-400'
                }`}
              >
                <Sun className="w-3.5 h-3.5" /> Light Paper
              </button>
            </div>

            <div className="flex flex-wrap gap-3 pt-1 text-xs text-slate-300">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showLiquidity}
                  onChange={(e) => setShowLiquidity(e.target.checked)}
                  className="accent-purple-400"
                />
                Pool Liquidity
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showHolders}
                  onChange={(e) => setShowHolders(e.target.checked)}
                  className="accent-purple-400"
                />
                Holder Count
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showVolume}
                  onChange={(e) => setShowVolume(e.target.checked)}
                  className="accent-purple-400"
                />
                24h Volume
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 space-y-2.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              3. Copy Drop-In HTML Embed
            </label>
            <pre className="rounded-xl bg-[#080C14] border border-slate-800 p-3 text-[11px] font-mono text-purple-200 overflow-x-auto whitespace-pre-wrap break-all">
              {iframeSnippet}
            </pre>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(iframeSnippet);
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 1800);
                }}
                className="flex-1 rounded-xl bg-purple-500 hover:bg-purple-400 text-white text-xs font-semibold py-2.5 flex items-center justify-center gap-1.5"
              >
                {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedCode ? 'Copied <iframe> Code' : 'Copy <iframe> Code'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(fullEmbedUrl);
                  setCopiedUrl(true);
                  setTimeout(() => setCopiedUrl(false), 1800);
                }}
                className="rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-3.5 py-2.5"
              >
                {copiedUrl ? 'Copied URL' : 'Copy URL'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Live Iframe Preview */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0E1523] p-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-white">Live Newsletter Iframe Preview</span>
            <span className="font-mono text-[11px] text-slate-500">
              CSP: frame-ancestors * (Substack / Mirror ready)
            </span>
          </div>
          <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#080C14]">
            <iframe
              key={embedPath}
              src={embedPath}
              title="SolPulse Live Chart Preview"
              className="w-full h-[360px] border-0"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
