import type { LaunchpadSurvivalReport, NarrativeMetric } from './analytics';

type TableCell = string | number;

function toCsv(headers: string[], rows: TableCell[][]): string {
  return [headers, ...rows].map((row) => row.map((cell) => {
    if (typeof cell === 'number') return String(cell);

    // Keep third-party labels from being interpreted as spreadsheet formulas.
    const value = /^[\t\r\n]|^\s*[=+@-]/.test(cell) ? `'${cell}` : cell;
    return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  }).join(',')).join('\r\n');
}

function toMarkdown(headers: string[], rows: TableCell[][]): string {
  const renderRow = (row: TableCell[]) => `| ${row.map((cell) => String(cell)
    .replace(/\r\n|[\r\n]/g, ' ')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/[\\|`*_~\[\]]/g, '\\$&')).join(' | ')} |`;

  return [renderRow(headers), renderRow(headers.map(() => '---')), ...rows.map(renderRow)].join('\n');
}

const narrativeHeaders = [
  'Narrative ID', 'Narrative', 'Market Cap (USD)', '24h Volume (USD)',
  '24h Market Cap Change (%)', 'Capital Velocity (%)'
];

function narrativeRows(narratives: NarrativeMetric[]): TableCell[][] {
  return narratives.map((narrative) => [
    narrative.id, narrative.name, narrative.marketCapUsd, narrative.volume24hUsd,
    narrative.change24hPct, narrative.capitalVelocityPct
  ]);
}

export function narrativesToCsv(narratives: NarrativeMetric[]): string {
  return toCsv(narrativeHeaders, narrativeRows(narratives));
}

export function narrativesToMarkdown(narratives: NarrativeMetric[]): string {
  return toMarkdown(narrativeHeaders, narrativeRows(narratives));
}

const survivalHeaders = [
  'Cohort Type', 'Cohort', 'Pools', '$25K+ Pools', '$25K+ Retention (%)',
  '$100K+ Pools', '$100K+ Retention (%)', 'Median Liquidity (USD)',
  '24h Volume (USD)', 'Avg. Buy Ratio (%)', 'Volume / Liquidity'
];

function survivalRows(report: LaunchpadSurvivalReport): TableCell[][] {
  return [
    [
      'Overall', 'All pools', report.totalPoolsAnalyzed, '', report.overallSurvived25kPct,
      '', report.overallSurvived100kPct, report.overallMedianLiquidityUsd, '', '', ''
    ],
    ...report.launchpads.map((cohort) => [
      'Launchpad', cohort.launchpad, cohort.poolCount, cohort.survived25kCount, cohort.survived25kPct,
      cohort.survived100kCount, cohort.survived100kPct, cohort.medianLiquidityUsd,
      cohort.totalVolume24hUsd, cohort.avgBuyRatioPct, cohort.volumeToLiquidityRatio
    ]),
    ...report.ageCohorts.map((cohort) => [
      'Pool age', cohort.bucket, cohort.poolCount, '', cohort.survived25kPct, '', '',
      cohort.medianLiquidityUsd, cohort.totalVolume24hUsd, '', ''
    ])
  ];
}

export function launchpadSurvivalToCsv(report: LaunchpadSurvivalReport): string {
  return toCsv(survivalHeaders, survivalRows(report));
}

export function launchpadSurvivalToMarkdown(report: LaunchpadSurvivalReport): string {
  return toMarkdown(survivalHeaders, survivalRows(report));
}
