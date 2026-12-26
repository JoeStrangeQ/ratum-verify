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
import { auditSolanaSecurity } from '../src/solana-security.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const BUG_LOOP_DIR = path.join(ROOT, 'bug-loop');
const STATE_PATH = path.join(BUG_LOOP_DIR, 'state.json');
const QUEUE_MD_PATH = path.join(BUG_LOOP_DIR, 'QUEUE.md');
const QUEUE_DIR = path.join(BUG_LOOP_DIR, 'queue');

const MODEL_GENERATION = process.env.RATUM_MODEL_GEN || 'frontier-2026-q4';

export const WATCHED_REPOS = [
  // Upstream Provers, Compilers & VMs (changes here trigger Stage 2 prover_delta)
  { repo: 'aeyakovenko/lean-svm', track: 'Prover · Lean 4', isProver: true, mode: 'clone' },
  { repo: 'aeyakovenko/lean-svm-jit', track: 'Prover · Lean JIT', isProver: true, mode: 'api-watch' },
  { repo: 'aeyakovenko/percolator-lean', track: 'Prover · Lean DSL', isProver: true, mode: 'clone' },
  { repo: 'aeyakovenko/percolator-antt', track: 'Prover · AnTT/Rattle', isProver: true, mode: 'clone' },
  { repo: 'SrMessiSOL/rootbit', track: 'Prover · Rootbit Z3', isProver: true, mode: 'clone' },
  { repo: 'Solizardking/Crust', track: 'Prover · CRUST', isProver: true, mode: 'clone' },
  { repo: 'emberian/trjitt', track: 'Prover · sBPF JIT', isProver: true, mode: 'clone' },
  { repo: 'emberian/dregg', track: 'Prover · Dregg', isProver: true, mode: 'api-watch' },
  { repo: 'pae-labs/Refuto', track: 'Prover · Lean Refuter', isProver: true, mode: 'api-watch' },
  { repo: 'pae-labs/Diffo', track: 'Prover · Lean Diff Fuzz', isProver: true, mode: 'api-watch' },
  { repo: 'verse-lab/Lasso', track: 'Prover · Lean LTL', isProver: true, mode: 'api-watch' },
  { repo: 'anza-xyz/sbpf', track: 'Core · sBPF VM', isProver: true, mode: 'clone' },
  { repo: 'blueshift-gg/sbpf', track: 'Core · sBPF ASM', isProver: true, mode: 'clone' },

  // Solana Core L1, SIMDs & Official SDKs (PQ / TxV2 / Syscall Radar)
  { repo: 'solana-foundation/solana-improvement-documents', track: 'Core · SIMDs', isProver: false, mode: 'api-watch' },
  { repo: 'anza-xyz/agave', track: 'Core · Validator', isProver: false, mode: 'api-watch' },
  { repo: 'firedancer-io/firedancer', track: 'Core · Validator C', isProver: false, mode: 'api-watch' },
  { repo: 'anza-xyz/kit', track: 'Core · Kit v2 SDK', isProver: false, mode: 'api-watch' },
  { repo: 'anza-xyz/pinocchio', track: 'Core · Pinocchio', isProver: false, mode: 'clone' },
  { repo: 'anza-xyz/solana-sdk', track: 'Core · Rust SDK', isProver: false, mode: 'clone' },
  { repo: 'solana-program/token-2022', track: 'Core · SPL Token-2022', isProver: false, mode: 'clone' },

  // Post-Quantum Reference & Research Repos
  { repo: '0xNyk/solana-pq-readiness', track: 'PQC Index', isProver: false, mode: 'clone' },
  { repo: '0xNyk/solana-pq-recovery-vault', track: 'PQC Vault', isProver: false, mode: 'clone' },
  { repo: '0xNyk/solana-pq-oracle-quorum', track: 'PQC Oracle', isProver: false, mode: 'clone' },
  { repo: 'blueshift-gg/vector', track: 'PQC Signing', isProver: false, mode: 'clone' },
  { repo: 'blueshift-gg/solana-winternitz-vault', track: 'PQC Vault', isProver: false, mode: 'clone' },

  // Major Open-Source Solana DeFi & Infrastructure Protocols
  { repo: 'Squads-Protocol/v4', track: 'Multisig', isProver: false, mode: 'clone' },
  { repo: 'Kamino-Finance/klend', track: 'Lending', isProver: false, mode: 'clone' },
  { repo: 'orca-so/whirlpools', track: 'DEX CLMM', isProver: false, mode: 'clone' },
  { repo: 'Lightprotocol/light-protocol', track: 'ZK Compression', isProver: false, mode: 'api-watch' },
  { repo: 'wormhole-foundation/wormhole', track: 'Bridge', isProver: false, mode: 'api-watch' },
  { repo: 'igneous-labs/sanctum-spl-stake-pool', track: 'LST Protocol', isProver: false, mode: 'clone' },
  { repo: 'jito-foundation/restaking', track: 'Restaking', isProver: false, mode: 'clone' },
  { repo: 'helium/helium-program-library', track: 'DePIN', isProver: false, mode: 'clone' },
  { repo: 'Ellipsis-Labs/phoenix-sdk', track: 'DEX SDK', isProver: false, mode: 'clone' },
  { repo: 'marinade-finance/marinade-ts-sdk', track: 'LST SDK', isProver: false, mode: 'clone' },
];

const PQ_SIMD_RE = /\b(pq|pqc|post[- ]quantum|quantum|q-day|txv2|txv1|ml-dsa|mldsa|slh-dsa|falcon|wots|winternitz|shake256|sbpf|prover|lean|rattle|rootbit|witness|12288|8192|syscall|edgenet)\b/i;

