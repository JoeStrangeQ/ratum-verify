# Novel Clean-Room Finding: `anza-xyz/agave` (`f38fae5`)

- **Trigger:** `code_delta:0b6de5d->f38fae5`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 1

## Evidence
1. **`[api-watch:pr]`** `PR#17671` — Open PQ / SIMD / Prover PR: https://github.com/anza-xyz/agave/pull/17671
   - Snippet: `DRAFT: pq for votor quic w/ X25519MLKEM768`

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo anza-xyz/agave`).
2. Reproduce in fresh `/tmp` clone at `f38fae587587ac14bff370ee8dd7155e4ebfa56b` with upstream test suite.
3. Fork `anza-xyz/agave`, apply minimal fix + regression test, verify 100% green, open clean PR.
