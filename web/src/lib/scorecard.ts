import type { ProgramInspection } from './verifier';

export type MeterStatus = 'PASS' | 'PARTIAL' | 'WARN' | 'FAIL' | 'UNSCANNED' | 'RESERVED';

export interface ScoreMeter {
  id: string;
  layer: 'on-chain' | 'source' | 'pqc';
  label: string;
  points: number;
  maxPoints: number;
  status: MeterStatus;
  summary: string;
  fix: string;
}

export interface MeteredScorecard {
  earned: number;
  onChainEarned: number;
  onChainMax: number;
  totalMax: number;
  meters: ScoreMeter[];
}

/**
 * Browser-side Dual-Layer Metered Scorecard (mirrors cli/src/scorecard.mjs).
 * On-chain scans evaluate 60 live points (Bytecode Crypto 25 + Governance 20 + Binary Integrity 15).
 * Source TxV2/Off-Curve (30 pts) stay transparently UNSCANNED until audited via CLI, and Active PQC (10 pts)
 * stays RESERVED until live on-chain PQC is active — preventing dishonest 100/100 grades.
 */
export function computeOnChainScorecard(
  result: ProgramInspection,
  parityMatch = false,
): MeteredScorecard {
  const elf = result.elf;
  const meters: ScoreMeter[] = [];

  // 1. Bytecode Crypto Hygiene (0–25)
  const blocking = elf.pqc.findings.filter((f) => f.kind !== 'governance' && f.severity === 'blocking');
  const curveWarn = elf.pqc.findings.filter((f) => f.kind === 'syscall' && f.severity === 'warning');
  const cryptoPts = blocking.length > 0 ? 0 : curveWarn.length > 0 ? 10 : 25;
  meters.push({
    id: 'bytecode_crypto',
    layer: 'on-chain',
    label: 'Bytecode Crypto Hygiene',
    points: cryptoPts,
    maxPoints: 25,
    status: cryptoPts === 25 ? 'PASS' : cryptoPts > 0 ? 'WARN' : 'FAIL',
    summary:
      cryptoPts === 25
        ? 'Zero classical precompiles or Shor-vulnerable curve syscalls in ELF.'
        : cryptoPts > 0
          ? `Shor-vulnerable elliptic-curve syscalls (${curveWarn.map((f) => f.name).join(', ')}).`
          : `Hardcodes classical signature verification (${blocking.map((f) => f.name).join(', ')}).`,
    fix:
      cryptoPts === 25
        ? ''
        : 'Remove embedded Ed25519/Secp256k1 precompiles & curve syscalls; rely on is_signer or PQC verification.',
  });

  // 2. Upgrade Governance (0–20)
  const kind = result.authorityInfo?.kind || (result.immutable ? 'BURNED' : 'MUTABLE');
  const govPts =
    result.immutable || kind === 'BURNED'
      ? 20
      : kind === 'SQUADS-MULTISIG' || kind === 'SPL-GOVERNANCE' || kind === 'PROGRAM-PDA'
        ? 10
        : 0;
  meters.push({
    id: 'upgrade_gov',
    layer: 'on-chain',
    label: 'Upgrade Governance',
    points: govPts,
    maxPoints: 20,
    status: govPts === 20 ? 'PASS' : govPts > 0 ? 'PARTIAL' : 'FAIL',
    summary:
      govPts === 20
        ? 'Upgrade authority permanently burned (immutable).'
        : govPts > 0
          ? `Mutable via ${kind} (upgrade authority still classical Ed25519-gated).`
          : `Mutable via ${kind} (single upgrade authority is a Q-Day takeover vector).`,
    fix:
      govPts === 20
        ? ''
        : 'Burn upgrade authority (--final) or gate upgrades behind a PQC multisig.',
  });

  // 3. Binary & Build Integrity (0–15)
  let binPts = 0;
  const binNotes: string[] = [];
  if (elf.sbpfVersion === 'sBPF v3') {
    binPts += 5;
    binNotes.push('sBPF v3');
  }
  if (elf.writableBytes === 0) {
    binPts += 4;
    binNotes.push('0B rw globals');
  }
  if (elf.surfaces.zeroPanicSyscalls) {
    binPts += 3;
    binNotes.push('0 panic syscalls');
  }
  if (result.otterSec?.verified || parityMatch) {
    binPts += 3;
    binNotes.push(parityMatch ? 'SHA-256 parity ✓' : 'OtterSec verified ✓');
  }
  meters.push({
    id: 'binary_integrity',
    layer: 'on-chain',
    label: 'Binary & Build Integrity',
    points: binPts,
    maxPoints: 15,
    status: binPts >= 12 ? 'PASS' : binPts >= 6 ? 'PARTIAL' : 'WARN',
    summary: binNotes.length > 0 ? binNotes.join(' · ') : 'Legacy sBPF v0 · writable globals · unverified build.',
    fix:
      binPts === 15
        ? ''
        : 'Compile to sBPF v3, zero writable .data/.bss & panic syscalls, and verify build on OtterSec.',
  });

  // 4 & 5. Source-Level Edgenet / TxV2 Checks (30 pts total — audited via CLI on repo)
  meters.push({
    id: 'off_curve',
    layer: 'source',
    label: 'Off-Curve / PQ Key Safety',
    points: 0,
    maxPoints: 15,
    status: 'UNSCANNED',
    summary: 'Run CLI on repo (ratum-verify check .) for !isOnCurve & ATA file:line audit.',
    fix: '',
  });
  meters.push({
    id: 'txv2_wire_fee',
    layer: 'source',
    label: 'TxV2 Wire & Priority-Fee Config',
    points: 0,
    maxPoints: 15,
    status: 'UNSCANNED',
    summary: 'Run CLI on repo for 1,232 B wire caps & ComputeBudget 0-fee TxV2 trap.',
    fix: '',
  });

  // 6. Active On-Chain PQC (0–10 · Reserved)
  meters.push({
    id: 'active_pqc',
    layer: 'pqc',
    label: 'Active On-Chain PQC',
    points: 0,
    maxPoints: 10,
    status: 'RESERVED',
    summary: 'Reserved for live on-chain PQC (WOTS+ / ML-DSA-44 / Falcon / Vector). Classical max = 90/100.',
    fix: '',
  });

  const onChainEarned = cryptoPts + govPts + binPts;
  return {
    earned: onChainEarned,
    onChainEarned,
    onChainMax: 60,
    totalMax: 100,
    meters,
  };
}
