# Novel Clean-Room Finding: `solana-program/token-2022` (`2305000`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 11

## Evidence
1. **`[pq:off_curve]`** `clients/js-legacy/src/errors.ts:44` — Explicitly rejects off-curve owners via TokenOwnerOffCurveError
   - Snippet: `export class TokenOwnerOffCurveError extends TokenError {`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
2. **`[pq:off_curve]`** `clients/js-legacy/src/errors.ts:45` — Explicitly rejects off-curve owners via TokenOwnerOffCurveError
   - Snippet: `name = 'TokenOwnerOffCurveError';`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
3. **`[pq:off_curve]`** `clients/js-legacy/src/state/mint.ts:12` — Explicitly rejects off-curve owners via TokenOwnerOffCurveError
   - Snippet: `TokenOwnerOffCurveError,`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
4. **`[pq:off_curve]`** `clients/js-legacy/src/state/mint.ts:170` — Explicitly rejects off-curve owners via TokenOwnerOffCurveError
   - Snippet: `if (!allowOwnerOffCurve && !PublicKey.isOnCurve(owner.toBuffer())) throw new TokenOwnerOffCurve…`
   - Suggested Fix: Allow off-curve PDA / ML-DSA-44 owners (pass allowOwnerOffCurve = true to getAssociatedTokenAddress and remove !isOnCurve rejections).
5. **`[pq:wire_1232]`** `clients/cli/tests/command/offline_confidential.rs:680` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `transaction_size <= 1232,`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
6. **`[pq:wire_1232]`** `clients/cli/tests/command/offline_confidential.rs:681` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `"transaction exceeds Solana's 1232-byte packet limit: {transaction_size}"`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
7. **`[pq:txv2_config]`** `clients/rust-legacy/src/token.rs:646` — Relies on legacy ComputeBudgetProgram instruction (silently pays 0 priority fee inside Edgenet TxV2)
   - Snippet: `instructions.push(ComputeBudgetInstruction::set_compute_unit_price(`
   - Suggested Fix: Emit native TxV2 header priority-fee & CU config (TransactionV2.setConfig) for PQ transactions; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.
8. **`[pq:txv2_config]`** `clients/rust-legacy/src/token.rs:655` — Relies on legacy ComputeBudgetProgram instruction (silently pays 0 priority fee inside Edgenet TxV2)
   - Snippet: `instructions.push(ComputeBudgetInstruction::set_compute_unit_limit(1_400_000));`
   - Suggested Fix: Emit native TxV2 header priority-fee & CU config (TransactionV2.setConfig) for PQ transactions; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.
9. **`[pq:txv2_config]`** `clients/rust-legacy/src/token.rs:658` — Relies on legacy ComputeBudgetProgram instruction (silently pays 0 priority fee inside Edgenet TxV2)
   - Snippet: `instructions.push(ComputeBudgetInstruction::set_compute_unit_limit(`
   - Suggested Fix: Emit native TxV2 header priority-fee & CU config (TransactionV2.setConfig) for PQ transactions; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.
10. **`[pq:txv2_config]`** `clients/rust-legacy/src/token.rs:690` — Relies on legacy ComputeBudgetProgram instruction (silently pays 0 priority fee inside Edgenet TxV2)
   - Snippet: `.data = ComputeBudgetInstruction::set_compute_unit_limit(compute_unit_limit).data;`
   - Suggested Fix: Emit native TxV2 header priority-fee & CU config (TransactionV2.setConfig) for PQ transactions; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.
11. **`[pq:txv2_config]`** `clients/rust-legacy/tests/proof_record.rs:206` — Relies on legacy ComputeBudgetProgram instruction (silently pays 0 priority fee inside Edgenet TxV2)
   - Snippet: `let price_instruction = ComputeBudgetInstruction::set_compute_unit_price(1);`
   - Suggested Fix: Emit native TxV2 header priority-fee & CU config (TransactionV2.setConfig) for PQ transactions; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo solana-program/token-2022`).
2. Reproduce in fresh `/tmp` clone at `23050008d15d60009e59f751df398b20ee801fa8` with upstream test suite.
3. Fork `solana-program/token-2022`, apply minimal fix + regression test, verify 100% green, open clean PR.
