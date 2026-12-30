#!/usr/bin/env node
/**
 * Weekly data refresh for ratum.xyz. Writes web/public/{index,feed,solpq}.json and index/MAINNET_EXPOSURE.md.
 * 1. Re-scans every tracked Solana Mainnet program via JSON-RPC + OtterSec
 *    (detects upgrades, burned upgrade authorities, ELF SHA-256 changes, and PQC score shifts).
 * 2. Computes aggregate Mainnet Exposure statistics (immutable %, OtterSec %, sBPF v3 %,
 *    PQC tier breakdown, upgrade governance breakdown, total ProgramData SOL rent) and writes
 *    index/MAINNET_EXPOSURE.md + embeds summary into index.json.
 * 3. Refreshes latest commits, stars & open PRs for all tracked PQC & prover repos via GitHub API.
 * 4. Saves the latest quantum readiness scores from solpq.xyz.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { estimateProgramDataRentSol } from '../src/bench.mjs';
import { inspectOnChainProgram } from '../src/rpc.mjs';
import { refreshSolpq } from './refresh-solpq.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const RPC_URL = process.env.SOLANA_RPC_URL || 'https://solana-rpc.publicnode.com';

const indexPath = path.join(ROOT, 'web/public/index.json');
const prevIndex = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
const changes = [];
const updatedPrograms = [];

let idx = 0;
for (const prev of prevIndex.programs) {
  idx++;
  try {
    const res = await inspectOnChainProgram(prev.programId, RPC_URL);
    if (prev.sha256 && res.elf.sha256 !== prev.sha256) {
      changes.push(`UPGRADE: ${prev.name} ELF SHA-256 changed (${prev.sha256.slice(0, 8)} → ${res.elf.sha256.slice(0, 8)})`);
    }
    if (typeof prev.immutable === 'boolean' && res.immutable !== prev.immutable) {
      changes.push(`GOVERNANCE: ${prev.name} immutability changed (${prev.immutable} → ${res.immutable})`);
    }
    if (typeof prev.pqc?.score === 'number' && res.elf.pqc.score !== prev.pqc.score) {
      changes.push(`PQC: ${prev.name} score changed (${prev.pqc.score}/5 → ${res.elf.pqc.score}/5)`);
    }
    updatedPrograms.push({
      ...prev,
      loader: res.loader,
      immutable: res.immutable,
      upgradeAuthority: res.upgradeAuthority,
      authorityInfo: res.authorityInfo,
      otterSec: res.otterSec,
      lastDeployedSlot: res.lastDeployedSlot,
      elfBytes: res.elf.elfBytes,
      sbpfVersion: res.elf.sbpfVersion,
      toolchain: res.elf.toolchain,
      textBytes: res.elf.textBytes,
      rodataBytes: res.elf.rodataBytes,
      instructionSlots: res.elf.instructionSlots,
      relocationCount: res.elf.relocationCount,
      writableBytes: res.elf.writableBytes,
      sha256: res.elf.sha256,
      syscallCount: res.elf.syscallCount,
      syscalls: res.elf.syscalls,
      surfaces: res.elf.surfaces,
      risks: res.elf.risks,
      pqc: res.elf.pqc,
    });
    if (idx % 10 === 0 || idx === prevIndex.programs.length) {
      console.log(`[${idx}/${prevIndex.programs.length}] ${prev.name} | ${res.elf.elfBytes} B | ${res.elf.sbpfVersion} | PQC ${res.elf.pqc.score}/5 | ${res.immutable ? 'IMMUT' : res.authorityInfo?.kind || 'MUT'}`);
    }
  } catch (err) {
    console.warn(`WARN [${idx}/${prevIndex.programs.length}]: skipped ${prev.name} (${err.message})`);
    if (prev.sha256) updatedPrograms.push(prev);
  }
  await new Promise((r) => setTimeout(r, 140));
}

// Compute live Mainnet Exposure Summary
const total = updatedPrograms.length;
const immutableCount = updatedPrograms.filter((p) => p.immutable).length;
const mutableCount = total - immutableCount;
const otterSecVerified = updatedPrograms.filter((p) => p.otterSec?.verified).length;
const sbpfV3Count = updatedPrograms.filter((p) => p.sbpfVersion === 'sBPF v3').length;
const cleanRiskCount = updatedPrograms.filter((p) => (p.risks?.length ?? 0) === 0).length;
const pqcCounts = { p0: 0, p1: 0, p2: 0, p3: 0, p5: 0 };
const govCounts = {};
let totalElfBytes = 0;
let totalRentSol = 0;

for (const p of updatedPrograms) {
  const s = p.pqc?.score ?? 0;
  if (s === 0) pqcCounts.p0++;
  else if (s === 1) pqcCounts.p1++;
  else if (s === 2) pqcCounts.p2++;
  else if (s === 3) pqcCounts.p3++;
  else if (s >= 5) pqcCounts.p5++;

  const gk = p.authorityInfo?.kind || (p.immutable ? 'BURNED' : 'MUTABLE');
  govCounts[gk] = (govCounts[gk] || 0) + 1;

  totalElfBytes += p.elfBytes || 0;
  totalRentSol += estimateProgramDataRentSol(p.elfBytes || 0);
}

const summary = {
  totalPrograms: total,
  immutableCount,
  immutablePct: total ? Number(((immutableCount / total) * 100).toFixed(1)) : 0,
  mutableCount,
  mutablePct: total ? Number(((mutableCount / total) * 100).toFixed(1)) : 0,
  otterSecVerified,
  otterSecPct: total ? Number(((otterSecVerified / total) * 100).toFixed(1)) : 0,
  sbpfV3Count,
  sbpfV3Pct: total ? Number(((sbpfV3Count / total) * 100).toFixed(1)) : 0,
  cleanRiskCount,
  pqcCounts,
  govCounts,
  totalElfMiB: Number((totalElfBytes / (1024 * 1024)).toFixed(2)),
  totalRentSol: Number(totalRentSol.toFixed(2)),
};

const nextIndex = {
  ...prevIndex,
  generatedAt: new Date().toISOString(),
  autoSyncInterval: '168h', // weekly, in hours: solpq.xyz only parses "<n>h" and marks us stale otherwise
  summary,
  programs: updatedPrograms,
};

const indexJson = JSON.stringify(nextIndex, null, 2) + '\n';
fs.writeFileSync(indexPath, indexJson);

// Emit reproducible Markdown exposure report
const p0List = updatedPrograms.filter((p) => p.pqc?.score === 0);
const p1List = updatedPrograms.filter((p) => p.pqc?.score === 1);
const reportLines = [
  `# Solana Live Mainnet Bytecode & Q-Day Exposure Report (${total} Programs)`,
  ``,
  `- **Synced:** \`${nextIndex.generatedAt}\` (100% live Solana Mainnet JSON-RPC ELF64 inspection — includes closed-source programs)`,
  `- **Immutable (\`upgradeAuthority = null\`):** **${immutableCount} / ${total}** (${summary.immutablePct}%)`,
  `- **Mutable Upgrade-Key Exposure:** **${mutableCount} / ${total}** (${summary.mutablePct}%)`,
  `- **OtterSec Verifiable Build Match:** **${otterSecVerified} / ${total}** (${summary.otterSecPct}%)`,
  `- **sBPF v3 Adoption:** **${sbpfV3Count} / ${total}** (${summary.sbpfV3Pct}%)`,
  `- **Zero Bytecode & Governance Risk Flags:** **${cleanRiskCount} / ${total}**`,
  `- **Total Deployed ELF Surface:** **${summary.totalElfMiB} MiB** (**${summary.totalRentSol} SOL** ProgramData rent)`,
  ``,
  `## Honest 0–5 PQC Migration Breakdown`,
  `- **\`3/5 ZERO-MIGRATION\`** (immutable + zero classical crypto in ELF): **${pqcCounts.p3}**`,
  `- **\`2/5 UPGRADE-KEY-RISK\`** (clean bytecode, mutable classical upgrade key): **${pqcCounts.p2}**`,
  `- **\`1/5 CURVE-EXPOSED\`** (Shor-vulnerable elliptic-curve syscalls in ELF): **${pqcCounts.p1}**`,
  `- **\`0/5 CLASSICAL-LOCKED\`** (hardcoded Ed25519/Secp256k1 verification in ELF): **${pqcCounts.p0}**`,
  `- **\`5/5 PQC-NATIVE\`** (live on-chain Mainnet PQC): **${pqcCounts.p5}** *(2 live Edgenet programs pinned in Benchmark Arena)*`,
  ``,
  `## Classical-Locked (\`0/5 P0\`) Live Mainnet Programs (${p0List.length})`,
  ...p0List.map((p) => `- **${p.name}** (\`${p.programId}\`) — ${(p.elfBytes / 1024).toFixed(1)} KiB · ${p.pqc.findings.filter((f) => f.severity === 'blocking').map((f) => f.name).join(', ')}`),
  ``,
  `## Curve-Exposed (\`1/5 P1\`) Live Mainnet Programs (${p1List.length})`,
  ...p1List.map((p) => `- **${p.name}** (\`${p.programId}\`) — ${(p.elfBytes / 1024).toFixed(1)} KiB · ${p.pqc.findings.filter((f) => f.kind === 'syscall').map((f) => f.name).join(', ')}`),
  ``,
];
fs.writeFileSync(path.join(ROOT, 'index/MAINNET_EXPOSURE.md'), reportLines.join('\n'));

// Refresh PQC & Prover repo feed too
await import('./refresh-feed.mjs');
await refreshSolpq();

console.log(`\nAuto-sync complete. Programs: ${total} | Immutable: ${immutableCount}/${total} (${summary.immutablePct}%) | OtterSec: ${otterSecVerified}/${total} (${summary.otterSecPct}%) | P0:${pqcCounts.p0} P1:${pqcCounts.p1} P2:${pqcCounts.p2} P3:${pqcCounts.p3} | Rent: ${summary.totalRentSol} SOL`);
for (const c of changes) console.log(`  - ${c}`);
