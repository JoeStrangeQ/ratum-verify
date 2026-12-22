# Novel Clean-Room Finding: `aeyakovenko/percolator-lean` (`5a6f75c`)

- **Trigger:** `code_delta:952e58c->5a6f75c`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 1

## Evidence
1. **`[lean-surface]`** `Percolator/Audit/ExitStepQueueInstances.lean:4` — Human audit surface (Audit/) must not import Proofs or LeanSVM.Verify internals

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo aeyakovenko/percolator-lean`).
2. Reproduce in fresh `/tmp` clone at `5a6f75ce611e7120f16e10760c28d3113e34363c` with upstream test suite.
3. Fork `aeyakovenko/percolator-lean`, apply minimal fix + regression test, verify 100% green, open clean PR.
