# Novel Clean-Room Finding: `firedancer-io/firedancer` (`099e1ac`)

- **Trigger:** `code_delta:8961993->099e1ac`
- **Scanner Version:** `2026-12-25.1`
- **Novel Findings:** 1

## Evidence
1. **`[api-watch:pr]`** `PR#13271` — Open PQ / SIMD / Prover PR: https://github.com/firedancer-io/firedancer/pull/13271
   - Snippet: `Revert "vm: add sol_invoke_signed_v2 syscall"`

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo firedancer-io/firedancer`).
2. Reproduce in fresh `/tmp` clone at `099e1acc9240f01eb7e40c9cc83c3aa5e0d937e8` with upstream test suite.
3. Fork `firedancer-io/firedancer`, apply minimal fix + regression test, verify 100% green, open clean PR.
