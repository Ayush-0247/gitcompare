import { LeaderboardEntry } from '@/types/analytics';

export type LeaderboardExportRow = LeaderboardEntry & { rank: number };

const CSV_HEADERS = [
  'rank',
  'username',
  'score',
  'stars',
  'followers',
  'repos',
  'contributions',
  'addedAt',
] as const;

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Guard string values against spreadsheet formula injection and quote a CSV
 * field when it contains a comma, quote, or line break (RFC 4180).
 */
export function escapeCsvField(value: string | number): string {
  const raw = String(value);
  const text =
    typeof value === 'string' && FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * `ranks` is keyed by lower-cased username, as returned by `computeLeaderboardRanks`.
 * Entries without a rank there are numbered by their position.
 */
export function toLeaderboardExportRows(
  entries: LeaderboardEntry[],
  ranks?: Map<string, number>,
): LeaderboardExportRow[] {
  return entries.map((entry, index) => ({
    rank: ranks?.get(entry.username.toLowerCase()) ?? index + 1,
    ...entry,
  }));
}

export function leaderboardToCsv(
  entries: LeaderboardEntry[],
  ranks?: Map<string, number>,
): string {
  const rows = toLeaderboardExportRows(entries, ranks);
  const header = CSV_HEADERS.join(',');
  const body = rows.map((row) =>
    CSV_HEADERS.map((key) => escapeCsvField(row[key])).join(',')
  );
  return [header, ...body].join('\r\n');
}

export function leaderboardToJson(
  entries: LeaderboardEntry[],
  ranks?: Map<string, number>,
): string {
  return JSON.stringify(toLeaderboardExportRows(entries, ranks), null, 2);
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function leaderboardExportFilename(extension: 'csv' | 'json'): string {
  const stamp = new Date().toISOString().slice(0, 10);
  return `gitcompare-leaderboard-${stamp}.${extension}`;
}
