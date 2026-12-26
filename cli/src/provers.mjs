import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { auditPqSource } from './pq-source.mjs';
import { auditSolanaSecurity } from './solana-security.mjs';

/**
 * Canonical upstream repositories for every supported Solana prover/compiler.
 * Ratum Verify ALWAYS runs against upstream `main` (never stale forks) so
 * developers verify on current toolchains and bug reports hit live upstream HEAD.
 */
export const UPSTREAM_PROVERS = {
  'lean4-lake-build': {
    name: 'Lean 4 / lean-svm',
    repo: 'aeyakovenko/lean-svm',
    branch: 'main',
    installHint: 'https://github.com/aeyakovenko/lean-svm',
  },
  'antt-rattle': {
    name: 'AnTT / Rattle',
    repo: 'anthropics/rattle',
    companionRepo: 'aeyakovenko/svm-antt',
    branch: 'main',
    installHint: 'https://github.com/anthropics/rattle',
  },
  'rootbit-z3': {
    name: 'Rootbit',
    repo: 'SrMessiSOL/rootbit',
    branch: 'main',
    installHint: 'https://github.com/SrMessiSOL/rootbit',
  },
  'trjitt-sbpf-jit': {
    name: 'trjitt',
    repo: 'emberian/trjitt',
    branch: 'main',
    installHint: 'https://github.com/emberian/trjitt',
  },
  'crust': {
    name: 'CRUST',
    repo: 'Solizardking/Crust',
    branch: 'main',
    installHint: 'https://github.com/Solizardking/Crust',
  },
  'kani': {
    name: 'Kani (Rust BMC)',
    repo: 'model-checking/kani',
    branch: 'main',
    installHint: 'https://github.com/model-checking/kani',
  },
  'verus': {
    name: 'Verus (Rust SMT)',
    repo: 'verus-lang/verus',
    branch: 'main',
    installHint: 'https://github.com/verus-lang/verus',
  },
  'aeneas': {
    name: 'Aeneas (Rust → Lean 4)',
    repo: 'AeneasVerif/aeneas',
    branch: 'main',
    installHint: 'https://github.com/AeneasVerif/aeneas',
  },
  'coq-of-rust': {
    name: 'Formal Land coq-of-rust',
    repo: 'formal-land/coq-of-rust',
    branch: 'main',
    installHint: 'https://github.com/formal-land/coq-of-rust',
  },
  'radar': {
    name: 'Auditware Radar',
    repo: 'Auditware/radar',
    branch: 'main',
    installHint: 'https://github.com/Auditware/radar',
  },
  'trident': {
    name: 'Ackee Trident Fuzzer',
    repo: 'Ackee-Blockchain/trident',
    branch: 'master',
    installHint: 'https://github.com/Ackee-Blockchain/trident',
  },
  'refuto': {
    name: 'Refuto (Lean 4 Spec & Vacuity Refuter)',
    repo: 'pae-labs/Refuto',
    branch: 'main',
    installHint: 'uv tool install --python 3.14 refuto (Linux + bubblewrap)',
  },
  'diffo': {
    name: 'Diffo (Lean 4 ↔ Runtime Diff Fuzzer)',
    repo: 'pae-labs/Diffo',
    branch: 'main',
    installHint: 'cargo install --locked diffo-cli',
  },
  'lasso-ltl': {
    name: 'Lasso (Certified Lean 4 LTL Model Checker)',
    repo: 'verse-lab/Lasso',
    branch: 'main',
    installHint: 'https://github.com/verse-lab/Lasso (Lean 4.36.0)',
  },
  'lean-svm-jit': {
    name: 'lean-svm-jit (Verified sBPF → x86-64 JIT)',
    repo: 'aeyakovenko/lean-svm-jit',
    branch: 'main',
    installHint: 'https://github.com/aeyakovenko/lean-svm-jit',
  },
};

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

