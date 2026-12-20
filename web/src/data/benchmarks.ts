import type { BarRow } from '../components/BarChart';

export interface BenchmarkSuite {
  id: string;
  name: string;
  provenance: string;
  note: string;
  cuRows: BarRow[];
  elfRows: BarRow[];
}

export const PROVER_BENCHMARKS: BenchmarkSuite[] = [
  {
    id: 'ratum-vault',
    name: 'Ratum 81 B SPL Vault (Mainnet)',
    provenance: 'Measured Live Mainnet + Local Builds',
    note: 'Ratum Lean 4 packs Init + Withdraw + O(1) stored-bump PDA + 8 error logs in 9,880 B. Rootbit 2.5 ELF is Withdraw-only with inline find_pda search loop.',
    cuRows: [
      { label: 'Ratum Lean 4 · Unauthorized (6004)', sublabel: 'Live Mainnet tx SvCCm7…', value: 566, display: '566 CU', tone: 'emerald' },
      { label: 'Ratum Lean 4 · Locked (6005)', sublabel: 'Live Mainnet Canary tx 4s9jTe…', value: 735, display: '735 CU', tone: 'emerald' },
      { label: 'Ratum Lean 4 · Full Withdraw + SPL CPI', sublabel: 'Live Mainnet tx 4SUT4U… (O(1) bump)', value: 3539, display: '3,539 CU', tone: 'emerald' },
      { label: 'Ratum Lean 4 · Full Init + System CPI', sublabel: 'Live Mainnet tx 5LzzbT…', value: 3716, display: '3,716 CU', tone: 'neutral' },
      { label: 'Rootbit 2.5 · Withdraw Static Max', sublabel: 'Inline find_pda loop (excl. syscalls)', value: 5153, display: '367–5,153 insns', tone: 'amber' },
    ],
    elfRows: [
      { label: 'Rootbit 2.5 --compact-errors', sublabel: 'Withdraw only, Z3 proved', value: 3200, display: '3,200 B', tone: 'emerald' },
      { label: 'Rootbit 2.5 default', sublabel: 'Withdraw only, clockvar + 3-seed PDA', value: 3376, display: '3,376 B', tone: 'emerald' },
      { label: 'Ratum Lean 4 (lean-svm --certify)', sublabel: 'Full Init + Withdraw + 8 error logs (live)', value: 9880, display: '9,880 B', tone: 'emerald' },
      { label: 'SPL Token (Pinocchio / Rust)', sublabel: 'Live Mainnet reference', value: 108600, display: '108,600 B', tone: 'neutral' },
      { label: 'Squads v4 (Anchor / Rust)', sublabel: 'Live Mainnet multisig custody', value: 980176, display: '980,176 B', tone: 'amber' },
    ],
  },
  {
    id: 'finance-14',
    name: '14-Op Financial Suite (Published)',
    provenance: 'Published Community Benchmarks (10k × 14 ops)',
    note: 'Mean CU across 140,000 paired LiteSVM inputs published by Rootbit 2.5 & CRUST repositories. Lower is better.',
    cuRows: [
      { label: 'CRUST (SPL Transfer workload)', sublabel: 'Solizardking/Crust native sBPF', value: 95, display: '95 CU (transfer)', tone: 'emerald' },
      { label: 'Rootbit 2.5', sublabel: '14-op mean across 140k inputs', value: 237.245, display: '237.2 CU', tone: 'emerald' },
      { label: 'Sated (TheTradoor)', sublabel: '14-op mean across 140k inputs', value: 752.063, display: '752.1 CU', tone: 'amber' },
      { label: 'Rattle (Anthropic)', sublabel: '14-op mean across 140k inputs', value: 835.423, display: '835.4 CU', tone: 'neutral' },
    ],
    elfRows: [
      { label: 'CRUST (SPL Transfer)', sublabel: 'Native sBPF transfer binary', value: 880, display: '880 B', tone: 'emerald' },
      { label: 'Rootbit 2.5 (14-op full.so)', sublabel: 'Smallest 14-op financial ELF', value: 10248, display: '10,248 B', tone: 'emerald' },
    ],
  },
  {
    id: 'settlement-4',
    name: 'Integrated Settlement (Swap / Stake / Repay / Fill)',
    provenance: 'Published LiteSVM Study (1,000 random inputs / op)',
    note: 'Includes canonical PDA derivation + 2 direct SPL Token CPIs per transaction.',
    cuRows: [
      { label: 'Rootbit 1.5 · Swap', sublabel: 'PDA + 2 SPL CPIs', value: 3107.14, display: '3,107.1 CU', tone: 'emerald' },
      { label: 'Handwritten sBPF · Swap', sublabel: 'PDA + 2 SPL CPIs', value: 3112.14, display: '3,112.1 CU', tone: 'neutral' },
      { label: 'Rootbit 1.5 · Mean (4 ops)', sublabel: 'Swap / Stake / Repay / Fill', value: 3119.91, display: '3,119.9 CU', tone: 'emerald' },
      { label: 'Handwritten sBPF · Mean (4 ops)', sublabel: 'Swap / Stake / Repay / Fill', value: 3125.66, display: '3,125.7 CU', tone: 'neutral' },
    ],
    elfRows: [
      { label: 'Rootbit Verified Swap ELF', sublabel: 'verified/swap.root + --equivalence', value: 4416, display: '4,416 B', tone: 'emerald' },
      { label: 'Rootbit Verified Stake ELF', sublabel: 'verified/stake.root + --equivalence', value: 4368, display: '4,368 B', tone: 'emerald' },
      { label: 'Rootbit Verified Repay ELF', sublabel: 'verified/repay.root + --equivalence', value: 4384, display: '4,384 B', tone: 'emerald' },
      { label: 'Rootbit Verified Fill ELF', sublabel: 'verified/fill.root + --equivalence', value: 4408, display: '4,408 B', tone: 'emerald' },
    ],
  },
];

export interface UpstreamFeedbackItem {
  target: string;
  ref: string;
  url: string;
  kind: 'PR' | 'Issue';
  summary: string;
}

export const UPSTREAM_FEEDBACK: UpstreamFeedbackItem[] = [
  {
    target: 'SrMessiSOL/rootbit',
    ref: 'PR #2',
    url: 'https://github.com/SrMessiSOL/rootbit/pull/2',
    kind: 'PR',
    summary: 'Added clockvar support to Z3 verifier + --equivalence entry loader (fixed mov64 imm on SysvarC1ock word 3)',
  },
  {
    target: 'SrMessiSOL/rootbit',
    ref: 'PR #3',
    url: 'https://github.com/SrMessiSOL/rootbit/pull/3',
    kind: 'PR',
    summary: 'Exposed SPL Token delegate_option (160) & close_authority_option (217) to block Trojan token accounts',
  },
  {
    target: 'SrMessiSOL/rootbit',
    ref: 'Issue #4',
    url: 'https://github.com/SrMessiSOL/rootbit/issues/4',
    kind: 'Issue',
    summary: 'Documented 3-seed PDA & lddw discriminator --equivalence gaps, pubkey stores for Init, and O(1) stored-bump PDA CU',
  },
  {
    target: 'JoeStrangeQ/ratum',
    ref: 'Issue #1',
    url: 'https://github.com/JoeStrangeQ/ratum/issues/1',
    kind: 'Issue',
    summary: 'Tracked lean-svm#60 (--certify-strict fillTable) and umbrella LeanSVM import narrowing for v0.3',
  },
];
