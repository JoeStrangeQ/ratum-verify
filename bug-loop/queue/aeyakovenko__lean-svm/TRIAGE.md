# Novel Clean-Room Finding: `aeyakovenko/lean-svm` (`20339d6`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.1`
- **Novel Findings:** 10

## Evidence
1. **`[pq:wire_1232]`** `LeanSVM/Svm/CheckerTest.lean:434` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `show (⟨(LeanSVM.Svm.Decl.u64ToLeBytes 250).toArray⟩ : ByteArray).size ≤ 1232`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
2. **`[pq:wire_1232]`** `LeanSVM/Verify/ChainLiveness.lean:457` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `/-- Derive `AgaveTxBounds` directly from `ChainDataBounded`, `metas.length ≤ 255`, and `ix.size…`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
3. **`[pq:wire_1232]`** `LeanSVM/Verify/ChainLiveness.lean:480` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `have hLo : ACC_MEM_LO.toNat = 0x400000000 := rfl; have hP : PACKET_DATA_SIZE = 1232 := rfl; hav…`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
4. **`[pq:wire_1232]`** `LeanSVM/Verify/DslCheckedResultCpiTest.lean:57` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `show (u64Ix amt).size ≤ 1232`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
5. **`[pq:wire_1232]`** `LeanSVM/Verify/DslCheckedResultTest.lean:347` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `show (u64Ix amt).size ≤ 1232`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
6. **`[lean-hygiene]`** `Examples/Issue60Regression.lean:438` — Lean hygiene violation: implemented_by
7. **`[lean-hygiene]`** `Examples/Issue60Regression.lean:470` — Lean hygiene violation: unsafe
8. **`[lean-hygiene]`** `LeanSVM/Compiler/Lower.lean:7712` — Lean hygiene violation: implemented_by
9. **`[lean-hygiene]`** `LeanSVM/Verify/Hygiene.lean:78` — Lean hygiene violation: implemented_by
10. **`[lean-surface]`** `LeanSVM/Svm/CheckerNegFixtures/Audit.lean:2` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo aeyakovenko/lean-svm`).
2. Reproduce in fresh `/tmp` clone at `20339d64d7e4995344fe7c1218c0553184d59bb4` with upstream test suite.
3. Fork `aeyakovenko/lean-svm`, apply minimal fix + regression test, verify 100% green, open clean PR.
