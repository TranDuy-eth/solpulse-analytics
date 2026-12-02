'use client';

import React, { useEffect, useState } from 'react';
import { Check, Code2, Copy, FileText, Lock, Loader2, Sparkles, Zap } from 'lucide-react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { Transaction } from '@solana/web3.js';
import type { DigestApiResponse } from '@/lib/types';

interface BlinkPreviewData {
  icon: string;
  title: string;
  description: string;
  links?: {
    actions?: Array<{ label: string; href: string }>;
  };
}

interface DigestBlinkViewProps {
  digest: DigestApiResponse;
}

export function DigestBlinkView({ digest }: DigestBlinkViewProps) {
  const { publicKey, sendTransaction } = useWallet();
  const { connection } = useConnection();

  const [copiedThread, setCopiedThread] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);
  const [copiedBlink, setCopiedBlink] = useState(false);
  const [showBlinkJson, setShowBlinkJson] = useState(false);
  const [blinkData, setBlinkData] = useState<BlinkPreviewData | null>(null);

  const [publishing, setPublishing] = useState(false);
  const [txSig, setTxSig] = useState<string | null>(null);
  const [txErr, setTxErr] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/actions/digest')
      .then((r) => r.json())
      .then((d: BlinkPreviewData) => setBlinkData(d))
      .catch(() => setBlinkData(null));
  }, []);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const blinkUrl = `https://dial.to/?action=solana-action:${encodeURIComponent(
    `${origin}/api/actions/digest`
  )}`;

  const handlePublishProof = async () => {
    setTxErr(null);
    setTxSig(null);
    if (!publicKey) {
      setTxErr('Connect a Solana wallet at the top right to timestamp this digest on-chain.');
      return;
    }
    setPublishing(true);
    try {
      const res = await fetch('/api/publish-proof', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          account: publicKey.toBase58(),
          contentHash: digest.contentHash,
          date: digest.date
        })
      });
      const data = (await res.json()) as { transaction?: string; error?: string };
      if (!res.ok || !data.transaction) throw new Error(data.error || 'Failed to create proof');

      const raw = Uint8Array.from(atob(data.transaction), (c) => c.charCodeAt(0));
      const tx = Transaction.from(raw);
      const sig = await sendTransaction(tx, connection);
      setTxSig(sig);
    } catch (err) {
      setTxErr(err instanceof Error ? err.message : 'Transaction rejected');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-[#131C2E] via-[#0E1523] to-[#0B101B] p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            Automated Media Digest, Proof-of-Publish &amp; Solana Blink
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Daily 5-tweet X thread &amp; Markdown brief compiled from live CoinGecko metrics,
            anchored on Solana via SHA-256 Memo proof and shareable as a Blink.
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#080C14] px-3.5 py-2 text-xs font-mono text-slate-300 shrink-0">
          Digest Date: <span className="text-amber-300 font-bold">{digest.date}</span>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Auto-Generated X Thread + Newsletter */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#0E1523] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-sky-400" />
                Ready-to-Post X (Twitter) Thread
              </h2>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(digest.tweets.join('\n\n---\n\n'));
                  setCopiedThread(true);
                  setTimeout(() => setCopiedThread(false), 1800);
                }}
                className="rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-200 text-xs font-semibold px-3 py-1.5 inline-flex items-center gap-1.5"
              >
                {copiedThread ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedThread ? 'Copied Thread' : 'Copy 5-Tweet Thread'}
              </button>
            </div>

            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {digest.tweets.map((tweet, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-800 bg-[#080C14] p-3.5 text-xs sm:text-sm text-slate-200 whitespace-pre-line leading-relaxed"
                >
                  {tweet}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0E1523] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">Markdown Newsletter Brief</h2>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(digest.markdown);
                  setCopiedMd(true);
                  setTimeout(() => setCopiedMd(false), 1800);
                }}
                className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold px-3 py-1.5 inline-flex items-center gap-1.5"
              >
                {copiedMd ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedMd ? 'Copied Markdown' : 'Copy Markdown'}
              </button>
            </div>
            <pre className="rounded-xl border border-slate-800 bg-[#080C14] p-3.5 text-[11px] font-mono text-slate-300 whitespace-pre-wrap max-h-56 overflow-y-auto">
              {digest.markdown}
            </pre>
          </div>
        </div>

        {/* Right: On-Chain Proof-of-Publish + Live Solana Blink Card */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#0E1523] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-400" />
                On-Chain Proof-of-Publish (Solana Memo)
              </h2>
              <span className="text-[11px] font-mono text-slate-400">SHA-256 Digest</span>
            </div>
            <div className="rounded-xl bg-[#080C14] border border-slate-800 p-3 font-mono text-xs text-amber-300 break-all">
              {digest.contentHash}
            </div>
            <button
              type="button"
              onClick={handlePublishProof}
              disabled={publishing}
              className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm py-2.5 transition flex items-center justify-center gap-2"
            >
              {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
              Timestamp Digest Hash on Solana
            </button>
            {(txSig || txErr) && (
              <div className="text-xs rounded-lg border border-slate-800 bg-[#080C14] p-2.5 text-amber-200">
                {txSig ? `Confirmed! Signature: ${txSig}` : txErr}
              </div>
            )}
          </div>

          {/* Solana Actions v2 Blink Card */}
          <div className="rounded-2xl border border-slate-800 bg-[#0E1523] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-purple-400" />
                Live Solana Action / Blink
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowBlinkJson((v) => !v)}
                  className="rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 px-2.5 py-1 inline-flex items-center gap-1"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  {showBlinkJson ? 'Hide JSON' : 'Inspect JSON'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(blinkUrl);
                    setCopiedBlink(true);
                    setTimeout(() => setCopiedBlink(false), 1800);
                  }}
                  className="rounded-lg bg-purple-500 hover:bg-purple-400 text-white text-xs font-semibold px-2.5 py-1 inline-flex items-center gap-1"
                >
                  {copiedBlink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy Blink
                </button>
              </div>
            </div>

            {blinkData ? (
              <div className="rounded-2xl border border-slate-700/80 bg-[#080C14] overflow-hidden">
                <div className="p-5 bg-gradient-to-r from-[#0E1523] to-purple-950/30 flex items-center gap-4 border-b border-slate-800">
                  <img
                    src={blinkData.icon}
                    alt="SolPulse Blink"
                    className="w-14 h-14 rounded-xl border border-slate-700"
                  />
                  <div>
                    <div className="text-[10px] font-mono text-purple-300">
                      {origin.replace(/^https?:\/\//, '')} · Solana Action v2.1.3
                    </div>
                    <h3 className="text-sm font-bold text-white mt-0.5">{blinkData.title}</h3>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <p className="text-xs text-slate-300 leading-relaxed">{blinkData.description}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(blinkData.links?.actions ?? []).map((act, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => navigator.clipboard.writeText(blinkUrl)}
                        className={`rounded-xl py-2 px-3 text-xs font-bold transition ${
                          i === 0
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                            : 'bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-200'
                        }`}
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-44 flex items-center justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-purple-400" />
              </div>
            )}

            {showBlinkJson && blinkData && (
              <pre className="rounded-xl border border-slate-800 bg-[#080C14] p-3 text-[11px] font-mono text-emerald-300 max-h-60 overflow-y-auto">
                {JSON.stringify(blinkData, null, 2)}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
