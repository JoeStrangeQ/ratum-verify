# Novel Clean-Room Finding: `anza-xyz/solana-sdk` (`05d5c16`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 9

## Evidence
1. **`[pq:wire_1232]`** `packet/src/lib.rs:39` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `static_assertions::const_assert_eq!(PACKET_DATA_SIZE, 1232);`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
2. **`[pq:wire_1232]`** `packet/src/lib.rs:44` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `pub const PACKET_DATA_SIZE: usize = 1280 - 40 - 8;`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
3. **`[pq:wire_1232]`** `sdk-wasm-js/tests/transaction.mjs:13` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `const MAX_TRANSACTION_SIZE = 1232;`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
4. **`[pq:txv2_config]`** `compute-budget-interface/src/lib.rs:93` — Relies on legacy ComputeBudgetProgram instruction (silently pays 0 priority fee inside Edgenet TxV2)
   - Snippet: `let ix = ComputeBudgetInstruction::set_compute_unit_limit(257);`
   - Suggested Fix: Emit native TxV2 header priority-fee & CU config (TransactionV2.setConfig) for PQ transactions; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.
5. **`[pq:txv2_config]`** `compute-budget-interface/src/lib.rs:95` — Relies on legacy ComputeBudgetProgram instruction (silently pays 0 priority fee inside Edgenet TxV2)
   - Snippet: `let ix = ComputeBudgetInstruction::set_compute_unit_price(u64::MAX);`
   - Suggested Fix: Emit native TxV2 header priority-fee & CU config (TransactionV2.setConfig) for PQ transactions; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.
6. **`[pq:crypto_64b]`** `ed25519-program/src/lib.rs:54` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `program_id: solana_sdk_ids::ed25519_program::id(),`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.
7. **`[pq:crypto_64b]`** `message/src/sanitized.rs:14` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `solana_sdk_ids::{ed25519_program, secp256k1_program, secp256r1_program},`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.
8. **`[pq:crypto_64b]`** `message/src/sanitized.rs:328` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `} else if ed25519_program::check_id(program_id) {`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.
9. **`[pq:crypto_64b]`** `message/src/sanitized.rs:563` — Hardcodes 64-byte Ed25519 signature check or direct Ed25519 program coupling
   - Snippet: `ed25519_program::id(),`
   - Suggested Fix: Abstract signature verification behind a scheme-aware interface accepting 2,420 B ML-DSA-44 or hash-based WOTS+ signatures alongside 64 B Ed25519.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo anza-xyz/solana-sdk`).
2. Reproduce in fresh `/tmp` clone at `05d5c16dd241989e4b4b273e4658a971da23b680` with upstream test suite.
3. Fork `anza-xyz/solana-sdk`, apply minimal fix + regression test, verify 100% green, open clean PR.
