#!/usr/bin/env node
/**
 * Saves a trimmed copy of the SolPQ index (https://solpq.xyz/data.json, by nyk) to web/public/solpq.json.
 * Scores are copied, never recalculated. If the source is down or looks wrong, the last good copy stays.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const SOLPQ_URL = 'https://solpq.xyz/data.json';
export const CHECK_KEYS = ['off_curve', 'wire_limit', 'crypto_assumptions', 'txv2_config', 'sdk_readiness'];

export function trimSolpq(raw) {
  if (!raw || !Array.isArray(raw.repos) || raw.repos.length < 100 || Number.isNaN(Date.parse(raw.generated_at))) {
    throw new Error('unexpected SolPQ feed: missing date or fewer than 100 repos');
  }
  const repos = raw.repos.map((r) => {
    const ok = /^[\w.-]+\/[\w.-]+$/.test(r?.repo ?? '')
      && Number.isFinite(r.score) && r.score >= 0 && r.score <= 100
      && CHECK_KEYS.every((k) => typeof r.checks?.[k]?.status === 'string');
    if (!ok) throw new Error(`unexpected SolPQ row: ${r?.repo}`);
    return {
      name: r.name,
      repo: r.repo,
      short_sha: r.short_sha,
      score: r.score,
      source_only: r.source_only === true,
      no_reader: Boolean(r.no_reader),
      runtime_status: r.runtime_status,
      pq_runtime_points: r.pq_runtime_points ?? 0,
      checks: Object.fromEntries(CHECK_KEYS.map((k) => [k, { status: r.checks[k].status }])),
    };
  });
  return {
    source: 'https://solpq.xyz',
    author: 'nyk (@nykdotdev)',
    license: 'MIT, Copyright (c) 2026 solana-pq-readiness contributors',
    generated_at: raw.generated_at,
    edgenet_version: raw.edgenet_version,
    repos,
  };
}

export async function refreshSolpq() {
  try {
    const res = await fetch(SOLPQ_URL, { signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { repos, ...head } = trimSolpq(await res.json());
    const headJson = JSON.stringify(head, null, 2).replace(/\n}$/, '');
    fs.writeFileSync(
      path.join(ROOT, 'web/public/solpq.json'),
      `${headJson},\n  "repos": [\n${repos.map((r) => `    ${JSON.stringify(r)}`).join(',\n')}\n  ]\n}\n`,
    );
    console.log(`SolPQ: saved ${repos.length} projects (${head.generated_at}).`);
    return true;
  } catch (err) {
    console.warn(`WARN SolPQ: kept the previous copy (${err.message})`);
    return false;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!(await refreshSolpq())) process.exitCode = 1;
}
