# Novel Clean-Room Finding: `aeyakovenko/lean-svm` (`35609a3`)

- **Trigger:** `code_delta:0e3174b->35609a3`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 4

## Evidence
1. **`[lean-hygiene]`** `LeanSVM/Verify/PassedWalkAttempt.lean:92` — Lean hygiene violation: admit
2. **`[lean-surface]`** `LeanSVM/Svm/CheckerCloseFixtures/Audit.lean:2` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
3. **`[lean-surface]`** `LeanSVM/Svm/CheckerCreateFixtures/Audit.lean:2` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
4. **`[lean-surface]`** `LeanSVM/Svm/CheckerCreateFixtures/Impl.lean:2` — Human audit surface (Impl/) must not import Proofs or LeanSVM.Verify internals

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo aeyakovenko/lean-svm`).
2. Reproduce in fresh `/tmp` clone at `35609a368cb2685d8979170296adfbb65fc983ac` with upstream test suite.
3. Fork `aeyakovenko/lean-svm`, apply minimal fix + regression test, verify 100% green, open clean PR.