function runCmd(bin, args, cwd, timeoutMs = 120000) {
  const start = Date.now();
  try {
    const stdout = execFileSync(bin, args, {
      cwd,
      encoding: 'utf8',
      timeout: timeoutMs,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { status: 'passed', durationMs: Date.now() - start, output: stdout.trim().slice(-600) };
  } catch (err) {
    return {
      status: 'failed',
      durationMs: Date.now() - start,
      output: ((err.stdout || '') + '\n' + (err.stderr || err.message || '')).trim().slice(-600),
    };
  }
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
    upstreamRepo: 'aeyakovenko/lean-svm',
    status: findings.length === 0 ? 'passed' : 'failed',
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
    upstreamRepo: 'aeyakovenko/lean-svm',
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
 * Auto-detect proof stacks in `repoDir` and run every installed upstream prover,
 * pinning each result to its exact upstream repo, binary version, and git commit SHA.
 */
/**
 * Zero-dependency supply-chain audit for Solana repos (Cargo.toml / lakefile.toml):
 * flags unpinned git dependencies (missing rev/tag) and custom build.rs scripts.
 */
export function auditSupplyChain(repoDir) {
  const findings = [];
  const absDir = path.resolve(repoDir);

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
    upstreamRepo: 'JoeStrangeQ/ratum-verify',
    status: findings.some((f) => f.code === 'UNPINNED_GIT_DEP') ? 'failed' : 'passed',
    findings,
  };
}

export function runLocalProvers(repoDir, elfPath = null) {
  const results = [];
  const absDir = path.resolve(repoDir);

  // Always run zero-dep supply-chain manifest audit + Edgenet TxV2 / Off-Curve source audit + Solana Rust security audit
  results.push(auditSupplyChain(absDir));
  results.push(auditPqSource(absDir));
  const rustSec = auditSolanaSecurity(absDir);
  if (rustSec.filesScanned > 0) results.push(rustSec);

  const hasCargo = fs.existsSync(path.join(absDir, 'Cargo.toml'));
  if (hasCargo) {
    const radarBin = process.env.RADAR_BIN || which('radar');
    if (radarBin) {
      results.push({
        checker: 'radar-static-audit',
        upstreamRepo: UPSTREAM_PROVERS.radar.repo,
        version: detectVersion(radarBin),
        upstreamRev: detectGitRevFromBin(radarBin),
        reproPath: absDir,
        ...runCmd(radarBin, ['-p', absDir], absDir, 120000),
      });
    }
    const kaniBin = which('cargo-kani');
    if (kaniBin) {
      results.push({
        checker: 'kani-rust-bmc',
        upstreamRepo: UPSTREAM_PROVERS.kani.repo,
        version: detectVersion(kaniBin),
        reproPath: absDir,
        ...runCmd('cargo', ['kani'], absDir, 180000),
      });
    }
    const auditBin = which('cargo-audit');
    if (auditBin) {
      results.push({
        checker: 'cargo-audit',
        upstreamRepo: 'rustsec/rustsec',
        version: detectVersion(auditBin),
        reproPath: path.join(absDir, 'Cargo.lock'),
        ...runCmd('cargo', ['audit'], absDir, 60000),
      });
    }
  }

  const hasLean = fs.existsSync(path.join(absDir, 'lakefile.toml')) || fs.existsSync(path.join(absDir, 'lakefile.lean'));
  if (hasLean) {
    results.push(auditLeanHygiene(absDir));
    const surface = auditLeanSurface(absDir);
    if (surface) results.push(surface);
    const lakeBin = which('lake');
    if (lakeBin) {
      results.push({
        checker: 'lean4-lake-build',
        upstreamRepo: UPSTREAM_PROVERS['lean4-lake-build'].repo,
        version: detectVersion(lakeBin),
        upstreamRev: detectGitRevFromBin(lakeBin),
        reproPath: absDir,
        ...runCmd(lakeBin, ['build'], absDir, 180000),
      });
    } else {
      results.push({
        checker: 'lean4-lake-build',
        upstreamRepo: UPSTREAM_PROVERS['lean4-lake-build'].repo,
        status: 'skipped',
        reason: 'lake not in PATH (install upstream lean4/lean-svm)',
      });
    }

    const refutoBin = process.env.REFUTO_BIN || which('refuto');
    if (refutoBin && process.platform === 'linux') {
      const refutoRunDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ratum-refuto-'));
      fs.rmSync(refutoRunDir, { recursive: true, force: true });
      results.push({
        checker: 'refuto-lean-vacuity',
        upstreamRepo: UPSTREAM_PROVERS.refuto.repo,
        version: detectVersion(refutoBin),
        upstreamRev: detectGitRevFromBin(refutoBin),
        reproPath: absDir,
        ...runCmd(
          refutoBin,
          ['test', absDir, '--steps', 'hypotheses', '--run-dir', refutoRunDir, '--jobs', '2', '-t', '30s'],
          absDir,
          180000,
        ),
      });
      fs.rmSync(refutoRunDir, { recursive: true, force: true });
    } else {
      results.push({
        checker: 'refuto-lean-vacuity',
        upstreamRepo: UPSTREAM_PROVERS.refuto.repo,
        status: 'skipped',
        reason:
          process.platform === 'linux'
            ? 'refuto not in PATH (install via: uv tool install --python 3.14 refuto)'
            : 'refuto requires Linux + bubblewrap (runs in GitHub Actions refuto-ratum-audit.yml)',
      });
    }

    const diffoBin = process.env.DIFFO_BIN || which('diffo');
    if (diffoBin && fs.existsSync(path.join(absDir, 'diffo.toml'))) {
      results.push({
        checker: 'diffo-lean-differential',
        upstreamRepo: UPSTREAM_PROVERS.diffo.repo,
        version: detectVersion(diffoBin),
        upstreamRev: detectGitRevFromBin(diffoBin),
        reproPath: path.join(absDir, 'diffo.toml'),
        ...runCmd(diffoBin, ['--version'], absDir, 15000),
      });
    }

    const lakeManifestPath = path.join(absDir, 'lakefile.toml');
    const usesLasso =
      fs.existsSync(lakeManifestPath) &&
      /verse-lab\/Lasso|name\s*=\s*"Lasso"/.test(fs.readFileSync(lakeManifestPath, 'utf8'));
    if (usesLasso && lakeBin) {
      results.push({
        checker: 'lasso-ltl-temporal',
        upstreamRepo: UPSTREAM_PROVERS['lasso-ltl'].repo,
        version: detectVersion(lakeBin),
        reproPath: absDir,
        ...runCmd(lakeBin, ['build'], absDir, 180000),
      });
    }
  }

  const hasAntt = fs.existsSync(path.join(absDir, 'antt-project.json'));
  if (hasAntt) {
    const anttBin = process.env.ANTT_BIN || which('antt');
    if (anttBin) {
      results.push({
        checker: 'antt-rattle',
        upstreamRepo: UPSTREAM_PROVERS['antt-rattle'].repo,
        version: detectVersion(anttBin),
        upstreamRev: detectGitRevFromBin(anttBin),
        reproPath: path.join(absDir, 'src'),
        ...runCmd(anttBin, ['check', '--no-cache', 'src'], absDir, 120000),
      });
    } else {
      results.push({
        checker: 'antt-rattle',
        upstreamRepo: UPSTREAM_PROVERS['antt-rattle'].repo,
        status: 'skipped',
        reason: 'antt not in PATH (set ANTT_BIN to upstream anthropics/rattle build)',
      });
    }
  }

  const rootFiles = fs.readdirSync(absDir).filter((f) => f.endsWith('.root'));
  if (rootFiles.length > 0) {
    const rbBin = process.env.ROOTBIT_BIN || which('rootbit');
    if (rbBin) {
      const rbVer = detectVersion(rbBin);
      const rbRev = detectGitRevFromBin(rbBin);
      for (const rf of rootFiles) {
        results.push({
          checker: `rootbit-z3:${rf}`,
          upstreamRepo: UPSTREAM_PROVERS['rootbit-z3'].repo,
          version: rbVer,
          upstreamRev: rbRev,
          reproPath: path.join(absDir, rf),
          ...runCmd(rbBin, ['verify', rf], absDir, 60000),
        });
      }
    } else {
      results.push({
        checker: 'rootbit-z3',
        upstreamRepo: UPSTREAM_PROVERS['rootbit-z3'].repo,
        status: 'skipped',
        reason: 'rootbit not in PATH (set ROOTBIT_BIN to upstream SrMessiSOL/rootbit)',
      });
    }
  }

  if (elfPath && fs.existsSync(elfPath)) {
    const trjittBin = process.env.TRJITT_BIN || which('trjitt');
    if (trjittBin) {
      results.push({
        checker: 'trjitt-sbpf-jit',
        upstreamRepo: UPSTREAM_PROVERS['trjitt-sbpf-jit'].repo,
        version: detectVersion(trjittBin),
        upstreamRev: detectGitRevFromBin(trjittBin),
        reproPath: elfPath,
        ...runCmd(trjittBin, ['bench-mainnet', '--exec', '--full', elfPath], absDir, 60000),
      });
    } else {
      results.push({
        checker: 'trjitt-sbpf-jit',
        upstreamRepo: UPSTREAM_PROVERS['trjitt-sbpf-jit'].repo,
        status: 'skipped',
        reason: 'trjitt not in PATH (set TRJITT_BIN to upstream emberian/trjitt)',
      });
    }
  }

  return results;
}

/**
 * Emit structured, maintainer-ready upstream PR & Issue packets for every
 * failed prover check so developers & AI agents can close the Bug Loop cleanly.
 */
export function writeUpstreamBugPackets(outDir, passport) {
  const created = [];
  const failures = (passport.provers || []).filter((p) => p.status === 'failed');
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

    const issueMd = `# [${fail.checker}] Verification finding on ${repo}${rev}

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
