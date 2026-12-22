# Novel Clean-Room Finding: `aeyakovenko/percolator-lean` (`0406e88`)

- **Trigger:** `code_delta:5a6f75c->0406e88`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 4

## Evidence
1. **`[lean-surface]`** `Percolator/Audit/ExitStepToken2022.lean:2` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
2. **`[lean-surface]`** `Percolator/Audit/ExitStepWitnesses.lean:3` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
3. **`[lean-surface]`** `Percolator/Audit/Program.lean:2` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals
4. **`[lean-surface]`** `Percolator/Audit/ProgramInstances.lean:2` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo aeyakovenko/percolator-lean`).
2. Reproduce in fresh `/tmp` clone at `0406e88e16dd97e9729fcdef3397a4507a78813d` with upstream test suite.
3. Fork `aeyakovenko/percolator-lean`, apply minimal fix + regression test, verify 100% green, open clean PR.
