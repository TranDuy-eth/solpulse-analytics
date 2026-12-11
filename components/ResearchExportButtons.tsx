'use client';

import { Download } from 'lucide-react';
import { CopyButton, utilityButtonClass } from './CopyButton';

interface ResearchExportButtonsProps {
  fileName: string;
  getCsv: () => string;
  getMarkdown: () => string;
}

export function ResearchExportButtons({ fileName, getCsv, getMarkdown }: ResearchExportButtonsProps) {
  const downloadCsv = () => {
    const blob = new Blob([getCsv()], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={downloadCsv} className={utilityButtonClass}>
        <Download aria-hidden="true" className="h-3.5 w-3.5" />
        Export CSV
      </button>
      <CopyButton label="Copy Markdown Table" getText={getMarkdown} />
    </div>
  );
}
