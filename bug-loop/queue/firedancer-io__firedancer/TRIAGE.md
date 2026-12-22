# Novel Clean-Room Finding: `firedancer-io/firedancer` (`c27b667`)

- **Trigger:** `code_delta:606260d->c27b667`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 1

## Evidence
1. **`[api-watch:pr]`** `PR#13199` — Open PQ / SIMD / Prover PR: https://github.com/firedancer-io/firedancer/pull/13199
   - Snippet: `firedancer: increase transaction v1 size limit to 8192`

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo firedancer-io/firedancer`).
2. Reproduce in fresh `/tmp` clone at `c27b667c4ae9792cba41065d0f7b7768fd730629` with upstream test suite.
3. Fork `firedancer-io/firedancer`, apply minimal fix + regression test, verify 100% green, open clean PR.
