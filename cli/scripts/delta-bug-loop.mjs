#!/usr/bin/env node
/**
 * Stage 1 + Stage 2 Autonomous Delta Bug-Loop Watchdog.
 * - Stage 1 (Zero-Token Deterministic): 1 GitHub API call per repo to read head_sha.
 *   Skips unchanged (repo, head_sha, scanner_version) with 0 clones & 0 CPU.
 *   Shallow-clones ONLY changed repos into clean-room /tmp and runs deterministic
 *   auditPqSource + auditSupplyChain + auditLeanHygiene + auditLeanSurface.
 *   Deduplicates findings by fingerprint and queues ONLY novel hits into bug-loop/queue/.
 * - Stage 2 (Event-Triggered Escalation): emits explicit escalation markers ONLY when
 *   (a) a tracked prover pushes a new commit, (b) a target repo pushes novel findings,
 *   or (c) MODEL_GENERATION is bumped to a new frontier model.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  evaluateRepoDelta,
  filterNovelFindings,
  formatQueueSummaryMarkdown,
  loadDeltaState,
  SCANNER_VERSION,
  writeTriageQueue,
} from '../src/delta-loop.mjs';
import { auditPqSource } from '../src/pq-source.mjs';
import { auditLeanHygiene, auditLeanSurface, auditSupplyChain } from '../src/provers.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const BUG_LOOP_DIR = path.join(ROOT, 'bug-loop');
const STATE_PATH = path.join(BUG_LOOP_DIR, 'state.json');
const QUEUE_MD_PATH = path.join(BUG_LOOP_DIR, 'QUEUE.md');
const QUEUE_DIR = path.join(BUG_LOOP_DIR, 'queue');

const MODEL_GENERATION = process.env.RATUM_MODEL_GEN || 'frontier-2026-q4';

export const WATCHED_REPOS = [
  // Upstream Provers & Compilers (changes here trigger Stage 2 prover_delta)
  { repo: 'aeyakovenko/lean-svm', track: 'Prover · Lean 4', isProver: true },
  { repo: 'aeyakovenko/percolator-lean', track: 'Prover · Lean DSL', isProver: true },
  { repo: 'SrMessiSOL/rootbit', track: 'Prover · Rootbit Z3', isProver: true },
  { repo: 'Solizardking/Crust', track: 'Prover · CRUST', isProver: true },
  { repo: 'emberian/trjitt', track: 'Prover · sBPF JIT', isProver: true },
  // PQC & Core Solana Protocols
  { repo: 'blueshift-gg/vector', track: 'PQC Signing', isProver: false },
  { repo: 'blueshift-gg/solana-winternitz-vault', track: 'PQC Vault', isProver: false },
  { repo: 'blueshift-gg/sbpf', track: 'sBPF ASM', isProver: false },
  { repo: '0xNyk/solana-pq-recovery-vault', track: 'PQC Vault', isProver: false },
  { repo: '0xNyk/solana-pq-oracle-quorum', track: 'PQC Oracle', isProver: false },
  { repo: 'igneous-labs/sanctum-spl-stake-pool', track: 'LST Protocol', isProver: false },
  { repo: 'jito-foundation/restaking', track: 'Restaking', isProver: false },
  { repo: 'helium/helium-program-library', track: 'DePIN', isProver: false },
  { repo: 'Ellipsis-Labs/phoenix-sdk', track: 'DEX SDK', isProver: false },
  { repo: 'marinade-finance/marinade-ts-sdk', track: 'LST SDK', isProver: false },
];

const headers = { 'User-Agent': 'ratum-delta-bug-loop' };
if (process.env.GITHUB_TOKEN) {
  headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

async function fetchHeadSha(repo) {
  const res = await fetch(`https://api.github.com/repos/${repo}/commits?per_page=1`, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${repo}`);
  const arr = await res.json();
  if (!Array.isArray(arr) || !arr[0]?.sha) throw new Error(`No commits returned for ${repo}`);
  return arr[0].sha;
}

function scanCleanClone(repo) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ratum-delta-'));
  try {
    execFileSync('git', ['clone', '--depth', '1', '--quiet', `https://github.com/${repo}.git`, tmp], {
      timeout: 35000,
    });
    const findings = [];

    const pq = auditPqSource(tmp);
    for (const f of pq.findings) {
      findings.push({ checker: `pq:${f.check}`, file: f.file, line: f.line, snippet: f.snippet, reason: f.reason, fix: f.fix });
    }

    const sc = auditSupplyChain(tmp);
    for (const f of sc.findings.filter((x) => x.code === 'UNPINNED_GIT_DEP')) {
      findings.push({ checker: 'supply-chain', file: f.file, line: f.line, reason: f.reason });
    }

    if (fs.existsSync(path.join(tmp, 'lakefile.toml')) || fs.existsSync(path.join(tmp, 'lakefile.lean'))) {
      const lh = auditLeanHygiene(tmp);
      for (const f of lh.findings.slice(0, 10)) {
        findings.push({ checker: 'lean-hygiene', file: f.file, line: f.line, reason: `Lean hygiene violation: ${f.pattern}` });
      }
      const ls = auditLeanSurface(tmp);
      if (ls) {
        for (const f of ls.findings.slice(0, 10)) {
          findings.push({ checker: 'lean-surface', file: f.file, line: f.line, reason: f.reason });
        }
      }
    }

    return findings;
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

fs.mkdirSync(BUG_LOOP_DIR, { recursive: true });
const state = loadDeltaState(STATE_PATH);
const seenSet = new Set(state.seenFingerprints || []);
const modelDelta = Boolean(state.modelGeneration && state.modelGeneration !== MODEL_GENERATION);

let scannedCount = 0;
let skippedCount = 0;
let novelCount = 0;
const stage2Triggers = [];
const novelSummary = [];

if (modelDelta) {
  stage2Triggers.push(`model_delta:${state.modelGeneration}->${MODEL_GENERATION}`);
}

// Phase 1: Check head_sha for every repo (1 lightweight API call each)
const headMap = new Map();
let anyProverChanged = false;
for (const entry of WATCHED_REPOS) {
  try {
    const sha = await fetchHeadSha(entry.repo);
    headMap.set(entry.repo, sha);
    const prev = state.repos[entry.repo];
    if (entry.isProver && prev && prev.headSha !== sha) {
      anyProverChanged = true;
      stage2Triggers.push(`prover_delta:${entry.repo}@${sha.slice(0, 7)}`);
    }
  } catch (err) {
    console.warn(`WARN: skipped head check for ${entry.repo} (${err.message})`);
  }
}

// Phase 2: Scan ONLY repos whose (head_sha, scanner_version) changed (or model_delta)
for (const entry of WATCHED_REPOS) {
  const headSha = headMap.get(entry.repo);
  if (!headSha) continue;

  const decision = evaluateRepoDelta({
    repo: entry.repo,
    headSha,
    prevEntry: state.repos[entry.repo],
    scannerVersion: SCANNER_VERSION,
    proverDelta: !entry.isProver && anyProverChanged,
    modelDelta,
  });

  if (!decision.shouldScan) {
    skippedCount++;
    console.log(`SKIP | ${entry.repo.padEnd(38)} | ${headSha.slice(0, 7)} | unchanged SHA (0 clones, 0 tokens)`);
    continue;
  }

  scannedCount++;
  try {
    const rawFindings = scanCleanClone(entry.repo);
    const novel = filterNovelFindings(entry.repo, rawFindings, seenSet);
    novelCount += novel.length;

    if (novel.length > 0) {
      writeTriageQueue(QUEUE_DIR, entry.repo, headSha, decision.reason, novel);
      stage2Triggers.push(`novel_findings:${entry.repo}(${novel.length})`);
      novelSummary.push({ repo: entry.repo, headSha: headSha.slice(0, 7), count: novel.length, reason: decision.reason });
    }

    state.repos[entry.repo] = {
      track: entry.track,
      headSha,
      scannerVersion: SCANNER_VERSION,
      lastScannedAt: new Date().toISOString(),
      lastAction: `scanned (${decision.reason})`,
      lastFindingCount: rawFindings.length,
    };
    console.log(
      `SCAN | ${entry.repo.padEnd(38)} | ${headSha.slice(0, 7)} | ${decision.reason} | findings:${rawFindings.length} novel:${novel.length}`,
    );
  } catch (err) {
    console.warn(`ERR  | ${entry.repo}: ${err.message}`);
  }
}

const runReport = {
  timestamp: new Date().toISOString(),
  totalChecked: headMap.size,
  scannedCount,
  skippedCount,
  novelCount,
  anyProverChanged,
  stage2Triggers,
  novelSummary,
};

const stateExists = fs.existsSync(STATE_PATH);
const hasRealDelta = !stateExists || scannedCount > 0 || novelCount > 0 || stage2Triggers.length > 0;

if (hasRealDelta) {
  state.scannerVersion = SCANNER_VERSION;
  state.modelGeneration = MODEL_GENERATION;
  state.updatedAt = runReport.timestamp;
  state.seenFingerprints = [...seenSet];
  state.history = [...(state.history || []).slice(-19), {
    timestamp: runReport.timestamp,
    scanned: scannedCount,
    skipped: skippedCount,
    novel: novelCount,
    triggers: stage2Triggers,
  }];

  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + '\n');
  fs.writeFileSync(QUEUE_MD_PATH, formatQueueSummaryMarkdown(state, runReport));
} else {
  console.log('NOOP | All watched SHAs unchanged; skipping state/queue rewrite (0 git noise).');
}

if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(
    process.env.GITHUB_OUTPUT,
    `scanned=${scannedCount}\nskipped=${skippedCount}\nnovel=${novelCount}\ntriggers=${stage2Triggers.length}\n`,
  );
}

console.log(
  `\nDelta Bug-Loop complete: checked=${runReport.totalChecked} scanned=${scannedCount} skipped=${skippedCount} novel=${novelCount} stage2_triggers=${stage2Triggers.length}`,
);
