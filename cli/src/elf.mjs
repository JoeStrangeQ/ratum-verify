import { decodeBase58 } from './base58.mjs';

const ELF_MAGIC = [0x7f, 0x45, 0x4c, 0x46];
const SHT_SYMTAB = 2;
const SHT_STRTAB = 3;
const SHT_RELA = 4;
const SHT_NOBITS = 8;
const SHT_REL = 9;
const SHT_DYNSYM = 11;
const SHF_WRITE = 0x1;
const SHF_ALLOC = 0x2;
const SHF_EXECINSTR = 0x4;

const CLASSICAL_PRECOMPILES = [
  {
    name: 'Ed25519SigVerify',
    address: 'Ed25519SigVerify111111111111111111111111111',
    bytes: decodeBase58('Ed25519SigVerify111111111111111111111111111'),
    severity: 'blocking',
    reason: 'Hardcodes Ed25519 signature precompile (quantum-vulnerable)',
  },
  {
    name: 'KeccakSecp256k1',
    address: 'KeccakSecp256k11111111111111111111111111111',
    bytes: decodeBase58('KeccakSecp256k11111111111111111111111111111'),
    severity: 'blocking',
    reason: 'Hardcodes Secp256k1 ECDSA precompile (quantum-vulnerable)',
  },
  {
    name: 'Secp256r1SigVerify',
    address: 'Secp256r1SigVerify1111111111111111111111111',
    bytes: decodeBase58('Secp256r1SigVerify1111111111111111111111111'),
    severity: 'blocking',
    reason: 'Hardcodes Secp256r1 (P-256) precompile (quantum-vulnerable)',
  },
];

const CLASSICAL_SYSCALLS = new Set([
  'sol_secp256k1_recover',
  'sol_alt_bn128_group_op',
  'sol_alt_bn128_compression',
]);

const CURVE_SYSCALLS = new Set([
  'sol_curve_validate_point',
  'sol_curve_group_op',
  'sol_curve_multiscalar_mul',
  'sol_curve_pairing_map',
  'sol_zk_token_elgamal_op',
  'sol_zk_token_elgamal_op_with_lo_hi',
  'sol_zk_token_elgamal_op_with_scalar',
]);

const KNOWN_SOLANA_SYSCALLS = [
  'abort',
  'sol_panic_',
  'sol_log_',
  'sol_log_64_',
  'sol_log_compute_units_',
  'sol_log_pubkey',
  'sol_log_data',
  'sol_create_program_address',
  'sol_try_find_program_address',
  'sol_sha256',
  'sol_keccak256',
  'sol_secp256k1_recover',
  'sol_blake3',
  'sol_zk_token_elgamal_op',
  'sol_zk_token_elgamal_op_with_lo_hi',
  'sol_zk_token_elgamal_op_with_scalar',
  'sol_get_clock_sysvar',
  'sol_get_epoch_schedule_sysvar',
  'sol_get_fees_sysvar',
  'sol_get_rent_sysvar',
  'sol_get_last_restart_slot',
  'sol_get_epoch_rewards_sysvar',
  'sol_get_sysvar',
  'sol_get_epoch_stake',
  'sol_memcpy_',
  'sol_memmove_',
  'sol_memcmp_',
  'sol_memset_',
  'sol_invoke_signed_c',
  'sol_invoke_signed_rust',
  'sol_set_return_data',
  'sol_get_return_data',
  'sol_get_processed_sibling_instruction',
  'sol_get_stack_height',
  'sol_curve_validate_point',
  'sol_curve_group_op',
  'sol_curve_multiscalar_mul',
  'sol_curve_pairing_map',
  'sol_alt_bn128_group_op',
  'sol_alt_bn128_compression',
  'sol_big_mod_exp',
  'sol_poseidon',
  'sol_remaining_compute_units',
];

