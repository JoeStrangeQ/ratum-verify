// Browser-native Solana sBPF ELF64 parser, RPC dumper, toolchain fingerprinter, and PQC auditor.
// Mirrors cli/src/elf.mjs + cli/src/rpc.mjs with zero external dependencies.

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const MAP = new Int16Array(128).fill(-1);
for (let i = 0; i < ALPHABET.length; i++) MAP[ALPHABET.charCodeAt(i)] = i;

export const DEFAULT_MAINNET_RPC = 'https://solana-rpc.publicnode.com';
export const DEFAULT_DEVNET_RPC = 'https://api.devnet.solana.com';

const LOADER_V3 = 'BPFLoaderUpgradeab1e11111111111111111111111';
const LOADER_V2 = 'BPFLoader2111111111111111111111111111111111';
const LOADER_V1 = 'BPFLoader1111111111111111111111111111111111';
const LOADER_V4 = 'LoaderV411111111111111111111111111111111111';

export interface PqcFinding {
  kind: 'precompile' | 'syscall' | 'governance';
  name: string;
  address?: string;
  offset?: number;
  severity: 'blocking' | 'warning';
  reason: string;
}

export interface PqcReport {
  score: number;
  maxScore: number;
  tier: 'P0' | 'P1' | 'P2' | 'P3' | 'P5';
  status: 'CLASSICAL-LOCKED' | 'CURVE-EXPOSED' | 'UPGRADE-KEY-RISK' | 'ZERO-MIGRATION' | 'BYTECODE-READY' | 'PQC-NATIVE';
  summary: string;
  findings: PqcFinding[];
}

export interface ForensicSurfaces {
  cpi: string[];
  pdaAndHash: string[];
  sysvars: string[];
  panic: string[];
  usesO1Pda: boolean;
  usesFindPdaLoop: boolean;
  zeroWritableGlobals: boolean;
  zeroRelocations: boolean;
  zeroPanicSyscalls: boolean;
}

export interface BytecodeRisk {
  code: string;
  severity: 'high' | 'medium' | 'low' | 'info';
  reason: string;
}

export interface AuthorityInfo {
  kind: string;
  owner: string | null;
  risk: string;
  detail: string;
}

export interface OtterSecInfo {
  checked: boolean;
  verified: boolean;
  repoUrl: string | null;
  commit: string | null;
}

export interface ElfAnalysis {
  elfBytes: number;
  rawAccountBytes: number;
  sha256: string;
  eMachine: number;
  eFlags: number;
  sbpfVersion: string;
  toolchain: string;
  textBytes: number;
  rodataBytes: number;
  instructionSlots: number;
  relocationCount: number;
  sectionCount: number;
  writableSections: { name: string; size: number }[];
  writableBytes: number;
  syscalls: string[];
  syscallCount: number;
  surfaces: ForensicSurfaces;
  risks: BytecodeRisk[];
  pqc: PqcReport;
}

export interface ProgramInspection {
  programId: string;
  rpcUrl: string;
  loader: string;
  immutable: boolean;
  upgradeAuthority: string | null;
  authorityInfo?: AuthorityInfo;
  otterSec?: OtterSecInfo;
  programDataAddress: string | null;
  lastDeployedSlot: number | null;
  slotFetched: number | null;
  elf: ElfAnalysis;
}

export interface IndexedProgram {
  name: string;
  category: string;
  programId: string;
  checkers: string[];
  repo: string;
  loader: string;
  immutable: boolean;
  upgradeAuthority: string | null;
  authorityInfo?: AuthorityInfo;
  otterSec?: OtterSecInfo;
  lastDeployedSlot: number | null;
  elfBytes: number;
  sbpfVersion: string;
  toolchain: string;
  textBytes: number;
  rodataBytes: number;
  instructionSlots: number;
  relocationCount: number;
  writableBytes: number;
  sha256: string;
  syscallCount: number;
  syscalls: string[];
  surfaces: ForensicSurfaces;
  risks?: BytecodeRisk[];
  pqc: PqcReport;
}

