# Novel Clean-Room Finding: `emberian/trjitt` (`3f3078f`)

- **Trigger:** `code_delta:23db81b->3f3078f`
- **Scanner Version:** `2026-12-25.1`
- **Novel Findings:** 3

## Evidence
1. **`[pq:wire_1232]`** `scripts/complected-defi-race/verify_receipts.py:153` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `assert len(t.wire) <= 1232, f"{where}: longer than a packet"`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
2. **`[pq:txv2_config]`** `scripts/complected-defi-race/generator/src/traffic.rs:98` — Relies on legacy ComputeBudgetProgram instruction (silently pays 0 priority fee inside Edgenet TxV2)
   - Snippet: `ComputeBudgetInstruction::set_compute_unit_limit(units),`
   - Suggested Fix: Emit native TxV2 header priority-fee & CU config (TransactionV2.setConfig) for PQ transactions; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.
3. **`[pq:txv2_config]`** `scripts/complected-defi-race/generator/src/traffic.rs:99` — Relies on legacy ComputeBudgetProgram instruction (silently pays 0 priority fee inside Edgenet TxV2)
   - Snippet: `ComputeBudgetInstruction::set_compute_unit_price(1_000 + self.price),`
   - Suggested Fix: Emit native TxV2 header priority-fee & CU config (TransactionV2.setConfig) for PQ transactions; legacy ComputeBudgetProgram pays 0 priority fee inside TxV2.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo emberian/trjitt`).
2. Reproduce in fresh `/tmp` clone at `3f3078f51cc128099fe233e8b4b7bf3edb024348` with upstream test suite.
3. Fork `emberian/trjitt`, apply minimal fix + regression test, verify 100% green, open clean PR.
