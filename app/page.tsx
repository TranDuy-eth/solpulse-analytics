'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { CopyButton } from '@/components/CopyButton';
import { Header, type SolPulseTab } from '@/components/Header';
import { NarrativeRotationView } from '@/components/NarrativeRotationView';
import { LaunchpadSurvivalView } from '@/components/LaunchpadSurvivalView';
import { EMBED_PRESETS, EmbedStudioView } from '@/components/EmbedStudioView';
import { DigestBlinkView } from '@/components/DigestBlinkView';
import type { SolanaTelemetry } from '@/lib/solana';
import type { DigestApiResponse, NarrativesApiResponse, SurvivalApiResponse } from '@/lib/types';

export default function SolPulseHomePage() {
  const [activeTab, setActiveTab] = useState<SolPulseTab>('narratives');
  const [selectedMint, setSelectedMint] = useState<string>(EMBED_PRESETS[0].mint);

  const [narratives, setNarratives] = useState<NarrativesApiResponse | null>(null);
  const [survival, setSurvival] = useState<SurvivalApiResponse | null>(null);
  const [digest, setDigest] = useState<DigestApiResponse | null>(null);
  const [telemetry, setTelemetry] = useState<SolanaTelemetry | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [dataTier, setDataTier] = useState<string>('CoinGecko Public + Onchain API');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    const mint = params.get('mint')?.trim();
    if (tab === 'narratives' || tab === 'survival' || tab === 'embed' || tab === 'digest') {
      setActiveTab(tab);
    }
    if (mint) setSelectedMint(mint);
  }, []);

  const getShareableViewLink = () => {
    const url = new URL('/', window.location.origin);
    url.searchParams.set('tab', activeTab);
    if (activeTab === 'embed') url.searchParams.set('mint', selectedMint);
    return url.href;
  };

  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      setLoading(true);
      setError(null);
      try {
        const [narRes, survRes, telRes, digRes] = await Promise.all([
          fetch('/api/narratives'),
          fetch('/api/survival'),
          fetch('/api/telemetry'),
          fetch('/api/digest')
        ]);

        const [narData, survData, telData, digData] = await Promise.all([
          narRes.json() as Promise<NarrativesApiResponse & { error?: string }>,
          survRes.json() as Promise<SurvivalApiResponse & { error?: string }>,
          telRes.json() as Promise<SolanaTelemetry>,
          digRes.json() as Promise<DigestApiResponse & { error?: string }>
        ]);

        if (!active) return;
        if (!narRes.ok) throw new Error(narData.error || 'Failed to load narratives');
        if (!survRes.ok) throw new Error(survData.error || 'Failed to load survival cohort');

        setNarratives(narData);
        setSurvival(survData);
        setTelemetry(telData);
        if (digRes.ok) setDigest(digData);
        if (narData.dataTier) setDataTier(narData.dataTier);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load SolPulse intelligence');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAll();
    return () => {
      active = false;
    };
  }, []);

  const handleOpenEmbedBySymbol = async (symbol: string) => {
    const preset = EMBED_PRESETS.find((p) => p.symbol.toUpperCase() === symbol.toUpperCase());
    if (preset) {
      setSelectedMint(preset.mint);
      setActiveTab('embed');
      return;
    }
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(symbol)}`);
      const data = (await res.json()) as { results?: Array<{ mint: string }> };
      if (data.results?.[0]?.mint) {
        setSelectedMint(data.results[0].mint);
      }
    } catch {
      // keep existing mint
    }
    setActiveTab('embed');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#080C14]">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        dataTier={dataTier}
        telemetry={telemetry}
      />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6 sm:py-8">
        <div className="mb-4 flex justify-end">
          <CopyButton label="Copy Shareable View Link" getText={getShareableViewLink} />
        </div>

        {activeTab === 'embed' ? (
          <EmbedStudioView selectedMint={selectedMint} onSelectMint={setSelectedMint} />
        ) : loading ? (
          <div className="rounded-2xl border border-slate-800 bg-[#0E1523] p-14 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
            <p className="text-sm text-slate-300">
              Compiling live CoinGecko sector flows, Solana pool cohorts &amp; Mainnet RPC telemetry...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 flex items-center gap-3 text-rose-200">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        ) : (
          <>
            {activeTab === 'narratives' && narratives && (
              <NarrativeRotationView
                data={narratives}
                telemetry={telemetry}
                onOpenEmbedBySearch={handleOpenEmbedBySymbol}
              />
            )}

            {activeTab === 'survival' && survival && (
              <LaunchpadSurvivalView
                data={survival}
                onSelectMintForEmbed={(mint) => {
                  setSelectedMint(mint);
                  setActiveTab('embed');
                }}
              />
            )}

            {activeTab === 'digest' && digest && <DigestBlinkView digest={digest} />}
          </>
        )}
      </main>

      <footer className="border-t border-slate-800/80 bg-[#080C14] py-5 px-4 text-center text-xs text-slate-500">
        <a
          href="https://www.coingecko.com/en/api"
          target="_blank"
          rel="noopener noreferrer"
          className="text-amber-400 hover:underline font-medium"
        >
          Powered by CoinGecko API
        </a>{' '}
        &amp;{' '}
        <span className="text-slate-300 font-medium">Solana Mainnet RPC</span> · SolPulse
        Analytics, Data &amp; Media Studio · Not financial advice.
      </footer>
    </div>
  );
}