function murmur3_32(str) {
  const data = new TextEncoder().encode(str);
  let h = 0;
  const nblocks = Math.floor(data.length / 4);
  for (let i = 0; i < nblocks; i++) {
    let k = (data[i * 4] | (data[i * 4 + 1] << 8) | (data[i * 4 + 2] << 16) | (data[i * 4 + 3] << 24)) >>> 0;
    k = Math.imul(k, 0xcc9e2d51) >>> 0;
    k = ((k << 15) | (k >>> 17)) >>> 0;
    k = Math.imul(k, 0x1b873593) >>> 0;
    h = (h ^ k) >>> 0;
    h = ((h << 13) | (h >>> 19)) >>> 0;
    h = (Math.imul(h, 5) + 0xe6546b64) >>> 0;
  }
  let k1 = 0;
  const tail = nblocks * 4;
  const rem = data.length & 3;
  if (rem === 3) k1 ^= data[tail + 2] << 16;
  if (rem >= 2) k1 ^= data[tail + 1] << 8;
  if (rem >= 1) {
    k1 ^= data[tail];
    k1 = Math.imul(k1, 0xcc9e2d51) >>> 0;
    k1 = ((k1 << 15) | (k1 >>> 17)) >>> 0;
    k1 = Math.imul(k1, 0x1b873593) >>> 0;
    h = (h ^ k1) >>> 0;
  }
  h = (h ^ data.length) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return h >>> 0;
}

const SYSCALL_BY_HASH = new Map(KNOWN_SOLANA_SYSCALLS.map((name) => [murmur3_32(name), name]));

function readU16(view, off) { return view.getUint16(off, true); }
function readU32(view, off) { return view.getUint32(off, true); }
function readU64(view, off) { return Number(view.getBigUint64(off, true)); }

function readCString(bytes, start, end) {
  if (start < 0 || start >= end) return '';
  let i = start;
  while (i < end && bytes[i] !== 0) i++;
  return new TextDecoder().decode(bytes.subarray(start, i));
}

function containsSubarray(haystack, needle) {
  if (needle.length === 0 || haystack.length < needle.length) return -1;
  outer: for (let i = 0; i <= haystack.length - needle.length; i++) {
    if (haystack[i] !== needle[0]) continue;
    for (let j = 1; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) continue outer;
    }
    return i;
  }
  return -1;
}

function containsAscii(bytes, text) {
  return containsSubarray(bytes, new TextEncoder().encode(text)) >= 0;
}

export async function sha256Hex(bytes) {
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  const { createHash } = await import('node:crypto');
  return createHash('sha256').update(bytes).digest('hex');
}

export function detectSbpfVersion(eFlags, eMachine) {
  if (eMachine === 263) return `sBPF v${eFlags}`;
  if (eFlags === 0x20) return 'sBPF v2';
  return `sBPF v${eFlags}`;
}

function fingerprintToolchain(bytes, sections, syscalls, eFlags) {
  const hasAnchor = containsAscii(bytes, 'AnchorError') || containsAscii(bytes, 'anchor_lang');
  const hasRustPanic = containsAscii(bytes, 'panicked at') || containsAscii(bytes, 'core::panicking') || containsAscii(bytes, '.rs:');
  const hasPinocchio = containsAscii(bytes, 'pinocchio');
  const hasRatumLean = containsAscii(bytes, 'RatumError:') && eFlags === 3;
  const hasRootbit = containsAscii(bytes, 'rootbit');
  const hasCrust = containsAscii(bytes, 'crust');

  if (hasRatumLean) return 'Lean 4 (lean-svm)';
  if (hasAnchor) return 'Rust / Anchor (LLVM)';
  if (hasPinocchio) return 'Rust / Pinocchio (LLVM)';
  if (hasRustPanic) return 'Rust (LLVM)';
  if (hasRootbit) return 'Rootbit';
  if (hasCrust) return 'Crust';
  if (eFlags >= 3 && !hasRustPanic && sections.every((s) => s.type !== SHT_DYNSYM)) {
    return bytes.length < 65536 ? 'Direct sBPF v3 (Zero-LLVM)' : 'Stripped sBPF v3 (Rust/LLVM)';
  }
  if (syscalls.includes('sol_panic_')) return 'Rust / Native sBPF';
  return 'sBPF Binary';
}

/**
 * Honest 0-5 Solana Post-Quantum Cryptography (PQC) Migration Readiness Rubric.
 * Mainnet L1 still uses Ed25519 today, so NO non-PQC-verifying program scores 5/5.
 *   5/5 PQC-NATIVE      — Verifies PQC signatures on-chain (e.g. ML-DSA-44, Falcon, XMSS)
 *   3/5 ZERO-MIGRATION  — Immutable + pure native isSigner/PDA (inherits L1/Vector PQC with 0 code changes)
 *   2/5 UPGRADE-KEY-RISK— Pure isSigner bytecode, but mutable Ed25519 upgrade authority is a quantum takeover vector
 *   1/5 CURVE-EXPOSED   — Invokes elliptic-curve / ElGamal syscalls vulnerable to Shor's algorithm
 *   0/5 CLASSICAL-LOCKED— Hardcodes Ed25519/Secp256k1/Secp256r1 precompiles or secp256k1_recover/alt_bn128 in ELF
 */
