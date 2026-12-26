import type { BarRow } from '../components/BarChart';
import type { ArenaEntry } from '../components/BenchmarkArena';

export type ProvenanceTier = 'LIVE-RPC' | 'CLEAN-ROOM-CI' | 'LOCAL-MEASURED' | 'AUTHOR-REPORTED';

// Strictly ONE bar per compiler / prover — zero duplicates, explicit provenance on every row.
export const CU_BENCHMARK_ROWS: BarRow[] = [
  { label: 'CRUST (50cf13d)', sublabel: '14-op finance · 140k LiteSVM · AUTHOR-REPORTED (Solizardking/Crust)', value: 154.41, display: '154.4 CU', tone: 'emerald' },
  { label: 'Rootbit 2.5', sublabel: '14-op finance · 140k LiteSVM · AUTHOR-REPORTED (SrMessiSOL/rootbit)', value: 237.245, display: '237.2 CU', tone: 'emerald' },
  { label: 'Sated', sublabel: '14-op finance · 140k LiteSVM · AUTHOR-REPORTED (rootbit suite)', value: 752.063, display: '752.1 CU', tone: 'amber' },
  { label: 'Rattle (Anthropic)', sublabel: '14-op finance · 140k LiteSVM · AUTHOR-REPORTED (rootbit suite)', value: 835.423, display: '835.4 CU', tone: 'neutral' },
];

export const ELF_BENCHMARK_ROWS: BarRow[] = [
  { label: 'CRUST (CTC1 transfer)', sublabel: 'AUTHOR-REPORTED (Crust@50cf13d) · narrow transfer scope', value: 880, display: '880 B', tone: 'amber' },
  { label: 'Rootbit 2.5 (Withdraw)', sublabel: 'LOCAL-MEASURED (--compact-errors) · withdraw-only scope', value: 3200, display: '3,200 B', tone: 'emerald' },
  { label: 'Lean 4 (Ratum Vault)', sublabel: 'LIVE-RPC (sha256:52063a…) · full Init+Withdraw vault', value: 9880, display: '9,880 B', tone: 'emerald' },
  { label: 'Pinocchio (SPL Token)', sublabel: 'LIVE-RPC (sha256:8190d3…) · full SPL Token program', value: 108600, display: '108.6 KiB', tone: 'neutral' },
  { label: 'Anchor (Squads v4)', sublabel: 'LIVE-RPC (sha256:ae9587…) · full multisig program', value: 980176, display: '980.2 KiB', tone: 'neutral' },
];

// Layer B: Verified & Experimental VM / JIT Runtimes vs Agave JIT (1.00x baseline).
// Only verified published / measured numbers — unmeasured slots explicitly marked null ("Open PR").
export interface VmRuntimeBench {
  id: string;
  name: string;
  author: string;
  paradigm: string;
  provenance: ProvenanceTier;
  /** End-to-end replay multiplier vs Agave JIT (1.00 = Agave JIT baseline; null = open benchmark slot) */
  relativeToAgave: number | null;
  relativeDisplay: string;
  corpus: string;
  consensusParity: string;
  proofBoundary: string;
  notes: string;
  tone: 'emerald' | 'amber' | 'neutral';
  sourceUrl?: string;
}

