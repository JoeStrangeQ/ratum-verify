import type { BarRow } from '../components/BarChart';

// Strictly ONE bar per compiler / prover — zero duplicates, only verified true numbers.
export const CU_BENCHMARK_ROWS: BarRow[] = [
  { label: 'Rootbit 2.5', sublabel: '14-op mean · 140k LiteSVM inputs (published)', value: 237.245, display: '237.2 CU', tone: 'emerald' },
  { label: 'Sated', sublabel: '14-op mean · 140k LiteSVM inputs (published)', value: 752.063, display: '752.1 CU', tone: 'amber' },
  { label: 'Rattle (Anthropic)', sublabel: '14-op mean · 140k LiteSVM inputs (published)', value: 835.423, display: '835.4 CU', tone: 'neutral' },
];

export const ELF_BENCHMARK_ROWS: BarRow[] = [
  { label: 'CRUST', sublabel: 'SPL transfer · published', value: 880, display: '880 B', tone: 'emerald' },
  { label: 'Rootbit 2.5', sublabel: 'Withdraw ELF --compact-errors · measured', value: 3200, display: '3,200 B', tone: 'emerald' },
  { label: 'Lean 4 (lean-svm)', sublabel: 'Full Init+Withdraw Vault · live Mainnet', value: 9880, display: '9,880 B', tone: 'emerald' },
  { label: 'Pinocchio (Rust)', sublabel: 'SPL Token · live Mainnet', value: 108600, display: '108.6 KiB', tone: 'neutral' },
  { label: 'Anchor (Rust)', sublabel: 'Squads v4 · live Mainnet', value: 980176, display: '980.2 KiB', tone: 'amber' },
];

export type BugSegment = 'Compiler / Verifier' | 'PQC / Crypto' | 'Runtime / ELF' | 'Program Logic';

export interface BugFinding {
  id: string;
  segment: BugSegment;
  target: string;
  status: 'Fixed (PR)' | 'Reported' | 'Mainnet Scan' | 'Blocked';
  ref: string;
  url: string;
  summary: string;
}

export const BUG_FINDINGS: BugFinding[] = [
  {
    id: 'rb-pr2',
    segment: 'Compiler / Verifier',
    target: 'SrMessiSOL/rootbit',
    status: 'Fixed (PR)',
    ref: 'PR #2',
    url: 'https://github.com/SrMessiSOL/rootbit/pull/2',
    summary: 'clockvar blocked in Z3 verifier + mov64 imm mismatch on SysvarC1ock word 3 in --equivalence',
  },
  {
    id: 'rb-pr3',
    segment: 'Compiler / Verifier',
    target: 'SrMessiSOL/rootbit',
    status: 'Fixed (PR)',
    ref: 'PR #3',
    url: 'https://github.com/SrMessiSOL/rootbit/pull/3',
    summary: 'Missing SPL Token delegate_option (160) & close_authority_option (217) blocked Trojan-account checks',
  },
  {
    id: 'rb-i4',
    segment: 'Compiler / Verifier',
    target: 'SrMessiSOL/rootbit',
    status: 'Reported',
    ref: 'Issue #4',
    url: 'https://github.com/SrMessiSOL/rootbit/issues/4',
    summary: '--equivalence rejects 3-seed PDAs & 64-bit lddw discriminators; Z3 lacks pubkey field stores for Init',
  },
  {
    id: 'lsvm-60',
    segment: 'Compiler / Verifier',
    target: 'aeyakovenko/lean-svm',
    status: 'Reported',
    ref: 'ratum#1',
    url: 'https://github.com/JoeStrangeQ/ratum/issues/1',
    summary: '--certify-strict conservative dynCtor check on fillTable + 4 upstream [init] tactics in lean-svm 2d2d362',
  },
  {
    id: 'pqc-jup',
    segment: 'PQC / Crypto',
    target: 'Jupiter v6 (Mainnet)',
    status: 'Mainnet Scan',
    ref: '0/5 P0',
    url: 'https://explorer.solana.com/address/JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4',
    summary: 'Hardcodes classical signature verification inside 2.17 MiB sBPF v3 ELF (remains broken after L1 PQC)',
  },
  {
    id: 'pqc-pyth',
    segment: 'PQC / Crypto',
    target: 'Pyth Receiver (Mainnet)',
    status: 'Mainnet Scan',
    ref: '0/5 P0',
    url: 'https://explorer.solana.com/address/rec5EKMGg6MxZYaMdyBfgwp4d5rB9T1VQH5pJv5LtFJ',
    summary: 'Invokes quantum-vulnerable sol_secp256k1_recover for classical ECDSA oracle attestation',
  },
  {
    id: 'pqc-t22',
    segment: 'PQC / Crypto',
    target: 'SPL Token-2022 (Mainnet)',
    status: 'Mainnet Scan',
    ref: '1/5 P1',
    url: 'https://explorer.solana.com/address/TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
    summary: 'Uses ElGamal / elliptic-curve syscalls (vulnerable to Shor’s algorithm) + mutable upgrade authority',
  },
  {
    id: 'pqc-mut',
    segment: 'PQC / Crypto',
    target: '18 / 28 Top Mainnet Programs',
    status: 'Mainnet Scan',
    ref: '2/5 P2',
    url: 'https://verify.ratum.xyz',
    summary: 'Clean isSigner bytecode, but active Ed25519 upgrade authority is a quantum program-takeover vector',
  },
  {
    id: 'elf-trjitt',
    segment: 'Runtime / ELF',
    target: 'emberian/trjitt',
    status: 'Blocked',
    ref: '0 relocs',
    url: 'https://github.com/emberian/trjitt',
    summary: 'Verified sBPF v3 ELF loader + dual-ISA ARM64/x86-64 JIT bit-exact pass on 1,143 slots (0.071 ms)',
  },
  {
    id: 'prog-canary',
    segment: 'Program Logic',
    target: 'Mainnet Canary Vault',
    status: 'Blocked',
    ref: '3 attacks',
    url: 'https://explorer.solana.com/address/4isr8DpXRZpwe3GzyDozeXvAJUmF2jiyGZW2LTEFDpq2',
    summary: '3 live Mainnet withdrawal attempts (2 with published owner key) rejected in 566–735 CU (6004/6005)',
  },
];
