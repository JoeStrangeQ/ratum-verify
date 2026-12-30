# Novel Clean-Room Finding: `anza-xyz/agave` (`3e2d2a3`)

- **Trigger:** `code_delta:f38fae5->3e2d2a3`
- **Scanner Version:** `2026-12-25.1`
- **Novel Findings:** 1

## Evidence
1. **`[api-watch:pr]`** `PR#17704` — Open PQ / SIMD / Prover PR: https://github.com/anza-xyz/agave/pull/17704
   - Snippet: `cli: add support for ML-DSA-44 keygen and vote account registration`

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo anza-xyz/agave`).
2. Reproduce in fresh `/tmp` clone at `3e2d2a39374b71f33cffdc3f4217edda50b5e43a` with upstream test suite.
3. Fork `anza-xyz/agave`, apply minimal fix + regression test, verify 100% green, open clean PR.
