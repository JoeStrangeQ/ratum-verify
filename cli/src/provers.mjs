import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { auditPqSource } from './pq-source.mjs';
import { auditSolanaSecurity } from './solana-security.mjs';

/** External tools this CLI can run, and the repository each one comes from. */
export const UPSTREAM_PROVERS = {
  lean: { name: 'Lean 4', repo: 'leanprover/lean4' },
  antt: { name: 'AnTT / Rattle', repo: 'anthropics/rattle' },
  rootbit: { name: 'Rootbit', repo: 'SrMessiSOL/rootbit' },
  kani: { name: 'Kani', repo: 'model-checking/kani' },
  trjitt: { name: 'trjitt', repo: 'emberian/trjitt' },
  refuto: { name: 'Refuto', repo: 'pae-labs/Refuto' },
  diffo: { name: 'Diffo', repo: 'pae-labs/Diffo' },
  radar: { name: 'Radar', repo: 'Auditware/radar' },
  cargoAudit: { name: 'cargo-audit', repo: 'rustsec/rustsec' },
};

/*
 * Every check returns one of three statuses:
 *   passed   the check ran to the end and found no problem
 *   failed   the check ran to the end and found a problem
 *   not-run  the check did not run, or stopped before giving an answer
 *
 * `kind` says how much a result means:
 *   verify    proves or compares something; a PASS verdict needs at least one of these
 *   hygiene   a plain fact about the source, e.g. it contains `sorry`
 *   advisory  a pattern match or known-issue list for a person to review; never decides the verdict
 *
 * `required: true` on a not-run check means the project depends on it, so the verdict is NOT RUN.
 */
const notRun = (checker, kind, upstreamRepo, reason, required = false) => ({
  checker, kind, upstreamRepo, status: 'not-run', reason, required,
});