export function decodeBase58(str: string): Uint8Array {
  if (!str) throw new Error('Invalid base58 string');
  let zeros = 0;
  while (zeros < str.length && str[zeros] === '1') zeros++;
  const bytes = [0];
  for (let i = zeros; i < str.length; i++) {
    const code = str.charCodeAt(i);
    const val = code < 128 ? MAP[code] : -1;
    if (val < 0) throw new Error(`Invalid base58 character '${str[i]}'`);
    let carry = val;
    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  while (bytes.length > 0 && bytes[bytes.length - 1] === 0) bytes.pop();
  const out = new Uint8Array(zeros + bytes.length);
  for (let i = 0; i < bytes.length; i++) out[zeros + i] = bytes[bytes.length - 1 - i];
  return out;
}

export function encodeBase58(bytes: Uint8Array): string {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
  const digits = [0];
  for (let i = zeros; i < bytes.length; i++) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j++) {
      carry += digits[j] << 8;
      digits[j] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }
  while (digits.length > 0 && digits[digits.length - 1] === 0) digits.pop();
  let out = '1'.repeat(zeros);
  for (let i = digits.length - 1; i >= 0; i--) out += ALPHABET[digits[i]];
  return out;
}

export function isValidPubkey(str: string): boolean {
  try {
    return decodeBase58(str).length === 32;
  } catch {
    return false;
  }
}

const KNOWN_SOLANA_SYSCALLS = [
  'abort', 'sol_panic_', 'sol_log_', 'sol_log_64_', 'sol_log_compute_units_',
  'sol_log_pubkey', 'sol_log_data', 'sol_create_program_address',
  'sol_try_find_program_address', 'sol_sha256', 'sol_keccak256',
  'sol_secp256k1_recover', 'sol_blake3', 'sol_zk_token_elgamal_op',
  'sol_zk_token_elgamal_op_with_lo_hi', 'sol_zk_token_elgamal_op_with_scalar',
  'sol_get_clock_sysvar', 'sol_get_epoch_schedule_sysvar', 'sol_get_fees_sysvar',
  'sol_get_rent_sysvar', 'sol_get_last_restart_slot', 'sol_get_epoch_rewards_sysvar',
  'sol_get_sysvar', 'sol_get_epoch_stake', 'sol_memcpy_', 'sol_memmove_',
  'sol_memcmp_', 'sol_memset_', 'sol_invoke_signed_c', 'sol_invoke_signed_rust',
  'sol_set_return_data', 'sol_get_return_data', 'sol_get_processed_sibling_instruction',
  'sol_get_stack_height', 'sol_curve_validate_point', 'sol_curve_group_op',
  'sol_curve_multiscalar_mul', 'sol_curve_pairing_map', 'sol_alt_bn128_group_op',
  'sol_alt_bn128_compression', 'sol_big_mod_exp', 'sol_poseidon',
  'sol_remaining_compute_units',
];

