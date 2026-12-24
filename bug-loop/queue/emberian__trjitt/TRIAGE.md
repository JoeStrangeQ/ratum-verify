# Novel Clean-Room Finding: `emberian/trjitt` (`90b6e81`)

- **Trigger:** `code_delta:f5e8d1e->90b6e81`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 1

## Evidence
1. **`[lean-hygiene]`** `docs/paper/ExtractTheorems.lean:92` — Lean hygiene violation: unsafe

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo emberian/trjitt`).
2. Reproduce in fresh `/tmp` clone at `90b6e81ad3b603e96458210447e9acd0491ca1db` with upstream test suite.
3. Fork `emberian/trjitt`, apply minimal fix + regression test, verify 100% green, open clean PR.
