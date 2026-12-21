# Novel Clean-Room Finding: `blueshift-gg/solana-winternitz-vault` (`beb312c`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.1`
- **Novel Findings:** 2

## Evidence
1. **`[pq:txv2_config]`** `src/tests.rs:125` — Relies on legacy ComputeBudgetProgram instruction (silently pays 0 priority fee inside Edgenet TxV2)
   - Snippet: `compute_budget::ComputeBudgetInstruction::set_compute_unit_limit(900000);`
   - Suggested Fix: Emit native TxV2 header priority-fee & CU config (TransactionV2.setConfig) for PQ transactions; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.
2. **`[pq:txv2_config]`** `src/tests.rs:127` — Relies on legacy ComputeBudgetProgram instruction (silently pays 0 priority fee inside Edgenet TxV2)
   - Snippet: `compute_budget::ComputeBudgetInstruction::set_compute_unit_price(200000);`
   - Suggested Fix: Emit native TxV2 header priority-fee & CU config (TransactionV2.setConfig) for PQ transactions; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo blueshift-gg/solana-winternitz-vault`).
2. Reproduce in fresh `/tmp` clone at `beb312c7a62914079d68e7eee2c1a3e44bda7a3d` with upstream test suite.
3. Fork `blueshift-gg/solana-winternitz-vault`, apply minimal fix + regression test, verify 100% green, open clean PR.
