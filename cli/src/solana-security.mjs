import fs from 'node:fs';
import path from 'node:path';

const SKIP_DIRS = new Set(['.git', 'node_modules', 'target', 'dist', 'build', '.lake', 'vendor', 'tests', 'test', 'benches', 'examples']);

function walkRustProgramFiles(rootDir) {
  const out = [];
  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.rs')) out.push(full);
    }
  }
  walk(rootDir);
  return out;
}

/**
 * Zero-dependency deterministic Solana on-chain Rust/Anchor/Pinocchio security auditor.
 * Complements external Radar/Kani/Lean/Lasso checks in Stage 1 delta scans.
 */
export function auditSolanaSecurity(repoDir) {
  const absDir = path.resolve(repoDir);
  const files = walkRustProgramFiles(absDir);
  const findings = [];

  for (const file of files) {
    const rel = path.relative(absDir, file).replace(/\\/g, '/');
    // Skip non-program test harnesses and build scripts
    if (/(^|\/)(tests?|benches?|mocks?|fuzz)\//i.test(rel) || rel.endsWith('_test.rs')) continue;

    let text;
    try {
      text = fs.readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    const lines = text.split('\n');
    let inCfgTest = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      if (trimmed.startsWith('//')) continue;
      if (/^#\[cfg\(test\)\]/.test(trimmed)) {
        inCfgTest = true;
        continue;
      }
      if (inCfgTest) continue;

      if (/\binit_if_needed\b/.test(line)) {
        findings.push({
          code: 'ANCHOR_INIT_IF_NEEDED',
          severity: 'high',
          file: rel,
          line: i + 1,
          snippet: trimmed.slice(0, 110),
          reason: 'Anchor init_if_needed attribute can enable re-initialization / account-takeover attacks if not guarded',
          fix: 'Replace init_if_needed with explicit init + separate update instruction, or enforce strict discriminator/owner checks.',
        });
      }

      if (/\b(ed25519_program::ID|secp256k1_program::ID|sol_secp256k1_recover|sol_alt_bn128_)\b/.test(line)) {
        findings.push({
          code: 'ONCHAIN_CLASSICAL_CRYPTO_LOCKIN',
          severity: 'high',
          file: rel,
          line: i + 1,
          snippet: trimmed.slice(0, 110),
          reason: 'On-chain Rust source couples directly to classical Ed25519/Secp256k1/BN128 precompile or syscall (Q-Day lock-in)',
          fix: 'Delegate authority checks to native AccountInfo.is_signer / PDAs or abstract behind a scheme-agnostic PQ verifier (WOTS+/ML-DSA).',
        });
      }

      if (/\btry_from_slice\s*\([^)]*(?:\.data\b|borrow\s*\()/.test(line)) {
        const windowText = lines.slice(Math.max(0, i - 10), Math.min(lines.length, i + 4)).join('\n');
        if (/\bAccountInfo\b/.test(windowText) && !/\.owner\b|check_program|owner_check/i.test(windowText)) {
          findings.push({
            code: 'RAW_DESER_WITHOUT_OWNER_CHECK',
            severity: 'high',
            file: rel,
            line: i + 1,
            snippet: trimmed.slice(0, 110),
            reason: 'Deserializing raw AccountInfo bytes via try_from_slice without visible nearby .owner check',
            fix: 'Verify account.owner == program_id (or expected SPL program ID) before deserializing raw account data.',
          });
        }
      }
    }
  }

  // Cap per-code noisy repetitions cleanly
  const deduped = [];
  const counts = new Map();
  for (const f of findings) {
    const n = counts.get(f.code) || 0;
    if (n < 5) {
      counts.set(f.code, n + 1);
      deduped.push(f);
    }
  }

  return {
    checker: 'rust-patterns',
    kind: 'advisory',
    status: files.length === 0 ? 'not-run' : deduped.length === 0 ? 'passed' : 'failed',
    ...(files.length === 0 ? { reason: 'no Rust program source found' } : {}),
    filesScanned: files.length,
    findings: deduped,
  };
}
