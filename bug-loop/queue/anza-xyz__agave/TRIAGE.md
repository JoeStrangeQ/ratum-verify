# Novel Clean-Room Finding: `anza-xyz/agave` (`1e27be5`)

- **Trigger:** `code_delta:671d536->1e27be5`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 1

## Evidence
1. **`[api-watch:pr]`** `PR#17671` — Open PQ / SIMD / Prover PR: https://github.com/anza-xyz/agave/pull/17671
   - Snippet: `DRAFT: pq for votor quic w/ X25519MLKEM768`

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo anza-xyz/agave`).
2. Reproduce in fresh `/tmp` clone at `1e27be5fa0bd8fd3ecf37e106b5baab7d2c2c743` with upstream test suite.
3. Fork `anza-xyz/agave`, apply minimal fix + regression test, verify 100% green, open clean PR.
