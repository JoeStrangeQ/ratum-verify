# Novel Clean-Room Finding: `emberian/trjitt` (`966aca8`)

- **Trigger:** `code_delta:07b430f->966aca8`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 1

## Evidence
1. **`[lean-hygiene]`** `docs/paper/ExtractTheorems.lean:92` — Lean hygiene violation: unsafe

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo emberian/trjitt`).
2. Reproduce in fresh `/tmp` clone at `966aca81a396a3ad053039c69532adfe0241d5c4` with upstream test suite.
3. Fork `emberian/trjitt`, apply minimal fix + regression test, verify 100% green, open clean PR.