export const VM_RUNTIME_ARENA: VmRuntimeBench[] = [
  {
    id: 'agave-jit',
    name: 'Agave JIT (solana-rbpf)',
    author: 'Anza / Solana',
    paradigm: 'Unproved Rust x86-64/ARM64 JIT',
    provenance: 'AUTHOR-REPORTED',
    relativeToAgave: 1.0,
    relativeDisplay: '1.00× (baseline)',
    corpus: '16 consecutive Mainnet blocks · 4,710 txs',
    consensusParity: '100% (reference)',
    proofBoundary: 'None — unproved JIT',
    notes: 'Won 8/8 paired end-to-end replay comparisons; production Mainnet baseline.',
    tone: 'neutral',
    sourceUrl: 'https://github.com/anza-xyz/sbpf',
  },
  {
    id: 'rattlesnake',
    name: 'Rattlesnake (Hybrid Rattle)',
    author: 'Rattlesnake Research',
    paradigm: 'Rattle-verified hybrid SVM runtime',
    provenance: 'AUTHOR-REPORTED',
    relativeToAgave: 1.0901,
    relativeDisplay: '1.09× (+9.01% median)',
    corpus: '16 Mainnet blocks · 4,710 txs (1,491 fails)',
    consensusParity: '16/16 bank hashes · 4,710/4,710 txs',
    proofBoundary: 'Stops at Agave FFI boundary',
    notes: 'CPI payload −81.7% increased total replay time by +1.3% — FFI & execution architecture dominate.',
    tone: 'amber',
  },
  {
    id: 'trjitt',
    name: 'trjitt (Lean 4 JIT)',
    author: 'emberian / @dreggnet',
    paradigm: 'Lean 4 proved sBPF → native JIT',
    provenance: 'LOCAL-MEASURED',
    relativeToAgave: null,
    relativeDisplay: '0.071 ms compile (replay: Open PR)',
    corpus: '1,143-slot Ratum sBPF v3 ELF (ARM64 + x86-64)',
    consensusParity: 'Bit-exact dual-ISA JIT pass',
    proofBoundary: 'Lean 4 ISA translation equivalence',
    notes: 'Measured directly by Ratum on build/ratum.so; open slot for paired 16-block Agave replay.',
    tone: 'emerald',
    sourceUrl: 'https://github.com/emberian/trjitt',
  },
  {
    id: 'lean-svm-jit',
    name: 'lean-svm-jit (Lean 4 + Rust JIT)',
    author: 'aeyakovenko',
    paradigm: 'Verified sBPF v0..v3 → x86-64 JIT + drop-in LiteSVM',
    provenance: 'AUTHOR-REPORTED',
    relativeToAgave: null,
    relativeDisplay: '6.32× faster Lazy setup (18 ms / 120 ELFs)',
    corpus: '10 Mainnet ELFs · 93,510 blocks · 1.59M x86-64 insns',
    consensusParity: '84.5% semantic + 15.5% structural TV; 16/16 mutation tests',
    proofBoundary: 'Lean 4 codec/ref lowering (0 sorry) + runtime validator',
    notes: '25 KB self-compiled -fPIC x86-64 shared lib (0 DT_NEEDED) + optimizing Rust backend.',
    tone: 'emerald',
    sourceUrl: 'https://github.com/aeyakovenko/lean-svm-jit',
  },
  {
    id: 'firedancer-fdvm',
    name: 'Firedancer fd_vm',
    author: 'Jump Crypto',
    paradigm: 'Hand-tuned C sBPF VM/JIT',
    provenance: 'AUTHOR-REPORTED',
    relativeToAgave: null,
    relativeDisplay: 'Open PR (paired replay)',
    corpus: 'Submit ratum-bench/v1 JSON',
    consensusParity: 'Mainnet validator target',
    proofBoundary: 'None — performance ceiling',
    notes: 'Reference unproved C speed ceiling for verified VM/JIT experiments.',
    tone: 'neutral',
    sourceUrl: 'https://github.com/firedancer-io/firedancer',
  },
];

// Layer A: Canonical Multi-Instruction Compiler Matrix (verified numbers only; explicit provenance).
export interface CompilerIxRow {
  compiler: string;
  toolchain: string;
  provenance: ProvenanceTier;
  sourceUrl: string;
  proofEngine: string;
  withdrawCu: string;
  suiteMeanCu: string;
  minimalElf: string;
  tcb: string;
}

