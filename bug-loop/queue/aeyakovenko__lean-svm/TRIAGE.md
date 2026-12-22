# Novel Clean-Room Finding: `aeyakovenko/lean-svm` (`8f80711`)

- **Trigger:** `code_delta:36fa0c3->8f80711`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 2

## Evidence
1. **`[lean-surface]`** `LeanSVM/Svm/CheckerBurnFixtures/Impl.lean:2` — Human audit surface (Impl/) must not import Proofs or LeanSVM.Verify internals
2. **`[lean-surface]`** `LeanSVM/Svm/CheckerBurnNegFixtures/Audit.lean:2` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo aeyakovenko/lean-svm`).
2. Reproduce in fresh `/tmp` clone at `8f80711c023554af468b1df9f304cf8e9b8cb327` with upstream test suite.
3. Fork `aeyakovenko/lean-svm`, apply minimal fix + regression test, verify 100% green, open clean PR.
