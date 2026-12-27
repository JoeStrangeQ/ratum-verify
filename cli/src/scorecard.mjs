/**
 * Dual-Layer Metered 0–100 Scorecard (On-Chain 60 pts + Source TxV2/PQ 30 pts + Active PQC 10 pts reserved).
 * Never inflates classical programs to 100/100: max classical score is honestly 90/100 (or 60/60 on-chain only).
 */
export function computeMeteredScorecard({ onChain = null, localElf = null, pqSource = null, parityMatch = false }) {
  const elf = onChain?.elf ?? localElf ?? null;
  const meters = [];

  // 1. Bytecode Crypto Hygiene (0–25)
  if (elf) {
    const blocking = elf.pqc?.findings?.filter((f) => f.kind !== 'governance' && f.severity === 'blocking') ?? [];
    const curveWarn = elf.pqc?.findings?.filter((f) => f.kind === 'syscall' && f.severity === 'warning') ?? [];
    const pts = blocking.length > 0 ? 0 : curveWarn.length > 0 ? 10 : 25;
    meters.push({
      id: 'bytecode_crypto',
      layer: 'on-chain',
      label: 'Bytecode Crypto Hygiene',
      points: pts,
      maxPoints: 25,
      status: pts === 25 ? 'PASS' : pts > 0 ? 'WARN' : 'FAIL',
      summary:
        pts === 25
          ? 'Zero classical precompiles or Shor-vulnerable curve syscalls in ELF.'
          : pts > 0
            ? `Uses Shor-vulnerable elliptic-curve syscalls (${curveWarn.map((f) => f.name).join(', ')}).`
            : `Hardcodes classical signature verification (${blocking.map((f) => f.name).join(', ')}).`,
      fix:
        pts === 25
          ? ''
          : 'Remove embedded Ed25519/Secp256k1 precompiles & curve syscalls; rely on account is_signer or hash-based/ML-DSA PQC.',
    });
  } else {
    meters.push({
      id: 'bytecode_crypto',
      layer: 'on-chain',
      label: 'Bytecode Crypto Hygiene',
      points: 0,
      maxPoints: 25,
      status: 'UNSCANNED',
      summary: 'Provide a Program ID or .so binary to inspect compiled ELF bytecode.',
      fix: '',
    });
  }

  // 2. Upgrade Governance (0–20)
  if (onChain) {
    const kind = onChain.authorityInfo?.kind || (onChain.immutable ? 'BURNED' : 'MUTABLE');
    const pts = onChain.immutable || kind === 'BURNED'
      ? 20
      : kind === 'SQUADS-MULTISIG' || kind === 'SPL-GOVERNANCE' || kind === 'PROGRAM-PDA'
        ? 10
        : 0;
    meters.push({
      id: 'upgrade_gov',
      layer: 'on-chain',
      label: 'Upgrade Governance',
      points: pts,
      maxPoints: 20,
      status: pts === 20 ? 'PASS' : pts > 0 ? 'PARTIAL' : 'FAIL',
      summary:
        pts === 20
          ? 'Upgrade authority permanently burned (immutable on-chain).'
          : pts > 0
            ? `Mutable via ${kind} — upgrade key still classical Ed25519-gated.`
            : `Mutable via ${kind} — single classical upgrade authority is a Q-Day takeover vector.`,
      fix:
        pts === 20
          ? ''
          : 'Burn upgrade authority (solana program set-upgrade-authority --final) or migrate to a PQC-gated multisig.',
    });
  } else {
    meters.push({
      id: 'upgrade_gov',
      layer: 'on-chain',
      label: 'Upgrade Governance',
      points: 0,
      maxPoints: 20,
      status: 'UNSCANNED',
      summary: 'Provide a live Program ID to verify on-chain upgrade authority.',
      fix: '',
    });
  }

  // 3. Binary & Build Integrity (0–15)
  if (elf) {
    let pts = 0;
    const notes = [];
    if (elf.sbpfVersion === 'sBPF v3') {
      pts += 5;
      notes.push('sBPF v3');
    }
    if (elf.writableBytes === 0) {
      pts += 4;
      notes.push('0B rw globals');
    }
    if (elf.surfaces?.zeroPanicSyscalls) {
      pts += 3;
      notes.push('0 panic syscalls');
    }
    if (onChain?.otterSec?.verified || parityMatch) {
      pts += 3;
      notes.push(parityMatch ? 'SHA-256 parity' : 'OtterSec verified');
    }
    meters.push({
      id: 'binary_integrity',
      layer: 'on-chain',
      label: 'Binary & Build Integrity',
      points: pts,
      maxPoints: 15,
      status: pts >= 12 ? 'PASS' : pts >= 6 ? 'PARTIAL' : 'WARN',
      summary: notes.length > 0 ? notes.join(' · ') : 'Legacy sBPF v0 with writable globals / unverified build.',
      fix:
        pts === 15
          ? ''
          : 'Target sBPF v3, eliminate writable .data/.bss & panic syscalls, and publish an OtterSec verifiable build.',
    });
  } else {
    meters.push({
      id: 'binary_integrity',
      layer: 'on-chain',
      label: 'Binary & Build Integrity',
      points: 0,
      maxPoints: 15,
      status: 'UNSCANNED',
      summary: 'Provide a Program ID or .so binary to inspect ELF integrity.',
      fix: '',
    });
  }

  // 4. Off-Curve / PQ Key Safety (0–15 · Source Audit)
  if (pqSource?.checks?.off_curve) {
    const c = pqSource.checks.off_curve;
    meters.push({
      id: 'off_curve',
      layer: 'source',
      label: 'Off-Curve / PQ Key Safety',
      points: c.points,
      maxPoints: 15,
      status: c.status,
      summary:
        c.status === 'PASS'
          ? 'No !isOnCurve rejection or unsafe getAssociatedTokenAddress call detected.'
          : `${c.evidence.length} off-curve rejection/ATA hazard(s) found (${c.evidence[0]?.file}:${c.evidence[0]?.line}).`,
      fix: c.fix,
      evidence: c.evidence,
    });
  } else {
    meters.push({
      id: 'off_curve',
      layer: 'source',
      label: 'Off-Curve / PQ Key Safety',
      points: 0,
      maxPoints: 15,
      status: 'UNSCANNED',
      summary: 'Run CLI on repo (ratum-verify check .) to scan !isOnCurve & ATA derivations.',
      fix: '',
    });
  }

  // 5. TxV2 Wire & Priority-Fee Config (0–15 · Source Audit)
  if (pqSource?.checks?.wire_1232 && pqSource?.checks?.txv2_config) {
    const w = pqSource.checks.wire_1232;
    const t = pqSource.checks.txv2_config;
    const pts = w.points + t.points;
    const ev = [...w.evidence, ...t.evidence];
    meters.push({
      id: 'txv2_wire_fee',
      layer: 'source',
      label: 'TxV2 Wire & Priority-Fee Config',
      points: pts,
      maxPoints: 15,
      status: pts === 15 ? 'PASS' : pts > 0 ? 'PARTIAL' : 'FAIL',
      summary:
        pts === 15
          ? 'No hardcoded 1,232 B packet cap or legacy ComputeBudget 0-fee TxV2 trap.'
          : `${ev.length} TxV2 wire/fee hazard(s) found (${ev[0]?.file}:${ev[0]?.line}).`,
      fix: [w.fix, t.fix].filter(Boolean).join(' '),
      evidence: ev,
    });
  } else {
    meters.push({
      id: 'txv2_wire_fee',
      layer: 'source',
      label: 'TxV2 Wire & Priority-Fee Config',
      points: 0,
      maxPoints: 15,
      status: 'UNSCANNED',
      summary: 'Run CLI on repo (ratum-verify check .) to scan 1,232 B caps & TxV2 ComputeBudget.',
      fix: '',
    });
  }

  // 6. Active On-Chain PQC (0–10 · Reserved until live PQC verified)
  meters.push({
    id: 'active_pqc',
    layer: 'pqc',
    label: 'Active On-Chain PQC',
    points: 0,
    maxPoints: 10,
    status: 'RESERVED',
    summary: 'Reserved for live on-chain PQC verification (WOTS+ / ML-DSA-44 / Falcon / Vector). Max classical score is 90/100.',
    fix: '',
  });

  const earned = meters.reduce((acc, m) => acc + (m.status === 'UNSCANNED' ? 0 : m.points), 0);
  const measurableMax = meters.reduce(
    (acc, m) => acc + (m.status === 'UNSCANNED' || m.status === 'RESERVED' ? 0 : m.maxPoints),
    0,
  );
  const onChainEarned = meters
    .filter((m) => m.layer === 'on-chain' && m.status !== 'UNSCANNED')
    .reduce((acc, m) => acc + m.points, 0);

  return {
    schema: 'ratum-scorecard/v1',
    earned,
    measurableMax,
    totalMax: 100,
    onChainEarned,
    onChainMax: 60,
    sourceAudited: Boolean(pqSource),
    meters,
  };
}
