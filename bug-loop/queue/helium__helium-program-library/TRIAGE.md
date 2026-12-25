# Novel Clean-Room Finding: `helium/helium-program-library` (`abf491d`)

- **Trigger:** `scanner_delta:2026-12-21.2->2026-12-25.1`
- **Scanner Version:** `2026-12-25.1`
- **Novel Findings:** 4

## Evidence
1. **`[rust-sec:ANCHOR_INIT_IF_NEEDED]`** `programs/data-credits/src/instructions/burn/common.rs:22` — Anchor init_if_needed attribute can enable re-initialization / account-takeover attacks if not guarded
   - Snippet: `init_if_needed,`
   - Suggested Fix: Replace init_if_needed with explicit init + separate update instruction, or enforce strict discriminator/owner checks.
2. **`[rust-sec:ANCHOR_INIT_IF_NEEDED]`** `programs/data-credits/src/instructions/change_delegated_sub_dao_v0.rs:32` — Anchor init_if_needed attribute can enable re-initialization / account-takeover attacks if not guarded
   - Snippet: `init_if_needed,`
   - Suggested Fix: Replace init_if_needed with explicit init + separate update instruction, or enforce strict discriminator/owner checks.
3. **`[rust-sec:ANCHOR_INIT_IF_NEEDED]`** `programs/data-credits/src/instructions/delegate_data_credits_v0.rs:23` — Anchor init_if_needed attribute can enable re-initialization / account-takeover attacks if not guarded
   - Snippet: `init_if_needed,`
   - Suggested Fix: Replace init_if_needed with explicit init + separate update instruction, or enforce strict discriminator/owner checks.
4. **`[rust-sec:ONCHAIN_CLASSICAL_CRYPTO_LOCKIN]`** `programs/lazy-distributor/src/ed25519.rs:3` — On-chain Rust source couples directly to classical Ed25519/Secp256k1/BN128 precompile or syscall (Q-Day lock-in)
   - Snippet: `solana_program::{ed25519_program::ID as ED25519_ID, instruction::Instruction},`
   - Suggested Fix: Delegate authority checks to native AccountInfo.is_signer / PDAs or abstract behind a scheme-agnostic PQ verifier (WOTS+/ML-DSA).

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo helium/helium-program-library`).
2. Reproduce in fresh `/tmp` clone at `abf491d032c769bc94779b41d17cd9923527c479` with upstream test suite.
3. Fork `helium/helium-program-library`, apply minimal fix + regression test, verify 100% green, open clean PR.
