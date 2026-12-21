# Novel Clean-Room Finding: `aeyakovenko/percolator-lean` (`952e58c`)

- **Trigger:** `code_delta:97abf93->952e58c`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 1

## Evidence
1. **`[lean-surface]`** `Percolator/Audit/ExitStepInstances.lean:3` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo aeyakovenko/percolator-lean`).
2. Reproduce in fresh `/tmp` clone at `952e58cad7c55a8114d970e360bacf24a9e892a7` with upstream test suite.
3. Fork `aeyakovenko/percolator-lean`, apply minimal fix + regression test, verify 100% green, open clean PR.
