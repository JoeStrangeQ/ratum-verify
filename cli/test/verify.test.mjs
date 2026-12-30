import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { analyzeElf, auditLeanSurface, auditPqSource, auditSolanaSecurity, canSpendTokens, computeMeteredScorecard, decodeBase58, encodeBase58, estimateProgramDataRentSol, evaluateRepoDelta, filterNovelFindings, isValidPubkey, makeDefaultBudgetState, recordTokenSpend, runBenchmarkSuite, runCmd, runLocalProvers, computeVerdict, buildPassport, SCANNER_VERSION, validateBenchSubmission, writeTriageQueue, writeUpstreamBugPackets } from '../src/index.mjs';
import { auditLeanHygiene, auditSupplyChain } from '../src/provers.mjs';
import os from 'node:os';

// The exact program deployed on mainnet, committed so these tests never skip.
const ratumSo = path.resolve(import.meta.dirname, 'fixtures/ratum.so');

import { CHECK_KEYS, trimSolpq } from '../scripts/refresh-solpq.mjs';
test('base58 roundtrip for canonical Solana program IDs', () => {
  const ids = [
    'raTm2F2agsf3k66D9daJbbF65LcdYvopt166dasnWGe',
    'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
    'Ed25519SigVerify111111111111111111111111111',
  ];
  for (const id of ids) {
    assert.equal(isValidPubkey(id), true);
    const bytes = decodeBase58(id);
    assert.equal(bytes.length, 32);
    assert.equal(encodeBase58(bytes), id);
  }
  assert.equal(isValidPubkey('not-a-valid-key'), false);
});

test('analyzeElf parses Ratum certified sBPF v3 binary bit-for-bit', async () => {
  const info = await analyzeElf(fs.readFileSync(ratumSo));
  assert.equal(info.elfBytes, 9880);
  assert.equal(info.sha256, '52063ab9e9f1ffcdba172453d20193ca8aa9329f1ac941c3a1529a2f75f08b81');
  assert.equal(info.sbpfVersion, 'sBPF v3');
  assert.equal(info.instructionSlots, 1143);
  assert.equal(info.writableBytes, 0);
  assert.equal(info.syscallCount, 6);
  assert.equal(info.pqc.score, 3);
  assert.equal(info.pqc.tier, 'P3');
  assert.equal(info.pqc.status, 'BYTECODE-READY');
});

test('analyzeElf flags embedded Ed25519SigVerify precompile as 0/5 CLASSICAL-LOCKED', async () => {
  const orig = fs.readFileSync(ratumSo);
  const mutated = new Uint8Array(orig);
  const ed25519 = decodeBase58('Ed25519SigVerify111111111111111111111111111');
  // Patch 32 bytes inside .rodata area (without breaking ELF headers)
  mutated.set(ed25519, 128);
  const info = await analyzeElf(mutated);
  assert.equal(info.pqc.score, 0);
  assert.equal(info.pqc.tier, 'P0');
  assert.equal(info.pqc.status, 'CLASSICAL-LOCKED');
  assert.ok(info.pqc.findings.some((f) => f.name === 'Ed25519SigVerify'));
});

