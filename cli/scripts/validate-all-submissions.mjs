#!/usr/bin/env node
// Clean-room CI gate: validates every JSON submission under benchmarks/submissions/
// and cryptographically verifies on-chain SHA-256 parity for all deployed Program IDs.
import fs from 'node:fs';
import path from 'node:path';
import { validateBenchSubmission } from '../src/validate-bench.mjs';

const subDir = path.resolve(import.meta.dirname, '../../benchmarks/submissions');
const verifyChain = process.argv.includes('--verify-chain');

if (!fs.existsSync(subDir)) {
  console.log('No benchmarks/submissions directory found.');
  process.exit(0);
}

const files = fs.readdirSync(subDir).filter((f) => f.endsWith('.json')).sort();
let failures = 0;

for (const f of files) {
  const full = path.join(subDir, f);
  const data = JSON.parse(fs.readFileSync(full, 'utf8'));
  const res = await validateBenchSubmission(data, { verifyChain });
  if (res.valid) {
    console.log(`✓ ${f} (${data.provenance})`);
    for (const w of res.warnings) console.log(`  [WARN] ${w}`);
  } else {
    failures++;
    console.error(`✗ ${f}`);
    for (const e of res.errors) console.error(`  [ERR] ${e}`);
  }
}

console.log(`\nValidated ${files.length} submission(s), ${failures} failure(s).`);
process.exit(failures === 0 ? 0 : 1);
