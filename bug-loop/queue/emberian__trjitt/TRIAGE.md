# Novel Clean-Room Finding: `emberian/trjitt` (`07b430f`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.1`
- **Novel Findings:** 7

## Evidence
1. **`[pq:txv2_config]`** `scripts/validator-bench/src/main.rs:278` — Relies on legacy ComputeBudgetProgram instruction (silently pays 0 priority fee inside Edgenet TxV2)
   - Snippet: `let cu_ix = ComputeBudgetInstruction::set_compute_unit_limit(1_400_000);`
   - Suggested Fix: Emit native TxV2 header priority-fee & CU config (TransactionV2.setConfig) for PQ transactions; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.
2. **`[pq:txv2_config]`** `scripts/validator-bench/src/main.rs:310` — Relies on legacy ComputeBudgetProgram instruction (silently pays 0 priority fee inside Edgenet TxV2)
   - Snippet: `ComputeBudgetInstruction::set_compute_unit_limit(400_000),`
   - Suggested Fix: Emit native TxV2 header priority-fee & CU config (TransactionV2.setConfig) for PQ transactions; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.
3. **`[pq:txv2_config]`** `scripts/validator-bench/src/main.rs:337` — Relies on legacy ComputeBudgetProgram instruction (silently pays 0 priority fee inside Edgenet TxV2)
   - Snippet: `ComputeBudgetInstruction::set_compute_unit_limit(200_000),`
   - Suggested Fix: Emit native TxV2 header priority-fee & CU config (TransactionV2.setConfig) for PQ transactions; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.
4. **`[lean-hygiene]`** `Trjitt/EnvAudit.lean:128` — Lean hygiene violation: unsafe
5. **`[lean-hygiene]`** `waterfall/Committed.lean:46` — Lean hygiene violation: admit
6. **`[lean-hygiene]`** `waterfall/Continuations.lean:84` — Lean hygiene violation: admit
7. **`[lean-hygiene]`** `waterfall/Core.lean:46` — Lean hygiene violation: admit

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo emberian/trjitt`).
2. Reproduce in fresh `/tmp` clone at `07b430f6ffdf41b4d631d20aa6b7232373addcc5` with upstream test suite.
3. Fork `emberian/trjitt`, apply minimal fix + regression test, verify 100% green, open clean PR.