function which(bin) {
  try {
    return execFileSync('which', [bin], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

function detectVersion(bin) {
  try {
    const out = execFileSync(bin, ['--version'], {
      encoding: 'utf8',
      timeout: 5000,
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
    return out.split('\n')[0].slice(0, 80);
  } catch {
    return null;
  }
}

function detectGitRevFromBin(binPath) {
  if (!binPath) return null;
  let dir = path.dirname(path.resolve(binPath));
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(dir, '.git'))) {
      try {
        return execFileSync('git', ['-C', dir, 'rev-parse', '--short', 'HEAD'], {
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
      } catch {
        return null;
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

/**
 * Run a tool. Timeouts, missing binaries and kills are `not-run`: the tool gave no answer.
 * `inconclusive` matches output of runs that stopped before checking anything.
 */
export function runCmd(bin, args, cwd, timeoutMs = 120000, { inconclusive = null, failOn = null, notRunCodes = {} } = {}) {
  const start = Date.now();
  const r = spawnSync(bin, args, {
    cwd,
    encoding: 'utf8',
    timeout: timeoutMs,
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const full = `${r.stdout || ''}\n${r.stderr || ''}`.trim();
  const base = { durationMs: Date.now() - start, output: full.slice(-600) };
  if (r.error?.code === 'ETIMEDOUT') {
    return { ...base, status: 'not-run', reason: `no answer after ${Math.round(timeoutMs / 1000)}s` };
  }
  if (r.error) return { ...base, status: 'not-run', reason: `could not run: ${r.error.message}` };
  if (r.signal) return { ...base, status: 'not-run', reason: `stopped by ${r.signal}` };
  const failLine = failOn && full.split('\n').find((l) => failOn.test(l));
  if (failLine) return { ...base, status: 'failed', reason: failLine.trim().slice(0, 200) };
  if (r.status === 0) return { ...base, status: 'passed' };
  if (notRunCodes[r.status]) return { ...base, status: 'not-run', reason: notRunCodes[r.status] };
  const why = inconclusive && full.split('\n').find((l) => inconclusive.test(l));
  if (why) return { ...base, status: 'not-run', reason: `stopped early: ${why.trim().slice(0, 200)}` };
  return { ...base, status: 'failed' };
}

function walkLeanFiles(repoDir) {
  const files = [];
  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'vendor' || entry.name === 'ratum-verify') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.lean')) files.push(full);
    }
  }
  walk(repoDir);
  return files;
}

export function auditLeanHygiene(repoDir) {
  const findings = [];
  const files = walkLeanFiles(repoDir);

  const patterns = [
    { name: 'sorry', re: /\bsorry\b/ },
    { name: 'admit', re: /\badmit\b/ },
    { name: 'axiom', re: /^\s*axiom\s+/ },
    { name: 'unsafe', re: /^\s*unsafe\s+/ },
    { name: 'implemented_by', re: /@\[implemented_by/ },
    { name: 'native_decide', re: /\bnative_decide\b/ },
  ];

  for (const file of files) {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    let inBlockComment = false;
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];
      if (inBlockComment) {
        const end = line.indexOf('-/');
        if (end >= 0) { line = line.slice(end + 2); inBlockComment = false; } else continue;
      }
      const startBlock = line.indexOf('/-');
      if (startBlock >= 0) {
        const endBlock = line.indexOf('-/', startBlock + 2);
        if (endBlock < 0) { line = line.slice(0, startBlock); inBlockComment = true; }
        else line = line.slice(0, startBlock) + line.slice(endBlock + 2);
      }
      const lineComment = line.indexOf('--');
      if (lineComment >= 0) line = line.slice(0, lineComment);
      for (const pat of patterns) {
        if (pat.re.test(line)) {
          findings.push({ file: path.relative(repoDir, file), line: i + 1, pattern: pat.name });
        }
      }
    }
  }

  return {
    checker: 'lean-hygiene',
    kind: 'hygiene',
    status: files.length === 0 ? 'not-run' : findings.length === 0 ? 'passed' : 'failed',
    ...(files.length === 0 ? { reason: 'no .lean files found' } : {}),
    filesScanned: files.length,
    findings,
  };
}

/**
 * Audit Lean 4 human-audit-surface isolation following lean-svm#128 / Svm.Checker:
 * - Splits Impl/ + Audit/ (human-audited surface) vs Proofs/ (machine-checked proofs)
 * - Flags forbidden imports from Impl/ or Audit/ into Proofs/ or LeanSVM.Verify.*
 * - Flags vacuous promises (: True, False ->) in Audit/ and counts *NV non-vacuity witnesses
 */
export function auditLeanSurface(repoDir) {
  const files = walkLeanFiles(repoDir);
  if (files.length === 0) return null;

  let implLoc = 0;
  let auditLoc = 0;
  let proofsLoc = 0;
  let otherLoc = 0;
  let nvWitnessCount = 0;
  let auditPromiseCount = 0;
  const findings = [];

  for (const file of files) {
    const rel = path.relative(repoDir, file).replace(/\\/g, '/');
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    const codeLines = lines.filter((l) => l.trim().length > 0 && !l.trim().startsWith('--')).length;

    const isImpl = /(^|\/)Impl(\/|\.lean$)|(^|\/)Instructions\//.test(rel);
    const isAudit = /(^|\/)Audit(\/|\.lean$)/.test(rel);
    const isProofs = /(^|\/)Proofs(\/|\.lean$)/.test(rel);

    if (isImpl) implLoc += codeLines;
    else if (isAudit) auditLoc += codeLines;
    else if (isProofs) proofsLoc += codeLines;
    else otherLoc += codeLines;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      if (trimmed.startsWith('--')) continue;

      if ((isImpl || isAudit) && /^import\s+/.test(trimmed)) {
        if (/(?:^|\s|\.)Proofs\b|LeanSVM\.Verify\./.test(trimmed)) {
          findings.push({
            file: rel,
            line: i + 1,
            code: 'AUDIT_SURFACE_IMPORT_LEAK',
            reason: `Human audit surface (${isAudit ? 'Audit/' : 'Impl/'}) must not import Proofs or LeanSVM.Verify internals`,
          });
        }
      }
      if (isAudit) {
        if (/^(theorem|def)\s+\S+/.test(trimmed)) auditPromiseCount++;
        if (/(^|\s)theorem\s+\S+\s*[^:]*:\s*(True\b|False\s*->|False\s*→)/.test(trimmed)) {
          findings.push({
            file: rel,
            line: i + 1,
            code: 'VACUOUS_AUDIT_PROMISE',
            reason: 'Audit promise has vacuous True or False -> conclusion',
          });
        }
      }
      if (/\btheorem\s+\w*NV\b|\bdef\s+\w*NV\b/.test(trimmed)) {
        nvWitnessCount++;
      }
    }
  }

  const humanSurfaceLoc = implLoc + auditLoc;
  const auditToImplRatio = implLoc > 0 ? Number((auditLoc / implLoc).toFixed(2)) : null;

  return {
    checker: 'lean-audit-surface',
    kind: 'hygiene',
    status: findings.length === 0 ? 'passed' : 'failed',
    filesScanned: files.length,
    metrics: {
      implLoc,
      auditLoc,
      proofsLoc,
      otherLoc,
      humanSurfaceLoc,
      auditToImplRatio,
      auditPromiseCount,
      nvWitnessCount,
    },
    findings,
  };
}

/**
 * Zero-dependency supply-chain audit for Solana repos (Cargo.toml / lakefile.toml):
 * flags unpinned git dependencies (missing rev/tag) and custom build.rs scripts.
 */
export function auditSupplyChain(repoDir) {
  const findings = [];
  const absDir = path.resolve(repoDir);
  const manifests = ['Cargo.toml', 'lakefile.toml'].filter((m) => fs.existsSync(path.join(absDir, m)));
  if (manifests.length === 0) {
    return { ...notRun('supply-chain-audit', 'hygiene', undefined, 'no Cargo.toml or lakefile.toml in the target folder'), findings };
  }

  for (const manifest of ['Cargo.toml', 'lakefile.toml']) {
    const p = path.join(absDir, manifest);
    if (!fs.existsSync(p)) continue;
    const lines = fs.readFileSync(p, 'utf8').split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/git\s*=\s*"https?:\/\//.test(line)) {
        const windowText = lines.slice(i, i + 4).join(' ');
        if (!/\brev\s*=/.test(windowText) && !/\btag\s*=/.test(windowText)) {
          findings.push({
            file: manifest,
            line: i + 1,
            code: 'UNPINNED_GIT_DEP',
            reason: 'Git dependency lacks pinned rev= or tag= (floating branch supply-chain risk)',
          });
        }
      }
    }
  }

  if (fs.existsSync(path.join(absDir, 'build.rs'))) {
    findings.push({
      file: 'build.rs',
      line: 1,
      code: 'CUSTOM_BUILD_SCRIPT',
      reason: 'Custom build.rs executes arbitrary host code at compile time — review carefully',
    });
  }

  return {
    checker: 'supply-chain-audit',
    kind: 'hygiene',
    status: findings.some((f) => f.code === 'UNPINNED_GIT_DEP') ? 'failed' : 'passed',
    findings,
  };
}

/** Run a tool and attach its name, version and commit to the result. */
function runTool(checker, kind, tool, bin, args, cwd, timeoutMs, opts = {}) {
  return {
    checker,
    kind,
    upstreamRepo: UPSTREAM_PROVERS[tool].repo,
    version: detectVersion(bin),
    upstreamRev: detectGitRevFromBin(bin),
    reproPath: opts.reproPath || cwd,
    ...runCmd(bin, args, cwd, timeoutMs, opts),
  };
}

function hasKaniProofs(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'target' || e.name === 'node_modules') continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory() ? hasKaniProofs(full) : e.name.endsWith('.rs') && /#\[kani::proof/.test(fs.readFileSync(full, 'utf8'))) return true;
  }
  return false;
}

/** Find the proof tools `repoDir` uses, run the installed ones, and report the rest as not-run. */
export function runLocalProvers(repoDir, elfPath = null) {
  const dir = path.resolve(repoDir);
  const has = (f) => fs.existsSync(path.join(dir, f));
  const repo = (tool) => UPSTREAM_PROVERS[tool].repo;
  const results = [auditSupplyChain(dir), auditPqSource(dir)];

  if (has('Cargo.toml')) {
    results.push(auditSolanaSecurity(dir));

    const radar = process.env.RADAR_BIN || which('radar');
    results.push(radar
      ? runTool('radar', 'advisory', 'radar', radar, ['-p', dir], dir, 120000)
      : notRun('radar', 'advisory', repo('radar'), 'radar is not installed'));

    if (!which('cargo-audit')) results.push(notRun('cargo-audit', 'advisory', repo('cargoAudit'), 'cargo-audit is not installed'));
    else if (!has('Cargo.lock')) results.push(notRun('cargo-audit', 'advisory', repo('cargoAudit'), 'no Cargo.lock'));
    else {
      const res = runTool('cargo-audit', 'advisory', 'cargoAudit', 'cargo', ['audit'], dir, 60000, {
        inconclusive: /couldn't fetch|failed to (?:fetch|load|open|parse)|error loading/i,
      });
      const n = res.status === 'failed' && res.output.match(/(\d+) vulnerabilit/);
      results.push(n ? { ...res, reason: `${n[1]} known advisories in Cargo.lock, which can include test-only dependencies` } : res);
    }

    if (hasKaniProofs(dir)) {
      results.push(which('cargo-kani')
        ? runTool('kani', 'verify', 'kani', 'cargo', ['kani'], dir, 180000, {
            inconclusive: /Failed to execute cargo|could not compile|requires rustc/i,
          })
        : notRun('kani', 'verify', repo('kani'), 'the project has Kani proofs, but cargo-kani is not installed', true));
    }
  }

  if (has('lakefile.toml') || has('lakefile.lean')) {
    results.push(auditLeanHygiene(dir));
    const surface = auditLeanSurface(dir);
    if (surface) results.push(surface);

    const lake = which('lake');
    results.push(lake
      ? runTool('lean-build', 'verify', 'lean', lake, ['build'], dir, 180000, { failOn: /declaration uses [`']?sorry/ })
      : notRun('lean-build', 'verify', repo('lean'), 'lake is not installed', true));

    const refuto = process.env.REFUTO_BIN || which('refuto');
    if (refuto && process.platform === 'linux') {
      const runDir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ratum-refuto-')), 'run');
      results.push(runTool('refuto', 'verify', 'refuto', refuto,
        ['test', dir, '--steps', 'hypotheses', '--run-dir', runDir, '--jobs', '2', '-t', '30s'], dir, 180000,
        { notRunCodes: { 2: 'refuto rejected its input or a worker failed', 3: 'refuto did not finish' } }));
      fs.rmSync(path.dirname(runDir), { recursive: true, force: true });
    } else {
      results.push(notRun('refuto', 'verify', repo('refuto'),
        process.platform === 'linux' ? 'refuto is not installed' : 'refuto only runs on Linux'));
    }

    if (has('diffo.toml')) {
      results.push(notRun('diffo', 'verify', repo('diffo'),
        'needs a unit name from your project; run it yourself: diffo run --target . --unit <unit> --mode random --count 10000 --output runs/diffo', true));
    }
  }

  if (has('antt-project.json')) {
    const antt = process.env.ANTT_BIN || which('antt');
    results.push(antt
      ? runTool('antt', 'verify', 'antt', antt, ['check', '--no-cache', 'src'], dir, 120000)
      : notRun('antt', 'verify', repo('antt'), 'antt is not installed (or set ANTT_BIN)', true));
  }

  const rootFiles = fs.readdirSync(dir).filter((f) => f.endsWith('.root'));
  if (rootFiles.length > 0) {
    const rootbit = process.env.ROOTBIT_BIN || which('rootbit');
    if (!rootbit) results.push(notRun('rootbit', 'verify', repo('rootbit'), 'rootbit is not installed (or set ROOTBIT_BIN)', true));
    else for (const f of rootFiles) {
      results.push(runTool(`rootbit:${f}`, 'verify', 'rootbit', rootbit, ['verify', f], dir, 60000, {
        reproPath: path.join(dir, f),
        inconclusive: /"status"\s*:\s*"inconclusive"/i,
      }));
    }
  }

  if (elfPath && fs.existsSync(elfPath)) {
    const trjitt = process.env.TRJITT_BIN || which('trjitt');
    results.push(trjitt
      ? runTool('trjitt', 'hygiene', 'trjitt', trjitt, ['bench-mainnet', '--exec', '--full', elfPath], dir, 60000, { reproPath: elfPath })
      : notRun('trjitt', 'hygiene', repo('trjitt'), 'trjitt is not installed (or set TRJITT_BIN)'));
  }

  return results;
}

/**
 * Turn check results into one verdict.
 *   FAIL     a verify or hygiene check failed
 *   NOT RUN  a required check did not run, or nothing was verified
 *   PASS     at least one verify check passed, and no required check is missing
 */
export function computeVerdict(checks) {
  const decisive = checks.filter((c) => c.kind !== 'advisory');
  if (decisive.some((c) => c.status === 'failed')) return 'FAIL';
  if (decisive.some((c) => c.status === 'not-run' && c.required)) return 'NOT RUN';
  return decisive.some((c) => c.kind === 'verify' && c.status === 'passed') ? 'PASS' : 'NOT RUN';
}

/**
 * Write draft issue and PR files for each failed external proof tool. A failure is usually
 * a problem in the checked program, so the drafts ask for that to be ruled out first.
 */
export function writeUpstreamBugPackets(outDir, passport) {
  const created = [];
  const failures = (passport.provers || []).filter((p) => p.status === 'failed' && p.kind === 'verify' && p.upstreamRepo);
  if (failures.length === 0) return created;

  fs.mkdirSync(outDir, { recursive: true });

  for (const fail of failures) {
    const slug = fail.checker.replace(/[^a-z0-9._-]+/gi, '-').toLowerCase();
    const packetDir = path.join(outDir, slug);
    fs.mkdirSync(packetDir, { recursive: true });

    const repo = fail.upstreamRepo || 'unknown/upstream';
    const rev = fail.upstreamRev ? `@${fail.upstreamRev}` : '@main';
    const ver = fail.version || 'unknown';
    const branchName = `fix/ratum-verify-${slug.slice(0, 32)}`;

    const issueMd = `# [${fail.checker}] Possible issue in ${repo}${rev}

> Draft. Send it only after confirming that the checked program is correct and the tool is wrong.

## Environment
- **Upstream Repo:** \`${repo}\` (\`${rev}\`)
- **Tool Version:** \`${ver}\`
- **Target Checked:** \`${passport.target}\`
- **Detected By:** \`ratum-verify\` (\`${passport.generatedAt}\`)

## Observed Error / Output
\`\`\`text
${fail.output || '(no output captured)'}
\`\`\`

## Reproducer
${fail.reproPath ? `Minimal reproducer path: \`${fail.reproPath}\`` : 'Attach minimal failing program/proof fixture.'}

## Next Step (Upstream CLI)
\`\`\`bash
gh issue create --repo ${repo} \\
  --title "[ratum-verify] ${fail.checker} finding on ${rev}" \\
  --body-file "${path.join(packetDir, 'ISSUE.md')}"
\`\`\`
`;

    const prMd = `# fix(${slug}): resolve finding reported by ratum-verify

## Summary
Fixes a verification/compilation issue reproduced against upstream \`${repo}${rev}\` using \`ratum-verify\`.

## Root Cause
<!-- Describe the exact compiler, verifier, or runtime check causing the failure below -->
\`\`\`text
${fail.output || '(paste exact failing check output)'}
\`\`\`

## Changes
- Minimal, surgical fix in \`${repo}\`
- Added positive + rejecting regression test covering the reproducer

## Verification Checklist
- [ ] Clean fork branched off \`${repo}:main\` (no unrelated files or build artifacts)
- [ ] Positive test passes
- [ ] Rejecting / counterexample test passes
- [ ] Full upstream test suite passes with zero regressions

## Fork & Open PR Commands
\`\`\`bash
gh repo fork ${repo} --clone=true
cd ${repo.split('/')[1] || 'repo'}
git checkout -b ${branchName}
# ... apply minimal fix + regression tests & run upstream test suite ...
git push -u origin ${branchName}
gh pr create --repo ${repo} --base main --title "fix: resolve ${fail.checker} finding" --body-file "${path.join(packetDir, 'PR_TEMPLATE.md')}"
\`\`\`
`;

    fs.writeFileSync(path.join(packetDir, 'ISSUE.md'), issueMd);
    fs.writeFileSync(path.join(packetDir, 'PR_TEMPLATE.md'), prMd);

    if (fail.reproPath && fs.existsSync(fail.reproPath) && fs.statSync(fail.reproPath).isFile()) {
      const reproDir = path.join(packetDir, 'repro');
      fs.mkdirSync(reproDir, { recursive: true });
      fs.copyFileSync(fail.reproPath, path.join(reproDir, path.basename(fail.reproPath)));
    }

    created.push({ checker: fail.checker, upstreamRepo: repo, packetDir });
  }

  return created;
}