const headers = { 'User-Agent': 'ratum-delta-bug-loop' };
if (process.env.GITHUB_TOKEN) {
  headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

async function fetchHeadSha(repo) {
  const res = await fetch(`https://api.github.com/repos/${repo}/commits?per_page=1`, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${repo}`);
  const arr = await res.json();
  if (!Array.isArray(arr) || !arr[0]?.sha) throw new Error(`No commits returned for ${repo}`);
  return { sha: arr[0].sha, message: String(arr[0].commit?.message || '').split('\n')[0] };
}

/**
 * Zero-clone API scanner for massive L1 / monorepo targets (Agave, Firedancer, SIMDs, Kit, Light, Wormhole).
 * Flags PQ / SIMD / TxV2 / sBPF / Prover commits and open PRs with 0 disk clones.
 */
async function scanApiWatch(repo, headMessage) {
  const findings = [];
  if (PQ_SIMD_RE.test(headMessage)) {
    findings.push({
      checker: 'api-watch:commit',
      file: 'HEAD',
      line: null,
      snippet: headMessage.slice(0, 120),
      reason: `PQ / SIMD / sBPF / Prover commit detected on ${repo}`,
    });
  }
  const res = await fetch(`https://api.github.com/repos/${repo}/pulls?state=open&per_page=20`, { headers });
  if (res.ok) {
    const prs = await res.json();
    if (Array.isArray(prs)) {
      for (const pr of prs) {
        const title = String(pr.title || '');
        if (PQ_SIMD_RE.test(title)) {
          findings.push({
            checker: 'api-watch:pr',
            file: `PR#${pr.number}`,
            line: null,
            snippet: title.slice(0, 120),
            reason: `Open PQ / SIMD / Prover PR: ${pr.html_url}`,
          });
        }
      }
    }
  }
  return findings;
}

async function fetchSimdRadar() {
  try {
    const res = await fetch(
      'https://api.github.com/repos/solana-foundation/solana-improvement-documents/pulls?state=open&per_page=25',
      { headers },
    );
    if (!res.ok) return [];
    const prs = await res.json();
    if (!Array.isArray(prs)) return [];
    return prs
      .filter((pr) => PQ_SIMD_RE.test(String(pr.title || '')))
      .map((pr) => ({
        number: pr.number,
        title: String(pr.title || '').trim(),
        url: pr.html_url,
        updatedAt: pr.updated_at,
      }));
  } catch {
    return [];
  }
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

    const sec = auditSolanaSecurity(tmp);
    for (const f of sec.findings) {
      findings.push({ checker: `rust-sec:${f.code}`, file: f.file, line: f.line, snippet: f.snippet, reason: f.reason, fix: f.fix });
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
    const head = await fetchHeadSha(entry.repo);
    headMap.set(entry.repo, head);
    const prev = state.repos[entry.repo];
    if (entry.isProver && prev && prev.headSha !== head.sha) {
      anyProverChanged = true;
      stage2Triggers.push(`prover_delta:${entry.repo}@${head.sha.slice(0, 7)}`);
    }
  } catch (err) {
    console.warn(`WARN: skipped head check for ${entry.repo} (${err.message})`);
  }
}

// Phase 2: Scan ONLY repos whose (head_sha, scanner_version) changed (or prover/model delta)
for (const entry of WATCHED_REPOS) {
  const head = headMap.get(entry.repo);
  if (!head) continue;
  const headSha = head.sha;

  // Keep Stage 1 strictly zero-clone on unchanged SHAs: prover updates emit Stage 2
  // triggers without forcing redundant Stage 1 re-clones of unchanged Rust/TS repos.
  const decision = evaluateRepoDelta({
    repo: entry.repo,
    headSha,
    prevEntry: state.repos[entry.repo],
    scannerVersion: SCANNER_VERSION,
    proverDelta: false,
    modelDelta,
  });

  if (!decision.shouldScan) {
    skippedCount++;
    console.log(`SKIP | ${entry.repo.padEnd(46)} | ${headSha.slice(0, 7)} | unchanged SHA (0 clones, 0 tokens)`);
    continue;
  }

  scannedCount++;
  try {
    const rawFindings =
      entry.mode === 'api-watch'
        ? await scanApiWatch(entry.repo, head.message)
        : scanCleanClone(entry.repo);
    const novel = filterNovelFindings(entry.repo, rawFindings, seenSet);
    novelCount += novel.length;

    if (novel.length > 0) {
      writeTriageQueue(QUEUE_DIR, entry.repo, headSha, decision.reason, novel);
      stage2Triggers.push(`novel_findings:${entry.repo}(${novel.length})`);
      novelSummary.push({ repo: entry.repo, headSha: headSha.slice(0, 7), count: novel.length, reason: decision.reason });
    }

    state.repos[entry.repo] = {
      track: entry.track,
      mode: entry.mode,
      headSha,
      scannerVersion: SCANNER_VERSION,
      lastScannedAt: new Date().toISOString(),
      lastAction: `scanned (${decision.reason})`,
      lastFindingCount: rawFindings.length,
    };
    console.log(
      `SCAN | ${entry.repo.padEnd(46)} | ${headSha.slice(0, 7)} | ${decision.reason} | findings:${rawFindings.length} novel:${novel.length}`,
    );
  } catch (err) {
    console.warn(`ERR  | ${entry.repo}: ${err.message}`);
  }
}

// Refresh live PQ/SIMD radar only when a delta occurred (keeps unchanged runs 0-noise)
const stateExists = fs.existsSync(STATE_PATH);
const hasRealDelta = !stateExists || scannedCount > 0 || novelCount > 0 || stage2Triggers.length > 0;
if (hasRealDelta) {
  state.simdRadar = await fetchSimdRadar();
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