test('auditLeanHygiene passes on clean Lean source and flags sorry/axiom violations', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ratum-lean-hygiene-'));
  try {
    const cleanDir = path.join(tmp, 'clean');
    const dirtyDir = path.join(tmp, 'dirty');
    fs.mkdirSync(cleanDir);
    fs.mkdirSync(dirtyDir);
    fs.writeFileSync(path.join(cleanDir, 'Proof.lean'), 'theorem ok : 1 + 1 = 2 := rfl\n');
    fs.writeFileSync(path.join(dirtyDir, 'Bad.lean'), 'axiom cheat : False\ntheorem bad : False := by sorry\n');

    const cleanRes = auditLeanHygiene(cleanDir);
    assert.equal(cleanRes.status, 'passed');
    assert.equal(cleanRes.findings.length, 0);
    assert.equal(cleanRes.filesScanned, 1);

    const dirtyRes = auditLeanHygiene(dirtyDir);
    assert.equal(dirtyRes.status, 'failed');
    assert.ok(dirtyRes.findings.length >= 2);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('auditSupplyChain flags unpinned git deps in Cargo.toml', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ratum-supply-'));
  try {
    fs.writeFileSync(path.join(tmp, 'Cargo.toml'), '[dependencies]\nfoo = { git = "https://github.com/example/foo" }\n');
    const res = auditSupplyChain(tmp);
    assert.equal(res.status, 'failed');
    assert.ok(res.findings.some((f) => f.code === 'UNPINNED_GIT_DEP'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('writeUpstreamBugPackets emits structured upstream ISSUE.md and PR_TEMPLATE.md', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ratum-bug-loop-'));
  try {
    const packets = writeUpstreamBugPackets(tmp, {
      target: './demo-vault',
      generatedAt: '2026-12-21T00:00:00.000Z',
      provers: [
        {
          checker: 'rootbit:vault.root',
          kind: 'verify',
          upstreamRepo: 'SrMessiSOL/rootbit',
          upstreamRev: '3cd0c03',
          version: 'rootbit 2.5.0',
          status: 'failed',
          output: '{"status":"inconclusive","reason":"unsupported signer seeds"}',
        },
      ],
    });
    assert.equal(packets.length, 1);
    assert.equal(packets[0].upstreamRepo, 'SrMessiSOL/rootbit');
    const issue = fs.readFileSync(path.join(packets[0].packetDir, 'ISSUE.md'), 'utf8');
    const pr = fs.readFileSync(path.join(packets[0].packetDir, 'PR_TEMPLATE.md'), 'utf8');
    assert.ok(issue.includes('SrMessiSOL/rootbit') && issue.includes('@3cd0c03'));
    assert.ok(pr.includes('gh repo fork SrMessiSOL/rootbit') && pr.includes('gh pr create --repo SrMessiSOL/rootbit'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('runBenchmarkSuite emits canonical ratum-bench/v1 JSON for any local .so binary', async () => {
  const suite = await runBenchmarkSuite({
    targets: [ratumSo],
    labels: ['Ratum Vault (Lean 4)'],
    measuredCu: 735,
    instruction: 'withdraw',
  });
  assert.equal(suite.schema, 'ratum-bench/v1');
  assert.equal(suite.entries.length, 1);
  assert.equal(suite.entries[0].label, 'Ratum Vault (Lean 4)');
  assert.equal(suite.entries[0].elfBytes, 9880);
  assert.equal(suite.entries[0].instructionSlots, 1143);
  assert.equal(suite.entries[0].cu, 735);
  assert.equal(suite.entries[0].rentSol, estimateProgramDataRentSol(9880));
});

test('validateBenchSubmission accepts valid reference submission and rejects unverified CLEAN-ROOM-CI claims', async () => {
  const refPath = path.resolve(import.meta.dirname, '../../benchmarks/submissions/ratum-vault-lean4.json');
  const ref = JSON.parse(fs.readFileSync(refPath, 'utf8'));
  const ok = await validateBenchSubmission(ref, { verifyChain: false });
  assert.equal(ok.valid, true, ok.errors.join('; '));

  // Forged CLEAN-ROOM-CI claim without GitHub Actions URL + bad SHA must fail
  const forged = {
    schema: 'ratum-bench/v1',
    provenance: 'CLEAN-ROOM-CI',
    source: { repo: 'foo/bar', commitSha: 'not-hex', reproCommand: 'make', hardware: 'x86' },
    entries: [{ label: 'Fake', elfBytes: 100, instructionSlots: 10, sha256: 'short' }],
  };
  const bad = await validateBenchSubmission(forged, { verifyChain: false });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length >= 3);
});

test('auditPqSource catches off-curve, 1232B wire cap, and legacy ComputeBudget TxV2 hazards with file:line evidence', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ratum-pq-src-'));
  try {
    fs.writeFileSync(
      path.join(tmp, 'client.ts'),
      [
        'const MAX_TX_SIZE = 1232;',
        'if (!PublicKey.isOnCurve(owner)) throw new Error("off curve");',
        'const ix = ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1000 });',
      ].join('\n'),
    );
    const res = auditPqSource(tmp);
    assert.equal(res.status, 'failed');
    assert.equal(res.checks.off_curve.status, 'FAIL');
    assert.equal(res.checks.wire_1232.status, 'FAIL');
    assert.equal(res.checks.txv2_config.status, 'FAIL');
    assert.equal(res.checks.wire_1232.evidence[0].line, 1);
    assert.equal(res.checks.off_curve.evidence[0].line, 2);
    assert.equal(res.checks.txv2_config.evidence[0].line, 3);

    const card = computeMeteredScorecard({ pqSource: res });
    assert.equal(card.totalMax, 100);
    assert.equal(card.meters.find((m) => m.id === 'active_pqc').status, 'RESERVED');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('validateBenchSubmission accepts Edgenet PQC-NATIVE submissions and rejects untrusted rpcUrl', async () => {
  for (const name of ['solana-pq-recovery-vault.json', 'solana-pq-oracle-quorum.json']) {
    const p = path.resolve(import.meta.dirname, '../../benchmarks/submissions', name);
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    const ok = await validateBenchSubmission(data, { verifyChain: false });
    assert.equal(ok.valid, true, `${name}: ${ok.errors.join('; ')}`);
    assert.equal(data.entries[0].pqc.score, 5);
    assert.equal(data.entries[0].pqc.status, 'PQC-NATIVE');
  }

  const badRpc = {
    schema: 'ratum-bench/v1',
    provenance: 'AUTHOR-REPORTED',
    source: { repo: 'https://example.com/repo', commitSha: '1234567', reproCommand: 'make', hardware: 'x86' },
    entries: [
      {
        label: 'Spoofed RPC',
        programId: 'AaxpyF3tCcP9bnkwKgJDndzRQWuiUmZrNbGg1FMJLmeJ',
        rpcUrl: 'https://evil-rpc.example.com',
        elfBytes: 19592,
        instructionSlots: 2328,
        sha256: '4240199fcf07f73391cf148555e24e4125c34287bc504265439eb29f53ee43fa',
      },
    ],
  };
  const rejected = await validateBenchSubmission(badRpc, { verifyChain: false });
  assert.equal(rejected.valid, false);
  assert.ok(rejected.errors.some((e) => e.includes('allowlisted Solana RPC')));
});

test('auditLeanSurface enforces Impl/Audit isolation and catches Proofs import leaks & vacuous promises', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ratum-surface-'));
  try {
    fs.mkdirSync(path.join(tmp, 'Impl'));
    fs.mkdirSync(path.join(tmp, 'Audit'));
    fs.mkdirSync(path.join(tmp, 'Proofs'));
    fs.writeFileSync(path.join(tmp, 'Impl/Vault.lean'), 'import LeanSVM.Svm.Decl\ndef withdraw := 1\n');
    fs.writeFileSync(path.join(tmp, 'Audit/Vault.lean'), 'import Impl.Vault\ndef AllPromises := True\ntheorem withdrawNV : 1 = 1 := rfl\n');
    fs.writeFileSync(path.join(tmp, 'Proofs/Vault.lean'), 'import Audit.Vault\ntheorem audit_complete : True := trivial\n');

    const ok = auditLeanSurface(tmp);
    assert.equal(ok.status, 'passed');
    assert.equal(ok.metrics.implLoc, 2);
    assert.equal(ok.metrics.auditLoc, 3);
    assert.equal(ok.metrics.proofsLoc, 2);
    assert.equal(ok.metrics.nvWitnessCount, 1);

    // Inject forbidden Audit -> Proofs import + vacuous theorem
    fs.writeFileSync(path.join(tmp, 'Audit/Bad.lean'), 'import Proofs.Vault\ntheorem bogus : True := trivial\n');
    const bad = auditLeanSurface(tmp);
    assert.equal(bad.status, 'failed');
    assert.ok(bad.findings.some((f) => f.code === 'AUDIT_SURFACE_IMPORT_LEAK'));
    assert.ok(bad.findings.some((f) => f.code === 'VACUOUS_AUDIT_PROMISE'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('public index.json v3 schema contract remains backwards-compatible for external consumers (e.g. solpq.xyz)', () => {
  const idxPath = path.resolve(import.meta.dirname, '../../web/public/index.json');
  const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
  assert.equal(idx.schema, 'ratum-verify/index/v3');
  assert.match(idx.autoSyncInterval, /^\d+h$/, 'solpq.xyz reads the interval in hours only');
  assert.ok(idx.cluster && idx.pqcRubric && Number.isFinite(idx.summary.cleanRiskCount));
  assert.ok(typeof idx.generatedAt === 'string' && idx.generatedAt.length > 10);
  assert.ok(idx.summary && typeof idx.summary.totalPrograms === 'number' && idx.summary.totalPrograms >= 100);
  for (const k of ['immutableCount', 'immutablePct', 'mutableCount', 'mutablePct', 'otterSecVerified', 'otterSecPct', 'sbpfV3Count', 'sbpfV3Pct', 'pqcCounts', 'totalElfMiB', 'totalRentSol']) {
    assert.ok(k in idx.summary, `Missing summary.${k}`);
  }
  assert.ok(Array.isArray(idx.programs) && idx.programs.length >= 100);
  const sample = idx.programs[0];
  for (const k of ['name', 'category', 'programId', 'loader', 'immutable', 'upgradeAuthority', 'elfBytes', 'sbpfVersion', 'toolchain', 'instructionSlots', 'sha256', 'syscallCount', 'syscalls', 'pqc']) {
    assert.ok(k in sample, `Missing programs[0].${k}`);
  }
});

test('Stage 1 + Stage 2 delta bug-loop skips unchanged SHAs and escalates only on real deltas', () => {
  const shaA = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
  const shaB = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';

  // Initial seed always scans
  const seed = evaluateRepoDelta({ repo: 'org/repo', headSha: shaA, prevEntry: null });
  assert.equal(seed.shouldScan, true);
  assert.equal(seed.reason, 'initial_seed');

  const prev = { headSha: shaA, scannerVersion: SCANNER_VERSION };

  // Unchanged SHA + unchanged scanner + no Stage 2 trigger => 0 clones, 0 tokens
  const skip = evaluateRepoDelta({ repo: 'org/repo', headSha: shaA, prevEntry: prev });
  assert.equal(skip.shouldScan, false);
  assert.equal(skip.reason, 'unchanged_sha_skip');

  // Code delta triggers Stage 1 scan
  const codeDelta = evaluateRepoDelta({ repo: 'org/repo', headSha: shaB, prevEntry: prev });
  assert.equal(codeDelta.shouldScan, true);
  assert.ok(codeDelta.reason.startsWith('code_delta:'));

  // Scanner rule upgrade triggers Stage 1 scan
  const scannerDelta = evaluateRepoDelta({ repo: 'org/repo', headSha: shaA, prevEntry: prev, scannerVersion: '2026-12-22.1' });
  assert.equal(scannerDelta.shouldScan, true);
  assert.ok(scannerDelta.reason.startsWith('scanner_delta:'));

  // Stage 2: upstream prover HEAD change triggers escalation
  const proverDelta = evaluateRepoDelta({ repo: 'org/repo', headSha: shaA, prevEntry: prev, proverDelta: true });
  assert.equal(proverDelta.shouldScan, true);
  assert.equal(proverDelta.reason, 'prover_delta');

  // Stage 2: frontier model generation bump triggers escalation
  const modelDelta = evaluateRepoDelta({ repo: 'org/repo', headSha: shaA, prevEntry: prev, modelDelta: true });
  assert.equal(modelDelta.shouldScan, true);
  assert.equal(modelDelta.reason, 'model_delta');

  // Fingerprint deduplication prevents duplicate triage packets across passes
  const seen = new Set();
  const raw = [{ checker: 'pq:wire_1232', file: 'tx.ts', line: 12, snippet: 'MAX_TX = 1232', reason: 'Hardcoded 1232B' }];
  const pass1 = filterNovelFindings('org/repo', raw, seen);
  const pass2 = filterNovelFindings('org/repo', raw, seen);
  assert.equal(pass1.length, 1);
  assert.equal(pass2.length, 0);

  // Triage packet writer creates clean-room TRIAGE.md
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ratum-delta-triage-'));
  try {
    const outPath = writeTriageQueue(tmp, 'org/repo', shaB, codeDelta.reason, pass1);
    assert.ok(outPath && fs.existsSync(outPath));
    const md = fs.readFileSync(outPath, 'utf8');
    assert.ok(md.includes('org/repo') && md.includes('pq:wire_1232') && md.includes('Stage 2 Clean-Room Escalation Checklist'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('auditSolanaSecurity catches init_if_needed, classical precompile lock-in, and raw AccountInfo deserialization without owner check', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ratum-rust-sec-'));
  try {
    fs.mkdirSync(path.join(tmp, 'src'));
    fs.writeFileSync(
      path.join(tmp, 'src/lib.rs'),
      [
        '#[account(init_if_needed, payer = user, space = 64)]',
        'pub fn verify(acc: &AccountInfo) {',
        '  let _id = ed25519_program::ID;',
        '  let _v = Vault::try_from_slice(&acc.data.borrow());',
        '}',
      ].join('\n'),
    );
    const res = auditSolanaSecurity(tmp);
    assert.equal(res.status, 'failed');
    assert.ok(res.findings.some((f) => f.code === 'ANCHOR_INIT_IF_NEEDED'));
    assert.ok(res.findings.some((f) => f.code === 'ONCHAIN_CLASSICAL_CRYPTO_LOCKIN'));
    assert.ok(res.findings.some((f) => f.code === 'RAW_DESER_WITHOUT_OWNER_CHECK'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Token budget governor enforces strict 25% monthly quota ceiling and per-run cap', () => {
  let state = makeDefaultBudgetState('2026-12-25T00:00:00Z', 1_000_000);
  assert.equal(state.capTokens, 250_000); // strict 1/4 ceiling

  // Allowed within 25% cap & per-run cap
  assert.equal(canSpendTokens(state, 150_000).allowed, true);
  state = recordTokenSpend(state, { tokens: 150_000, action: 'stage2-triage', repos: ['SrMessiSOL/rootbit'] });

  // Spending another 120,000 would exceed 250,000 (25% monthly cap) -> blocked!
  const blocked = canSpendTokens(state, 120_000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.reason.includes('monthly_quarter_cap_exceeded'));

  // Remaining 100,000 still allowed
  assert.equal(canSpendTokens(state, 100_000).allowed, true);
});

const withTmp = (fn) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ratum-verdict-'));
  return Promise.resolve(fn(tmp)).finally(() => fs.rmSync(tmp, { recursive: true, force: true }));
};
const check = (kind, status, required = false) => ({ checker: 'x', kind, status, required });

test('verdict: PASS only when something was verified and nothing required is missing', () => {
  assert.equal(computeVerdict([]), 'NOT RUN');
  assert.equal(computeVerdict([check('hygiene', 'passed')]), 'NOT RUN');
  assert.equal(computeVerdict([check('verify', 'not-run')]), 'NOT RUN');
  assert.equal(computeVerdict([check('verify', 'passed')]), 'PASS');
  assert.equal(computeVerdict([check('verify', 'passed'), check('verify', 'not-run')]), 'PASS');
  assert.equal(computeVerdict([check('verify', 'passed'), check('verify', 'not-run', true)]), 'NOT RUN');
  assert.equal(computeVerdict([check('verify', 'passed'), check('hygiene', 'failed')]), 'FAIL');
  assert.equal(computeVerdict([check('verify', 'passed'), check('advisory', 'failed')]), 'PASS');
  assert.equal(computeVerdict([check('advisory', 'passed')]), 'NOT RUN');
});

test('an empty folder or a lone .so is NOT RUN and earns no points', () => withTmp(async (tmp) => {
  const empty = await buildPassport({ target: tmp });
  assert.equal(empty.verdict, 'NOT RUN');
  assert.equal(empty.scorecard.earned, 0);
  assert.ok(empty.provers.every((c) => c.status === 'not-run'));
  assert.equal((await buildPassport({ target: ratumSo })).verdict, 'NOT RUN');
}));

test('runCmd: a tool that crashes, times out or is missing is not-run, never passed or failed', () => {
  const sh = (cmd, opts, ms = 5000) => runCmd('sh', ['-c', cmd], '.', ms, opts);
  assert.equal(sh('exit 0').status, 'passed');
  assert.equal(sh('echo bad proof; exit 1').status, 'failed');
  assert.equal(sh('sleep 5', {}, 100).status, 'not-run');
  assert.equal(sh('kill -9 $$').status, 'not-run');
  assert.equal(sh('echo requires rustc 9; exit 1', { inconclusive: /requires rustc/ }).status, 'not-run');
  assert.equal(sh("echo \"warning: declaration uses 'sorry'\"", { failOn: /uses 'sorry'/ }).status, 'failed');
  assert.equal(sh('exit 3', { notRunCodes: { 3: 'did not finish' } }).status, 'not-run');
  assert.equal(runCmd('no-such-tool-xyz', [], '.').status, 'not-run');
});

test('a project whose proof tool is missing is NOT RUN, and Diffo is never counted as run', () => withTmp((tmp) => {
  fs.writeFileSync(path.join(tmp, 'antt-project.json'), '{}');
  fs.writeFileSync(path.join(tmp, 'lakefile.toml'), 'name = "x"\n');
  fs.writeFileSync(path.join(tmp, 'diffo.toml'), '');
  const oldPath = process.env.PATH;
  const saved = process.env.ANTT_BIN;
  delete process.env.ANTT_BIN;
  process.env.PATH = '/usr/bin:/bin';
  try {
    const res = runLocalProvers(tmp);
    const by = Object.fromEntries(res.map((r) => [r.checker, r]));
    for (const name of ['antt', 'diffo', 'lean-build']) {
      assert.equal(by[name].status, 'not-run', name);
      assert.ok(by[name].required && by[name].reason, name);
    }
    assert.equal(computeVerdict(res), 'NOT RUN');
  } finally {
    process.env.PATH = oldPath;
    if (saved !== undefined) process.env.ANTT_BIN = saved;
  }
}));

test('a problem in your own source does not produce an issue draft for someone else', () => withTmp((tmp) => {
  const out = path.join(tmp, 'out');
  const provers = [{ checker: 'lean-hygiene', kind: 'hygiene', status: 'failed' }, { checker: 'cargo-audit', kind: 'advisory', status: 'failed', upstreamRepo: 'rustsec/rustsec' }];
  assert.equal(writeUpstreamBugPackets(out, { target: 'x', generatedAt: 'x', provers }).length, 0);
}));

test('the two published copies of SKILL.md are identical', () => {
  const root = path.resolve(import.meta.dirname, '../..');
  assert.equal(fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8'), fs.readFileSync(path.join(root, 'web/public/SKILL.md'), 'utf8'));
});

test('SolPQ copy keeps published scores unchanged and refuses a broken feed', () => {
  const checks = Object.fromEntries(CHECK_KEYS.map((k) => [k, { status: 'PASS', summary: 'x' }]));
  const row = (i, extra = {}) => ({ name: `P${i}`, repo: `org/p${i}`, short_sha: 'abc', score: i % 100, runtime_status: 'UNTESTED', checks, ...extra });
  const feed = { generated_at: '2026-12-30T14:34:40Z', repos: Array.from({ length: 120 }, (_, i) => row(i)) };
  const out = trimSolpq(feed);
  assert.deepEqual(out.repos.map((r) => r.score), feed.repos.map((r) => r.score));
  assert.equal(out.repos[0].checks.off_curve.status, 'PASS');
  assert.throws(() => trimSolpq({ ...feed, repos: feed.repos.slice(0, 5) }));
  assert.throws(() => trimSolpq({ ...feed, repos: [...feed.repos, row(1, { score: 101 })] }));
  assert.throws(() => trimSolpq({ ...feed, repos: [...feed.repos, row(1, { repo: 'javascript:alert(1)' })] }));
  assert.throws(() => trimSolpq({ ...feed, repos: [...feed.repos, row(1, { checks: {} })] }));

  const saved = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../web/public/solpq.json'), 'utf8'));
  assert.equal(trimSolpq(saved).repos.length, saved.repos.length);
});
