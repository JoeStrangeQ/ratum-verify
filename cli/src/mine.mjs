import fs from 'node:fs';
import path from 'node:path';
import { buildPassport, formatBugReportMarkdown } from './index.mjs';
import { writeUpstreamBugPackets } from './provers.mjs';
import { DEFAULT_MAINNET_RPC } from './rpc.mjs';

export const MINING_ANGLES = [
  'elf-pqc-governance-and-txv2',
  'account-confusion-pda-and-trojan-spl',
  'arithmetic-rounding-and-cpi-reentrancy',
  'cross-prover-differential-disagreement',
  'upstream-prover-head-resync',
];

function fingerprintFinding(f) {
  return JSON.stringify([f.checker || f.check || f.code || '', f.file || f.name || '', f.line || 0, f.reason || f.output?.slice(0, 120) || '']);
}

function collectFindingsFromPassport(passport) {
  const out = [];
  for (const p of passport.provers || []) {
    if (p.status === 'failed') {
      if (Array.isArray(p.findings) && p.findings.length > 0) {
        for (const f of p.findings) {
          out.push({ checker: p.checker, ...f });
        }
      } else {
        out.push({ checker: p.checker, reason: p.reason || 'prover failed', output: p.output || '' });
      }
    }
  }
  for (const f of passport.pqc?.findings || []) {
    if (f.severity === 'blocking') out.push({ checker: 'pqc', ...f });
  }
  return out;
}

/**
 * Opt-in Continuous Bug-Mining runner: executes bounded clean-room rounds,
 * tracks previously discovered findings in MINING_LOG.json + MINING_LOG.md
 * so agents compound coverage across rounds/models without repeating dead paths,
 * and emits upstream --bug-loop PR packets for every newly surfaced failure.
 */
export async function runBugMiningLoop({
  target,
  outDir,
  rounds = 3,
  intervalMs = 0,
  rpcUrl = DEFAULT_MAINNET_RPC,
  localElfPath = null,
}) {
  const boundedRounds = Math.max(1, Math.min(Number(rounds) || 1, 100));
  const absOut = path.resolve(outDir);
  fs.mkdirSync(absOut, { recursive: true });

  const logJsonPath = path.join(absOut, 'MINING_LOG.json');
  const logMdPath = path.join(absOut, 'MINING_LOG.md');

  let state = {
    schema: 'ratum-mine/v1',
    target,
    startedAt: new Date().toISOString(),
    seenFingerprints: [],
    rounds: [],
  };
  if (fs.existsSync(logJsonPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(logJsonPath, 'utf8'));
      if (prev && Array.isArray(prev.seenFingerprints) && Array.isArray(prev.rounds)) {
        state = prev;
      }
    } catch {
      // start fresh if corrupted
    }
  }

  const seen = new Set(state.seenFingerprints);
  const newRoundSummaries = [];

  for (let r = 0; r < boundedRounds; r++) {
    const roundNumber = state.rounds.length + 1;
    const angle = MINING_ANGLES[(roundNumber - 1) % MINING_ANGLES.length];
    const started = new Date().toISOString();

    const passport = await buildPassport({
      target,
      rpcUrl,
      localElfPath,
      runProvers: true,
    });

    const findings = collectFindingsFromPassport(passport);
    const novel = [];
    for (const f of findings) {
      const fp = fingerprintFinding(f);
      if (!seen.has(fp)) {
        seen.add(fp);
        novel.push(f);
      }
    }

    const roundDir = path.join(absOut, `round-${String(roundNumber).padStart(3, '0')}`);
    fs.mkdirSync(roundDir, { recursive: true });
    fs.writeFileSync(path.join(roundDir, 'passport.json'), JSON.stringify(passport, null, 2) + '\n');
    fs.writeFileSync(path.join(roundDir, 'findings.md'), formatBugReportMarkdown(passport));

    let packets = [];
    if (novel.length > 0) {
      packets = writeUpstreamBugPackets(path.join(roundDir, 'bug-loop-out'), passport);
    }

    const summary = {
      round: roundNumber,
      startedAt: started,
      angle,
      verdict: passport.verdict,
      totalFindings: findings.length,
      novelFindings: novel.length,
      packetsEmitted: packets.length,
      scorecardEarned: passport.scorecard?.earned ?? null,
    };
    state.rounds.push(summary);
    state.seenFingerprints = [...seen];
    newRoundSummaries.push(summary);

    fs.writeFileSync(logJsonPath, JSON.stringify(state, null, 2) + '\n');
    fs.writeFileSync(logMdPath, formatMiningLogMarkdown(state));

    if (r + 1 < boundedRounds && intervalMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  }

  return {
    outDir: absOut,
    logJsonPath,
    logMdPath,
    totalRoundsCompleted: state.rounds.length,
    uniqueFindingsTracked: seen.size,
    newRoundSummaries,
  };
}

export function formatMiningLogMarkdown(state) {
  const lines = [
    `# Ratum Continuous Bug-Mining Log (\`${state.schema}\`)`,
    ``,
    `- **Target:** \`${state.target}\``,
    `- **Started:** \`${state.startedAt}\``,
    `- **Total Rounds:** ${state.rounds.length}`,
    `- **Unique Findings Surfaced:** ${state.seenFingerprints.length}`,
    ``,
    `| Round | Timestamp | Focus Angle | Verdict | Total Findings | Novel Findings | PR Packets |`,
    `| ---: | :--- | :--- | :--- | ---: | ---: | ---: |`,
  ];
  for (const r of state.rounds) {
    lines.push(
      `| ${r.round} | \`${r.startedAt}\` | \`${r.angle}\` | \`${r.verdict}\` | ${r.totalFindings} | **${r.novelFindings}** | ${r.packetsEmitted} |`,
    );
  }
  lines.push('');
  return lines.join('\n');
}
