import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { isValidPubkey } from './base58.mjs';
import { analyzeElf } from './elf.mjs';
import { DEFAULT_MAINNET_RPC, inspectOnChainProgram } from './rpc.mjs';

export const BENCH_SCHEMA = 'ratum-bench/v1';

// Solana Mainnet rent-exempt formula for Upgradeable Loader ProgramData account:
// (128 account overhead + 45 ProgramData header + elfBytes) * 3480 lamports/byte-yr * 2 yrs
export function estimateProgramDataRentSol(elfBytes) {
  const lamports = (128 + 45 + Number(elfBytes || 0)) * 3480 * 2;
  return Number((lamports / 1e9).toFixed(6));
}

/**
 * Benchmark one or more arbitrary Solana Program IDs or local .so binaries
 * into a canonical ratum-bench/v1 JSON artifact importable directly into
 * the interactive Benchmark Arena at https://ratum.xyz.
 */
export async function runBenchmarkSuite({
  targets,
  rpcUrl = DEFAULT_MAINNET_RPC,
  labels = [],
  measuredCu = null,
  instruction = null,
}) {
  if (!Array.isArray(targets) || targets.length === 0) {
    throw new Error('At least one target (<PROGRAM_ID> or <file.so>) is required.');
  }

  const entries = [];
  for (let i = 0; i < targets.length; i++) {
    const raw = targets[i];
    const customLabel = labels[i] || null;

    if (isValidPubkey(raw)) {
      const chain = await inspectOnChainProgram(raw, rpcUrl);
      entries.push({
        id: chain.programId,
        label: customLabel || `${chain.programId.slice(0, 4)}…${chain.programId.slice(-4)}`,
        source: 'on-chain',
        programId: chain.programId,
        loader: chain.loader,
        immutable: chain.immutable,
        elfBytes: chain.elf.elfBytes,
        instructionSlots: chain.elf.instructionSlots,
        textBytes: chain.elf.textBytes,
        writableBytes: chain.elf.writableBytes,
        syscallCount: chain.elf.syscallCount,
        syscalls: chain.elf.syscalls,
        sbpfVersion: chain.elf.sbpfVersion,
        toolchain: chain.elf.toolchain,
        sha256: chain.elf.sha256,
        rentSol: estimateProgramDataRentSol(chain.elf.elfBytes),
        pqc: chain.elf.pqc,
        cu: i === 0 && measuredCu !== null ? measuredCu : null,
        instruction: i === 0 ? instruction : null,
      });
    } else if (fs.existsSync(raw) && fs.statSync(raw).isFile()) {
      const abs = path.resolve(raw);
      const elf = await analyzeElf(fs.readFileSync(abs));
      entries.push({
        id: `local:${elf.sha256.slice(0, 12)}`,
        label: customLabel || path.basename(abs),
        source: 'local-elf',
        programId: null,
        loader: 'Local .so',
        immutable: null,
        elfBytes: elf.elfBytes,
        instructionSlots: elf.instructionSlots,
        textBytes: elf.textBytes,
        writableBytes: elf.writableBytes,
        syscallCount: elf.syscallCount,
        syscalls: elf.syscalls,
        sbpfVersion: elf.sbpfVersion,
        toolchain: elf.toolchain,
        sha256: elf.sha256,
        rentSol: estimateProgramDataRentSol(elf.elfBytes),
        pqc: elf.pqc,
        cu: i === 0 && measuredCu !== null ? measuredCu : null,
        instruction: i === 0 ? instruction : null,
      });
    } else {
      throw new Error(`Benchmark target not found and not a valid Solana Program ID: ${raw}`);
    }
  }

  return {
    schema: BENCH_SCHEMA,
    generatedAt: new Date().toISOString(),
    environment: {
      platform: `${os.platform()}-${os.arch()}`,
      node: process.version,
      cleanRoom: true,
    },
    entries,
    vmRuns: [],
  };
}

export function formatBenchmarkTable(suite) {
  const lines = [
    `\n=== RATUM BENCHMARK ARENA (${suite.schema}) ===`,
    `Generated: ${suite.generatedAt} · ${suite.environment.platform} · ${suite.entries.length} program(s)\n`,
  ];
  const base = suite.entries[0];
  for (const e of suite.entries) {
    const ratio = base && base.elfBytes > 0 ? `${(e.elfBytes / base.elfBytes).toFixed(2)}x` : '1.00x';
    const cuText = e.cu !== null ? ` · CU: ${e.cu}` : '';
    lines.push(
      `- ${e.label} (${e.toolchain}, ${e.sbpfVersion})`,
      `  ELF: ${e.elfBytes.toLocaleString()} B (${ratio}) · Slots: ${e.instructionSlots.toLocaleString()} · Syscalls: ${e.syscallCount} · Rent: ${e.rentSol} SOL · PQC: ${e.pqc.score}/5 (${e.pqc.status})${cuText}`,
      `  SHA-256: ${e.sha256}`,
    );
  }
  lines.push('');
  return lines.join('\n');
}
