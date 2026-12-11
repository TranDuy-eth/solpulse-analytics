'use client';

import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';

export const utilityButtonClass = 'inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0E1523] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400';

interface CopyButtonProps {
  label: string;
  getText: () => string;
}

export function CopyButton({ label, getText }: CopyButtonProps) {
  const [status, setStatus] = useState<{ copied: boolean } | null>(null);

  useEffect(() => {
    if (!status?.copied) return;
    const timeout = window.setTimeout(() => setStatus(null), 2200);
    return () => window.clearTimeout(timeout);
  }, [status]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getText());
      setStatus({ copied: true });
    } catch {
      setStatus({ copied: false });
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={handleCopy} className={utilityButtonClass}>
        {status?.copied
          ? <Check aria-hidden="true" className="h-3.5 w-3.5 text-emerald-400" />
          : <Copy aria-hidden="true" className="h-3.5 w-3.5" />}
        {label}
      </button>
      <span role="status" className={status?.copied === false ? 'text-xs text-rose-300' : 'sr-only'}>
        {status && (status.copied ? 'Copied to clipboard.' : 'Clipboard unavailable.')}
      </span>
    </div>
  );
}
