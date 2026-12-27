/** Checks actually run on Ratum's proofs. Add a row only with a result anyone can reproduce. */
export const PROOF_CHECKS_DATE = '2026-12-27';

export const PROOF_CHECKS = [
  { name: 'Lean 4 + lean-svm', repo: 'https://github.com/aeyakovenko/lean-svm', checks: 'Builds the proofs and the certified program, byte for byte the one on mainnet' },
  { name: 'leanchecker', repo: 'https://github.com/leanprover/lean4', checks: 'Replays every proof from scratch in a fresh Lean kernel' },
  { name: 'nanoda', repo: 'https://github.com/ammkrn/nanoda_lib', checks: 'Re-checks the 7 theorems in a separate Rust kernel' },
  { name: 'lean4lean', repo: 'https://github.com/digama0/lean4lean', checks: 'Re-checks the proof module in a kernel written in Lean' },
  { name: 'con-leche', repo: 'https://github.com/leanprover/con-leche', checks: 'Re-checks the 7 theorems and everything they use' },
  { name: 'con-ron', repo: 'https://github.com/leanprover/con-ron', checks: 'The same check, ported to Rust' },
];
