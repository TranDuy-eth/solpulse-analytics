'use client';

import dynamic from 'next/dynamic';
import { Activity, Code2, Compass, FileText, Radio } from 'lucide-react';
import type { SolanaTelemetry } from '@/lib/solana';

const WalletMultiButton = dynamic(
  () => import('@solana/wallet-adapter-react-ui').then((mod) => mod.WalletMultiButton),
  {
    ssr: false,
    loading: () => (
      <div className="h-9 w-32 rounded-xl bg-slate-800/80 border border-slate-700/60 animate-pulse" />
    )
  }
);

export type SolPulseTab = 'narratives' | 'survival' | 'embed' | 'digest';

interface HeaderProps {
  activeTab: SolPulseTab;
  onTabChange: (tab: SolPulseTab) => void;
  dataTier: string;
  telemetry: SolanaTelemetry | null;
}

export function Header({ activeTab, onTabChange, dataTier, telemetry }: HeaderProps) {
  const tabs: Array<{ id: SolPulseTab; label: string; icon: React.ReactNode }> = [
    { id: 'narratives', label: 'Narrative Rotation', icon: <Compass className="w-4 h-4" /> },
    { id: 'survival', label: 'Launchpad Survival', icon: <Activity className="w-4 h-4" /> },
    { id: 'embed', label: 'Live Embed Studio', icon: <Code2 className="w-4 h-4" /> },
    { id: 'digest', label: 'Media Digest & Blink', icon: <FileText className="w-4 h-4" /> }
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#080C14]/90 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-2.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img src="/icon.svg" alt="SolPulse Logo" className="w-8 h-8 rounded-xl shadow-lg shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-base sm:text-lg font-bold tracking-tight text-white">SolPulse</span>
              <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 text-[10px] font-medium text-amber-300 whitespace-nowrap">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                {dataTier}
              </span>
              {telemetry && telemetry.tps > 0 && (
                <span className="hidden 2xl:inline-flex items-center gap-1 rounded-full bg-sky-500/10 border border-sky-500/30 px-2 py-0.5 text-[10px] font-mono text-sky-300 whitespace-nowrap">
                  <Radio className="w-3 h-3" />
                  {telemetry.tps.toLocaleString()} TPS · Ep {telemetry.epoch}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              Solana Market Intelligence &amp; Live Embeds
            </p>
          </div>
        </div>

        <nav
          aria-label="Primary sections"
          className="flex items-center rounded-xl bg-[#0E1523] p-1 border border-slate-800/90 overflow-x-auto max-w-full shrink-0"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-tab={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <WalletMultiButton />
        </div>
      </div>
    </header>
  );
}
