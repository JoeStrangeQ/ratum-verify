import fs from 'node:fs';
import path from 'node:path';

const SOURCE_EXTS = new Set(['.rs', '.ts', '.tsx', '.js', '.mjs', '.cjs', '.py', '.lean', '.rattle', '.root']);
const SKIP_DIRS = new Set(['node_modules', 'target', '.git', '.lake', 'dist', 'build', '.next', 'vendor', 'coverage', 'docs']);

function walkSourceFiles(rootDir, out = []) {
  if (!fs.existsSync(rootDir)) return out;
  for (const ent of fs.readdirSync(rootDir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(ent.name)) continue;
    const full = path.join(rootDir, ent.name);
    if (ent.isDirectory()) {
      walkSourceFiles(full, out);
    } else if (SOURCE_EXTS.has(path.extname(ent.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out;
}

function snippetOf(line, max = 96) {
  const s = line.trim().replace(/\s+/g, ' ');
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

const CHECK_SPECS = [
  {
    id: 'off_curve',
    label: 'Off-Curve / PQ Key Safety',
    maxPoints: 15,
    fix: 'Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).',
    patterns: [
      { re: /TokenOwnerOffCurveError/, reason: 'Explicitly rejects off-curve owners via TokenOwnerOffCurveError' },
      {
        re: /!\s*(?:PublicKey\.)?isOnCurve\b/,
        check: (line) => !/return\s*\[/.test(line),
        reason: 'Explicitly rejects off-curve owners (breaks PDA & ML-DSA-44 PQ keys)',
      },
      { re: /\bgetAssociatedTokenAddress(?:Sync)?\s*\([^)]*\)/, check: (line) => !/true/.test(line), reason: 'getAssociatedTokenAddress call without allowOwnerOffCurve = true' },
    ],
  },
  {
    id: 'wire_1232',
    label: 'TxV2 Wire Cap (No 1,232 B Hardcap)',
    maxPoints: 8,
    fix: 'Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.',
    patterns: [
      {
        re: /\b(?:PACKET_DATA_SIZE|MAX_TRANSACTION_SIZE|MAX_TX_SIZE|maxTxSize|TX_SIZE_LIMIT|FD_TXN_MTU|MAX_RAW_TX)\b[^\n]{0,40}\b(?:1232|1280)\b|(?:packet|tx|transaction|mtu|wire|serialized|message|size|bytes)[^\n]{0,36}\b1232\b|\b1232\b[^\n]{0,36}(?:packet|tx|transaction|mtu|wire|serialized|message|size|bytes)/i,
        check: (line) => !/\(\s*o\s*:=\s*1232\s*\)/.test(line),
        reason: 'Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)',
      },
    ],
  },
  {
    id: 'txv2_config',
    label: 'TxV2 Header Priority Fee & CU Config',
    maxPoints: 7,
    fix: 'Emit native TxV2 header priority-fee & CU config (TransactionV2.setConfig) for PQ transactions; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.',
    patterns: [
      {
        re: /\bComputeBudgetProgram\.(?:setComputeUnitPrice|setComputeUnitLimit)\b|\bComputeBudgetInstruction::(?:set_compute_unit_price|set_compute_unit_limit)\b/,
        reason: 'Relies on legacy ComputeBudgetProgram instruction (silently pays 0 priority fee inside Edgenet TxV2)',
      },
    ],
  },
  {
    id: 'crypto_64b',
    label: 'Scheme-Agnostic Signatures (No 64 B Ed25519 Lock-In)',
    maxPoints: 0, // Informational / feeds Bytecode Crypto Hygiene when repo is audited
    fix: 'Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.',
    patterns: [
      {
        re: /\bed25519_program\b|\bEd25519Program\b|\bSIGNATURE_BYTES\s*==\s*64\b|\bsig(?:nature)?\.len\(\)\s*(?:!=|==)\s*64\b/i,
        reason: 'Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling',
      },
    ],
  },
  {
    id: 'sdk_compat',
    label: 'Modern SDK / @solana/kit Readiness',
    maxPoints: 0, // Advisory check
    fix: 'Add @solana/kit (or Web3.js v2+) compatibility alongside @solana/web3.js v1 for native TxV2 transaction encoding.',
    patterns: [
      {
        re: /["']@solana\/web3\.js["']\s*:\s*["'][\^~]?1\./,
        reason: 'Locked to @solana/web3.js v1.x (no native TxV2 / ML-DSA-44 builder)',
      },
    ],
  },
];

/**
 * Scan any Solana repository (Rust, TypeScript, JS, Python, Lean, Rootbit, Rattle)
 * for Edgenet 5.0 / TxV2 / ML-DSA-44 compatibility hazards, returning exact file:line
 * evidence snippets and actionable 1-line fixes.
 */
export function auditPqSource(repoDir) {
  const absRoot = path.resolve(repoDir);
  const files = walkSourceFiles(absRoot);
  // Also include package.json files for SDK lock-in detection
  const pkgJson = path.join(absRoot, 'package.json');
  if (fs.existsSync(pkgJson)) files.push(pkgJson);

  const checks = {};
  for (const spec of CHECK_SPECS) {
    checks[spec.id] = {
      id: spec.id,
      label: spec.label,
      maxPoints: spec.maxPoints,
      points: spec.maxPoints,
      status: 'PASS',
      fix: '',
      evidence: [],
    };
  }

  let hasTxv2Header = false;
  let hasKit = false;

  for (const file of files) {
    let text;
    try {
      text = fs.readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    const rel = path.relative(absRoot, file);
    if (/TransactionV2|setConfig|txv2/i.test(text)) hasTxv2Header = true;
    if (/@solana\/kit|@solana\/transactions/i.test(text)) hasKit = true;

    const lines = text.split('\n');
    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx];
      if (line.length > 500 || /^\s*(\/\/|#|\/\*|\*|--)/.test(line)) continue;
      for (const spec of CHECK_SPECS) {
        const entry = checks[spec.id];
        if (entry.evidence.length >= 5) continue;
        for (const p of spec.patterns) {
          if (p.re.test(line) && (!p.check || p.check(line))) {
            entry.evidence.push({
              file: rel,
              line: idx + 1,
              snippet: snippetOf(line),
              reason: p.reason,
            });
            break;
          }
        }
      }
    }
  }

  // Finalize statuses & points honestly
  for (const spec of CHECK_SPECS) {
    const c = checks[spec.id];
    if (c.evidence.length === 0) {
      c.status = 'PASS';
      c.points = spec.maxPoints;
    } else if (spec.id === 'txv2_config' && hasTxv2Header) {
      c.status = 'PARTIAL';
      c.points = Math.ceil(spec.maxPoints / 2);
      c.fix = spec.fix;
    } else if (spec.id === 'sdk_compat' && hasKit) {
      c.status = 'PASS';
      c.points = spec.maxPoints;
      c.evidence = [];
    } else {
      c.status = 'FAIL';
      c.points = 0;
      c.fix = spec.fix;
    }
  }

  const earnedSourcePoints =
    checks.off_curve.points + checks.wire_1232.points + checks.txv2_config.points;
  const maxSourcePoints =
    checks.off_curve.maxPoints + checks.wire_1232.maxPoints + checks.txv2_config.maxPoints;

  const failedChecks = Object.values(checks).filter((c) => c.status === 'FAIL');

  return {
    checker: 'pq-patterns',
    kind: 'advisory',
    ...(files.length === 0 ? { reason: 'no source files found' } : {}),
    status: files.length === 0 ? 'not-run' : failedChecks.length === 0 ? 'passed' : 'failed',
    filesScanned: files.length,
    earnedPoints: earnedSourcePoints,
    maxPoints: maxSourcePoints,
    checks,
    findings: failedChecks.flatMap((c) =>
      c.evidence.map((ev) => ({
        check: c.id,
        file: ev.file,
        line: ev.line,
        snippet: ev.snippet,
        reason: ev.reason,
        fix: c.fix,
      })),
    ),
  };
}
