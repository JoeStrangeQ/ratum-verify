import { useMemo, useState } from 'react';
import { rankSolpq, SOLPQ_SITE, solpqGaps, solpqStats, v2Result, type SolpqFeed, type SolpqTrack } from '../lib/solpq';

const RESULT_COLOR: Record<string, string> = { Passed: 'var(--brand-hi)', Partly: '#fbbf24', Failed: '#f87171' };

const TRACK_NOTE: Record<SolpqTrack, string> = {
  transactions:
    'Wallets, SDKs, validators and apps that handle transactions. Up to 50 points come from source checks and 50 from running tests, including reading V2 transactions, the larger format quantum-safe signatures need.',
  programs:
    'On-chain programs and developer tools. All 100 points come from source checks. A high score means fewer known blockers in the code, not that the program is quantum-safe.',
};

export function QuantumRankings({ feed, onOpenIndex }: { feed: SolpqFeed; onOpenIndex: () => void }) {
  const [track, setTrack] = useState<SolpqTrack>('transactions');
  const [query, setQuery] = useState('');
  const stats = useMemo(() => solpqStats(feed.repos), [feed]);
  const ranked = useMemo(
    () => ({ transactions: rankSolpq(feed.repos, 'transactions'), programs: rankSolpq(feed.repos, 'programs') }),
    [feed],
  );
  const q = query.trim().toLowerCase();
  const rows = ranked[track].filter((r) => !q || `${r.name} ${r.repo}`.toLowerCase().includes(q));

  return (
    <div className="v-stack" style={{ gap: 8 }}>
      <div className="v-quantum-stats">
        <div className="v-stat">
          <span>Full score (100) with running tests</span>
          <strong>{stats.ready} projects</strong>
        </div>
        <div className="v-stat">
          <span>Read V2 transactions</span>
          <strong>{stats.passed} of {stats.tested} tested</strong>
        </div>
        <div className="v-stat">
          <span>Passed the quantum signing test</span>
          <strong>{stats.signing} projects</strong>
        </div>
      </div>

      <div className="v-row" style={{ gap: 6, flexWrap: 'wrap' }}>
        <button type="button" aria-pressed={track === 'transactions'} className={`button${track === 'transactions' ? ' primary' : ''}`} onClick={() => setTrack('transactions')}>
          Wallets, SDKs &amp; apps ({ranked.transactions.length})
        </button>
        <button type="button" aria-pressed={track === 'programs'} className={`button${track === 'programs' ? ' primary' : ''}`} onClick={() => setTrack('programs')}>
          Programs &amp; tools ({ranked.programs.length})
        </button>
        <input type="text" aria-label="Find a project" placeholder="Find a project..." value={query} onChange={(e) => setQuery(e.target.value)} style={{ flex: 1, minWidth: 140, fontSize: 11 }} />
      </div>
      <div className="muted" style={{ fontSize: 10.5 }}>{TRACK_NOTE[track]} The two lists are scored differently, so don&apos;t compare them.</div>

      <div className="v-table-wrap" style={{ maxHeight: 360, overflowY: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Project</th>
              <th>Score</th>
              {track === 'transactions' ? <th>V2 test</th> : null}
              <th>Needs work</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const fails = solpqGaps(r, 'FAIL');
              const partial = solpqGaps(r, 'PARTIAL');
              const v2 = v2Result(r);
              return (
                <tr key={r.repo}>
                  <td className="v-mono" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>{r.tied ? '=' : ''}{r.place}</td>
                  <td>
                    <a href={`${SOLPQ_SITE}/repositories/${r.repo}/`} target="_blank" rel="noreferrer" style={{ fontWeight: 700, fontSize: 11 }}>{r.name} ↗</a>
                    <div className="v-mono muted" style={{ fontSize: 9.5, overflowWrap: 'anywhere' }}>{r.repo}</div>
                  </td>
                  <td className="v-mono" style={{ fontSize: 11, whiteSpace: 'nowrap' }}><strong>{r.score}</strong><span className="muted">/100</span></td>
                  {track === 'transactions' ? (
                    <td style={{ fontSize: 10.5, whiteSpace: 'nowrap', color: RESULT_COLOR[v2] }}>{v2}</td>
                  ) : null}
                  <td style={{ fontSize: 10.5 }}>
                    {fails.length > 0 ? <div style={{ color: '#f87171' }}>{fails.join(', ')}</div> : null}
                    {partial.length > 0 ? <div className="muted">Partly: {partial.join(', ')}</div> : null}
                    {fails.length + partial.length === 0 ? <span className="muted">No source issues found</span> : null}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 ? (
              <tr><td colSpan={5} className="muted" style={{ fontSize: 10.5 }}>No project matches. It may not be in this list.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="v-between" style={{ gap: 6, flexWrap: 'wrap', fontSize: 10.5 }}>
        <span className="muted">
          Checks and scores by <a href="https://x.com/nykdotdev" target="_blank" rel="noreferrer">nyk</a> at{' '}
          <a href={SOLPQ_SITE} target="_blank" rel="noreferrer">solpq.xyz ↗</a>, not by Ratum. Checked {feed.generated_at.slice(0, 10)}.
        </span>
        <button type="button" className="button" onClick={onOpenIndex}>Ratum&apos;s live program scores →</button>
      </div>
    </div>
  );
}
