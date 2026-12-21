#!/usr/bin/env node
/**
 * Autonomous zero-manual-input sync for Ratum Verify.
 * 1. Re-scans every tracked Solana Mainnet program via JSON-RPC (detects upgrades,
 *    burned upgrade authorities, ELF SHA-256 changes, and PQC score shifts).
 * 2. Refreshes latest commits & stars for all tracked PQC & prover repos via GitHub API.
 * 3. Emits a changelog diff summary so CI can auto-commit only on real network/repo changes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectOnChainProgram } from '../src/rpc.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const RPC_URL = process.env.SOLANA_RPC_URL || 'https://solana-rpc.publicnode.com';

const indexPath = path.join(ROOT, 'index/mainnet-index.json');
const prevIndex = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
const changes = [];
const updatedPrograms = [];

for (const prev of prevIndex.programs) {
  try {
    const res = await inspectOnChainProgram(prev.programId, RPC_URL);
    if (res.elf.sha256 !== prev.sha256) {
      changes.push(`UPGRADE: ${prev.name} ELF SHA-256 changed (${prev.sha256.slice(0, 8)} → ${res.elf.sha256.slice(0, 8)})`);
    }
    if (res.immutable !== prev.immutable) {
      changes.push(`GOVERNANCE: ${prev.name} immutability changed (${prev.immutable} → ${res.immutable})`);
    }
    if (res.elf.pqc.score !== prev.pqc?.score) {
      changes.push(`PQC: ${prev.name} score changed (${prev.pqc?.score}/5 → ${res.elf.pqc.score}/5)`);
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
  } catch (err) {
    console.warn(`WARN: skipped ${prev.name} (${err.message}); keeping last verified snapshot`);
    updatedPrograms.push(prev);
  }
  await new Promise((r) => setTimeout(r, 200));
}

const nextIndex = {
  ...prevIndex,
  generatedAt: new Date().toISOString(),
  autoSyncInterval: '6h',
  programs: updatedPrograms,
};

const indexJson = JSON.stringify(nextIndex, null, 2) + '\n';
fs.writeFileSync(indexPath, indexJson);
fs.writeFileSync(path.join(ROOT, 'web/public/index.json'), indexJson);
fs.writeFileSync(path.join(ROOT, 'web/src/data/mainnet-index.json'), indexJson);

// Refresh PQC & Prover repo feed too
await import('./refresh-feed.mjs');

console.log(`\nAuto-sync complete. Programs: ${updatedPrograms.length} | Network diffs detected: ${changes.length}`);
for (const c of changes) console.log(`  - ${c}`);
