# Novel Clean-Room Finding: `emberian/trjitt` (`45c342b`)

- **Trigger:** `code_delta:5be8e7b->45c342b`
- **Scanner Version:** `2026-12-25.1`
- **Novel Findings:** 2

## Evidence
1. **`[rust-sec:ONCHAIN_CLASSICAL_CRYPTO_LOCKIN]`** `scripts/block-replay/main.rs:213` — On-chain Rust source couples directly to classical Ed25519/Secp256k1/BN128 precompile or syscall (Q-Day lock-in)
   - Snippet: `"sol_secp256k1_recover",`
   - Suggested Fix: Delegate authority checks to native AccountInfo.is_signer / PDAs or abstract behind a scheme-agnostic PQ verifier (WOTS+/ML-DSA).
2. **`[rust-sec:ONCHAIN_CLASSICAL_CRYPTO_LOCKIN]`** `scripts/validator-bench/chain-replay/main.rs:208` — On-chain Rust source couples directly to classical Ed25519/Secp256k1/BN128 precompile or syscall (Q-Day lock-in)
   - Snippet: `"sol_secp256k1_recover",`
   - Suggested Fix: Delegate authority checks to native AccountInfo.is_signer / PDAs or abstract behind a scheme-agnostic PQ verifier (WOTS+/ML-DSA).

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo emberian/trjitt`).
2. Reproduce in fresh `/tmp` clone at `45c342b91596373399e366563e0076fd211a937f` with upstream test suite.
3. Fork `emberian/trjitt`, apply minimal fix + regression test, verify 100% green, open clean PR.