export function evaluatePqc(elfPqcBase, immutable) {
  const hasBlocking = elfPqcBase.findings.some((f) => f.severity === 'blocking');
  const hasCurve = elfPqcBase.findings.some((f) => f.severity === 'warning');

  if (hasBlocking) {
    return {
      score: 0,
      maxScore: 5,
      tier: 'P0',
      status: 'CLASSICAL-LOCKED',
      summary: 'Hardcodes Ed25519/Secp256k1/Secp256r1 or BN254 inside the ELF — remains broken even after Solana upgrades L1 signatures to PQC.',
      findings: elfPqcBase.findings,
    };
  }
  if (hasCurve) {
    return {
      score: 1,
      maxScore: 5,
      tier: 'P1',
      status: 'CURVE-EXPOSED',
      summary: 'No hardcoded Ed25519 precompile, but invokes elliptic-curve / ElGamal syscalls vulnerable to Shor’s algorithm — requires cryptographic review.',
      findings: elfPqcBase.findings,
    };
  }
  if (immutable === false) {
    return {
      score: 2,
      maxScore: 5,
      tier: 'P2',
      status: 'UPGRADE-KEY-RISK',
      summary: 'Bytecode delegates cleanly to native isSigner, BUT a mutable Ed25519 upgrade authority can still be compromised by a quantum adversary to replace the program.',
      findings: [
        ...elfPqcBase.findings,
        {
          kind: 'governance',
          name: 'MutableUpgradeAuthority',
          severity: 'warning',
          reason: 'Active upgrade authority is secured by classical Ed25519 keys today; burn authority or migrate to PQC governance before Q-Day',
        },
      ],
    };
  }
  if (immutable === true) {
    return {
      score: 3,
      maxScore: 5,
      tier: 'P3',
      status: 'ZERO-MIGRATION',
      summary: 'Max readiness achievable on Mainnet today: immutable + zero classical crypto in ELF. Still Ed25519-gated at Solana L1 today, but inherits L1 or Blueshift Vector PQC with zero redeployment.',
      findings: elfPqcBase.findings,
    };
  }
  // Offline local .so without on-chain immutability context
  return {
    score: 3,
    maxScore: 5,
    tier: 'P3',
    status: 'BYTECODE-READY',
    summary: 'ELF delegates purely to native isSigner/PDA (0 hardcoded classical crypto). Verify on-chain immutability (upgradeAuthority = null) to eliminate upgrade-key takeover risk.',
    findings: elfPqcBase.findings,
  };
}

