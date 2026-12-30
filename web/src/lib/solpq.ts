/** Reads the SolPQ index by nyk (https://solpq.xyz). Works on the live feed and on our saved copy. */
export const SOLPQ_SITE = 'https://solpq.xyz';
export const SOLPQ_FEED = `${SOLPQ_SITE}/data.json`;

export interface SolpqRepo {
  name: string;
  repo: string;
  short_sha: string;
  score: number;
  source_only?: boolean;
  no_reader?: unknown;
  runtime_status: string;
  pq_runtime_points?: number;
  checks: Record<string, { status: string } | undefined>;
}

export interface SolpqFeed {
  generated_at: string;
  repos: SolpqRepo[];
}

export type SolpqTrack = 'transactions' | 'programs';

const CHECK_LABELS: Record<string, string> = {
  off_curve: 'New address types',
  wire_limit: 'Transaction size',
  crypto_assumptions: 'Signature type',
  txv2_config: 'Fee settings',
  sdk_readiness: 'SDK version',
};

export function isSolpqFeed(d: unknown): d is SolpqFeed {
  const f = d as SolpqFeed | null;
  return Boolean(
    f && !Number.isNaN(Date.parse(f.generated_at)) && Array.isArray(f.repos) && f.repos.length >= 100
      && f.repos.every((r) => typeof r?.repo === 'string' && typeof r.name === 'string' && Number.isFinite(r.score) && r.checks),
  );
}

/** Ranks one track. Equal scores share a place, because the score is all we know. */
export function rankSolpq(repos: SolpqRepo[], track: SolpqTrack) {
  const rows = repos
    .filter((r) => (track === 'programs') === (r.source_only === true))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  let place = 0;
  return rows.map((r, i) => {
    if (i === 0 || rows[i - 1].score !== r.score) place = i + 1;
    return { ...r, place, tied: rows[i - 1]?.score === r.score || rows[i + 1]?.score === r.score };
  });
}

export function solpqStats(repos: SolpqRepo[]) {
  const tx = repos.filter((r) => r.source_only !== true);
  const tested = tx.filter((r) => ['PASSED', 'PARTIAL', 'FAILED'].includes(r.runtime_status));
  return {
    total: repos.length,
    tested: tested.length,
    passed: tested.filter((r) => r.runtime_status === 'PASSED').length,
    signing: tx.filter((r) => (r.pq_runtime_points ?? 0) > 0).length,
    ready: tx.filter((r) => r.score === 100).length,
  };
}

export function solpqGaps(r: SolpqRepo, status: 'FAIL' | 'PARTIAL'): string[] {
  return Object.entries(CHECK_LABELS)
    .filter(([key]) => r.checks[key]?.status === status)
    .map(([, label]) => label);
}

export function v2Result(r: SolpqRepo): string {
  if (r.runtime_status === 'PASSED') return 'Passed';
  if (r.runtime_status === 'PARTIAL') return 'Partly';
  if (r.runtime_status === 'FAILED') return 'Failed';
  return r.no_reader ? 'Nothing to test' : 'Not tested';
}