function murmur3_32(str: string): number {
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

const SYSCALL_BY_HASH = new Map(KNOWN_SOLANA_SYSCALLS.map((n) => [murmur3_32(n), n]));

const CLASSICAL_PRECOMPILES = [
  {
    name: 'Ed25519SigVerify',
    address: 'Ed25519SigVerify111111111111111111111111111',
    bytes: decodeBase58('Ed25519SigVerify111111111111111111111111111'),
    severity: 'blocking' as const,
    reason: 'Hardcodes Ed25519 signature precompile (quantum-vulnerable)',
  },
  {
    name: 'KeccakSecp256k1',
    address: 'KeccakSecp256k11111111111111111111111111111',
    bytes: decodeBase58('KeccakSecp256k11111111111111111111111111111'),
    severity: 'blocking' as const,
    reason: 'Hardcodes Secp256k1 ECDSA precompile (quantum-vulnerable)',
  },
  {
    name: 'Secp256r1SigVerify',
    address: 'Secp256r1SigVerify1111111111111111111111111',
    bytes: decodeBase58('Secp256r1SigVerify1111111111111111111111111'),
    severity: 'blocking' as const,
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

function readCString(bytes: Uint8Array, start: number, end: number): string {
  if (start < 0 || start >= end) return '';
  let i = start;
  while (i < end && bytes[i] !== 0) i++;
  return new TextDecoder().decode(bytes.subarray(start, i));
}

function containsSubarray(haystack: Uint8Array, needle: Uint8Array): number {
  if (!needle.length || haystack.length < needle.length) return -1;
  outer: for (let i = 0; i <= haystack.length - needle.length; i++) {
    if (haystack[i] !== needle[0]) continue;
    for (let j = 1; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) continue outer;
    }
    return i;
  }
  return -1;
}

function containsAscii(bytes: Uint8Array, text: string): boolean {
  return containsSubarray(bytes, new TextEncoder().encode(text)) >= 0;
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await crypto.subtle.digest('SHA-256', copy.buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fingerprintToolchain(
  bytes: Uint8Array,
  sections: { type: number }[],
  syscalls: string[],
  eFlags: number,
): string {
  if (containsAscii(bytes, 'RatumError:') && eFlags === 3) return 'Lean 4 (lean-svm)';
  if (containsAscii(bytes, 'AnchorError') || containsAscii(bytes, 'anchor_lang')) return 'Rust / Anchor (LLVM)';
  if (containsAscii(bytes, 'pinocchio')) return 'Rust / Pinocchio (LLVM)';
  if (containsAscii(bytes, 'panicked at') || containsAscii(bytes, 'core::panicking') || containsAscii(bytes, '.rs:')) {
    return 'Rust (LLVM)';
  }
  if (containsAscii(bytes, 'rootbit')) return 'Rootbit';
  if (containsAscii(bytes, 'crust')) return 'Crust';
  if (eFlags >= 3 && sections.every((s) => s.type !== 11)) {
    return bytes.length < 65536 ? 'Direct sBPF v3 (Zero-LLVM)' : 'Stripped sBPF v3 (Rust/LLVM)';
  }
  if (syscalls.includes('sol_panic_')) return 'Rust / Native sBPF';
  return 'sBPF Binary';
}

export function evaluatePqc(findings: PqcFinding[], immutable: boolean | null): PqcReport {
  const hasBlocking = findings.some((f) => f.severity === 'blocking');
  const hasCurve = findings.some((f) => f.severity === 'warning' && f.kind !== 'governance');

  if (hasBlocking) {
    return {
      score: 0,
      maxScore: 5,
      tier: 'P0',
      status: 'CLASSICAL-LOCKED',
      summary: 'Hardcodes Ed25519/Secp256k1/Secp256r1 or BN254 inside the ELF — remains broken even after Solana upgrades L1 signatures to PQC.',
      findings,
    };
  }
  if (hasCurve) {
    return {
      score: 1,
      maxScore: 5,
      tier: 'P1',
      status: 'CURVE-EXPOSED',
      summary: 'No hardcoded Ed25519 precompile, but invokes elliptic-curve / ElGamal syscalls vulnerable to Shor’s algorithm — requires cryptographic review.',
      findings,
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
        ...findings,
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
      findings,
    };
  }
  return {
    score: 3,
    maxScore: 5,
    tier: 'P3',
    status: 'BYTECODE-READY',
    summary: 'ELF delegates purely to native isSigner/PDA (0 hardcoded classical crypto). Verify on-chain immutability to eliminate upgrade-key takeover risk.',
    findings,
  };
}

export async function analyzeElf(bytes: Uint8Array): Promise<ElfAnalysis> {
  if (bytes.length < 64 || bytes[0] !== 0x7f || bytes[1] !== 0x45 || bytes[2] !== 0x4c || bytes[3] !== 0x46) {
    throw new Error('Not a valid ELF64 sBPF binary');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = (o: number) => view.getUint16(o, true);
  const u32 = (o: number) => view.getUint32(o, true);
  const u64 = (o: number) => Number(view.getBigUint64(o, true));

  const eMachine = u16(18);
  const ePhoff = u64(32);
  const eShoff = u64(40);
  const eFlags = u32(48);
  const ePhentsize = u16(54);
  const ePhnum = u16(56);
  const eShentsize = u16(58);
  const eShnum = u16(60);
  const eShstrndx = u16(62);

  let canonicalEnd = 64;
  if (ePhoff > 0 && ePhnum > 0) {
    canonicalEnd = Math.max(canonicalEnd, ePhoff + ePhnum * ePhentsize);
    for (let i = 0; i < ePhnum; i++) {
      const off = ePhoff + i * ePhentsize;
      if (off + 56 > bytes.length) break;
      canonicalEnd = Math.max(canonicalEnd, u64(off + 8) + u64(off + 32));
    }
  }

  interface Sec {
    index: number;
    name: string;
    type: number;
    flags: number;
    offset: number;
    size: number;
    link: number;
    entsize: number;
  }
  const sections: Sec[] = [];
  if (eShoff > 0 && eShnum > 0 && eShoff + eShnum * eShentsize <= bytes.length) {
    canonicalEnd = Math.max(canonicalEnd, eShoff + eShnum * eShentsize);
    let shstrOff = 0;
    let shstrEnd = 0;
    if (eShstrndx < eShnum) {
      const sOff = eShoff + eShstrndx * eShentsize;
      shstrOff = u64(sOff + 24);
      shstrEnd = shstrOff + u64(sOff + 32);
    }
    for (let i = 0; i < eShnum; i++) {
      const off = eShoff + i * eShentsize;
      const shName = u32(off);
      const shType = u32(off + 4);
      const shFlags = u64(off + 8);
      const shOffset = u64(off + 24);
      const shSize = u64(off + 32);
      const shLink = u32(off + 40);
      const shEntsize = u64(off + 56);
      const name = shstrEnd > shstrOff ? readCString(bytes, shstrOff + shName, Math.min(shstrEnd, bytes.length)) : '';
      if (shType !== 8 && shOffset + shSize <= bytes.length) {
        canonicalEnd = Math.max(canonicalEnd, shOffset + shSize);
      }
      sections.push({ index: i, name, type: shType, flags: shFlags, offset: shOffset, size: shSize, link: shLink, entsize: shEntsize });
    }
  }

  const canonicalBytes = bytes.subarray(0, Math.min(canonicalEnd, bytes.length));
  const sha256 = await sha256Hex(canonicalBytes);

  const textSec = sections.find((s) => s.name === '.text') || sections.find((s) => (s.flags & 0x4) !== 0);
  const textBytes = textSec ? textSec.size : 0;
  const instructionSlots = Math.floor(textBytes / 8);

  const rodataSec = sections.find((s) => s.name === '.rodata');
  const rodataBytes = rodataSec ? rodataSec.size : 0;

  const relocationCount = sections
    .filter((s) => s.type === 4 || s.type === 9)
    .reduce((acc, s) => acc + Math.floor(s.size / (s.entsize || 16)), 0);

  const writableSections = sections
    .filter((s) => (s.flags & 0x3) === 0x3 && s.size > 0)
    .map((s) => ({ name: s.name || `sec#${s.index}`, size: s.size }));
  const writableBytes = writableSections.reduce((acc, s) => acc + s.size, 0);

  const syscallSet = new Set<string>();
  for (const sec of sections) {
    if (sec.type !== 11 && sec.type !== 2) continue;
    const strSec = sections[sec.link];
    if (!strSec || strSec.type !== 3) continue;
    const entSize = sec.entsize || 24;
    const count = Math.floor(sec.size / entSize);
    const strEnd = Math.min(strSec.offset + strSec.size, bytes.length);
    for (let i = 0; i < count; i++) {
      const symOff = sec.offset + i * entSize;
      if (symOff + 24 > bytes.length) break;
      if (u16(symOff + 6) !== 0) continue;
      const symName = readCString(bytes, strSec.offset + u32(symOff), strEnd);
      if (symName.startsWith('sol_') || symName === 'abort') syscallSet.add(symName);
    }
  }
  if (textSec && textSec.offset + textSec.size <= bytes.length) {
    for (let pos = textSec.offset; pos + 8 <= textSec.offset + textSec.size; pos += 8) {
      const op = bytes[pos];
      if (op === 0x18) { pos += 8; continue; }
      if (op === 0x85 && (bytes[pos + 1] >> 4) === 0) {
        const match = SYSCALL_BY_HASH.get(view.getUint32(pos + 4, true));
        if (match) syscallSet.add(match);
      }
    }
  }
  const syscalls = Array.from(syscallSet).sort();

  const cpiSyscalls = syscalls.filter((s) => s.includes('invoke') || s.includes('return_data') || s.includes('sibling'));
  const pdaSyscalls = syscalls.filter((s) => s.includes('program_address') || s === 'sol_sha256' || s === 'sol_keccak256' || s === 'sol_blake3' || s === 'sol_poseidon');
  const sysvarSyscalls = syscalls.filter((s) => s.includes('sysvar') || s.includes('restart_slot') || s.includes('epoch_stake'));
  const panicSyscalls = syscalls.filter((s) => s === 'abort' || s === 'sol_panic_');
  const toolchain = fingerprintToolchain(canonicalBytes, sections, syscalls, eFlags);

  const findings: PqcFinding[] = [];
  for (const pre of CLASSICAL_PRECOMPILES) {
    const pos = containsSubarray(canonicalBytes, pre.bytes);
    if (pos >= 0) {
      findings.push({ kind: 'precompile', name: pre.name, address: pre.address, offset: pos, severity: pre.severity, reason: pre.reason });
    }
  }
  for (const sc of syscalls) {
    if (CLASSICAL_SYSCALLS.has(sc)) {
      findings.push({ kind: 'syscall', name: sc, severity: 'blocking', reason: `Invokes quantum-vulnerable classical syscall (${sc})` });
    } else if (CURVE_SYSCALLS.has(sc)) {
      findings.push({ kind: 'syscall', name: sc, severity: 'warning', reason: `Uses elliptic-curve / ElGamal syscall (${sc}) — review whether used for auth or confidential transfers/ZK` });
    }
  }

  const pqc = evaluatePqc(findings, null);

  const risks: BytecodeRisk[] = [];
  if (cpiSyscalls.some((s) => s.startsWith('sol_invoke_signed')) && pdaSyscalls.length === 0) {
    risks.push({ code: 'ARBITRARY_CPI_SURFACE', severity: 'medium', reason: 'Invokes sol_invoke_signed_* without PDA derivation syscalls' });
  }
  if (syscalls.includes('sol_get_processed_sibling_instruction')) {
    risks.push({ code: 'INTROSPECTION_SURFACE', severity: 'medium', reason: 'Uses sol_get_processed_sibling_instruction (flash-loan / CPI bypass surface)' });
  }
  if (syscalls.includes('sol_try_find_program_address') && !syscalls.includes('sol_create_program_address')) {
    risks.push({ code: 'PDA_LOOP_CU_RISK', severity: 'low', reason: 'Uses find_pda loop without O(1) create_program_address' });
  }
  if (writableBytes > 0) {
    risks.push({ code: 'WRITABLE_GLOBALS', severity: 'medium', reason: `${writableBytes} B of writable .data/.bss globals` });
  }
  if (panicSyscalls.length > 0) {
    risks.push({ code: 'PANIC_SURFACE', severity: 'low', reason: `Imports ${panicSyscalls.join(', ')}` });
  }
  if (syscalls.includes('sol_remaining_compute_units')) {
    risks.push({ code: 'CU_BRANCHING', severity: 'info', reason: 'Branches on sol_remaining_compute_units' });
  }

  return {
    elfBytes: canonicalBytes.length,
    rawAccountBytes: bytes.length,
    sha256,
    eMachine,
    eFlags,
    sbpfVersion: eFlags === 0x20 ? 'sBPF v2' : `sBPF v${eFlags}`,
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

function decodeBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function rpcCall(rpcUrl: string, method: string, params: unknown[]) {
  const res = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
  const json = await res.json();
  if (json.error) throw new Error(`RPC error (${json.error.code}): ${json.error.message}`);
  return json.result;
}

export async function inspectOnChainProgram(
  programId: string,
  rpcUrl: string = DEFAULT_MAINNET_RPC,
): Promise<ProgramInspection> {
  const trimmed = programId.trim();
  if (!isValidPubkey(trimmed)) throw new Error(`Invalid Solana Program ID: ${trimmed}`);

  const accRes = await rpcCall(rpcUrl, 'getAccountInfo', [trimmed, { encoding: 'base64', commitment: 'confirmed' }]);
  const info = accRes?.value;
  if (!info) throw new Error(`Account not found on RPC: ${trimmed}`);
  if (!info.executable) throw new Error(`Account is not executable (owner: ${info.owner})`);

  const owner: string = info.owner;
  const data = decodeBase64(info.data[0]);

  let loader = owner;
  let immutable = false;
  let upgradeAuthority: string | null = null;
  let programDataAddress: string | null = null;
  let lastDeployedSlot: number | null = null;
  let elfRaw: Uint8Array;

  if (owner === LOADER_V3) {
    loader = 'BPFLoaderUpgradeable (v3)';
    programDataAddress = encodeBase58(data.subarray(4, 36));
    const pdRes = await rpcCall(rpcUrl, 'getAccountInfo', [programDataAddress, { encoding: 'base64', commitment: 'confirmed' }]);
    const pdInfo = pdRes?.value;
    if (!pdInfo) throw new Error(`ProgramData account not found: ${programDataAddress}`);
    const pdBytes = decodeBase64(pdInfo.data[0]);
    const pdView = new DataView(pdBytes.buffer, pdBytes.byteOffset, pdBytes.byteLength);
    lastDeployedSlot = Number(pdView.getBigUint64(4, true));
    if (pdBytes[12] === 1) {
      upgradeAuthority = encodeBase58(pdBytes.subarray(13, 45));
      immutable = false;
    } else {
      upgradeAuthority = null;
      immutable = true;
    }
    elfRaw = pdBytes.subarray(45);
  } else if (owner === LOADER_V2) {
    loader = 'BPFLoader2 (v2, permanently immutable)';
    immutable = true;
    elfRaw = data;
  } else if (owner === LOADER_V1) {
    loader = 'BPFLoader1 (v1, permanently immutable)';
    immutable = true;
    elfRaw = data;
  } else if (owner === LOADER_V4) {
    loader = 'LoaderV4';
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    lastDeployedSlot = Number(view.getBigUint64(0, true));
    const status = Number(view.getBigUint64(40, true));
    immutable = status === 2;
    upgradeAuthority = immutable ? null : encodeBase58(data.subarray(8, 40));
    elfRaw = data.subarray(48);
  } else {
    throw new Error(`Unsupported loader: ${owner}`);
  }

  const elf = await analyzeElf(elfRaw);
  elf.pqc = evaluatePqc(elf.pqc.findings, immutable);

  let authorityInfo: AuthorityInfo = {
    kind: 'BURNED',
    owner: null,
    risk: 'none',
    detail: 'Upgrade authority permanently burned (null)',
  };
  if (upgradeAuthority) {
    try {
      const aRes = await rpcCall(rpcUrl, 'getAccountInfo', [upgradeAuthority, { encoding: 'base64', commitment: 'confirmed' }]);
      const val = aRes?.value;
      if (!val) {
        authorityInfo = { kind: 'UNFUNDED-EOA-OR-PDA', owner: '11111111111111111111111111111111', risk: 'high', detail: 'Authority has 0 lamports (unfunded EOA or off-curve PDA)' };
      } else {
        const dLen = val.data?.[0] ? decodeBase64(val.data[0]).length : 0;
        if (val.owner === '11111111111111111111111111111111' && dLen === 0) {
          authorityInfo = { kind: 'SYS-AUTH (EOA/PDA)', owner: val.owner, risk: 'high', detail: 'System-owned upgrade authority (EOA hot key or Squads vault PDA)' };
          elf.risks.unshift({ code: 'SYSTEM_OWNED_UPGRADE_AUTH', severity: 'high', reason: 'Upgrade authority is System-owned (raw EOA keypair or Squads vault PDA)' });
        } else if (val.owner === 'SQDS4ep65T869zMMBKyuUq6aD6EgTu8psMjkvj52pCf' || val.owner === 'SMPLecH534NA9acpos4G6x7uf3LWbCAwZQE9e8ZekMu') {
          authorityInfo = { kind: 'SQUADS-MULTISIG', owner: val.owner, risk: 'medium', detail: 'Owned by Squads multisig program' };
        } else {
          authorityInfo = { kind: 'PROGRAM-PDA', owner: val.owner, risk: 'medium', detail: `Owned by program ${val.owner}` };
        }
      }
    } catch {
      authorityInfo = { kind: 'UNKNOWN', owner: null, risk: 'medium', detail: 'Could not resolve authority owner' };
    }
  }

  let otterSec: OtterSecInfo = { checked: false, verified: false, repoUrl: null, commit: null };
  try {
    const r = await fetch(`https://verify.osec.io/status/${trimmed}`);
    if (r.ok) {
      const j = await r.json();
      otterSec = { checked: true, verified: Boolean(j.is_verified), repoUrl: j.repo_url || null, commit: j.commit || null };
    }
  } catch { /* ignore CORS/network errors */ }

  return {
    programId: trimmed,
    rpcUrl,
    loader,
    immutable,
    upgradeAuthority,
    authorityInfo,
    otterSec,
    programDataAddress,
    lastDeployedSlot,
    slotFetched: accRes?.context?.slot ?? null,
    elf,
  };
}

export function indexedToInspection(p: IndexedProgram): ProgramInspection {
  return {
    programId: p.programId,
    rpcUrl: DEFAULT_MAINNET_RPC,
    loader: p.loader,
    immutable: p.immutable,
    upgradeAuthority: p.upgradeAuthority,
    authorityInfo: p.authorityInfo,
    otterSec: p.otterSec,
    programDataAddress: null,
    lastDeployedSlot: p.lastDeployedSlot,
    slotFetched: null,
    elf: {
      elfBytes: p.elfBytes,
      rawAccountBytes: p.elfBytes,
      sha256: p.sha256,
      eMachine: 247,
      eFlags: p.sbpfVersion === 'sBPF v3' ? 3 : 0,
      sbpfVersion: p.sbpfVersion,
      toolchain: p.toolchain,
      textBytes: p.textBytes,
      rodataBytes: p.rodataBytes,
      instructionSlots: p.instructionSlots,
      relocationCount: p.relocationCount,
      sectionCount: 0,
      writableSections: [],
      writableBytes: p.writableBytes,
      syscalls: p.syscalls,
      syscallCount: p.syscallCount,
      surfaces: p.surfaces,
      risks: p.risks ?? [],
      pqc: p.pqc,
    },
  };
}
