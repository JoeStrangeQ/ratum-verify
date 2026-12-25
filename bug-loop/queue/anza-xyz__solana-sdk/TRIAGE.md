# Novel Clean-Room Finding: `anza-xyz/solana-sdk` (`939e824`)

- **Trigger:** `scanner_delta:2026-12-21.2->2026-12-25.1`
- **Scanner Version:** `2026-12-25.1`
- **Novel Findings:** 5

## Evidence
1. **`[rust-sec:ONCHAIN_CLASSICAL_CRYPTO_LOCKIN]`** `define-syscall/src/definitions.rs:13` — On-chain Rust source couples directly to classical Ed25519/Secp256k1/BN128 precompile or syscall (Q-Day lock-in)
   - Snippet: `fn sol_secp256k1_recover(hash: *const u8, recovery_id: u64, signature: *const u8, result: *mut u8) -> u64;`
   - Suggested Fix: Delegate authority checks to native AccountInfo.is_signer / PDAs or abstract behind a scheme-agnostic PQ verifier (WOTS+/ML-DSA).
2. **`[rust-sec:ONCHAIN_CLASSICAL_CRYPTO_LOCKIN]`** `program/src/syscalls/definitions.rs:35` — On-chain Rust source couples directly to classical Ed25519/Secp256k1/BN128 precompile or syscall (Q-Day lock-in)
   - Snippet: `note = "Use `solana_secp256k1_recover::sol_secp256k1_recover` instead"`
   - Suggested Fix: Delegate authority checks to native AccountInfo.is_signer / PDAs or abstract behind a scheme-agnostic PQ verifier (WOTS+/ML-DSA).
3. **`[rust-sec:ONCHAIN_CLASSICAL_CRYPTO_LOCKIN]`** `program/src/syscalls/definitions.rs:37` — On-chain Rust source couples directly to classical Ed25519/Secp256k1/BN128 precompile or syscall (Q-Day lock-in)
   - Snippet: `pub use solana_secp256k1_recover::sol_secp256k1_recover;`
   - Suggested Fix: Delegate authority checks to native AccountInfo.is_signer / PDAs or abstract behind a scheme-agnostic PQ verifier (WOTS+/ML-DSA).
4. **`[rust-sec:ONCHAIN_CLASSICAL_CRYPTO_LOCKIN]`** `secp256k1-recover/src/lib.rs:98` — On-chain Rust source couples directly to classical Ed25519/Secp256k1/BN128 precompile or syscall (Q-Day lock-in)
   - Snippet: `pub use solana_define_syscall::definitions::sol_secp256k1_recover;`
   - Suggested Fix: Delegate authority checks to native AccountInfo.is_signer / PDAs or abstract behind a scheme-agnostic PQ verifier (WOTS+/ML-DSA).
5. **`[rust-sec:ONCHAIN_CLASSICAL_CRYPTO_LOCKIN]`** `secp256k1-recover/src/lib.rs:420` — On-chain Rust source couples directly to classical Ed25519/Secp256k1/BN128 precompile or syscall (Q-Day lock-in)
   - Snippet: `sol_secp256k1_recover(`
   - Suggested Fix: Delegate authority checks to native AccountInfo.is_signer / PDAs or abstract behind a scheme-agnostic PQ verifier (WOTS+/ML-DSA).

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo anza-xyz/solana-sdk`).
2. Reproduce in fresh `/tmp` clone at `939e8246440cd3ea9544f4df40f06d1f6dfa9ea9` with upstream test suite.
3. Fork `anza-xyz/solana-sdk`, apply minimal fix + regression test, verify 100% green, open clean PR.
