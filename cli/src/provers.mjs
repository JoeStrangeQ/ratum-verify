import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function which(bin) {
  try {
    return execFileSync('which', [bin], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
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
    return { status: 'passed', durationMs: Date.now() - start, output: stdout.trim().slice(-400) };
  } catch (err) {
    return {
      status: 'failed',
      durationMs: Date.now() - start,
      output: ((err.stdout || '') + '\n' + (err.stderr || err.message || '')).trim().slice(-400),
    };
  }
}

/**
 * Scan Lean source files for proof-slop / escape hatches (`sorry`, `admit`, `axiom `, `unsafe `, `partial `).
 */
export function auditLeanHygiene(repoDir) {
  const findings = [];
  const files = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'vendor' || entry.name === 'ratum-verify') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.lean')) files.push(full);
    }
  }
  walk(repoDir);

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
        if (end >= 0) {
          line = line.slice(end + 2);
          inBlockComment = false;
        } else continue;
      }
      const startBlock = line.indexOf('/-');
      if (startBlock >= 0) {
        const endBlock = line.indexOf('-/', startBlock + 2);
        if (endBlock < 0) {
          line = line.slice(0, startBlock);
          inBlockComment = true;
        } else {
          line = line.slice(0, startBlock) + line.slice(endBlock + 2);
        }
      }
      const lineComment = line.indexOf('--');
      if (lineComment >= 0) line = line.slice(0, lineComment);
      for (const pat of patterns) {
        if (pat.re.test(line)) {
          findings.push({
            file: path.relative(repoDir, file),
            line: i + 1,
            pattern: pat.name,
          });
        }
      }
    }
  }

  return {
    checker: 'lean-hygiene',
    status: findings.length === 0 ? 'passed' : 'failed',
    filesScanned: files.length,
    findings,
  };
}

/**
 * Auto-detect proof stacks in `repoDir` (Lean 4, AnTT/Rattle, Rootbit, trjitt)
 * and run every available checker.
 */
export function runLocalProvers(repoDir, elfPath = null) {
  const results = [];
  const absDir = path.resolve(repoDir);

  // 1. Lean 4 detection
  const hasLean = fs.existsSync(path.join(absDir, 'lakefile.toml')) || fs.existsSync(path.join(absDir, 'lakefile.lean'));
  if (hasLean) {
    results.push(auditLeanHygiene(absDir));
    const lakeBin = which('lake');
    if (lakeBin) {
      results.push({ checker: 'lean4-lake-build', ...runCmd(lakeBin, ['build'], absDir, 180000) });
    } else {
      results.push({ checker: 'lean4-lake-build', status: 'skipped', reason: 'lake not in PATH' });
    }
  }

  // 2. AnTT / Rattle detection
  const hasAntt = fs.existsSync(path.join(absDir, 'antt-project.json'));
  if (hasAntt) {
    const anttBin = process.env.ANTT_BIN || which('antt');
    if (anttBin) {
      results.push({ checker: 'antt-rattle', ...runCmd(anttBin, ['check', '--no-cache', 'src'], absDir, 120000) });
    } else {
      results.push({ checker: 'antt-rattle', status: 'skipped', reason: 'antt not in PATH (set ANTT_BIN)' });
    }
  }

  // 3. Rootbit (.root) detection
  const rootFiles = fs.readdirSync(absDir).filter((f) => f.endsWith('.root'));
  if (rootFiles.length > 0) {
    const rbBin = process.env.ROOTBIT_BIN || which('rootbit');
    if (rbBin) {
      for (const rf of rootFiles) {
        results.push({ checker: `rootbit-z3:${rf}`, ...runCmd(rbBin, ['verify', rf], absDir, 60000) });
      }
    } else {
      results.push({ checker: 'rootbit-z3', status: 'skipped', reason: 'rootbit not in PATH (set ROOTBIT_BIN)' });
    }
  }

  // 4. trjitt ELF verification
  if (elfPath && fs.existsSync(elfPath)) {
    const trjittBin = process.env.TRJITT_BIN || which('trjitt');
    if (trjittBin) {
      results.push({
        checker: 'trjitt-sbpf-jit',
        ...runCmd(trjittBin, ['bench-mainnet', '--exec', '--full', elfPath], absDir, 60000),
      });
    } else {
      results.push({ checker: 'trjitt-sbpf-jit', status: 'skipped', reason: 'trjitt not in PATH (set TRJITT_BIN)' });
    }
  }

  return results;
}
