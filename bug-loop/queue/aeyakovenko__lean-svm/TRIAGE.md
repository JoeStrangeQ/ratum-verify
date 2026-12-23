# Novel Clean-Room Finding: `aeyakovenko/lean-svm` (`0e3174b`)

- **Trigger:** `code_delta:8f80711->0e3174b`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 4

## Evidence
1. **`[lean-hygiene]`** `LeanSVM/Verify/PassedWalk.lean:178` — Lean hygiene violation: admit
2. **`[lean-surface]`** `LeanSVM/Svm/CheckerLamportsFixtures/Impl.lean:2` — Human audit surface (Impl/) must not import Proofs or LeanSVM.Verify internals
3. **`[lean-surface]`** `LeanSVM/Svm/CheckerPdaNegFixtures/Audit.lean:2` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
4. **`[lean-surface]`** `LeanSVM/Svm/CheckerPromiseFixtures/Audit.lean:2` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo aeyakovenko/lean-svm`).
2. Reproduce in fresh `/tmp` clone at `0e3174b61c4147d4459188c8d3044a5fbfc696ae` with upstream test suite.
3. Fork `aeyakovenko/lean-svm`, apply minimal fix + regression test, verify 100% green, open clean PR.
