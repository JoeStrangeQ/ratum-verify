# Novel Clean-Room Finding: `blueshift-gg/sbpf` (`c8bd520`)

- **Trigger:** `scanner_delta:2026-12-21.2->2026-12-25.1`
- **Scanner Version:** `2026-12-25.1`
- **Novel Findings:** 1

## Evidence
1. **`[rust-sec:ONCHAIN_CLASSICAL_CRYPTO_LOCKIN]`** `crates/common/src/syscalls.rs:14` — On-chain Rust source couples directly to classical Ed25519/Secp256k1/BN128 precompile or syscall (Q-Day lock-in)
   - Snippet: `"sol_secp256k1_recover",`
   - Suggested Fix: Delegate authority checks to native AccountInfo.is_signer / PDAs or abstract behind a scheme-agnostic PQ verifier (WOTS+/ML-DSA).

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo blueshift-gg/sbpf`).
2. Reproduce in fresh `/tmp` clone at `c8bd5202d6e2981b1f8e42bc6bac287306b22ed3` with upstream test suite.
3. Fork `blueshift-gg/sbpf`, apply minimal fix + regression test, verify 100% green, open clean PR.
