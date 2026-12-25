import fs from 'node:fs';
import path from 'node:path';
import { isValidPubkey } from './base58.mjs';
import { analyzeElf } from './elf.mjs';
import { auditPqSource } from './pq-source.mjs';
import { runLocalProvers } from './provers.mjs';
import { DEFAULT_MAINNET_RPC, inspectOnChainProgram } from './rpc.mjs';
import { computeMeteredScorecard } from './scorecard.mjs';

export { analyzeElf, detectSbpfVersion, sha256Hex } from './elf.mjs';
export { BENCH_SCHEMA, estimateProgramDataRentSol, formatBenchmarkTable, runBenchmarkSuite } from './bench.mjs';
export { ALLOWED_PROVENANCE, validateBenchSubmission } from './validate-bench.mjs';
export { auditPqSource } from './pq-source.mjs';
export { auditSolanaSecurity } from './solana-security.mjs';
export { computeMeteredScorecard } from './scorecard.mjs';
export { formatMiningLogMarkdown, MINING_ANGLES, runBugMiningLoop } from './mine.mjs';
export {
  BUDGET_SCHEMA,
  canSpendTokens,
  DEFAULT_MONTHLY_QUOTA_TOKENS,
  DEFAULT_PER_RUN_CAP_TOKENS,
  loadBudgetState,
  makeDefaultBudgetState,
  MAX_MONTHLY_QUOTA_SHARE,
  recordTokenSpend,
} from './budget.mjs';
export {
  DELTA_STATE_SCHEMA,
  evaluateRepoDelta,
  filterNovelFindings,
  fingerprintDeltaFinding,
  formatQueueSummaryMarkdown,
  loadDeltaState,
  makeDefaultDeltaState,
  SCANNER_VERSION,
  writeTriageQueue,
} from './delta-loop.mjs';
export { DEFAULT_DEVNET_RPC, DEFAULT_MAINNET_RPC, inspectOnChainProgram } from './rpc.mjs';
export { auditLeanHygiene, auditLeanSurface, runLocalProvers, UPSTREAM_PROVERS, writeUpstreamBugPackets } from './provers.mjs';
export { decodeBase58, encodeBase58, isValidPubkey } from './base58.mjs';

/**
 * Build a deterministic, machine-readable Solana Verification & PQC Passport
 * for any Mainnet/Devnet Program ID, local .so binary, or local repository.
 */
export async function buildPassport({
  target,
  rpcUrl = DEFAULT_MAINNET_RPC,
  localElfPath = null,
  runProvers = true,
}) {
  const passport = {
    schema: 'ratum-verify/passport/v1',
    generatedAt: new Date().toISOString(),
    target,
    onChain: null,
    localElf: null,
    parity: null,
    pqc: null,
    provers: [],
    verdict: 'UNKNOWN',
  };

  let elfForProvers = localElfPath;

  if (isValidPubkey(target)) {
    const chain = await inspectOnChainProgram(target, rpcUrl);
    passport.onChain = chain;
    passport.pqc = chain.elf.pqc;
  } else if (fs.existsSync(target) && fs.statSync(target).isFile()) {
    const elf = await analyzeElf(fs.readFileSync(target));
    passport.localElf = { path: path.resolve(target), ...elf };
    passport.pqc = elf.pqc;
    elfForProvers = path.resolve(target);
  } else if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    if (runProvers) {
      passport.provers = runLocalProvers(target, elfForProvers);
    }
  } else {
    throw new Error(`Target is neither a valid Solana Program ID nor an existing local path: ${target}`);
  }

  if (localElfPath && !passport.localElf) {
    const elf = await analyzeElf(fs.readFileSync(localElfPath));
    passport.localElf = { path: path.resolve(localElfPath), ...elf };
    if (!passport.pqc) passport.pqc = elf.pqc;
  }

  if (passport.onChain && passport.localElf) {
    const match = passport.onChain.elf.sha256 === passport.localElf.sha256;
    passport.parity = {
      sha256Match: match,
      onChainSha256: passport.onChain.elf.sha256,
      localSha256: passport.localElf.sha256,
    };
  }

  const pqSource = passport.provers.find((p) => p.checker === 'ratum-pq-source') || null;
  passport.scorecard = computeMeteredScorecard({
    onChain: passport.onChain,
    localElf: passport.localElf,
    pqSource,
    parityMatch: Boolean(passport.parity?.sha256Match),
  });

  const anyProverFailed = passport.provers.some((p) => p.status === 'failed');
  const parityFailed = passport.parity && !passport.parity.sha256Match;
  if (anyProverFailed || parityFailed) {
    passport.verdict = 'FAIL';
  } else if (passport.onChain) {
    passport.verdict = passport.onChain.immutable && passport.pqc?.score >= 3 ? 'IMMUTABLE-ZERO-MIGRATION' : 'AUDITED';
  } else {
    passport.verdict = 'AUDITED';
  }

  return passport;
}

/**
 * Generate a Markdown issue/bug report from a Verification Passport so builders
 * can recursively file compiler/prover/program findings upstream.
 */
export function formatBugReportMarkdown(passport) {
  const lines = [
    `# Ratum Verify Findings Report`,
    ``,
    `- **Target:** \`${passport.target}\``,
    `- **Verdict:** \`${passport.verdict}\``,
    `- **Generated:** \`${passport.generatedAt}\``,
  ];
  if (passport.onChain) {
    const c = passport.onChain;
    lines.push(
      `- **Loader:** ${c.loader}`,
      `- **Immutable:** ${c.immutable ? 'YES (`upgradeAuthority = null`)' : `NO (\`${c.upgradeAuthority}\`)`}`,
      `- **ELF:** \`${c.elf.elfBytes.toLocaleString()} B\` (${c.elf.sbpfVersion}, ${c.elf.instructionSlots.toLocaleString()} slots, \`${c.elf.writableBytes} B\` writable, ${c.elf.toolchain})`,
      `- **SHA-256:** \`${c.elf.sha256}\``,
    );
  }
  if (passport.pqc) {
    lines.push(
      ``,
      `## PQC Migration Readiness: \`${passport.pqc.score}/${passport.pqc.maxScore} (${passport.pqc.status})\``,
      passport.pqc.summary,
    );
    for (const f of passport.pqc.findings) {
      lines.push(`- **[${f.severity.toUpperCase()}] \`${f.name}\`**: ${f.reason}`);
    }
  }
  if (passport.provers.length > 0) {
    lines.push(``, `## Prover / Compiler Matrix Results`);
    for (const r of passport.provers) {
      lines.push(`- **\`${r.checker}\`**: \`${r.status.toUpperCase()}\`${r.reason ? ` — ${r.reason}` : ''}`);
      if (r.status === 'failed' && r.output) {
        lines.push('```text', r.output, '```');
      }
    }
  }
  return lines.join('\n') + '\n';
}
