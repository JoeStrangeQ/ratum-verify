# Novel Clean-Room Finding: `Solizardking/Crust` (`b9d04f0`)

- **Trigger:** `code_delta:e65caa5->b9d04f0`
- **Scanner Version:** `2026-12-21.2`
- **Novel Findings:** 1

## Evidence
1. **`[pq:wire_1232]`** `native/launchpad_replay.py:109` — Hardcodes legacy 1,232-byte packet cap (blocks 3,962+ B ML-DSA-44 TxV2 transactions)
   - Snippet: `if len(bytes(tx)) > 1232:`
   - Suggested Fix: Make max transaction size version-aware: keep 1,232 B only for legacy/v0 and allow 8,192 B for Edgenet TxV2 ML-DSA-44 transactions.

## Stage 2 Clean-Room Escalation Checklist
1. Confirm no existing upstream PR already fixes these lines (`gh pr list --repo Solizardking/Crust`).
2. Reproduce in fresh `/tmp` clone at `b9d04f01299a12c4b084cffb74776e0f586e4177` with upstream test suite.
3. Fork `Solizardking/Crust`, apply minimal fix + regression test, verify 100% green, open clean PR.
