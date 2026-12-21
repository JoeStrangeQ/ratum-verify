# Novel Clean-Room Finding: `aeyakovenko/percolator-lean` (`97abf93`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.1`
- **Novel Findings:** 10

## Evidence
1. **`[pq:wire_1232]`** `svm-runner/src/main.rs:3924` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `assert!(cu_crank_8orc < 200_000 && wire_8orc <= 1232, "8x UpdateOracle batch exceeded limits: {…`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
2. **`[pq:wire_1232]`** `svm-runner/src/main.rs:3946` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `assert!(cu_user_8wdr < 200_000 && wire_user_8wdr <= 1232, "8-leg atomic Withdraw exceeded limit…`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
3. **`[pq:wire_1232]`** `svm-runner/src/main.rs:3958` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `assert!(cu_user_16trd < 200_000 && wire_user_16trd <= 1232, "Double-8-leg atomic Trade exceeded…`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
4. **`[pq:wire_1232]`** `svm-runner/src/main.rs:4024` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `assert!(cu_liq16_takeover < 200_000 && wire_liq16_takeover <= 1232, "Double-8-leg Takeover exce…`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
5. **`[pq:wire_1232]`** `svm-runner/src/main.rs:4048` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `assert!(cu_liq8_fallback < 200_000 && wire_liq8_fallback <= 1232, "8-leg fallback Liquidate exc…`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.
6. **`[lean-surface]`** `Percolator/Audit/CrossProgramCustody.lean:4` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
7. **`[lean-surface]`** `Percolator/AuditCheckerNeg/Audit/Bad.lean:1` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
8. **`[lean-surface]`** `Percolator/AuditCheckerNeg/Audit/Bad.lean:18` — Audit promise has vacuous True or False -> conclusion
9. **`[lean-surface]`** `Percolator/Governance/Impl/Layout.lean:2` — Human audit surface (Impl/) must not import Proofs or LeanSVM.Verify internals
10. **`[lean-surface]`** `Percolator/Matchers/Audit/Common.lean:2` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo aeyakovenko/percolator-lean`).
2. Reproduce in fresh `/tmp` clone at `97abf935ba4ee4a51e3544d0edc545c63c944004` with upstream test suite.
3. Fork `aeyakovenko/percolator-lean`, apply minimal fix + regression test, verify 100% green, open clean PR.