export const COMPILER_IX_MATRIX: CompilerIxRow[] = [
  {
    compiler: 'Lean 4 (lean-svm)',
    toolchain: 'aeyakovenko/lean-svm',
    provenance: 'LIVE-RPC',
    sourceUrl: 'https://github.com/JoeStrangeQ/ratum',
    proofEngine: 'Lean 4 kernel (0 sorry)',
    withdrawCu: '735 CU (Mainnet)',
    suiteMeanCu: '5,931 CU (rootbit 4k)',
    minimalElf: '9,880 B (Init+Withdraw)',
    tcb: 'Lean kernel + Agave JIT',
  },
  {
    compiler: 'Rootbit 2.5',
    toolchain: 'SrMessiSOL/rootbit@ec5fd4d',
    provenance: 'LOCAL-MEASURED',
    sourceUrl: 'https://github.com/SrMessiSOL/rootbit/blob/ec5fd4d/integrated/random/REPORT.md',
    proofEngine: 'Z3 SMT + --equivalence',
    withdrawCu: '9/9 Z3 props',
    suiteMeanCu: '237.2 CU (14-op) · 3,120 (4k)',
    minimalElf: '3,200 B (Withdraw)',
    tcb: 'Z3 SMT + Agave JIT',
  },
  {
    compiler: 'AnTT / Rattle',
    toolchain: 'anthropics/rattle + svm-antt',
    provenance: 'LOCAL-MEASURED',
    sourceUrl: 'https://github.com/aeyakovenko/svm-antt',
    proofEngine: 'Dependent types (0 holes)',
    withdrawCu: '47/47 decls (0.49s)',
    suiteMeanCu: '835.4 CU (14-op · auth)',
    minimalElf: 'Open PR',
    tcb: 'Rattle checker + Agave JIT',
  },
  {
    compiler: 'CRUST',
    toolchain: 'Solizardking/Crust@50cf13d',
    provenance: 'AUTHOR-REPORTED',
    sourceUrl: 'https://github.com/Solizardking/Crust/blob/50cf13d/benchmarks/ctc1-pinocchio/README.md',
    proofEngine: 'Lean execution model',
    withdrawCu: '95 CU (CTC1 transfer)',
    suiteMeanCu: '154.4 CU (14-op)',
    minimalElf: '880 B (CTC1 transfer)',
    tcb: 'Lean model + Agave JIT',
  },
  {
    compiler: 'Pinocchio (Rust)',
    toolchain: 'anza-xyz/pinocchio',
    provenance: 'LIVE-RPC',
    sourceUrl: 'https://github.com/anza-xyz/pinocchio',
    proofEngine: 'None (zero-copy Rust)',
    withdrawCu: '127 CU (CTC1 · auth)',
    suiteMeanCu: '6,103 CU (rootbit 4k)',
    minimalElf: '1,688 B (CTC1) · 108.6 KiB (SPL)',
    tcb: 'rustc/LLVM + Agave JIT',
  },
  {
    compiler: 'Anchor (Rust)',
    toolchain: 'coral-xyz/anchor',
    provenance: 'LIVE-RPC',
    sourceUrl: 'https://github.com/coral-xyz/anchor',
    proofEngine: 'None (IDL macro Rust)',
    withdrawCu: 'Open PR',
    suiteMeanCu: '8,565 CU (rootbit 4k)',
    minimalElf: '980.2 KiB (Squads v4)',
    tcb: 'Anchor/LLVM + Agave JIT',
  },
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
    id: 'helium-i1415',
    segment: 'Program Logic',
    target: 'helium/helium-program-library',
    status: 'Reported',
    ref: 'Issue #1415',
    url: 'https://github.com/helium/helium-program-library/issues/1415',
    summary: 'Unguarded slicing in lazy-distributor check_ed25519_data panics on short/cross-ix Ed25519 payloads (+3/3 Cargo tests patch)',
  },
  {
    id: 'rb-pr29',
    segment: 'PQC / Crypto',
    target: 'SrMessiSOL/rootbit',
    status: 'Fixed (PR)',
    ref: 'PR #29',
    url: 'https://github.com/SrMessiSOL/rootbit/pull/29',
    summary: 'Unblocked Edgenet TxV2 / SIMD-0784 (up to 12,288 B) simulation via configurable --max-tx-size & --rpc in rb/dev.py',
  },
  {
    id: 'refuto-i1',
    segment: 'Compiler / Verifier',
    target: 'pae-labs/Refuto',
    status: 'Fixed (PR)',
    ref: 'Issue #1 (Fixed)',
    url: 'https://github.com/pae-labs/Refuto/issues/1',
    summary: 'Confirmed & fixed upstream (9dc763b): -t timeout was ignored by Step 1 hypotheses.run (fell back to 900s FILE_TIMEOUT on SvmState)',
  },
  {
    id: 'sanctum-pr2',
    segment: 'PQC / Crypto',
    target: 'igneous-labs/sanctum-spl-stake-pool',
    status: 'Fixed (PR)',
    ref: 'PR #2',
    url: 'https://github.com/igneous-labs/sanctum-spl-stake-pool/pull/2',
    summary: '4× getAssociatedTokenAddressSync calls lacked allowOwnerOffCurve=true (blocked PDA/Squads/ML-DSA-44 owners)',
  },
  {
    id: 'helium-i1412',
    segment: 'Program Logic',
    target: 'helium/helium-program-library',
    status: 'Reported',
    ref: 'Issue #1412',
    url: 'https://github.com/helium/helium-program-library/issues/1412',
    summary: 'Unconditional TokenOwnerOffCurveError crash on carrier/maker PDAs in swap-carrier-stake & swap-maker-stake (+patch)',
  },
  {
    id: 'jito-i284',
    segment: 'PQC / Crypto',
    target: 'jito-foundation/restaking',
    status: 'Reported',
    ref: 'Issue #284',
    url: 'https://github.com/jito-foundation/restaking/issues/284',
    summary: 'Hardcoded 1232 B cap in vault_handler.rs blocked TxV2 8,192 B packets (+tested configurable max_tx_size patch)',
  },
  {
    id: 'lsvm-19',
    segment: 'Compiler / Verifier',
    target: 'aeyakovenko/lean-svm',
    status: 'Fixed (PR)',
    ref: 'Issue #19',
    url: 'https://github.com/aeyakovenko/lean-svm/issues/19',
    summary: 'Fixed upstream: stackAlloc pointer returned from outlined helper aliased across calls — silent miscompile passing --certify',
  },
  {
    id: 'lsvm-64-66',
    segment: 'Compiler / Verifier',
    target: 'aeyakovenko/lean-svm',
    status: 'Fixed (PR)',
    ref: 'Issues #64–66',
    url: 'https://github.com/aeyakovenko/lean-svm/issues/64',
    summary: 'Fixed upstream: entrypoint indirect stack divergence (#64), helper stack check false reject (#65), unbounded CPI realloc (#66)',
  },
  {
    id: 'rb-pr2',
    segment: 'Compiler / Verifier',
    target: 'SrMessiSOL/rootbit',
    status: 'Fixed (PR)',
    ref: 'PR #2 (Merged)',
    url: 'https://github.com/SrMessiSOL/rootbit/pull/2',
    summary: 'Merged: clockvar blocked in Z3 verifier + mov64 imm mismatch on SysvarC1ock word 3 in --equivalence',
  },
  {
    id: 'rb-pr6-9',
    segment: 'Compiler / Verifier',
    target: 'SrMessiSOL/rootbit',
    status: 'Fixed (PR)',
    ref: 'PR #6 & #9 (Merged)',
    url: 'https://github.com/SrMessiSOL/rootbit/pull/9',
    summary: 'Merged: dataless signers in rootbit test, Rust client lints, error decl ordering, imported range types & library namespacing',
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
    target: '91 / 100 Top Mainnet Programs',
    status: 'Mainnet Scan',
    ref: '2/5 P2',
    url: 'https://ratum.xyz',
    summary: '91% of top 100 live Mainnet ELFs retain active classical upgrade authorities (only 9% immutable, 9% OtterSec)',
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

// Pinned 5/5 PQC-NATIVE Arena entries (verified on Solana Edgenet via ratum-verify --verify-chain).
export const PINNED_PQC_ARENA_ENTRIES: ArenaEntry[] = [
  {
    id: 'AaxpyF3tCcP9bnkwKgJDndzRQWuiUmZrNbGg1FMJLmeJ',
    label: 'PQ Recovery Vault (WOTS+)',
    source: 'on-chain',
    programId: 'AaxpyF3tCcP9bnkwKgJDndzRQWuiUmZrNbGg1FMJLmeJ',
    rpcUrl: 'https://edgenet.solana.com',
    cluster: 'Edgenet',
    sbpfVersion: 'sBPF v3',
    toolchain: 'Rust / Pinocchio (no_std) + Lean 4',
    immutable: false,
    elfBytes: 19592,
    instructionSlots: 2328,
    writableBytes: 448,
    syscallCount: 7,
    rentSol: 0.1376,
    pqc: {
      score: 5,
      maxScore: 5,
      tier: 'P5',
      status: 'PQC-NATIVE',
      summary: 'Verifies tweaked SHA-256 WOTS+ post-quantum signatures on-chain via stock sol_sha256 (43,925 CU / 894 B wire; 9 Lean 4 proofs, 0 sorry).',
      findings: [],
    },
    cu: 43925,
    sha256: '4240199fcf07f73391cf148555e24e4125c34287bc504265439eb29f53ee43fa',
  },
  {
    id: '4y3GedtT2dARUaTNMD5XDetmuABZp3yks2mPgPYiXGSK',
    label: 'PQ Oracle & Bridge Quorum (WOTS+)',
    source: 'on-chain',
    programId: '4y3GedtT2dARUaTNMD5XDetmuABZp3yks2mPgPYiXGSK',
    rpcUrl: 'https://edgenet.solana.com',
    cluster: 'Edgenet',
    sbpfVersion: 'sBPF v3',
    toolchain: 'Rust / Pinocchio (no_std) + Lean 4',
    immutable: false,
    elfBytes: 38536,
    instructionSlots: 4609,
    writableBytes: 1144,
    syscallCount: 7,
    rentSol: 0.2694,
    pqc: {
      score: 5,
      maxScore: 5,
      tier: 'P5',
      status: 'PQC-NATIVE',
      summary: 'Verifies Pyth 3-of-5 (153,672 CU / 2,331 B live TxV2) and Wormhole 13-of-19 (584,048 CU / 8,904 B single 12 KiB TxV2) WOTS+ quorums on-chain via stock sol_sha256 (8 Lean 4 proofs, 0 sorry).',
      findings: [],
    },
    cu: 153672,
    sha256: '86054521650e3bc41dcc5d1c2b517db678a2a184bee89260b49b2df3186d12c5',
  },
];

// Solana Post-Quantum (PQ) Signature & TxV2 Wire/CU Reference Matrix
export interface PqSchemeSpec {
  id: string;
  name: string;
  standard: string;
  pubkeyBytes: number;
  sigBytes: number;
  baseTxBytes: number;
  verifyCuPerSig: number;
  mainnetToday: boolean;
  requiresTxV2: boolean;
  provenance: ProvenanceTier;
  notes: string;
}

export const PQ_SCHEMES: PqSchemeSpec[] = [
  {
    id: 'ed25519',
    name: 'Ed25519 (Classical L1)',
    standard: 'RFC 8032 (Shor-broken)',
    pubkeyBytes: 32,
    sigBytes: 64,
    baseTxBytes: 245,
    verifyCuPerSig: 479,
    mainnetToday: true,
    requiresTxV2: false,
    provenance: 'LIVE-RPC',
    notes: 'Current Solana L1 baseline — vulnerable to Shor on Q-Day; target for SIMD-0782 sunset.',
  },
  {
    id: 'wots-plus',
    name: 'Tweaked SHA-256 WOTS+ (n=16, w=16)',
    standard: 'FIPS 205 SLH-DSA-128s chain',
    pubkeyBytes: 32,
    sigBytes: 560,
    baseTxBytes: 334,
    verifyCuPerSig: 43925,
    mainnetToday: true,
    requiresTxV2: false,
    provenance: 'AUTHOR-REPORTED',
    notes: 'Stock sol_sha256 (zero custom syscalls); 894 B legacy tx fits inside 1,232 B cap today (Edgenet live).',
  },
  {
    id: 'falcon-512',
    name: 'Falcon-512 (FN-DSA-512)',
    standard: 'NIST PQC Lattice (compact)',
    pubkeyBytes: 897,
    sigBytes: 666,
    baseTxBytes: 300,
    verifyCuPerSig: 185000,
    mainnetToday: false,
    requiresTxV2: true,
    provenance: 'AUTHOR-REPORTED',
    notes: 'Compact lattice signatures (~1.86 KB single-signer tx); requires TxV2 > 1,232 B wire limit.',
  },
  {
    id: 'ml-dsa-44',
    name: 'ML-DSA-44 (Dilithium2)',
    standard: 'NIST FIPS 204 (Edgenet 5.0)',
    pubkeyBytes: 1312,
    sigBytes: 2420,
    baseTxBytes: 230,
    verifyCuPerSig: 1337469,
    mainnetToday: false,
    requiresTxV2: true,
    provenance: 'AUTHOR-REPORTED',
    notes: 'Edgenet 5.0.0-alpha.2 L1 candidate (~3,962 B single tx); requires 8,192 B TxV2 + off-curve ATAs + TransactionV2.setConfig.',
  },
];

export interface PqStackMilestone {
  layer: string;
  component: string;
  status: string;
  tone: 'emerald' | 'amber' | 'crimson';
  detail: string;
}

export const PQ_STACK_STATUS: PqStackMilestone[] = [
  {
    layer: 'L1 Wire & TPU',
    component: 'Edgenet 5.0 · TxV2 (8 KiB) & QUIC #106',
    status: 'ALPHA / OPEN PR',
    tone: 'amber',
    detail: 'Raises 1,232 B legacy MTU to 8,192 B for ML-DSA-44; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.',
  },
  {
    layer: 'L1 Governance',
    component: 'SIMD-0782 PQ Key Registry & Sunset',
    status: 'DRAFT SIMD',
    tone: 'amber',
    detail: 'Emergency Ed25519 hard-ban & pre-registered PQ key recovery path ahead of accelerated Feb 2027 PQ target.',
  },
  {
    layer: 'On-Chain Today',
    component: 'Stock sol_sha256 WOTS+ / Winternitz',
    status: 'LIVE EDGENET',
    tone: 'emerald',
    detail: 'Zero new syscalls needed: 19.6 KiB WOTS+ vault (43.9k CU, 894 B) & 38.5 KiB Pyth/Wormhole quorum (5/5 PQC-NATIVE).',
  },
  {
    layer: 'Mainnet ELFs',
    component: 'Top 100 Live Solana Programs',
    status: '91% MUTABLE · 9 P0',
    tone: 'crimson',
    detail: '91/100 have active classical upgrade keys; 9/100 hardcode secp256k1/bn128 in deployed ELF (CCTP, Pyth, Chainlink, Jup, Light).',
  },
];
