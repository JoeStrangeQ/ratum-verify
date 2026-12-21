# Novel Clean-Room Finding: `Lightprotocol/light-protocol` (`bec7b83`)

- **Trigger:** `initial_seed`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 1

## Evidence
1. **`[api-watch:pr]`** `PR#2384` — Open PQ / SIMD / Prover PR: https://github.com/Lightprotocol/light-protocol/pull/2384
   - Snippet: `fix: import sys_hash for SBPF v3 static syscalls in light-hasher`

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo Lightprotocol/light-protocol`).
2. Reproduce in fresh `/tmp` clone at `bec7b830250126e1f6a2993872599f45af6e0aa0` with upstream test suite.
3. Fork `Lightprotocol/light-protocol`, apply minimal fix + regression test, verify 100% green, open clean PR.
