# Novel Clean-Room Finding: `anza-xyz/kit` (`f905808`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 2

## Evidence
1. **`[api-watch:pr]`** `PR#2303` — Open PQ / SIMD / Prover PR: https://github.com/anza-xyz/kit/pull/2303
   - Snippet: `fix(transactions): treat zeroed ML-DSA-44 typed signatures as unsigned`
2. **`[api-watch:pr]`** `PR#2298` — Open PQ / SIMD / Prover PR: https://github.com/anza-xyz/kit/pull/2298
   - Snippet: `feat(rpc-types,rpc-api): add TxV2 transactionId, block ids mode, and structured signatures`

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo anza-xyz/kit`).
2. Reproduce in fresh `/tmp` clone at `f905808ae3f546c877caf2b45e64d915356cba04` with upstream test suite.
3. Fork `anza-xyz/kit`, apply minimal fix + regression test, verify 100% green, open clean PR.
