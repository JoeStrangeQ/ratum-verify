# Novel Clean-Room Finding: `aeyakovenko/lean-svm` (`1285f53`)

- **Trigger:** `code_delta:32966ce->1285f53`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 6

## Evidence
1. **`[lean-hygiene]`** `LeanSVM/Verify/OfferCall.lean:168` — Lean hygiene violation: admit
2. **`[lean-surface]`** `LeanSVM/Svm/CheckerCloseFixtures/Audit.lean:2` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
3. **`[lean-surface]`** `LeanSVM/Svm/CheckerCreateFixtures/Audit.lean:2` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
4. **`[lean-surface]`** `LeanSVM/Svm/CheckerCreateFixtures/Impl.lean:2` — Human audit surface (Impl/) must not import Proofs or LeanSVM.Verify internals
5. **`[lean-surface]`** `LeanSVM/Svm/CheckerLamportsFixtures/Impl.lean:2` — Human audit surface (Impl/) must not import Proofs or LeanSVM.Verify internals
6. **`[lean-surface]`** `LeanSVM/Svm/CheckerPdaNegFixtures/Audit.lean:2` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo aeyakovenko/lean-svm`).
2. Reproduce in fresh `/tmp` clone at `1285f53cad9cba1d963c1488d36d51aeaf5eefb3` with upstream test suite.
3. Fork `aeyakovenko/lean-svm`, apply minimal fix + regression test, verify 100% green, open clean PR.