export async function analyzeElf(rawBytes) {
  const bytes = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
  if (bytes.length < 64) throw new Error(`ELF too small (${bytes.length} bytes)`);
  for (let i = 0; i < 4; i++) {
    if (bytes[i] !== ELF_MAGIC[i]) throw new Error('Not a valid ELF binary (bad magic)');
  }
  if (bytes[4] !== 2) throw new Error(`Unsupported ELF class ${bytes[4]} (expected ELF64)`);
  if (bytes[5] !== 1) throw new Error(`Unsupported ELF endianness ${bytes[5]} (expected LE)`);

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eMachine = readU16(view, 18);
  const eEntry = readU64(view, 24);
  const ePhoff = readU64(view, 32);
  const eShoff = readU64(view, 40);
  const eFlags = readU32(view, 48);
  const ePhentsize = readU16(view, 54);
  const ePhnum = readU16(view, 56);
  const eShentsize = readU16(view, 58);
  const eShnum = readU16(view, 60);
  const eShstrndx = readU16(view, 62);

  let canonicalEnd = 64;
  if (ePhoff > 0 && ePhnum > 0) {
    canonicalEnd = Math.max(canonicalEnd, ePhoff + ePhnum * ePhentsize);
    for (let i = 0; i < ePhnum; i++) {
      const off = ePhoff + i * ePhentsize;
      if (off + 56 > bytes.length) break;
      canonicalEnd = Math.max(canonicalEnd, readU64(view, off + 8) + readU64(view, off + 32));
    }
  }

  const sections = [];
  if (eShoff > 0 && eShnum > 0 && eShoff + eShnum * eShentsize <= bytes.length) {
    canonicalEnd = Math.max(canonicalEnd, eShoff + eShnum * eShentsize);
    let shstrOff = 0;
    let shstrEnd = 0;
    if (eShstrndx < eShnum) {
      const sOff = eShoff + eShstrndx * eShentsize;
      shstrOff = readU64(view, sOff + 24);
      shstrEnd = shstrOff + readU64(view, sOff + 32);
    }

    for (let i = 0; i < eShnum; i++) {
      const off = eShoff + i * eShentsize;
      const shName = readU32(view, off);
      const shType = readU32(view, off + 4);
      const shFlags = readU64(view, off + 8);
      const shAddr = readU64(view, off + 16);
      const shOffset = readU64(view, off + 24);
      const shSize = readU64(view, off + 32);
      const shLink = readU32(view, off + 40);
      const shEntsize = readU64(view, off + 56);
      const name = shstrEnd > shstrOff ? readCString(bytes, shstrOff + shName, Math.min(shstrEnd, bytes.length)) : '';

      if (shType !== SHT_NOBITS && shOffset + shSize <= bytes.length) {
        canonicalEnd = Math.max(canonicalEnd, shOffset + shSize);
      }

      sections.push({
        index: i, name, type: shType, flags: shFlags,
        addr: shAddr, offset: shOffset, size: shSize, link: shLink, entsize: shEntsize,
      });
    }
  }

  const canonicalBytes = bytes.subarray(0, Math.min(canonicalEnd, bytes.length));
  const sha256 = await sha256Hex(canonicalBytes);

  const textSec = sections.find((s) => s.name === '.text')
    || sections.find((s) => (s.flags & SHF_EXECINSTR) !== 0);
  const textBytes = textSec ? textSec.size : 0;
  const instructionSlots = Math.floor(textBytes / 8);

  const rodataSec = sections.find((s) => s.name === '.rodata');
  const rodataBytes = rodataSec ? rodataSec.size : 0;

  const relocationCount = sections
    .filter((s) => s.type === SHT_REL || s.type === SHT_RELA)
    .reduce((acc, s) => acc + Math.floor(s.size / (s.entsize || 16)), 0);

  const writableSections = sections
    .filter((s) => (s.flags & (SHF_WRITE | SHF_ALLOC)) === (SHF_WRITE | SHF_ALLOC) && s.size > 0)
    .map((s) => ({ name: s.name || `sec#${s.index}`, size: s.size }));
  const writableBytes = writableSections.reduce((acc, s) => acc + s.size, 0);

  const syscallSet = new Set();
  for (const sec of sections) {
    if (sec.type !== SHT_DYNSYM && sec.type !== SHT_SYMTAB) continue;
    const strSec = sections[sec.link];
    if (!strSec || strSec.type !== SHT_STRTAB) continue;
    const entSize = sec.entsize || 24;
    const count = Math.floor(sec.size / entSize);
    const strEnd = Math.min(strSec.offset + strSec.size, bytes.length);
    for (let i = 0; i < count; i++) {
      const symOff = sec.offset + i * entSize;
      if (symOff + 24 > bytes.length) break;
      if (readU16(view, symOff + 6) !== 0) continue;
      const symName = readCString(bytes, strSec.offset + readU32(view, symOff), strEnd);
      if (symName && (symName.startsWith('sol_') || symName === 'abort')) {
        syscallSet.add(symName);
      }
    }
  }

  if (textSec && textSec.offset + textSec.size <= bytes.length) {
    const start = textSec.offset;
    const end = start + textSec.size;
    for (let pos = start; pos + 8 <= end; pos += 8) {
      const op = bytes[pos];
      if (op === 0x18) { pos += 8; continue; }
      if (op === 0x85 && (bytes[pos + 1] >> 4) === 0) {
        const match = SYSCALL_BY_HASH.get(view.getUint32(pos + 4, true));
        if (match) syscallSet.add(match);
      }
    }
  }
  const syscalls = Array.from(syscallSet).sort();

  // Deep forensic surface checks
  const cpiSyscalls = syscalls.filter((s) => s.includes('invoke') || s.includes('return_data') || s.includes('sibling'));
  const pdaSyscalls = syscalls.filter((s) => s.includes('program_address') || s === 'sol_sha256' || s === 'sol_keccak256' || s === 'sol_blake3' || s === 'sol_poseidon');
  const sysvarSyscalls = syscalls.filter((s) => s.includes('sysvar') || s.includes('restart_slot') || s.includes('epoch_stake'));
  const panicSyscalls = syscalls.filter((s) => s === 'abort' || s === 'sol_panic_');
  const toolchain = fingerprintToolchain(canonicalBytes, sections, syscalls, eFlags);

  // PQC Readiness Audit
  const pqcFindings = [];
  for (const pre of CLASSICAL_PRECOMPILES) {
    const pos = containsSubarray(canonicalBytes, pre.bytes);
    if (pos >= 0) {
      pqcFindings.push({
        kind: 'precompile',
        name: pre.name,
        address: pre.address,
        offset: pos,
        severity: pre.severity,
        reason: pre.reason,
      });
    }
  }
  for (const sc of syscalls) {
    if (CLASSICAL_SYSCALLS.has(sc)) {
      pqcFindings.push({
        kind: 'syscall',
        name: sc,
        severity: 'blocking',
        reason: `Invokes quantum-vulnerable classical cryptography syscall (${sc})`,
      });
    } else if (CURVE_SYSCALLS.has(sc)) {
      pqcFindings.push({
        kind: 'syscall',
        name: sc,
        severity: 'warning',
        reason: `Uses elliptic-curve / ElGamal syscall (${sc}) — verify whether used for auth or confidential transfers/ZK`,
      });
    }
  }

  const pqc = evaluatePqc({ findings: pqcFindings }, null);

  // Bytecode-level risk heuristics (works on any closed- or open-source sBPF ELF)
  const risks = [];
  if (cpiSyscalls.some((s) => s.startsWith('sol_invoke_signed')) && pdaSyscalls.length === 0) {
    risks.push({
      code: 'ARBITRARY_CPI_SURFACE',
      severity: 'medium',
      reason: 'Invokes sol_invoke_signed_* without PDA derivation syscalls — verify CPI target program IDs are pinned',
    });
  }
  if (syscalls.includes('sol_get_processed_sibling_instruction')) {
    risks.push({
      code: 'INTROSPECTION_SURFACE',
      severity: 'medium',
      reason: 'Uses instruction introspection (sol_get_processed_sibling_instruction) — common flash-loan / CPI bypass surface',
    });
  }
  if (syscalls.includes('sol_try_find_program_address') && !syscalls.includes('sol_create_program_address')) {
    risks.push({
      code: 'PDA_LOOP_CU_RISK',
      severity: 'low',
      reason: 'Uses find_pda search loop without O(1) create_program_address — higher CU on low canonical bumps',
    });
  }
  if (writableBytes > 0) {
    risks.push({
      code: 'WRITABLE_GLOBALS',
      severity: 'medium',
      reason: `Contains ${writableBytes} B of writable .data/.bss globals — check for cross-invocation state leakage`,
    });
  }
  if (panicSyscalls.length > 0) {
    risks.push({
      code: 'PANIC_SURFACE',
      severity: 'low',
      reason: `Imports ${panicSyscalls.join(', ')} — unstripped panic/abort paths remain in bytecode`,
    });
  }
  if (syscalls.includes('sol_remaining_compute_units')) {
    risks.push({
      code: 'CU_BRANCHING',
      severity: 'info',
      reason: 'Branches on sol_remaining_compute_units — audit for CU-griefing edge cases',
    });
  }

  return {
    elfBytes: canonicalBytes.length,
    rawAccountBytes: bytes.length,
    sha256,
    eMachine,
    eFlags,
    eEntry,
    sbpfVersion: detectSbpfVersion(eFlags, eMachine),
    toolchain,
    textBytes,
    rodataBytes,
    instructionSlots,
    relocationCount,
    sectionCount: sections.length,
    writableSections,
    writableBytes,
    syscalls,
    syscallCount: syscalls.length,
    surfaces: {
      cpi: cpiSyscalls,
      pdaAndHash: pdaSyscalls,
      sysvars: sysvarSyscalls,
      panic: panicSyscalls,
      usesO1Pda: syscalls.includes('sol_create_program_address'),
      usesFindPdaLoop: syscalls.includes('sol_try_find_program_address'),
      zeroWritableGlobals: writableBytes === 0,
      zeroRelocations: relocationCount === 0,
      zeroPanicSyscalls: panicSyscalls.length === 0,
    },
    risks,
    pqc,
  };
}
